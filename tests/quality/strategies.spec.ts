import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { installLayoutShiftObserver, measureLayoutBoxes, type LayoutBox } from "./support/page-scripts";
import { showTemplate } from "./support/site";
import { TEMPLATES } from "./support/templates";

/**
 * Analysis tool, not a gate step: measures how each way of handling a late web font behaves, so the choice between them rests on numbers.
 *
 * The strategies, all evaluated on the same cases ("template@width" in QUALITY_CASES):
 *   swap      the build as it is served (font-display swap, the metric-adjusted fallback faces it ships)
 *   optional  every font face rewritten to font-display optional (evaluation only: it is not used site-wide)
 *   block     every font face rewritten to font-display block (text stays invisible until the font arrives)
 *   reserve   swap, plus the height of every element that is taller in one font than in the other reserved up front (an oracle that
 *             knows the answer for this exact width; it shows the most height reservation could achieve, a real one would know less)
 *
 * The conditions: the font file immediately available (cold cache), held back 500 ms, 1 s and 2.5 s, never arriving, and warm cache (the
 * second visit, the files already in the browser). QUALITY_LABEL names the build in the output rows.
 *
 *   QUALITY_STRATEGIES=1 QUALITY_CASES=meadow@390 npx playwright test tests/quality/strategies.spec.ts
 */
const ENABLED = process.env.QUALITY_STRATEGIES === "1";
const LABEL = process.env.QUALITY_LABEL ?? "current";
const HEIGHT = 900;
const MOBILE_MAX_WIDTH = 768;
const HEIGHT_TOLERANCE_PX = 1;
const SETTLE_MS = 400;
const ELEMENT_SELECTOR = "*:not(script, style, noscript, template)";
const OUTPUT = join("quality-report", "strategies.jsonl");

type Strategy = "swap" | "optional" | "block" | "reserve";
type Condition = "immediate" | "late500" | "late1000" | "late2500" | "blocked" | "warm";

const STRATEGIES: readonly Strategy[] = (process.env.QUALITY_STRATEGY_LIST ?? "swap,optional,block,reserve").split(",").filter((name): name is Strategy => ["swap", "optional", "block", "reserve"].includes(name));
const CONDITIONS: readonly Condition[] = ["immediate", "late500", "late1000", "late2500", "blocked", "warm"];
const HOLD_MS: Record<"late500" | "late1000" | "late2500", number> = { late500: 500, late1000: 1000, late2500: 2500 };

interface Reservation {
  /** Tag, classes and text as measureLayoutBoxes writes them, and which of the elements with that same key is meant. */
  key: string;
  occurrence: number;
  minHeight: number;
  label: string;
}

interface StrategyRow {
  label: string;
  strategy: Strategy;
  template: string;
  width: number;
  condition: Condition;
  cls: number;
  shifts: number;
  shiftDetail: string;
  firstContentfulPaintMs: number;
  largestContentfulPaintMs: number;
  fontsLoaded: number;
  reservedElements: number;
  reservedDetail: string;
}

interface PaintTimes {
  fcp: number;
  lcp: number;
}

declare global {
  interface Window {
    __paint?: PaintTimes;
    __shiftSources?: string[];
  }
}

/** What moved in each layout shift: the element, its text, and where it was and is (x, y, width, height). */
function installShiftSourceObserver(): void {
  window.__shiftSources = [];
  const rect = (box: DOMRectReadOnly) => `${Math.round(box.x)},${Math.round(box.y)},${Math.round(box.width)}x${Math.round(box.height)}`;
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as LayoutShiftEntryLike[]) {
      if (entry.hadRecentInput) continue;
      for (const source of (entry as unknown as { sources: Array<{ node: Node | null; previousRect: DOMRectReadOnly; currentRect: DOMRectReadOnly }> }).sources.slice(0, 3)) {
        const node = source.node;
        const label = node instanceof Element ? `${node.tagName.toLowerCase()}${typeof node.className === "string" && node.className ? `.${node.className.split(" ")[0]}` : ""} "${(node.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 24)}"` : "?";
        window.__shiftSources?.push(`${Math.round(entry.startTime)}ms ${entry.value.toFixed(4)} ${label} ${rect(source.previousRect)} -> ${rect(source.currentRect)}`);
      }
    }
  }).observe({ type: "layout-shift", buffered: true });
}

function installPaintObserver(): void {
  window.__paint = { fcp: 0, lcp: 0 };
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (entry.name === "first-contentful-paint" && window.__paint) window.__paint.fcp = entry.startTime;
    }
  }).observe({ type: "paint", buffered: true });
  new PerformanceObserver((list) => {
    const entries = list.getEntries();
    const last = entries[entries.length - 1];
    if (last && window.__paint) window.__paint.lcp = last.startTime;
  }).observe({ type: "largest-contentful-paint", buffered: true });
}

/**
 * Reserves the height of the elements the oracle found, as soon as the document is parsed (before the first paint). The elements are found
 * by the key measureLayoutBoxes gives them and not by position, because the page still has nodes to come (portals, hydration) when this runs.
 */
function reserveHeights(args: { selector: string; targets: Reservation[] }): void {
  const apply = () => {
    const seen = new Map<string, number>();
    for (const element of document.body.querySelectorAll(args.selector)) {
      const classes = typeof element.className === "string" && element.className ? `.${element.className.split(" ").slice(0, 2).join(".")}` : "";
      const text = (element.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 36);
      const key = `${element.tagName.toLowerCase()}${classes}|${text}`;
      const occurrence = seen.get(key) ?? 0;
      seen.set(key, occurrence + 1);
      const target = args.targets.find((candidate) => candidate.key === key && candidate.occurrence === occurrence);
      if (target && element instanceof HTMLElement) element.style.minHeight = `${target.minHeight}px`;
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", apply, { once: true });
  else apply();
}

function loadedFontCount(): number {
  return [...document.fonts].filter((face) => face.status === "loaded").length;
}

/** Every element that is taller in one font than in the other and has no such child, with the height that fits both. */
async function findReservations(browser: Browser, width: number): Promise<Reservation[]> {
  const open = async (blockFonts: boolean) => {
    const context = await browser.newContext({ viewport: { width, height: HEIGHT }, reducedMotion: "reduce", ...(width <= MOBILE_MAX_WIDTH ? { isMobile: true, hasTouch: true } : {}) });
    if (blockFonts) await context.route("**/*.woff2", (route) => route.abort());
    const page = await context.newPage();
    await page.goto("/", { waitUntil: "networkidle" });
    await page.waitForTimeout(600);
    const boxes: LayoutBox[] = await page.evaluate(measureLayoutBoxes);
    await context.close();
    return boxes;
  };
  const [withWeb, without] = [await open(false), await open(true)];
  const key = (box: LayoutBox) => `${box.selector}|${box.text}`;
  if (withWeb.length !== without.length || withWeb.some((box, index) => key(box) !== key(without[index]))) return [];
  const differing = withWeb
    .map((box, index) => ({ box, index }))
    .filter(({ box, index }) => !box.skip && !without[index].skip && Math.abs(box.height - without[index].height) > HEIGHT_TOLERANCE_PX);
  const parents = new Set(differing.map(({ box }) => box.parent));
  const seen = new Map<string, number>();
  const occurrences = withWeb.map((box) => {
    const count = seen.get(key(box)) ?? 0;
    seen.set(key(box), count + 1);
    return count;
  });
  return differing
    .filter(({ index }) => !parents.has(index))
    .map(({ box, index }) => ({
      key: key(box),
      occurrence: occurrences[index],
      minHeight: Math.ceil(Math.max(box.height, without[index].height)),
      label: `${box.selector} "${box.text.slice(0, 20)}" ${box.height}/${without[index].height}`,
    }));
}

async function newContext(browser: Browser, width: number, strategy: Strategy, condition: Condition): Promise<BrowserContext> {
  const context = await browser.newContext({ viewport: { width, height: HEIGHT }, reducedMotion: "reduce", ...(width <= MOBILE_MAX_WIDTH ? { isMobile: true, hasTouch: true } : {}) });
  if (strategy === "optional" || strategy === "block") {
    const display = strategy;
    await context.route("**/*.css", async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace(/font-display:\s*swap/g, `font-display:${display}`);
      await route.fulfill({ response, body });
    });
  }
  if (condition === "blocked") await context.route("**/*.woff2", (route) => route.abort());
  if (condition === "late500" || condition === "late1000" || condition === "late2500") {
    const hold = HOLD_MS[condition];
    await context.route("**/*.woff2", async (route) => {
      await new Promise<void>((resolve) => setTimeout(resolve, hold));
      await route.continue();
    });
  }
  return context;
}

/**
 * The machine can stop in the middle of a long run. With QUALITY_RESUME=1 a case that already has all its rows is not run again, and a case
 * that has only some of them is started over (its partial rows are dropped first).
 */
function alreadyMeasured(template: string, width: number): boolean {
  if (process.env.QUALITY_RESUME !== "1" || !existsSync(OUTPUT)) return false;
  const rows = readFileSync(OUTPUT, "utf8").split("\n").filter(Boolean);
  const matches = (line: string) => {
    const row = JSON.parse(line) as StrategyRow;
    return row.label === LABEL && row.template === template && row.width === width;
  };
  const own = rows.filter(matches);
  if (own.length >= STRATEGIES.length * CONDITIONS.length) return true;
  if (own.length > 0) writeFileSync(OUTPUT, rows.filter((line) => !matches(line)).map((line) => `${line}\n`).join(""));
  return false;
}

async function visit(page: Page): Promise<void> {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.waitForTimeout(SETTLE_MS);
}

test.describe("how each way of handling a late web font behaves", () => {
  test.skip(!ENABLED, "analysis tool: set QUALITY_STRATEGIES=1");
  const cases = (process.env.QUALITY_CASES ?? "").split(",").filter(Boolean);
  for (const entry of cases) {
    const [templateName, widthText] = entry.split("@");
    test(entry, async ({ browser }) => {
      const template = TEMPLATES.find((candidate) => candidate === templateName);
      if (!template) throw new Error(`unknown template "${templateName}" in QUALITY_CASES`);
      const width = Number(widthText);
      test.skip(alreadyMeasured(template, width), "already measured in an earlier run");
      await showTemplate(template, "light");
      const reservations = STRATEGIES.includes("reserve") ? await findReservations(browser, width) : [];
      mkdirSync("quality-report", { recursive: true });
      for (const strategy of STRATEGIES) {
        for (const condition of CONDITIONS) {
          const context = await newContext(browser, width, strategy, condition);
          try {
            const page = await context.newPage();
            await page.addInitScript(installLayoutShiftObserver);
            await page.addInitScript(installPaintObserver);
            await page.addInitScript(installShiftSourceObserver);
            if (strategy === "reserve") await page.addInitScript(reserveHeights, { selector: ELEMENT_SELECTOR, targets: reservations });
            if (condition === "warm") {
              // the first visit fills the browser's cache; only the second one is measured (the observers start over with each page load)
              await visit(page);
            }
            await visit(page);
            const [cls, shiftList, paint, fontsLoaded, sources] = await Promise.all([
              page.evaluate(() => window.__cls ?? 0),
              page.evaluate(() => window.__shifts ?? []),
              page.evaluate(() => window.__paint ?? { fcp: 0, lcp: 0 }),
              page.evaluate(loadedFontCount),
              page.evaluate(() => window.__shiftSources ?? []),
            ]);
            const row: StrategyRow = {
              label: LABEL,
              strategy,
              template,
              width,
              condition,
              cls: Math.round(cls * 10000) / 10000,
              shifts: shiftList.length,
              shiftDetail: sources.join(" | "),
              firstContentfulPaintMs: Math.round(paint.fcp),
              largestContentfulPaintMs: Math.round(paint.lcp),
              fontsLoaded,
              reservedElements: strategy === "reserve" ? reservations.length : 0,
              reservedDetail: strategy === "reserve" ? reservations.map((reservation) => reservation.label).join(" | ") : "",
            };
            appendFileSync(OUTPUT, `${JSON.stringify(row)}\n`);
          } finally {
            await context.close();
          }
        }
      }
    });
  }
});
