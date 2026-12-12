/**
 * Consistency gate for the template design systems. Run it with: npm run check:design
 *
 * It fails when
 *  - src/lib/generated/template-tokens.json no longer matches the stylesheets,
 *  - the 45 reference slots are not pages 1 to 45 once each, or a slot and a
 *    template disagree about which PDF page the template was built from,
 *  - a template has no source record, no core colours or no fonts, or
 *  - a template that declares motion tokens goes outside the ranges of the brief
 *    (200 to 700 ms, stagger 50 to 120 ms, hover 150 to 300 ms), or declares only some of them.
 *
 * It reads files only; nothing here touches the network or the database.
 */
import { execFileSync } from "node:child_process";
import { TEMPLATE_VALUES } from "@/lib/appearance";
import { REFERENCE_SLOTS, TEMPLATE_SOURCE, templateStatus } from "@/lib/template-registry";
import { MOTION_RANGES, getDesignSystem } from "@/lib/template-design";

let pass = 0;
const failures: string[] = [];

function check(ok: boolean, name: string): void {
  if (ok) pass += 1;
  else failures.push(name);
}

/* 1. The extracted tokens are the stylesheets' tokens. */
try {
  execFileSync("node", ["scripts/extract-template-tokens.mjs", "--check"], { stdio: "pipe" });
  check(true, "tokens up to date");
} catch {
  check(false, "template-tokens.json is out of date (run npm run tokens)");
}

/* 2. The 45 slots. */
const pages = REFERENCE_SLOTS.map((slot) => slot.page);
check(REFERENCE_SLOTS.length === 45, `45 reference slots (found ${REFERENCE_SLOTS.length})`);
check(new Set(pages).size === 45 && pages.every((page, index) => page === index + 1), "slots are pages 1 to 45, once each");
check(
  REFERENCE_SLOTS.filter((slot) => slot.kind === "photo").every((slot) => slot.template === null),
  "no photograph is mapped to a template",
);

/* 3. Slots and templates agree. */
for (const slot of REFERENCE_SLOTS) {
  if (!slot.template) continue;
  check(TEMPLATE_SOURCE[slot.template].sourcePdfPage === slot.page, `slot ${slot.page} and ${slot.template} name the same page`);
}
for (const template of TEMPLATE_VALUES) {
  const page = TEMPLATE_SOURCE[template].sourcePdfPage;
  if (page === null) continue;
  check(REFERENCE_SLOTS.some((slot) => slot.page === page && slot.template === template), `${template}: page ${page} lists it as its template`);
}

/* 4. Each template's tokens. */
const isColor = (value: string | null): boolean => value !== null && /^(#[0-9a-f]{3,8}|rgba?\(.+\))$/i.test(value);

for (const template of TEMPLATE_VALUES) {
  const design = getDesignSystem(template);
  for (const mode of ["light", "dark"] as const) {
    const colors = design.colors[mode];
    check(isColor(colors.background), `${template}/${mode}: background is a colour`);
    check(isColor(colors.text), `${template}/${mode}: text is a colour`);
    check(isColor(colors.primary), `${template}/${mode}: primary is a colour`);
    check(isColor(colors.onPrimary), `${template}/${mode}: on-primary is a colour`);
  }
  check(design.typography.heading !== null && design.typography.body !== null, `${template}: heading and body fonts are declared`);

  const { durationMs, staggerMs, hoverMs, ease } = design.animation;
  const declared = [durationMs, staggerMs, hoverMs, ease].filter((value) => value !== null).length;
  if (declared > 0) {
    check(declared === 4, `${template}: declares all four motion tokens or none`);
    const within = (value: number | null, range: { min: number; max: number }) => value !== null && value >= range.min && value <= range.max;
    check(within(durationMs, MOTION_RANGES.durationMs), `${template}: motion duration ${durationMs} ms is within 200 to 700`);
    check(within(staggerMs, MOTION_RANGES.staggerMs), `${template}: stagger ${staggerMs} ms is within 50 to 120`);
    check(within(hoverMs, MOTION_RANGES.hoverMs), `${template}: hover ${hoverMs} ms is within 150 to 300`);
  }
  check(templateStatus(template) !== "PRODUCTION READY", `${template}: never claims PRODUCTION READY`);
}

/* The five templates of the third batch must declare their motion: they are the ones the ranges were written for. */
for (const template of ["arcade", "lineup", "glacier", "meadow", "voyage"] as const) {
  check(getDesignSystem(template).animation.durationMs !== null, `${template}: motion tokens are declared`);
}

if (failures.length > 0) {
  console.error(`Design check FAILED: ${failures.length} problem(s)`);
  for (const name of failures) console.error(`  - ${name}`);
  process.exit(1);
}
console.log(`Design check OK: ${pass} checks across ${TEMPLATE_VALUES.length} templates and ${REFERENCE_SLOTS.length} reference slots.`);
