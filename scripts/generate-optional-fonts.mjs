/**
 * Web fonts that load with `font-display: optional`, for the few templates that need it (src/lib/fonts/optional-faces.json).
 *
 * Why an alias family and not a second rule for the same family. A browser keeps every face of one family name together and
 * loads all of those whose characters are in use. A later `optional` rule for "Geist Variable" does not replace the Fontsource
 * rule: both load, and when the `optional` face is left in its fallback state the swapping face supplies the glyphs as soon as
 * it arrives, which is the late change the rule was meant to stop (measured in Chromium: both faces report "loaded" and the page
 * still moves). So the template names a family of its own, "Geist Variable Optional", that has the same files and the same
 * characters as the Fontsource family, and nothing else uses that name.
 *
 * Per entry this writes
 *   - the alias faces: every @font-face of the family's Fontsource stylesheets (all subsets and weights, so a character outside
 *     the Latin subset still has its face), with the family renamed, font-display: optional and the file path made relative to
 *     this stylesheet, so the bundler serves the same file as the preload link and the Fontsource rule point at;
 *   - the template block: the custom properties of the template that name the family, with the family replaced by its alias.
 *     A template block is `html[data-template="x"]` (more specific than the template's own `[data-template="x"]` block); the
 *     classic template has no template attribute and is chosen by its theme.
 *
 * The values are read with the same cascade replay the contrast gate uses (scripts/lib/template-css.mjs), so there is no second
 * copy of any stack. Every other template, and every other font of these templates, is left exactly as it was.
 *
 *   node scripts/generate-optional-fonts.mjs --apply   write src/app/font-optional.css
 *   node scripts/generate-optional-fonts.mjs --check   fail when the file is out of date (used by npm run check:fonts)
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { FAMILIES } from "./font-registry.mjs";
import { CSS_FILES, resolveTokens } from "./lib/template-css.mjs";

const ROOT = process.cwd();
const OUTPUT = join(ROOT, "src", "app", "font-optional.css");
const REGISTRY = join(ROOT, "src", "lib", "fonts", "optional-faces.json");
const MODULES = join(ROOT, "node_modules");
const MODES = ["light", "dark"];
export const ALIAS_SUFFIX = " Optional";

const mode = process.argv[2];
if (mode !== "--apply" && mode !== "--check") {
  console.error("Use --apply or --check.");
  process.exit(2);
}

const registry = JSON.parse(readFileSync(REGISTRY, "utf8"));
if (registry.schema !== 2) throw new Error(`${relative(ROOT, REGISTRY)}: schema ${registry.schema} is not 2`);

function stylesheetOf(spec) {
  return spec.endsWith(".css") ? join(MODULES, spec) : join(MODULES, spec, "index.css");
}

/** Every @font-face the family's Fontsource stylesheets declare, as the CSS text with its family renamed and its display and paths changed. */
function aliasFaces(family) {
  const entry = FAMILIES.find((candidate) => candidate.stack === family);
  if (!entry) throw new Error(`"${family}" is not in the font registry (scripts/font-registry.mjs)`);
  const faces = [];
  for (const spec of entry.imports) {
    const sheet = stylesheetOf(spec);
    if (!existsSync(sheet)) throw new Error(`${spec}: ${relative(ROOT, sheet)} does not exist (is the package installed?)`);
    const css = readFileSync(sheet, "utf8");
    for (const match of css.matchAll(/\/\*\s*([^*]+?)\s*\*\/\s*@font-face\s*{([^}]*)}/g)) {
      const [, label, body] = match;
      const lines = body
        .split(";")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const colon = line.indexOf(":");
          const property = line.slice(0, colon).trim();
          const value = line.slice(colon + 1).trim();
          if (property === "font-family") return `font-family: "${family}${ALIAS_SUFFIX}"`;
          if (property === "font-display") return "font-display: optional";
          if (property === "src") {
            const rewritten = value.replace(/url\(([^)]+)\)/g, (_, url) => {
              const file = join(dirname(sheet), url.replace(/^['"]|['"]$/g, ""));
              return `url("${relative(dirname(OUTPUT), file)}")`;
            });
            return `src: ${rewritten}`;
          }
          return `${property}: ${value}`;
        });
      if (!lines.some((line) => line.startsWith("font-display"))) lines.push("font-display: optional");
      faces.push(`/* ${label} */\n@font-face {\n${lines.map((line) => `  ${line};`).join("\n")}\n}`);
    }
  }
  if (faces.length === 0) throw new Error(`${family}: no @font-face was found in its Fontsource stylesheets`);
  return faces;
}

/** The custom properties of the template (or classic theme) that name the family, light and dark, which must agree. */
function stacksOf(entry) {
  const found = new Map();
  for (const colorMode of MODES) {
    const tokens = resolveTokens({ theme: entry.theme ?? "default", mode: colorMode, accent: "blue", template: entry.template });
    for (const [name, value] of Object.entries(tokens)) {
      if (!/font/.test(name) || !value.includes(`"${entry.family}"`)) continue;
      if (found.has(name) && found.get(name) !== value) throw new Error(`${entry.template}: ${name} differs between light and dark, one override cannot serve both`);
      found.set(name, value);
    }
  }
  if (found.size === 0) throw new Error(`${entry.template}${entry.theme ? `/${entry.theme}` : ""}: no font stack names "${entry.family}", so the entry would do nothing`);
  return found;
}

/** The cascade files are the only place a stack may name a family; a stack elsewhere would keep using the swapping face. */
function assertNoOtherStacks(families) {
  const allowed = new Set([...CSS_FILES, "font-optional.css"]);
  for (const name of readdirSync(join(ROOT, "src", "app"))) {
    if (!name.endsWith(".css") || allowed.has(name) || name.startsWith("font-fallbacks")) continue;
    const css = readFileSync(join(ROOT, "src", "app", name), "utf8");
    for (const family of families) {
      if (css.includes(`"${family}"`)) throw new Error(`src/app/${name} names "${family}" outside the files the template cascade reads (${CSS_FILES.join(", ")}); the alias would not reach it`);
    }
  }
}

function selectorOf(entry) {
  return entry.template === "classic" ? `html:not([data-template])[data-theme="${entry.theme ?? "default"}"]` : `html[data-template="${entry.template}"]`;
}

function build() {
  const families = [...new Set(registry.entries.map((entry) => entry.family))];
  assertNoOtherStacks(families);
  const groups = new Map();
  for (const entry of registry.entries) {
    const key = selectorOf(entry);
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  }

  const parts = [
    "/*",
    " * Generated by scripts/generate-optional-fonts.mjs from src/lib/fonts/optional-faces.json (npm run fonts). Do not edit by hand.",
    " *",
    " * Web fonts that load with font-display: optional, for the templates that need it. Read the header of the script for why each",
    " * font gets a family name of its own. Nothing here applies to a template that is not named below.",
    " */",
  ];
  for (const family of families) parts.push(`\n/* ${family}${ALIAS_SUFFIX}: the faces of ${family}, loaded with font-display: optional */`, ...aliasFaces(family));
  for (const [selector, entries] of groups) {
    const merged = new Map();
    for (const entry of entries) {
      for (const [name, value] of stacksOf(entry)) merged.set(name, (merged.get(name) ?? value).replaceAll(`"${entry.family}"`, `"${entry.family}${ALIAS_SUFFIX}"`));
    }
    parts.push(`\n/* ${entries.map((entry) => entry.family).join(" and ")} */`, `${selector} {`, ...[...merged].map(([name, value]) => `  ${name}: ${value};`), "}");
  }
  return `${parts.join("\n")}\n`;
}

const css = build();
const current = existsSync(OUTPUT) ? readFileSync(OUTPUT, "utf8") : "";
if (mode === "--apply") {
  if (current !== css) writeFileSync(OUTPUT, css);
  console.log(current === css ? `${relative(ROOT, OUTPUT)} is up to date` : `wrote ${relative(ROOT, OUTPUT)}`);
} else if (current !== css) {
  console.error(`${relative(ROOT, OUTPUT)} is out of date: run npm run fonts`);
  process.exit(1);
} else {
  console.log(`${relative(ROOT, OUTPUT)} is up to date (${registry.entries.length} entries)`);
}
