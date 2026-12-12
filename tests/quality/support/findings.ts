import { appendFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, type TestInfo } from "@playwright/test";

/** One thing the gate found wrong. Every finding says where, so a failure can be opened and fixed without a search. */
export interface Finding {
  template: string;
  mode: string;
  viewport: string;
  test: string;
  /** The element or component the problem is in, as a short selector or a name. */
  component: string;
  message: string;
  screenshot?: string;
}

const SCREENSHOT_DIR = join("quality-report", "screenshots");

export function describeFinding(finding: Finding): string {
  const where = `template=${finding.template} mode=${finding.mode} viewport=${finding.viewport} test=${finding.test}`;
  const extra = [`component=${finding.component}`, finding.screenshot ? `screenshot=${finding.screenshot}` : ""].filter(Boolean).join(" ");
  return `${where} ${extra}\n    ${finding.message}`;
}

/** Saves the page as it stands, so the finding can point at it. */
export async function captureFailure(page: Page, name: string): Promise<string> {
  mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const path = join(SCREENSHOT_DIR, `${name}.png`);
  await page.screenshot({ path, fullPage: false }).catch(() => undefined);
  return path;
}

/** Fails the test with every finding listed, and keeps the list as an attachment of the report. */
export async function expectNoFindings(findings: readonly Finding[], testInfo: TestInfo): Promise<void> {
  if (findings.length > 0) {
    await testInfo.attach("findings.json", { body: JSON.stringify(findings, null, 2), contentType: "application/json" });
  }
  expect(findings.map(describeFinding), `${findings.length} problem(s) found`).toEqual([]);
}

const METRICS_PATH = join("quality-report", "metrics.jsonl");

/** Appends one measurement (a CLS value, say) to the file the report is built from. */
export function recordMetric(row: Record<string, string | number>): void {
  mkdirSync("quality-report", { recursive: true });
  appendFileSync(METRICS_PATH, `${JSON.stringify(row)}\n`);
}
