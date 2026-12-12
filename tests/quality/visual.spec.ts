import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { captureFailure, expectNoFindings, type Finding } from "./support/findings";
import { scrollThrough } from "./support/page-scripts";
import { showTemplate } from "./support/site";
import { selectedModes, selectedTemplates } from "./support/templates";

/**
 * Visual regression against a baseline taken from an earlier build (npm run quality-gate -- --update-baselines). Two checks:
 *   layout   where the header, the h1, every section and the footer lie on the whole page, to within a couple of pixels
 *   hero     the first screen as a picture, to within one percent of the pixels
 * Animation is switched off (reduced motion), so what is compared is the settled page.
 */
const BASELINE_DIR = join("tests", "quality", "baselines");
const UPDATE = process.env.QUALITY_UPDATE_BASELINES === "1";
const POSITION_TOLERANCE_PX = 2;
const VIEWPORTS = [
  { name: "390x844", width: 390, height: 844 },
  { name: "1440x900", width: 1440, height: 900 },
] as const;

interface Box {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

async function layoutFingerprint(page: Page): Promise<Box[]> {
  return page.evaluate(() => {
    const boxes: Box[] = [];
    const round = (value: number) => Math.round(value);
    const add = (id: string, element: Element | null) => {
      if (!element) return;
      const rect = element.getBoundingClientRect();
      boxes.push({ id, x: round(rect.left + window.scrollX), y: round(rect.top + window.scrollY), width: round(rect.width), height: round(rect.height) });
    };
    add("header", document.querySelector("header"));
    add("h1", document.querySelector("h1"));
    for (const section of document.querySelectorAll("main section[id]")) add(`section#${section.id}`, section);
    add("footer", document.querySelector("footer"));
    return boxes;
  });
}

test.describe("visual regression against the baseline build", () => {
  mkdirSync(BASELINE_DIR, { recursive: true });
  for (const template of selectedTemplates()) {
    for (const mode of selectedModes()) {
      test(`${template} ${mode}`, async ({ browser }, testInfo) => {
        await showTemplate(template, mode);
        const findings: Finding[] = [];
        for (const viewport of VIEWPORTS) {
          const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, colorScheme: mode, reducedMotion: "reduce" });
          const page = await context.newPage();
          try {
            await page.goto("/", { waitUntil: "networkidle" });
            await page.waitForTimeout(600);
            await page.evaluate(scrollThrough);
            await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
            await page.waitForTimeout(500);

            const file = join(BASELINE_DIR, `${template}-${mode}-${viewport.name}.json`);
            const current = await layoutFingerprint(page);
            const add = (component: string, message: string) => findings.push({ template, mode, viewport: viewport.name, test: "visual-layout", component, message });
            if (UPDATE) {
              writeFileSync(file, `${JSON.stringify(current, null, 2)}\n`);
            } else if (!existsSync(file)) {
              add("baseline", "no baseline for this page; create one with npm run quality-gate -- --update-baselines");
            } else {
              const baseline = JSON.parse(readFileSync(file, "utf8")) as Box[];
              const byId = new Map(current.map((box) => [box.id, box]));
              for (const before of baseline) {
                const now = byId.get(before.id);
                if (!now) {
                  add(before.id, "present in the baseline, missing now");
                  continue;
                }
                for (const key of ["x", "y", "width", "height"] as const) {
                  if (Math.abs(now[key] - before[key]) > POSITION_TOLERANCE_PX) add(before.id, `${key} is ${now[key]}px, the baseline has ${before[key]}px`);
                }
              }
              for (const now of current) if (!baseline.some((before) => before.id === now.id)) add(now.id, "present now, missing in the baseline");
            }

            try {
              await expect(page).toHaveScreenshot(`${template}-${mode}-${viewport.name}-hero.png`, {
                animations: "disabled",
                maxDiffPixelRatio: 0.01,
                // The typing line of the call-to-action band is the one thing that is allowed to differ between two screenshots.
                mask: [page.locator("#cta-heading + div")],
              });
            } catch (error) {
              findings.push({ template, mode, viewport: viewport.name, test: "visual-hero", component: "first screen", message: error instanceof Error ? error.message.split("\n")[0] : "the first screen differs from the baseline" });
            }

            const failed = findings.filter((finding) => finding.viewport === viewport.name && !finding.screenshot);
            if (failed.length > 0) {
              const screenshot = await captureFailure(page, `${template}-${mode}-${viewport.name}-visual`);
              for (const finding of failed) finding.screenshot = screenshot;
            }
          } finally {
            await context.close();
          }
        }
        await expectNoFindings(findings, testInfo);
      });
    }
  }
});
