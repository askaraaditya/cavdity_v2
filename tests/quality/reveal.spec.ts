import { test, type Browser } from "@playwright/test";
import { captureFailure, expectNoFindings, type Finding } from "./support/findings";
import { jumpToBottom, pendingRevealNodes, scrollBackUp, scrollWithTimers } from "./support/page-scripts";
import { showTemplate } from "./support/site";
import { selectedModes, selectedTemplates } from "./support/templates";

/** Phone and desktop, where the entrance effects differ most. */
const VIEWPORTS = [
  { name: "390x844", width: 390, height: 844 },
  { name: "1440x900", width: 1440, height: 900 },
] as const;
/** The timer-driven scroll let the old code miss nodes about one load in six, so each width is loaded several times. */
const TIMER_RUNS = 3;

async function openPage(browser: Browser, browserName: string, width: number, height: number, mode: "light" | "dark") {
  const context = await browser.newContext({
    viewport: { width, height },
    colorScheme: mode,
    ...(browserName !== "firefox" && width <= 768 ? { isMobile: true, hasTouch: true } : {}),
  });
  const page = await context.newPage();
  await page.goto("/", { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  return { context, page };
}

test.describe("reveal: content that is scrolled past or jumped to is never left hidden", () => {
  for (const template of selectedTemplates()) {
    for (const mode of selectedModes()) {
      test(`${template} ${mode}`, async ({ browser, browserName }, testInfo) => {
        await showTemplate(template, mode);
        const findings: Finding[] = [];
        for (const viewport of VIEWPORTS) {
          const record = async (page: Awaited<ReturnType<typeof openPage>>["page"], step: string) => {
            const pending = await page.evaluate(pendingRevealNodes);
            const first = findings.length;
            for (const node of pending.inView) findings.push({ template, mode, viewport: viewport.name, test: `reveal-${step}`, component: node, message: "content is hidden while it is on screen" });
            for (const node of pending.aboveScreen) findings.push({ template, mode, viewport: viewport.name, test: `reveal-${step}`, component: node, message: "content above the screen was passed over and stayed hidden" });
            if (findings.length > first) {
              const screenshot = await captureFailure(page, `${template}-${mode}-${viewport.name}-reveal-${step}`);
              for (const finding of findings.slice(first)) finding.screenshot = screenshot;
            }
          };

          // The End key or a link to the last section: one jump to the bottom, then back up step by step.
          const jump = await openPage(browser, browserName, viewport.width, viewport.height, mode);
          try {
            await jump.page.evaluate(jumpToBottom);
            await record(jump.page, "after-jump");
            await jump.page.evaluate(scrollBackUp);
            await record(jump.page, "after-scroll-back");
          } finally {
            await jump.context.close();
          }

          // A scroll that catches up by more than a screen in one frame.
          for (let run = 0; run < TIMER_RUNS; run++) {
            const timers = await openPage(browser, browserName, viewport.width, viewport.height, mode);
            try {
              await timers.page.evaluate(scrollWithTimers);
              await record(timers.page, `timer-scroll-${run + 1}`);
            } finally {
              await timers.context.close();
            }
          }
        }
        await expectNoFindings(findings, testInfo);
      });
    }
  }
});
