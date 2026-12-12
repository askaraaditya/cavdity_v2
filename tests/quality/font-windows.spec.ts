import { test } from "@playwright/test";
import { captureFailure, expectNoFindings, recordMetric, type Finding } from "./support/findings";
import { loadWithFonts } from "./support/fonts";
import { showTemplate } from "./support/site";
import { SCAN_WIDTHS, selectedTemplates } from "./support/templates";

const CLS_LIMIT = 0.1;
const HEIGHT = 900;
const PARALLEL_PAGES = 4;

/**
 * A line of text wraps differently in the fallback face and in the web font only for some widths: a narrow window around
 * the width where a word just fits. A handful of fixed viewports can miss every such window, so this scans many widths
 * with the fonts arriving late, for every template (the colour mode does not change fonts, so light only).
 */
test.describe("font swap scan across widths", () => {
  for (const template of selectedTemplates()) {
    test(template, async ({ browser, browserName }, testInfo) => {
      await showTemplate(template, "light");
      const findings: Finding[] = [];
      for (let start = 0; start < SCAN_WIDTHS.length; start += PARALLEL_PAGES) {
        const batch = SCAN_WIDTHS.slice(start, start + PARALLEL_PAGES);
        const results = await Promise.all(
          batch.map(async (width) => {
            const { context, page } = await loadWithFonts(browser, browserName, { width, height: HEIGHT, mode: "light", scenario: "late", scroll: false });
            try {
              const cls = await page.evaluate(() => window.__cls ?? 0);
              const shifts = await page.evaluate(() => window.__shifts ?? []);
              const worst = [...shifts].sort((a, b) => b.value - a.value)[0];
              const screenshot = cls > CLS_LIMIT ? await captureFailure(page, `${template}-light-${width}-font-swap`) : undefined;
              return { width, cls, worst, screenshot };
            } finally {
              await context.close();
            }
          }),
        );
        for (const { width, cls, worst, screenshot } of results) {
          recordMetric({ spec: "font-swap-scan", browser: browserName, template, mode: "light", viewport: `${width}x${HEIGHT}`, cls: Number(cls.toFixed(4)) });
          if (cls > CLS_LIMIT) {
            findings.push({
              template,
              mode: "light",
              viewport: `${width}x${HEIGHT}`,
              test: "font-swap-scan",
              component: worst?.sources.join(" | ") ?? "page",
              message: `layout shift ${cls.toFixed(4)} is above ${CLS_LIMIT} when the web fonts arrive late; largest single shift ${worst?.value.toFixed(4) ?? "?"}`,
              screenshot,
            });
          }
        }
      }
      await expectNoFindings(findings, testInfo);
    });
  }
});
