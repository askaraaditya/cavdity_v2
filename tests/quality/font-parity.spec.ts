import { appendFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { test, type Browser, type Page } from "@playwright/test";
import { expectNoFindings, type Finding } from "./support/findings";
import { measureLayoutBoxes, nextFrame, type LayoutBox } from "./support/page-scripts";
import { findParityOrigins, sameLayout } from "./support/parity";
import { showTemplate } from "./support/site";
import { selectedTemplates } from "./support/templates";

/**
 * Whether the page lays out the same in the fallback faces as in the web fonts, at every width.
 *
 * Two pages are opened, one with the web fonts and one with the font files blocked (so the metric-adjusted fallback faces
 * stand in), and both are resized through the same widths. Every element is compared by position in the document. An element that
 * ends within the first screen and is more than a pixel taller in one page than in the other, and none of whose children is, is where the
 * swap of a slow font starts to move the page (a word that wraps onto another line, say). This is the cause the layout-shift
 * scan (font-windows) measures the effect of, found at every width instead of at a list of them.
 *
 * QUALITY_PARITY_STEP sets the distance between widths in pixels (default 8, so 201 widths from 320 to 1920).
 *
 * Timing. After `setViewportSize` returns, the renderer still lays the page out at the old width for 40 to 65 milliseconds (it is told
 * of the new size by a message that arrives later), and that latency differs from page to page. The first version of this scan waited a
 * fixed 60 milliseconds, which is inside that range, so the same build gave different findings on repeated runs (Cape: 34 and 28 widths,
 * on different widths, with the two pages agreeing to 0.00 px at every width once they had settled). Waiting until `window.innerWidth`
 * is the new width is not enough either: for one frame after that, text whose size comes from a viewport unit (Cape's headline, 8.5vw)
 * can still be laid out for the width before, which is a 1.2 px difference in the heading of one page and not the other. A page is
 * therefore measured when three consecutive readings, a frame apart, give the same heights for every element. Nothing else changed (same
 * widths, same elements, same 1 px tolerance, same rule for the origin of a difference). A page that never settles is measured as it
 * is and counted in parity.jsonl (`unsettledReadings`). QUALITY_PARITY_SETTLE=legacy restores the single reading after a fixed wait,
 * so the earlier figures can be reproduced and compared (docs/QUALITY-GATE.md, "Font parity, final remediation").
 */
const FROM_WIDTH = 320;
const TO_WIDTH = 1920;
const HEIGHT = 900;
const STEP = Math.max(1, Number(process.env.QUALITY_PARITY_STEP ?? 8));
const SETTLE_MS = 60;
const LEGACY_SETTLE = process.env.QUALITY_PARITY_SETTLE === "legacy";
/** Readings in a row that must agree before a page counts as settled, and the most readings taken before giving up. */
const STABLE_READINGS = 3;
const MAX_READINGS = 40;

async function openPage(browser: Browser, blockFonts: boolean): Promise<{ page: Page; close: () => Promise<void> }> {
  const context = await browser.newContext({ viewport: { width: FROM_WIDTH, height: HEIGHT }, reducedMotion: "reduce" });
  if (blockFonts) await context.route("**/*.woff2", (route) => route.abort());
  const page = await context.newPage();
  await page.goto("/", { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  return { page, close: () => context.close() };
}

/** Resizes a page and returns when it reports the new width (or, in legacy mode, after the fixed wait the scan began with). */
async function resizeTo(page: Page, width: number): Promise<void> {
  await page.setViewportSize({ width, height: HEIGHT });
  if (LEGACY_SETTLE) {
    await page.waitForTimeout(SETTLE_MS);
    return;
  }
  await page.waitForFunction((target) => window.innerWidth === target, width);
  await page.evaluate(nextFrame);
  await page.evaluate(nextFrame);
}

interface Reading {
  boxes: LayoutBox[];
  /** False when the heights were still changing after MAX_READINGS readings. */
  settled: boolean;
}

/** Reads the layout of a page once the heights of its elements have stopped changing (one reading in legacy mode). */
async function readSettled(page: Page): Promise<Reading> {
  let previous = await page.evaluate(measureLayoutBoxes);
  if (LEGACY_SETTLE) return { boxes: previous, settled: true };
  let agreeing = 1;
  for (let reading = 1; reading < MAX_READINGS; reading += 1) {
    await page.evaluate(nextFrame);
    const current = await page.evaluate(measureLayoutBoxes);
    agreeing = sameLayout(previous, current) ? agreeing + 1 : 1;
    previous = current;
    if (agreeing >= STABLE_READINGS) return { boxes: current, settled: true };
  }
  return { boxes: previous, settled: false };
}

function runsOf(widths: readonly number[]): string {
  const runs: string[] = [];
  let start = widths[0];
  let previous = widths[0];
  for (const width of widths.slice(1)) {
    if (width - previous > STEP) {
      runs.push(start === previous ? `${start}` : `${start}-${previous}`);
      start = width;
    }
    previous = width;
  }
  runs.push(start === previous ? `${start}` : `${start}-${previous}`);
  return runs.slice(0, 10).join(", ");
}

test.describe("first-screen layout parity, fallback faces against web fonts", () => {
  for (const template of selectedTemplates()) {
    test(template, async ({ browser }, testInfo) => {
      await showTemplate(template, "light");
      const web = await openPage(browser, false);
      const fallback = await openPage(browser, true);
      const broken = new Map<string, { widths: number[]; web: LayoutBox; fallback: LayoutBox }>();
      const notSwapped = new Set<string>();
      let scanned = 0;
      let unsettledReadings = 0;
      try {
        for (let width = FROM_WIDTH; width <= TO_WIDTH; width += STEP) {
          await Promise.all([resizeTo(web.page, width), resizeTo(fallback.page, width)]);
          const [webReading, fallbackReading] = await Promise.all([readSettled(web.page), readSettled(fallback.page)]);
          const withWeb = webReading.boxes;
          const without = fallbackReading.boxes;
          if (!webReading.settled || !fallbackReading.settled) unsettledReadings += 1;
          if (withWeb.length !== without.length) continue;
          scanned += 1;
          const { moved, notSwapped: skipped } = findParityOrigins(withWeb, without, HEIGHT);
          // Elements set in an optional-display alias family are never swapped after the page is drawn, so a difference there cannot move
          // the page; they are counted (and written to parity.jsonl) instead of being left out without a trace.
          for (const index of skipped) notSwapped.add(`${withWeb[index].selector} "${withWeb[index].text}"`);
          for (const index of moved) {
            const key = `${withWeb[index].selector} "${withWeb[index].text}"`;
            const entry = broken.get(key) ?? { widths: [], web: withWeb[index], fallback: without[index] };
            entry.widths.push(width);
            broken.set(key, entry);
          }
        }
      } finally {
        await web.close();
        await fallback.close();
      }

      const widthsBroken = new Set([...broken.values()].flatMap((entry) => entry.widths)).size;
      mkdirSync("quality-report", { recursive: true });
      appendFileSync(join("quality-report", "parity.jsonl"), `${JSON.stringify({ template, scanned, widthsBroken, step: STEP, optionalFamilyElements: notSwapped.size, unsettledReadings, mode: LEGACY_SETTLE ? "legacy" : "settled" })}\n`);

      const findings: Finding[] = [...broken.entries()].map(([key, entry]) => ({
        template,
        mode: "light",
        viewport: `${FROM_WIDTH}-${TO_WIDTH} step ${STEP}`,
        test: "font-parity",
        component: key,
        message: `is ${entry.web.height}px tall in the web font and ${entry.fallback.height}px in the fallback face at ${entry.widths.length} of ${scanned} widths: ${runsOf(entry.widths)}`,
      }));
      await expectNoFindings(findings, testInfo);
    });
  }
});
