import { expect, test, type Browser } from "@playwright/test";
import { loadSyntheticItalicExceptions, matchSyntheticItalic } from "../../scripts/lib/font-exceptions.mjs";
import { platformFontsOf } from "./support/platform-fonts";
import { auditFonts, scrollThrough } from "./support/page-scripts";
import { showTemplate } from "./support/site";
import { selectedTemplates } from "./support/templates";

/**
 * Synthetic italic: text in font-style italic in a family that has no italic face, so the browser slants the upright letters itself.
 * The site owner approved exactly three (scripts/font-exceptions.json). For every template this test checks that
 *   1. no other text uses a weight or style that no face provides (a new synthetic italic fails here until the owner approves it),
 *   2. every listed exception still occurs (a stale entry fails, so the list cannot grow quietly out of date),
 *   3. in Chromium, an approved text is drawn with the web font itself (no other font stepped in) and the browser's own synthesis of the
 *      style is on, which is the default behaviour and the reason the letters are slanted.
 */
const REGISTRY = loadSyntheticItalicExceptions();
const SCREENS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
] as const;

interface Finding {
  approved: string[];
  unapproved: string[];
}

async function auditTemplate(browser: Browser, browserName: string, template: string): Promise<Finding> {
  const result: Finding = { approved: [], unapproved: [] };
  for (const screen of SCREENS) {
    const context = await browser.newContext({
      viewport: { width: screen.width, height: screen.height },
      ...(browserName !== "firefox" && screen.width <= 768 ? { isMobile: true, hasTouch: true } : {}),
    });
    try {
      const page = await context.newPage();
      await page.goto("/", { waitUntil: "networkidle" });
      await page.waitForTimeout(400);
      await page.evaluate(scrollThrough);
      for (const used of (await page.evaluate(auditFonts)).uncovered) {
        const exception = matchSyntheticItalic(REGISTRY.exceptions, template, used);
        if (!exception) {
          result.unapproved.push(`${screen.name}: ${used.family} ${used.style} ${used.weight} in ${used.element} ("${used.text}")`);
          continue;
        }
        if (!result.approved.includes(exception.id)) result.approved.push(exception.id);
        if (browserName !== "chromium") continue;
        const element = page.locator(exception.element, { hasText: exception.textStartsWith }).first();
        const base = exception.family.replace(/ Variable$/, "").toLowerCase();
        const fonts = await platformFontsOf(page, element);
        expect(fonts.length, `${exception.id}: the browser reports no font for the text`).toBeGreaterThan(0);
        expect(
          fonts.filter((font) => !font.isCustomFont || !font.familyName.toLowerCase().includes(base)).map((font) => `${font.familyName}${font.isCustomFont ? "" : " (device font)"}`),
          `${exception.id}: another font than ${exception.family} drew part of the text`,
        ).toEqual([]);
        const synthesis = await element.evaluate((node) => getComputedStyle(node).fontSynthesis);
        expect(synthesis, `${exception.id}: font-synthesis is switched off, so the browser would not slant the text`).toContain("style");
      }
    } finally {
      await context.close();
    }
  }
  return result;
}

test.describe("synthetic italic: only the approved ones exist", () => {
  for (const template of selectedTemplates()) {
    test(template, async ({ browser, browserName }) => {
      await showTemplate(template, "light");
      const found = await auditTemplate(browser, browserName, template);
      expect(found.unapproved, "text in a style no face provides, not approved in scripts/font-exceptions.json").toEqual([]);
      const expected = REGISTRY.exceptions.filter((exception) => exception.template === template).map((exception) => exception.id);
      expect(found.approved.sort(), "approved exceptions that no longer occur (remove them) or that were not found").toEqual(expected.sort());
    });
  }
});
