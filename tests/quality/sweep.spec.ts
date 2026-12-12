import AxeBuilder from "@axe-core/playwright";
import { test, type Browser } from "@playwright/test";
import { loadSyntheticItalicExceptions, matchSyntheticItalic } from "../../scripts/lib/font-exceptions.mjs";
import { captureFailure, expectNoFindings, recordMetric, type Finding } from "./support/findings";
import {
  auditFonts,
  brokenImages,
  findHorizontalOverflow,
  installLayoutShiftObserver,
  pendingRevealNodes,
  scrollThrough,
} from "./support/page-scripts";
import { showTemplate } from "./support/site";
import { AXE_VIEWPORTS, selectedModes, selectedTemplates, VIEWPORTS, type Mode, type Viewport } from "./support/templates";

/** The layout shift the browser calls "good": the gate fails above it. (The aim, on a quiet lab run, is 0.01 or less.) */
const CLS_LIMIT = 0.1;

/** The synthetic italics the site owner has approved (scripts/font-exceptions.json). Any other text in a style no face provides fails. */
const APPROVED_SYNTHETIC_ITALICS = loadSyntheticItalicExceptions().exceptions;

interface PageContext {
  browser: Browser;
  browserName: string;
  template: string;
  mode: Mode;
  viewport: Viewport;
  findings: Finding[];
}

/** One page load of one template in one mode at one width, checked for everything that can be seen from a single load. */
async function sweepViewport({ browser, browserName, template, mode, viewport, findings }: PageContext): Promise<void> {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    colorScheme: mode,
    ...(browserName !== "firefox" && viewport.width <= 768 ? { isMobile: true, hasTouch: true } : {}),
  });
  const page = await context.newPage();
  const first = findings.length;
  const add = (test: string, component: string, message: string) => {
    findings.push({ template, mode, viewport: viewport.name, test, component, message });
  };

  const consoleErrors: string[] = [];
  const failedRequests: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text().slice(0, 200));
  });
  page.on("pageerror", (error) => consoleErrors.push(`uncaught: ${error.message.slice(0, 200)}`));
  page.on("requestfailed", (request) => failedRequests.push(`${request.url().slice(0, 120)} (${request.failure()?.errorText ?? "failed"})`));
  page.on("response", (response) => {
    if (response.status() >= 400) failedRequests.push(`${response.url().slice(0, 120)} (HTTP ${response.status()})`);
  });

  try {
    await page.addInitScript(installLayoutShiftObserver);
    await page.goto("/", { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    await page.evaluate(scrollThrough);

    const cls = await page.evaluate(() => window.__cls ?? 0);
    const shifts = await page.evaluate(() => window.__shifts ?? []);
    recordMetric({ spec: "sweep", browser: browserName, template, mode, viewport: viewport.name, cls: Number(cls.toFixed(4)) });
    if (cls > CLS_LIMIT) {
      const worst = [...shifts].sort((a, b) => b.value - a.value)[0];
      add("cls", worst?.sources.join(" | ") ?? "page", `layout shift ${cls.toFixed(4)} is above ${CLS_LIMIT}; largest single shift ${worst?.value.toFixed(4) ?? "?"} at ${Math.round(worst?.time ?? 0)} ms`);
    }

    const fonts = await page.evaluate(auditFonts);
    for (const face of fonts.failed) add("fonts", face, "font file failed to load");
    for (const used of fonts.uncovered) {
      const approved = matchSyntheticItalic(APPROVED_SYNTHETIC_ITALICS, template, used);
      if (approved) {
        recordMetric({ spec: "sweep", kind: "approved-synthetic-italic", exception: approved.id, template, mode, viewport: viewport.name });
        continue;
      }
      const label = `${used.family} ${used.style} ${used.weight} in ${used.element} ("${used.text}")`;
      add("fonts", label, `text uses a ${used.style === "italic" ? "synthetic italic" : "weight or style"} that no declared face provides (the browser fakes or replaces it); an italic can be approved only by the site owner, in scripts/font-exceptions.json`);
    }
    for (const used of fonts.notLoaded) add("fonts", used, "face is declared but was not loaded after the page settled");

    const overflow = await page.evaluate(findHorizontalOverflow);
    if (overflow.scrollWidth > overflow.clientWidth + 1) {
      add("overflow", overflow.offenders.join(" | ") || "page", `horizontal overflow: content ${overflow.scrollWidth}px wide in a ${overflow.clientWidth}px screen`);
    }

    for (const source of await page.evaluate(brokenImages)) add("assets", source, "image finished loading without a picture");
    const pending = await page.evaluate(pendingRevealNodes);
    for (const node of pending.inView) add("reveal", node, "content is still hidden while it is on screen after scrolling through the page");

    const h1Count = await page.locator("h1").count();
    if (h1Count !== 1) add("seo", "h1", `the page has ${h1Count} h1 headings, expected exactly one`);

    for (const error of consoleErrors) add("console", "page", `console error: ${error}`);
    for (const request of failedRequests) add("network", "page", `request failed: ${request}`);

    if (AXE_VIEWPORTS.has(viewport.name)) {
      const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      for (const violation of axe.violations) {
        add("a11y", violation.nodes[0]?.target.join(" ") ?? violation.id, `axe ${violation.id} (${violation.impact ?? "unrated"}): ${violation.help}; ${violation.nodes.length} element(s)`);
      }
    }

    if (findings.length > first) {
      const screenshot = await captureFailure(page, `${template}-${mode}-${viewport.name}`);
      for (const finding of findings.slice(first)) finding.screenshot = screenshot;
    }
  } finally {
    await context.close();
  }
}

test.describe("template sweep: layout shift, fonts, overflow, assets, reveal, console, network and accessibility", () => {
  for (const template of selectedTemplates()) {
    for (const mode of selectedModes()) {
      test(`${template} ${mode}`, async ({ browser, browserName }, testInfo) => {
        await showTemplate(template, mode);
        const findings: Finding[] = [];
        for (const viewport of VIEWPORTS) {
          await sweepViewport({ browser, browserName, template, mode, viewport, findings });
        }
        await expectNoFindings(findings, testInfo);
      });
    }
  }
});
