import type { Browser, BrowserContext, Page } from "@playwright/test";
import { installLayoutShiftObserver, scrollThrough } from "./page-scripts";
import type { Mode } from "./templates";

/**
 * How the web fonts reach the page:
 *   slow     every font file is held back 500 ms, a slow connection
 *   late     held back 2.5 s, so the page is fully painted in the fallback faces and then swaps (the worst case)
 *   blocked  the files never arrive (an offline or blocking network); the page must stay whole in the fallback faces
 */
export type FontScenario = "slow" | "late" | "blocked";

const FONT_FILES = "**/*.woff2";
const HOLD_MS: Record<Exclude<FontScenario, "blocked">, number> = { slow: 500, late: 2500 };

export interface LoadedPage {
  context: BrowserContext;
  page: Page;
  pageErrors: string[];
}

/** Opens the home page with the fonts held back as the scenario says, and scrolls through it. */
export async function loadWithFonts(
  browser: Browser,
  browserName: string,
  options: { width: number; height: number; mode: Mode; scenario: FontScenario; scroll: boolean },
): Promise<LoadedPage> {
  const { width, height, mode, scenario, scroll } = options;
  const context = await browser.newContext({
    viewport: { width, height },
    colorScheme: mode,
    ...(browserName !== "firefox" && width <= 768 ? { isMobile: true, hasTouch: true } : {}),
  });
  await context.route(FONT_FILES, async (route) => {
    if (scenario === "blocked") {
      await route.abort();
      return;
    }
    await new Promise<void>((resolve) => setTimeout(resolve, HOLD_MS[scenario]));
    await route.continue();
  });
  const page = await context.newPage();
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message.slice(0, 200)));
  await page.addInitScript(installLayoutShiftObserver);
  await page.goto("/", { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  if (scroll) await page.evaluate(scrollThrough);
  return { context, page, pageErrors };
}
