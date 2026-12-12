import { existsSync } from "node:fs";
import { chromium, defineConfig, firefox, webkit, type BrowserType } from "@playwright/test";

/**
 * The browser quality gate (npm run quality-gate). The specs live in tests/quality and run against a production build.
 * They switch the live template in the database, so they run one at a time and put the settings back at the end.
 *
 * A browser whose binary is not installed is left out and named as NOT TESTED in the report, never counted as passed.
 */
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const BASE_URL = process.env.QUALITY_BASE_URL ?? "http://localhost:3000";

const BROWSERS: ReadonlyArray<readonly ["chromium" | "firefox" | "webkit", BrowserType]> = [
  ["chromium", chromium],
  ["firefox", firefox],
  ["webkit", webkit],
];

function installed(type: BrowserType): boolean {
  try {
    return existsSync(type.executablePath());
  } catch {
    return false;
  }
}

export const BROWSERS_NOT_INSTALLED = BROWSERS.filter(([, type]) => !installed(type)).map(([name]) => name);

export default defineConfig({
  testDir: "tests/quality",
  outputDir: "quality-report/artifacts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  // One test covers a whole template (every viewport of one mode), which takes minutes.
  timeout: 20 * 60 * 1000,
  reporter: [["list"], ["json", { outputFile: "quality-report/results.json" }]],
  globalSetup: "./tests/quality/global-setup.ts",
  globalTeardown: "./tests/quality/global-teardown.ts",
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
  },
  projects: BROWSERS.filter(([, type]) => installed(type)).map(([name]) => ({
    name,
    use: { browserName: name },
  })),
});
