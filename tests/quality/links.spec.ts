import { expect, test } from "@playwright/test";
import { expectNoFindings, type Finding } from "./support/findings";
import { showTemplate } from "./support/site";
import { TEMPLATES } from "./support/templates";

/** Every internal link of the home page answers, every external one is safe to follow, and the crawler files and the 404 page work. */
test.describe("links, crawler files and the not-found page", () => {
  test("internal and external links", async ({ page, baseURL }, testInfo) => {
    await showTemplate(TEMPLATES[0], "light");
    const findings: Finding[] = [];
    const add = (component: string, message: string) => findings.push({ template: TEMPLATES[0], mode: "light", viewport: "default", test: "links", component, message });

    await page.goto("/", { waitUntil: "networkidle" });
    const links = await page.evaluate(() =>
      [...document.querySelectorAll("a[href]")].map((anchor) => ({
        href: (anchor as HTMLAnchorElement).href,
        target: anchor.getAttribute("target"),
        rel: anchor.getAttribute("rel") ?? "",
        text: (anchor.textContent ?? "").trim().slice(0, 30),
      })),
    );

    const origin = new URL(baseURL ?? "http://localhost:3000").origin;
    const internal = new Set<string>();
    for (const link of links) {
      const url = new URL(link.href);
      if (url.protocol === "mailto:" || url.protocol === "tel:") continue;
      if (url.origin === origin) {
        url.hash = "";
        internal.add(url.toString());
      } else {
        if (url.protocol !== "https:") add(`a "${link.text}"`, `external link ${url.origin} is not https`);
        if (link.target === "_blank" && !/noopener/.test(link.rel)) add(`a "${link.text}"`, `external link ${url.origin} opens a new tab without rel="noopener"`);
      }
    }
    for (const url of internal) {
      const response = await page.request.get(url);
      if (response.status() >= 400) add(url, `internal link answers HTTP ${response.status()}`);
    }
    await expectNoFindings(findings, testInfo);
  });

  for (const path of ["/robots.txt", "/sitemap.xml"]) {
    test(path, async ({ request }) => {
      const response = await request.get(path);
      expect(response.status(), `${path} must answer`).toBe(200);
      expect((await response.text()).length, `${path} must not be empty`).toBeGreaterThan(20);
    });
  }

  test("a missing page answers 404 with the not-found page", async ({ page }) => {
    const response = await page.goto("/this-page-does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.locator("h1")).toHaveCount(1);
  });
});
