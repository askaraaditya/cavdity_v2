import { test } from "@playwright/test";
import { captureFailure, expectNoFindings, recordMetric, type Finding } from "./support/findings";
import { loadWithFonts, type FontScenario } from "./support/fonts";
import { findHorizontalOverflow } from "./support/page-scripts";
import { showTemplate } from "./support/site";
import { selectedModes, selectedTemplates } from "./support/templates";

const CLS_LIMIT = 0.1;
const SCENARIOS: readonly FontScenario[] = ["slow", "late", "blocked"];
/** Phone, tablet and laptop: the three layouts every template has. */
const VIEWPORTS = [
  { name: "390x844", width: 390, height: 844 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "1440x900", width: 1440, height: 900 },
] as const;

test.describe("web fonts held back, late or blocked: the page must not jump and must stay whole", () => {
  for (const template of selectedTemplates()) {
    for (const mode of selectedModes()) {
      test(`${template} ${mode}`, async ({ browser, browserName }, testInfo) => {
        await showTemplate(template, mode);
        const findings: Finding[] = [];
        for (const viewport of VIEWPORTS) {
          for (const scenario of SCENARIOS) {
            const { context, page, pageErrors } = await loadWithFonts(browser, browserName, { ...viewport, mode, scenario, scroll: true });
            const first = findings.length;
            const add = (message: string, component = "page") => {
              findings.push({ template, mode, viewport: viewport.name, test: `fonts-${scenario}`, component, message });
            };
            try {
              const cls = await page.evaluate(() => window.__cls ?? 0);
              const shifts = await page.evaluate(() => window.__shifts ?? []);
              recordMetric({ spec: `fonts-${scenario}`, browser: browserName, template, mode, viewport: viewport.name, cls: Number(cls.toFixed(4)) });
              if (cls > CLS_LIMIT) {
                const worst = [...shifts].sort((a, b) => b.value - a.value)[0];
                add(`layout shift ${cls.toFixed(4)} is above ${CLS_LIMIT} (fonts ${scenario}); largest single shift ${worst?.value.toFixed(4) ?? "?"}`, worst?.sources.join(" | ") ?? "page");
              }
              const overflow = await page.evaluate(findHorizontalOverflow);
              if (overflow.scrollWidth > overflow.clientWidth + 1) add(`horizontal overflow: content ${overflow.scrollWidth}px in a ${overflow.clientWidth}px screen`, overflow.offenders.join(" | "));
              for (const error of pageErrors) add(`uncaught error: ${error}`);
              if (scenario === "blocked") {
                const hidden = await page.evaluate(() => {
                  const heading = document.querySelector("h1");
                  if (!heading) return true;
                  const box = heading.getBoundingClientRect();
                  return box.width === 0 || box.height === 0 || getComputedStyle(heading).visibility === "hidden";
                });
                if (hidden) add("the main heading is not visible while the fonts cannot load", "h1");
              }
              if (findings.length > first) {
                const screenshot = await captureFailure(page, `${template}-${mode}-${viewport.name}-fonts-${scenario}`);
                for (const finding of findings.slice(first)) finding.screenshot = screenshot;
              }
            } finally {
              await context.close();
            }
          }
        }
        await expectNoFindings(findings, testInfo);
      });
    }
  }
});
