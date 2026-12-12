import { appendFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { test, type Browser, type Page } from "@playwright/test";
import { measureLayoutBoxes, type LayoutBox } from "./support/page-scripts";
import { showTemplate } from "./support/site";
import { TEMPLATES } from "./support/templates";

/**
 * Analysis tool, not a gate step: finds out why the page moves when the web fonts replace the fallback faces.
 *
 * For each case "template@width" in QUALITY_CASES (for example "meadow@390,float@320") the page is opened twice at that width, once
 * with the web fonts and once with the font files blocked, and every element whose height differs between the two (and none of whose
 * children differ) is described: the font the page asked for, the font the browser used in each page, the width of the text on one
 * line, the width of the box, the number of lines and the height. The rows go to quality-report/rootcause.jsonl.
 *
 *   QUALITY_ROOTCAUSE=1 QUALITY_CASES=meadow@390 npx playwright test tests/quality/rootcause.spec.ts
 */
const ENABLED = process.env.QUALITY_ROOTCAUSE === "1";
const HEIGHT = 900;
const HEIGHT_TOLERANCE_PX = 1;
const MOBILE_MAX_WIDTH = 768;

export interface RootCauseRow {
  template: string;
  width: number;
  selector: string;
  text: string;
  family: string;
  weight: string;
  style: string;
  sizePx: number;
  lineHeightPx: number;
  letterSpacing: string;
  platformFontWeb: string;
  platformFontFallback: string;
  webLines: number;
  fallbackLines: number;
  webHeight: number;
  fallbackHeight: number;
  webTextWidth: number;
  fallbackTextWidth: number;
  boxWidth: number;
}

interface ElementFacts {
  family: string;
  weight: string;
  style: string;
  sizePx: number;
  lineHeightPx: number;
  letterSpacing: string;
  lines: number;
  textWidth: number;
  boxWidth: number;
}

/** The elements measureLayoutBoxes numbers, in the same order. */
const ELEMENT_SELECTOR = "*:not(script, style, noscript, template)";
const PROBE_ATTRIBUTE = "data-rootcause-probe";

/** What the page says about one element, found by its index in the same list measureLayoutBoxes builds. */
function describeElement(args: { index: number; selector: string }): ElementFacts {
  const element = [...document.body.querySelectorAll(args.selector)][args.index] as HTMLElement;
  const style = getComputedStyle(element);
  const range = document.createRange();
  range.selectNodeContents(element);
  const tops = new Set([...range.getClientRects()].filter((rect) => rect.width > 0).map((rect) => Math.round(rect.top)));
  // The text on one line: the same element with wrapping switched off for a moment.
  const previousWhiteSpace = element.style.whiteSpace;
  element.style.whiteSpace = "nowrap";
  const oneLine = document.createRange();
  oneLine.selectNodeContents(element);
  const textWidth = oneLine.getBoundingClientRect().width;
  element.style.whiteSpace = previousWhiteSpace;
  const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
  const fontSize = parseFloat(style.fontSize);
  return {
    family: style.fontFamily,
    weight: style.fontWeight,
    style: style.fontStyle,
    sizePx: fontSize,
    lineHeightPx: Number.isNaN(parseFloat(style.lineHeight)) ? fontSize * 1.2 : parseFloat(style.lineHeight),
    letterSpacing: style.letterSpacing,
    lines: tops.size,
    textWidth: Math.round(textWidth * 10) / 10,
    boxWidth: Math.round((element.getBoundingClientRect().width - padding) * 10) / 10,
  };
}

function markElement(args: { index: number; selector: string; attribute: string }): void {
  [...document.body.querySelectorAll(args.selector)][args.index]?.setAttribute(args.attribute, "");
}

function unmarkElements(attribute: string): void {
  document.querySelectorAll(`[${attribute}]`).forEach((element) => element.removeAttribute(attribute));
}

/** The font the browser actually drew the element's text with, from the browser's own record (Chromium only). */
async function platformFont(page: Page, index: number): Promise<string> {
  await page.evaluate(markElement, { index, selector: ELEMENT_SELECTOR, attribute: PROBE_ATTRIBUTE });
  const session = await page.context().newCDPSession(page);
  try {
    await session.send("DOM.enable");
    await session.send("CSS.enable");
    const { root } = await session.send("DOM.getDocument", { depth: 0 });
    const { nodeId } = await session.send("DOM.querySelector", { nodeId: root.nodeId, selector: `[${PROBE_ATTRIBUTE}]` });
    const { fonts } = await session.send("CSS.getPlatformFontsForNode", { nodeId });
    return fonts.map((font) => `${font.familyName}${font.isCustomFont ? " (web)" : ""} x${font.glyphCount}`).join(", ");
  } catch {
    return "unavailable";
  } finally {
    await session.detach();
    await page.evaluate(unmarkElements, PROBE_ATTRIBUTE);
  }
}

/**
 * Pairs the elements of the two pages that are the same element. Most of the time the lists are identical; when one page has an element
 * the other lacks (a line that is typed out, say) the longest common run of selector and text is used.
 */
function alignBoxes(a: LayoutBox[], b: LayoutBox[]): Array<[number, number]> {
  const key = (box: LayoutBox) => `${box.selector}|${box.text}`;
  const keysA = a.map(key);
  const keysB = b.map(key);
  const columns = keysB.length + 1;
  const table = new Uint16Array((keysA.length + 1) * columns);
  for (let i = keysA.length - 1; i >= 0; i -= 1) {
    for (let j = keysB.length - 1; j >= 0; j -= 1) {
      table[i * columns + j] = keysA[i] === keysB[j] ? table[(i + 1) * columns + j + 1] + 1 : Math.max(table[(i + 1) * columns + j], table[i * columns + j + 1]);
    }
  }
  const pairs: Array<[number, number]> = [];
  let i = 0;
  let j = 0;
  while (i < keysA.length && j < keysB.length) {
    if (keysA[i] === keysB[j]) {
      pairs.push([i, j]);
      i += 1;
      j += 1;
    } else if (table[(i + 1) * columns + j] >= table[i * columns + j + 1]) {
      i += 1;
    } else {
      j += 1;
    }
  }
  return pairs;
}

async function openAt(browser: Browser, width: number, blockFonts: boolean): Promise<{ page: Page; close: () => Promise<void> }> {
  const context = await browser.newContext({
    viewport: { width, height: HEIGHT },
    reducedMotion: "reduce",
    ...(width <= MOBILE_MAX_WIDTH ? { isMobile: true, hasTouch: true } : {}),
  });
  if (blockFonts) await context.route("**/*.woff2", (route) => route.abort());
  const page = await context.newPage();
  await page.goto("/", { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  return { page, close: () => context.close() };
}

test.describe("root cause of the layout change between fallback and web fonts", () => {
  test.skip(!ENABLED, "analysis tool: set QUALITY_ROOTCAUSE=1");
  const cases = (process.env.QUALITY_CASES ?? "").split(",").filter(Boolean);
  for (const entry of cases) {
    const [templateName, widthText] = entry.split("@");
    test(entry, async ({ browser }) => {
      const template = TEMPLATES.find((candidate) => candidate === templateName);
      if (!template) throw new Error(`unknown template "${templateName}" in QUALITY_CASES`);
      const width = Number(widthText);
      await showTemplate(template, "light");
      const web = await openAt(browser, width, false);
      const fallback = await openAt(browser, width, true);
      try {
        const [withWeb, without]: [LayoutBox[], LayoutBox[]] = await Promise.all([web.page.evaluate(measureLayoutBoxes), fallback.page.evaluate(measureLayoutBoxes)]);
        const pairs = alignBoxes(withWeb, without);
        const differing = pairs.filter(([w, f]) => !withWeb[w].skip && !without[f].skip && Math.abs(withWeb[w].height - without[f].height) > HEIGHT_TOLERANCE_PX);
        const parentsOfDiffering = new Set(differing.map(([w]) => withWeb[w].parent));
        mkdirSync("quality-report", { recursive: true });
        for (const [w, f] of differing) {
          if (parentsOfDiffering.has(w)) continue;
          if (Math.min(withWeb[w].top + withWeb[w].height, without[f].top + without[f].height) > HEIGHT) continue;
          const [factsWeb, factsFallback, fontWeb, fontFallback] = await Promise.all([
            web.page.evaluate(describeElement, { index: w, selector: ELEMENT_SELECTOR }),
            fallback.page.evaluate(describeElement, { index: f, selector: ELEMENT_SELECTOR }),
            platformFont(web.page, w),
            platformFont(fallback.page, f),
          ]);
          const row: RootCauseRow = {
            template,
            width,
            selector: withWeb[w].selector,
            text: withWeb[w].text,
            family: factsWeb.family.split(",").slice(0, 3).join(",").trim(),
            weight: factsWeb.weight,
            style: factsWeb.style,
            sizePx: factsWeb.sizePx,
            lineHeightPx: factsWeb.lineHeightPx,
            letterSpacing: factsWeb.letterSpacing,
            platformFontWeb: fontWeb,
            platformFontFallback: fontFallback,
            webLines: factsWeb.lines,
            fallbackLines: factsFallback.lines,
            webHeight: withWeb[w].height,
            fallbackHeight: without[f].height,
            webTextWidth: factsWeb.textWidth,
            fallbackTextWidth: factsFallback.textWidth,
            boxWidth: factsWeb.boxWidth,
          };
          appendFileSync(join("quality-report", "rootcause.jsonl"), `${JSON.stringify(row)}\n`);
        }
      } finally {
        await web.close();
        await fallback.close();
      }
    });
  }
});
