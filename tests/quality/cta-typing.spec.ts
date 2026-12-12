import { test, type Browser } from "@playwright/test";
import { captureFailure, expectNoFindings, recordMetric, type Finding } from "./support/findings";
import { installLayoutShiftObserver } from "./support/page-scripts";
import { showTemplate } from "./support/site";
import { CTA_WIDTHS, recommendedFor, selectedModes, selectedTemplates } from "./support/templates";

/** The aim of the typing line is no layout shift at all; this much is the most a quiet lab run may show. */
const CLS_LIMIT = 0.01;
/** The content under the sentence may move by less than this many pixels while the words are typed. */
const MOVE_LIMIT_PX = 0.5;
/** Seconds to type, hold and erase every word once, from the timings of TypewriterText, plus a margin. */
const SECONDS_PER_CHARACTER = 0.07;
const HOLD_SECONDS = 1.6;
const ERASE_FACTOR = 0.5;
const MARGIN_SECONDS = 4;
const HEIGHT = 900;

interface Trace {
  cls: number;
  worstShift: string;
  cellMin: number;
  cellMax: number;
  contentMin: number;
  contentMax: number;
  states: number;
  words: number;
}

/** Runs one full rotation of the typed words at one width and reports what moved. */
async function traceTyping(browser: Browser, browserName: string, mode: "light" | "dark", width: number): Promise<Trace | null> {
  const context = await browser.newContext({
    viewport: { width, height: HEIGHT },
    colorScheme: mode,
    ...(browserName !== "firefox" && width <= 768 ? { isMobile: true, hasTouch: true } : {}),
  });
  try {
    const page = await context.newPage();
    await page.addInitScript(installLayoutShiftObserver);
    await page.goto("/", { waitUntil: "networkidle" });
    const heading = page.locator("#cta-heading");
    if ((await heading.count()) === 0) return null;
    await heading.scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollTo({ top: document.getElementById("cta-heading")!.getBoundingClientRect().top + window.scrollY - window.innerHeight / 2, behavior: "instant" }));
    await page.waitForTimeout(1500);

    const words = await page.evaluate(() => document.querySelectorAll("#cta-heading + div p[aria-hidden='true']").length);
    if (words === 0) return null;
    const lengths = await page.evaluate(() => [...document.querySelectorAll("#cta-heading + div p[aria-hidden='true'] > span:first-of-type")].map((word) => word.textContent?.length ?? 0));
    const seconds = lengths.reduce((sum, length) => sum + HOLD_SECONDS + length * SECONDS_PER_CHARACTER * (1 + ERASE_FACTOR), 0) + MARGIN_SECONDS;

    // From here every layout shift counts. Sample the height of the sentence and where the buttons under it are, in layout pixels.
    await page.evaluate(() => {
      window.__cls = 0;
      window.__shifts = [];
      const sentence = document.getElementById("cta-heading")!.nextElementSibling as HTMLElement;
      const content = sentence.nextElementSibling as HTMLElement;
      const offsetTop = (element: HTMLElement) => {
        let top = 0;
        for (let node: HTMLElement | null = element; node; node = node.offsetParent as HTMLElement | null) top += node.offsetTop;
        return top;
      };
      const samples: { cell: number[]; content: number[]; states: Set<string> } = { cell: [], content: [], states: new Set() };
      (window as unknown as { __typing: typeof samples }).__typing = samples;
      setInterval(() => {
        samples.cell.push(parseFloat(getComputedStyle(sentence).height));
        samples.content.push(offsetTop(content));
        const highlight = CSS.highlights.get("typed-rest");
        const range = highlight ? [...highlight][0] : undefined;
        if (range) samples.states.add(range.startContainer.textContent?.slice(0, range.startOffset) ?? "");
      }, 40);
    });
    await page.waitForTimeout(seconds * 1000);

    const result = await page.evaluate(() => {
      const samples = (window as unknown as { __typing: { cell: number[]; content: number[]; states: Set<string> } }).__typing;
      const shifts = (window.__shifts ?? []).sort((a, b) => b.value - a.value);
      return {
        cls: window.__cls ?? 0,
        worstShift: shifts[0] ? `${shifts[0].value.toFixed(4)} ${shifts[0].sources.join(" | ")}` : "",
        cellMin: Math.min(...samples.cell),
        cellMax: Math.max(...samples.cell),
        contentMin: Math.min(...samples.content),
        contentMax: Math.max(...samples.content),
        states: samples.states.size,
      };
    });
    return { ...result, words };
  } finally {
    await context.close();
  }
}

test.describe("call-to-action band: typing the words changes nothing in the layout", () => {
  for (const template of selectedTemplates()) {
    if (!recommendedFor(template).showCta) continue;
    for (const mode of selectedModes()) {
      test(`${template} ${mode}`, async ({ browser, browserName }, testInfo) => {
        await showTemplate(template, mode);
        const findings: Finding[] = [];
        // Every width runs at once: a rotation takes about twenty seconds.
        const traces = await Promise.all(CTA_WIDTHS.map(async (width) => ({ width, trace: await traceTyping(browser, browserName, mode, width) })));
        for (const { width, trace } of traces) {
          const add = (component: string, message: string) => findings.push({ template, mode, viewport: `${width}x${HEIGHT}`, test: "cta-typing", component, message });
          if (!trace) {
            add("#cta-heading", "the call-to-action sentence was not found, although the template shows the band");
            continue;
          }
          recordMetric({ spec: "cta-typing", browser: browserName, template, mode, viewport: `${width}x${HEIGHT}`, cls: Number(trace.cls.toFixed(4)) });
          if (trace.cls > CLS_LIMIT) add(trace.worstShift || "page", `layout shift ${trace.cls.toFixed(4)} while the words type is above ${CLS_LIMIT}`);
          if (trace.contentMax - trace.contentMin > MOVE_LIMIT_PX) add("#cta-heading + div + div", `the buttons under the sentence moved ${(trace.contentMax - trace.contentMin).toFixed(2)}px while the words typed`);
          if (trace.cellMax - trace.cellMin > MOVE_LIMIT_PX) add("#cta-heading + div", `the sentence changed height by ${(trace.cellMax - trace.cellMin).toFixed(2)}px while the words typed`);
          if (trace.words > 1 && trace.states < 3) add("#cta-heading + div", `only ${trace.states} typing state(s) were seen, so the animation did not run`);
        }
        if (findings.length > 0) {
          const context = await browser.newContext({ viewport: { width: 390, height: HEIGHT }, colorScheme: mode });
          const page = await context.newPage();
          await page.goto("/", { waitUntil: "networkidle" });
          await page.locator("#cta-heading").scrollIntoViewIfNeeded().catch(() => undefined);
          const screenshot = await captureFailure(page, `${template}-${mode}-cta-typing`);
          for (const finding of findings) finding.screenshot = screenshot;
          await context.close();
        }
        await expectNoFindings(findings, testInfo);
      });
    }
  }
});
