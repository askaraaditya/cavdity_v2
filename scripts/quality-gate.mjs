/**
 * One command for the whole quality gate: npm run quality-gate
 *
 *   static     tsc, eslint, the design, contrast, svg, asset, font and font-registry checks, unit tests, npm audit (production)
 *   build      next build
 *   browser    Playwright against the production build: layout shift, fonts (held, late, blocked, and a scan of widths),
 *              the typing line, reveal, overflow, assets, console and network errors, accessibility, links, visual regression
 *   suites     the regression suite of the 19 templates, the stress and copy suite, the admin flow (Python with Playwright, against the
 *              database named by DATABASE_URL; each creates the records it needs and removes them again)
 *   archive    ZIP integrity, when --zip <file> is given
 *
 * Every step is reported as PASSED, FAILED or NOT TESTED (with the reason). A failing browser step prints the problems
 * Playwright found, each naming the template, mode, viewport, test, component and screenshot. The full list of a failing browser step is
 * written to quality-report/failures/<step>.txt, because the console shows only the last lines. A step that could not run
 * is never counted as passed, and the exit code is not 0 while anything has failed.
 *
 * Every step records its status, its time, the number of tests (total, passed, failed, skipped) and the details of what failed, with the
 * screenshot of each failure where there is one. The same is written for machines to quality-report/gate-report.json.
 *
 * Options
 *   --quick               one template of the layouts (classic, arcade, cobalt, glacier, voltage) instead of all 19
 *   --skip-build          use the build that exists
 *   --base-url <url>      test a server that is already running (default: start `next start` on port 3100)
 *   --only <steps>        comma separated step names: static, build, browser or one browser spec (sweep, fonts-delayed, ...), suites or regression,
 *                         stress, admin-flow
 *   --templates <list>    comma separated templates
 *   --update-baselines    write the visual baselines from the server under test and stop
 *   --zip <file>          check the archive
 *   --restore             put the site settings back after an interrupted run, then stop
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const option = (name) => {
  const index = argv.indexOf(name);
  return index === -1 ? undefined : argv[index + 1];
};

const REPORT_DIR = "quality-report";
const SNAPSHOT = join(REPORT_DIR, "site-snapshot.json");
const PORT = 3100;
const QUICK_TEMPLATES = ["classic", "arcade", "cobalt", "glacier", "voltage"];
const out = (text) => process.stdout.write(`${text}\n`);

const results = [];

function run(command, args, env = {}) {
  const started = Date.now();
  const child = spawnSync(command, args, { encoding: "utf8", env: { ...process.env, ...env }, maxBuffer: 256 * 1024 * 1024 });
  return { status: child.status ?? 1, output: `${child.stdout ?? ""}${child.stderr ?? ""}`, seconds: Math.round((Date.now() - started) / 1000) };
}

/** `extra` may carry tests ({ total, passed, failed, skipped }), failures (a list of { title, message, screenshots }) and a report file. */
function record(name, status, detail = "", seconds = 0, extra = {}) {
  results.push({ name, status, detail, seconds, ...extra });
  const counts = extra.tests ? ` [${extra.tests.passed} passed, ${extra.tests.failed} failed, ${extra.tests.skipped} skipped of ${extra.tests.total}]` : "";
  out(`${status.padEnd(10)} ${name}${seconds ? ` (${seconds}s)` : ""}${counts}${detail ? `\n           ${detail.split("\n").slice(0, 12).join("\n           ")}` : ""}`);
}

/** What Playwright's JSON reporter wrote: the tests that ran, how they ended, and for each failure its message and screenshots. */
function readPlaywrightReport(file) {
  if (!existsSync(file)) return undefined;
  const report = JSON.parse(readFileSync(file, "utf8"));
  const tests = { total: 0, passed: 0, failed: 0, skipped: 0 };
  const failures = [];
  const plain = (text) => text.replace(/\u001b\[[0-9;]*m/g, "");
  const walk = (suite) => {
    for (const child of suite.suites ?? []) walk(child);
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) {
        tests.total += 1;
        if (test.status === "expected" || test.status === "flaky") tests.passed += 1;
        else if (test.status === "skipped") tests.skipped += 1;
        else {
          tests.failed += 1;
          const last = test.results?.[test.results.length - 1];
          const screenshots = (last?.attachments ?? []).filter((item) => item.path && /\.(png|jpe?g)$/.test(item.path)).map((item) => item.path);
          failures.push({ title: spec.title, message: plain(last?.error?.message ?? "").slice(0, 1500), screenshots });
        }
      }
    }
  };
  for (const suite of report.suites ?? []) walk(suite);
  return { tests, failures };
}

function step(name, command, args, env) {
  const result = run(command, args, env);
  record(name, result.status === 0 ? "PASSED" : "FAILED", result.status === 0 ? result.output.trim().split("\n").pop() ?? "" : result.output.trim().split("\n").slice(-40).join("\n"), result.seconds);
  return result.status === 0;
}

async function waitFor(url, seconds) {
  const deadline = Date.now() + seconds * 1000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.status < 500) return true;
    } catch {
      /* not up yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  return false;
}

if (flag("--restore")) {
  if (!existsSync(SNAPSHOT)) {
    out("Nothing to restore: no snapshot of the site settings was left behind.");
    process.exit(0);
  }
  const teardown = run("npx", ["tsx", "tests/quality/restore.ts"]);
  out(teardown.status === 0 ? "Site settings restored." : teardown.output);
  process.exit(teardown.status);
}

mkdirSync(REPORT_DIR, { recursive: true });
rmSync(join(REPORT_DIR, "metrics.jsonl"), { force: true });

const only = option("--only")?.split(",");
const wanted = (name) => !only || only.includes(name);
const templates = option("--templates") ?? (flag("--quick") ? QUICK_TEMPLATES.join(",") : undefined);
const env = templates ? { QUALITY_TEMPLATES: templates } : {};

/* ---------- static ---------- */
if (wanted("static") && !flag("--update-baselines")) {
  step("typecheck (tsc --noEmit)", "npx", ["tsc", "--noEmit"]);
  step("lint (eslint)", "npx", ["eslint"]);
  for (const check of ["check:design", "check:contrast", "check:svg", "check:assets", "check:fonts", "check:font-registry", "check:font-display"]) {
    step(check, "npm", ["run", "-s", check]);
  }
  const unit = run("npm", ["run", "-s", "test:unit"]);
  const unitCount = (label) => Number(unit.output.match(new RegExp(`^# ${label} (\\d+)`, "m"))?.[1] ?? 0);
  record(
    "unit tests (node --test)",
    unit.status === 0 ? "PASSED" : "FAILED",
    unit.status === 0 ? "" : unit.output.trim().split("\n").slice(-40).join("\n"),
    unit.seconds,
    { tests: { total: unitCount("tests"), passed: unitCount("pass"), failed: unitCount("fail"), skipped: unitCount("skipped") } },
  );
  const audit = run("npm", ["audit", "--omit=dev"]);
  if (audit.status === 0) record("npm audit --omit=dev", "PASSED", audit.output.trim().split("\n").pop() ?? "", audit.seconds);
  else if (/ENOTFOUND|EAI_AGAIN|ECONNREFUSED|network|audit endpoint/i.test(audit.output)) record("npm audit --omit=dev", "NOT TESTED", "the registry could not be reached");
  else record("npm audit --omit=dev", "FAILED", audit.output.trim().split("\n").slice(-20).join("\n"), audit.seconds);
}

/* ---------- build ---------- */
if (wanted("build") && !flag("--skip-build") && !flag("--update-baselines") && !option("--base-url")) {
  step("build (next build)", "npm", ["run", "-s", "build"]);
}

/* ---------- browser ---------- */
const BROWSER_SPECS = [
  ["sweep", "sweep.spec.ts"],
  ["fonts-delayed", "fonts-delayed.spec.ts"],
  ["font-windows", "font-windows.spec.ts"],
  ["font-parity", "font-parity.spec.ts"],
  ["font-exceptions", "font-exceptions.spec.ts"],
  ["font-preload", "font-preload.spec.ts"],
  ["cta-typing", "cta-typing.spec.ts"],
  ["reveal", "reveal.spec.ts"],
  ["links", "links.spec.ts"],
  ["visual", "visual.spec.ts"],
];

const browserSteps = flag("--update-baselines")
  ? BROWSER_SPECS.filter(([name]) => name === "visual")
  : BROWSER_SPECS.filter(([name]) => !only || only.includes(name) || only.includes("browser"));
if (browserSteps.length > 0) {
  let baseUrl = option("--base-url");
  let server;
  if (!baseUrl) {
    baseUrl = `http://localhost:${PORT}`;
    if (!(await waitFor(baseUrl, 2))) {
      server = spawn("npx", ["next", "start", "--port", String(PORT)], { stdio: "ignore", detached: false });
      if (!(await waitFor(baseUrl, 90))) record("production server", "FAILED", `next start did not answer on ${baseUrl}`);
    }
  }
  const reachable = await waitFor(baseUrl, 5);
  const browserEnv = { ...env, QUALITY_BASE_URL: baseUrl, ...(flag("--update-baselines") ? { QUALITY_UPDATE_BASELINES: "1" } : {}) };

  if (!reachable) {
    for (const [name] of browserSteps) record(`browser: ${name}`, "NOT TESTED", `no server answers on ${baseUrl}`);
  } else {
    // Which engines can start here: a binary that is not installed is reported, never counted as passed.
    const playwright = await import("@playwright/test");
    for (const engine of ["chromium", "firefox", "webkit"]) {
      let installed = false;
      try {
        installed = existsSync(playwright[engine].executablePath());
      } catch {
        installed = false;
      }
      if (!installed) record(`browser engine: ${engine}`, "NOT TESTED", "the browser binary is not installed in this environment");
    }

    const stepDir = join(REPORT_DIR, "steps");
    mkdirSync(stepDir, { recursive: true });
    for (const [name, file] of browserSteps) {
      const reportFile = join(stepDir, `${name}.json`);
      rmSync(reportFile, { force: true });
      const args = ["playwright", "test", join("tests", "quality", file), "--reporter=json,line"];
      if (flag("--update-baselines")) args.push("--update-snapshots");
      const result = run("npx", args, { ...browserEnv, PLAYWRIGHT_JSON_OUTPUT_NAME: reportFile });
      const lines = result.output.split("\n");
      const problems = lines.filter((line) => /template=|Error:|expect\(|failed|passed/.test(line)).slice(-60);
      if (result.status !== 0) {
        // The console summary is cut to a screenful; the whole list of findings (template, mode, viewport, test, component, shift) is kept here.
        const failureDir = join(REPORT_DIR, "failures");
        mkdirSync(failureDir, { recursive: true });
        writeFileSync(join(failureDir, `${name}.txt`), `${lines.filter((line) => /template=|Error:|failed|passed/.test(line)).join("\n")}\n`);
      }
      const measured = readPlaywrightReport(reportFile);
      const ranNothing = measured !== undefined && measured.tests.total - measured.tests.skipped === 0;
      const status = result.status !== 0 ? "FAILED" : ranNothing ? "NOT TESTED" : "PASSED";
      const detail = status === "FAILED" ? problems.join("\n") : ranNothing ? "every test was skipped" : lines.filter((line) => /passed/.test(line)).pop()?.trim() ?? "";
      record(`browser: ${name}`, status, detail, result.seconds, { tests: measured?.tests, failures: measured?.failures, report: reportFile });
    }
  }
  server?.kill();
}

/* ---------- suites (Python with Playwright) ---------- */
const MEDIA_ACCOUNT_CONFIGURED = ["CLOUDINARY_URL", "CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"].some((name) => Boolean(process.env[name]));
const SUITES = [
  {
    name: "regression",
    args: ["tests/regression/suite.py", "all"],
    counts: /^[a-z]+: (\d+) passed, (\d+) failed \(/gm,
    what: "the regression suite of the 19 templates",
  },
  {
    name: "stress",
    args: ["tests/regression/suite.py", "all", "--stress-only"],
    counts: /^[a-z]+ stress\/copy: (\d+) passed, (\d+) failed/gm,
    what: "the stress and copy suite (the longest texts at four widths, edited copy)",
  },
  {
    name: "empty-projects",
    args: ["tests/regression/empty-projects.py", "all"],
    counts: /^empty-projects: (\d+) passed, (\d+) failed$/gm,
    what: "the first-run state of the public site with no published project, 19 templates at two widths (empty message, one h1, no overflow, axe)",
  },
  ...["admin-sections", "manager-actions", "manager-mobile"].map((script) => ({
    name: `admin-flow: ${script}`,
    args: [join("tests", "admin-flow", `${script}.py`)],
    counts: /^(\d+) passed, (\d+) failed$/gm,
    needsSeedAdmin: true,
    what: "the admin flow through the real admin forms, with its own records removed at the end",
  })),
  // These create a temporary admin account of their own and delete it at the end, so they need no admin credentials in the environment.
  ...["account-security", "sidebar-reach", "reset-password-cli", "upload-guard"].map((script) => ({
    name: `admin-flow: ${script}`,
    args: [join("tests", "admin-flow", `${script}.py`)],
    counts: /^(\d+) passed, (\d+) failed$/gm,
    needsSeedAdmin: false,
    // The upload guard sends real files to the upload route; it refuses to run where a media account is configured, so there it is NOT TESTED.
    blockedWhen: script === "upload-guard" && MEDIA_ACCOUNT_CONFIGURED ? "a Cloudinary account is configured here, and this test would upload a real file to it" : undefined,
    what: "the admin account security flow with a temporary account of its own, removed at the end",
  })),
];
const suitesWanted = SUITES.filter((suite) => wanted("suites") || wanted(suite.name.split(":")[0]));
if (suitesWanted.length > 0 && !flag("--update-baselines")) {
  const baseUrl = option("--base-url") ?? `http://localhost:${PORT}`;
  const missing = [];
  if (spawnSync("python3", ["-I", "-c", "import playwright.sync_api"], { stdio: "ignore" }).status !== 0) missing.push("python3 with the Playwright package is not installed");
  if (spawnSync("psql", ["--version"], { stdio: "ignore" }).status !== 0) missing.push("psql is not installed");
  if (!process.env.DATABASE_URL) missing.push("DATABASE_URL is not set");
  if (!(await waitFor(baseUrl, 5))) missing.push(`no server answers on ${baseUrl}`);
  for (const suite of suitesWanted) {
    const needsAdmin = suite.needsSeedAdmin === true && !(process.env.ADMIN_SEED_EMAIL && process.env.ADMIN_SEED_PASSWORD);
    const reasons = [...missing, ...(needsAdmin ? ["ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD are not set"] : []), ...(suite.blockedWhen ? [suite.blockedWhen] : [])];
    if (reasons.length > 0) {
      record(`suite: ${suite.name}`, "NOT TESTED", reasons.join("; "));
      continue;
    }
    const result = run("python3", ["-I", ...suite.args], { QUALITY_BASE_URL: baseUrl });
    let passed = 0;
    let failed = 0;
    for (const match of result.output.matchAll(suite.counts)) {
      passed += Number(match[1]);
      failed += Number(match[2]);
    }
    const findings = result.output.split("\n").filter((line) => /^\s*FAIL\b/.test(line));
    // A run that printed no result line did not finish: it is a failure with the output as its detail, never a pass.
    const finished = passed + failed > 0;
    const status = result.status === 0 && failed === 0 && finished ? "PASSED" : "FAILED";
    if (status === "FAILED") {
      const failureDir = join(REPORT_DIR, "failures");
      mkdirSync(failureDir, { recursive: true });
      writeFileSync(join(failureDir, `suite-${suite.name.replace(/\W+/g, "-")}.txt`), `${findings.join("\n") || result.output.split("\n").slice(-60).join("\n")}\n`);
    }
    const detail = status === "PASSED" ? suite.what : (findings.slice(0, 30).join("\n") || result.output.trim().split("\n").slice(-30).join("\n"));
    record(`suite: ${suite.name}`, status, detail, result.seconds, { tests: { total: passed + failed, passed, failed, skipped: 0 }, failures: findings.map((line) => ({ title: line.trim(), message: "", screenshots: [] })) });
  }
}

/* ---------- archive ---------- */
const zip = option("--zip");
if (zip) {
  const result = run("node", ["scripts/check-archive.mjs", zip]);
  record(`archive: ${zip}`, result.status === 0 ? "PASSED" : "FAILED", result.output.trim().split("\n").slice(-12).join("\n"), result.seconds);
}

/* ---------- report ---------- */
const summary = { date: new Date().toISOString(), templates: templates ?? "all", results };
writeFileSync(join(REPORT_DIR, "summary.json"), JSON.stringify(summary, null, 2));

/* The machine-readable report: every step with its status, time, test counts and failures, and the totals. A step that did not run is
 * NOT TESTED and is counted apart from the passes. The release is PRODUCTION READY only when nothing here has failed or was not tested. */
const sum = (key) => results.reduce((total, result) => total + (result.tests?.[key] ?? 0), 0);
const gateReport = {
  schema: 1,
  date: summary.date,
  templates: summary.templates,
  totals: {
    steps: results.length,
    passed: results.filter((result) => result.status === "PASSED").length,
    failed: results.filter((result) => result.status === "FAILED").length,
    notTested: results.filter((result) => result.status === "NOT TESTED").length,
    tests: { total: sum("total"), passed: sum("passed"), failed: sum("failed"), skipped: sum("skipped") },
    seconds: results.reduce((total, result) => total + result.seconds, 0),
  },
  steps: results.map((result) => ({
    name: result.name,
    status: result.status,
    seconds: result.seconds,
    tests: result.tests ?? null,
    detail: result.detail,
    failures: result.failures ?? [],
    report: result.report ?? null,
  })),
};
writeFileSync(join(REPORT_DIR, "gate-report.json"), `${JSON.stringify(gateReport, null, 2)}\n`);

if (existsSync(join(REPORT_DIR, "metrics.jsonl"))) {
  const rows = readFileSync(join(REPORT_DIR, "metrics.jsonl"), "utf8").trim().split("\n").filter(Boolean).map((line) => JSON.parse(line));
  const worst = new Map();
  // Rows of other kinds (the preload counts, for one) have no layout shift value and are reported separately below.
  for (const row of rows.filter((entry) => typeof entry.cls === "number")) {
    const key = `${row.spec} ${row.template}`;
    if (!worst.has(key) || row.cls > worst.get(key).cls) worst.set(key, row);
  }
  const table = [...worst.values()].map((row) => `| ${row.spec} | ${row.template} | ${row.cls.toFixed(4)} | ${row.mode}, ${row.viewport} |`);
  writeFileSync(join(REPORT_DIR, "cls-worst.md"), `| test | template | worst CLS | where |\n|---|---|---|---|\n${table.join("\n")}\n`);
  const preload = rows.filter((entry) => entry.spec === "font-preload").map((row) => `| ${row.template} | ${row.theme} | ${row.viewport} | ${row.preloaded} | ${row.fetched} |`);
  if (preload.length > 0) {
    writeFileSync(join(REPORT_DIR, "font-preload.md"), `| template | theme | viewport | font files preloaded | font files fetched |\n|---|---|---|---|---|\n${preload.join("\n")}\n`);
  }
}

const failed = results.filter((result) => result.status === "FAILED");
const notTested = results.filter((result) => result.status === "NOT TESTED");
out(`\n${results.filter((r) => r.status === "PASSED").length} passed, ${failed.length} failed, ${notTested.length} not tested.`);
if (notTested.length > 0) out(`Not tested: ${notTested.map((result) => result.name).join("; ")}. These are not counted as passed.`);
if (readdirSync(REPORT_DIR).length > 0) out(`Report: ${REPORT_DIR}/gate-report.json and summary.json (screenshots and traces are next to them).`);
process.exit(failed.length > 0 ? 1 : 0);
