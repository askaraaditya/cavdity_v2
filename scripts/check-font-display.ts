/**
 * Consistency gate for the web fonts that load with `font-display: optional` (src/lib/fonts/optional-faces.json). Run it with:
 * npm run check:font-display
 *
 * It fails when an entry
 *  - names a template or theme that does not exist, or a theme on a template other than classic,
 *  - names a font family the registry does not know, or one the template does not load (an entry for a font nothing uses does
 *    nothing and hides a stale measurement),
 *  - has no measurement that justifies it, or is listed twice,
 * when src/app/font-optional.css is not what the generator writes from the list or layout.tsx does not import it,
 * and when the list grows towards a global policy (more than two fonts for one template, or half the templates or more).
 *
 * It reads files only; nothing here touches the network or the database.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { TEMPLATE_VALUES, THEME_VALUES, type Template, type Theme } from "@/lib/appearance";
import { fontFilesFor } from "@/lib/fonts/template-fonts";
import { FAMILIES } from "./font-registry.mjs";

interface Entry {
  template: string;
  theme?: string;
  family: string;
  measured: string;
}

/** A policy that reaches this many fonts of one template, or this share of the templates, is no longer targeted. */
const MAX_FAMILIES_PER_TEMPLATE = 2;
const MAX_TEMPLATE_SHARE = 0.5;
const MIN_MEASUREMENT_LENGTH = 20;

const ROOT = process.cwd();
const failures: string[] = [];
let pass = 0;
function check(ok: boolean, message: string): void {
  if (ok) pass += 1;
  else failures.push(message);
}

const registry = JSON.parse(readFileSync(join(ROOT, "src", "lib", "fonts", "optional-faces.json"), "utf8")) as { schema: number; policy: string; entries: Entry[] };
check(registry.schema === 2, `optional-faces.json: schema ${registry.schema} is not 2`);
check(registry.policy.length > 40, "optional-faces.json: the policy statement is missing");

/** The file names (the part before .woff2) each registered family's Fontsource stylesheets point at. */
function filesOf(family: string): Set<string> {
  const entry = FAMILIES.find((candidate: { stack: string }) => candidate.stack === family);
  const names = new Set<string>();
  if (!entry) return names;
  for (const spec of entry.imports as string[]) {
    const sheet = spec.endsWith(".css") ? join(ROOT, "node_modules", spec) : join(ROOT, "node_modules", spec, "index.css");
    if (!existsSync(sheet)) continue;
    for (const [, url] of readFileSync(sheet, "utf8").matchAll(/url\(([^)]+)\.woff2\)/g)) names.add((url.replace(/^['"]|['"]$/g, "").split("/").pop() ?? "").trim());
  }
  return names;
}

const seen = new Set<string>();
const perTemplate = new Map<string, number>();
for (const entry of registry.entries) {
  const label = `${entry.template}${entry.theme ? `/${entry.theme}` : ""} ${entry.family}`;
  const knownTemplate = TEMPLATE_VALUES.includes(entry.template as Template);
  check(knownTemplate, `${label}: "${entry.template}" is not a template`);
  if (entry.theme !== undefined) {
    check(entry.template === "classic", `${label}: only the classic template takes its fonts from the theme`);
    check(THEME_VALUES.includes(entry.theme as Theme), `${label}: "${entry.theme}" is not a theme`);
  }
  const files = filesOf(entry.family);
  check(files.size > 0, `${label}: the font registry has no family of this name, or its Fontsource stylesheet is missing`);
  const loaded = knownTemplate ? fontFilesFor(entry.template as Template, (entry.theme ?? "default") as Theme) : [];
  check(loaded.some((file) => files.has(file)), `${label}: the template does not load a file of this family (src/lib/fonts/template-fonts.ts), so the entry would do nothing`);
  check(entry.measured.trim().length >= MIN_MEASUREMENT_LENGTH, `${label}: no measurement says why this font needs it`);
  const key = `${entry.template}|${entry.theme ?? ""}|${entry.family}`;
  check(!seen.has(key), `${label}: listed twice`);
  seen.add(key);
  const group = `${entry.template}|${entry.theme ?? ""}`;
  perTemplate.set(group, (perTemplate.get(group) ?? 0) + 1);
}
for (const [group, count] of perTemplate) check(count <= MAX_FAMILIES_PER_TEMPLATE, `${group}: ${count} fonts use optional; at most ${MAX_FAMILIES_PER_TEMPLATE} is a targeted policy`);
const templates = new Set(registry.entries.map((entry) => entry.template));
check(templates.size < TEMPLATE_VALUES.length * MAX_TEMPLATE_SHARE, `${templates.size} of ${TEMPLATE_VALUES.length} templates use optional; half or more is no longer targeted`);

const generated = spawnSync("node", ["scripts/generate-optional-fonts.mjs", "--check"], { cwd: ROOT, encoding: "utf8" });
check(generated.status === 0, `src/app/font-optional.css: ${(generated.stdout + generated.stderr).trim() || "the generator failed"}`);
check(readFileSync(join(ROOT, "src", "app", "layout.tsx"), "utf8").includes('import "./font-optional.css";'), "layout.tsx does not import ./font-optional.css");

if (failures.length > 0) {
  for (const failure of failures) console.error(`FAIL ${failure}`);
  console.error(`${failures.length} failed, ${pass} passed`);
  process.exit(1);
}
console.log(`font display policy: ${pass} checks passed for ${registry.entries.length} fonts in ${templates.size} of ${TEMPLATE_VALUES.length} templates`);
