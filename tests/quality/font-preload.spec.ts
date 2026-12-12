import { test } from "@playwright/test";
import type { Theme } from "../../src/lib/appearance";
import { THEME_VALUES } from "../../src/lib/appearance";
import { fontFilesFor } from "../../src/lib/fonts/template-fonts";
import { captureFailure, expectNoFindings, recordMetric, type Finding } from "./support/findings";
import { showTemplate } from "./support/site";
import { selectedTemplates } from "./support/templates";

/** A browser reports a preloaded file that the page did not use within a few seconds of the load event; it waits about three. */
const UNUSED_PRELOAD_WAIT_MS = 4500;
const UNUSED_PRELOAD_WARNING = /preloaded using link preload but not used/i;
const VIEWPORTS = [
  { name: "390x844", width: 390, height: 844 },
  { name: "1440x900", width: 1440, height: 900 },
] as const;

/** The name Fontsource gives a file, from the URL the bundler serves it at (the content hash is left out). */
function fileName(url: string): string {
  const last = new URL(url, "http://localhost").pathname.split("/").pop() ?? url;
  return last.replace(/\.[a-z0-9_-]{6,}\.woff2$/i, "").replace(/\.woff2$/i, "");
}

/** Only classic takes its fonts from the theme, so the other templates are shown with the default theme alone. */
function themesFor(template: string): readonly Theme[] {
  return template === "classic" ? THEME_VALUES : ["default"];
}

test.describe("the fonts a template needs are preloaded, once each, and nothing else is", () => {
  for (const template of selectedTemplates()) {
    for (const theme of themesFor(template)) {
      test(`${template} ${theme}`, async ({ browser }, testInfo) => {
        await showTemplate(template, "light", theme);
        const findings: Finding[] = [];
        for (const viewport of VIEWPORTS) {
          const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
          const page = await context.newPage();
          const warnings: string[] = [];
          page.on("console", (message) => {
            if (UNUSED_PRELOAD_WARNING.test(message.text())) warnings.push(message.text());
          });
          const first = findings.length;
          const add = (message: string, component: string) => {
            findings.push({ template, mode: "light", viewport: viewport.name, test: `font-preload-${theme}`, component, message });
          };
          try {
            await page.goto("/", { waitUntil: "load" });
            await page.waitForTimeout(UNUSED_PRELOAD_WAIT_MS);
            const preloaded = await page.evaluate(() =>
              [...document.head.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="font"]')].map((link) => link.getAttribute("href") ?? ""),
            );
            const fetched = await page.evaluate(() =>
              performance
                .getEntriesByType("resource")
                .map((entry) => entry.name)
                .filter((url) => new URL(url).pathname.endsWith(".woff2")),
            );
            const expected = fontFilesFor(template, theme);
            const preloadedNames = preloaded.map(fileName);
            recordMetric({ spec: "font-preload", template, theme, viewport: viewport.name, preloaded: preloaded.length, fetched: new Set(fetched.map(fileName)).size });

            for (const name of expected) {
              if (!preloadedNames.includes(name)) add(`${name}.woff2 is in the table of fonts for this template but the page does not preload it`, "head > link[rel=preload]");
            }
            for (const name of preloadedNames) {
              if (!expected.includes(name as (typeof expected)[number])) add(`${name}.woff2 is preloaded but is not in the table of fonts for this template`, "head > link[rel=preload]");
            }
            for (const name of new Set(fetched.map(fileName))) {
              if (/-latin-ext-|-cyrillic|-greek|-vietnamese/.test(name)) continue;
              if (!preloadedNames.includes(name)) add(`${name}.woff2 is fetched while the page loads but is not preloaded; add it to src/lib/fonts/template-fonts.ts`, "src/lib/fonts/template-fonts.ts");
              const times = fetched.filter((url) => fileName(url) === name).length;
              if (times > 1) add(`${name}.woff2 was requested ${times} times: the preload and the stylesheet do not share one request (check crossorigin)`, "head > link[rel=preload]");
            }
            for (const warning of warnings) add(`the browser reports an unused preload: ${warning}`, "head > link[rel=preload]");
            if (findings.length > first) {
              const screenshot = await captureFailure(page, `${template}-${theme}-${viewport.name}-font-preload`);
              for (const finding of findings.slice(first)) finding.screenshot = screenshot;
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
