/**
 * Writes QUALITY-REPORT.md from the machine-readable gate report (quality-report/gate-report.json), so the report a person reads is
 * never typed by hand and cannot say more than the gate measured. Run it with:
 *
 *   node scripts/render-quality-report.mjs [gate-report.json] [QUALITY-REPORT.md]
 *
 * The verdict follows one rule: PRODUCTION READY only when every step the report calls mandatory has PASSED. A mandatory step that
 * FAILED or was NOT TESTED makes the verdict NOT PRODUCTION READY. Steps that are not mandatory (other browsers, real devices, field
 * data) are listed with their own status and never turn a failure into a pass or the other way round.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const input = process.argv[2] ?? "quality-report/gate-report.json";
const output = process.argv[3] ?? "QUALITY-REPORT.md";
if (!existsSync(input)) {
  console.error(`${input} does not exist: run the gate first (npm run quality-gate).`);
  process.exit(2);
}

const report = JSON.parse(readFileSync(input, "utf8"));
const steps = report.steps;
const isMandatory = (step) => step.mandatory !== false;
const mandatory = steps.filter(isMandatory);
const blocking = mandatory.filter((step) => step.status !== "PASSED");
const verdict = blocking.length === 0 ? "PRODUCTION READY" : "NOT PRODUCTION READY";

const cell = (text) => String(text ?? "").replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
const counts = (tests) => (tests ? `${tests.total} | ${tests.passed} | ${tests.failed} | ${tests.skipped}` : "n/a | n/a | n/a | n/a");
const duration = (seconds) => (seconds >= 120 ? `${(seconds / 60).toFixed(1)} min` : `${seconds} s`);

const lines = [];
lines.push("# Quality report", "");
lines.push(`Generated from \`${input}\` on ${report.date}. This file is written by \`scripts/render-quality-report.mjs\`; do not edit it by hand.`, "");
lines.push(`## Verdict: ${verdict}`, "");
if (blocking.length === 0) {
  lines.push("Every mandatory step passed. Scope: Chromium, lab conditions, this build. Other browsers, real devices and field data are listed below with their own status.", "");
} else {
  lines.push("A mandatory step did not pass, so the build is not claimed to be production ready:", "");
  for (const step of blocking) lines.push(`- **${step.name}**: ${step.status}${step.tests ? ` (${step.tests.failed} failed of ${step.tests.total})` : ""}. ${cell(step.detail).slice(0, 240)}`);
  lines.push("");
}
const totals = report.totals;
lines.push(
  `Steps: ${totals.steps} (${totals.passed} passed, ${totals.failed} failed, ${totals.notTested} not tested). Tests counted: ${totals.tests.total} (${totals.tests.passed} passed, ${totals.tests.failed} failed, ${totals.tests.skipped} skipped). Execution time of the steps: ${duration(totals.seconds)}.`,
  "",
);
if (report.execution) lines.push(`How the steps were run: ${report.execution}`, "");

lines.push("## Steps", "", "| Step | Status | Mandatory | Time | Tests | Passed | Failed | Skipped |", "|---|---|---|---|---|---|---|---|");
for (const step of steps) {
  lines.push(`| ${cell(step.name)} | ${step.status} | ${isMandatory(step) ? "yes" : "no"} | ${step.seconds ? duration(step.seconds) : "n/a"} | ${counts(step.tests)} |`);
}
lines.push("");

const withFindings = steps.filter((step) => step.status !== "PASSED");
if (withFindings.length > 0) {
  lines.push("## Details of what did not pass", "");
  for (const step of withFindings) {
    lines.push(`### ${step.name}: ${step.status}`, "");
    if (step.detail) lines.push(step.detail.trim().split("\n").slice(0, 14).map((line) => `    ${line}`).join("\n"), "");
    for (const failure of (step.failures ?? []).slice(0, 25)) {
      lines.push(`- ${cell(failure.title)}${failure.message ? `: ${cell(failure.message).slice(0, 300)}` : ""}${failure.screenshots?.length ? ` (screenshot: ${failure.screenshots.map((file) => `\`${file}\``).join(", ")})` : ""}`);
    }
    if ((step.failures ?? []).length > 25) lines.push(`- and ${step.failures.length - 25} more in the machine-readable report`);
    if (step.report) lines.push("", `Machine-readable: \`${step.report}\``);
    lines.push("");
  }
}

if ((report.superseded ?? []).length > 0) {
  lines.push("## Runs repeated after a fix", "", "A first run failed, the cause was fixed, and the same tests were run again. Both results are kept here; the table above uses the later one.", "");
  for (const item of report.superseded) lines.push(`- ${item}`);
  lines.push("");
}

if ((report.notes ?? []).length > 0) {
  lines.push("## Notes", "");
  for (const note of report.notes) lines.push(`- ${note}`);
  lines.push("");
}

writeFileSync(output, `${lines.join("\n")}\n`);
console.log(`${output}: ${verdict} (${totals.passed} of ${totals.steps} steps passed)`);
