/**
 * Metric-adjusted fallback fonts.
 *
 * Every template font is a web font. While it loads, the browser lays the text
 * out in the next font of the stack, and when the web font arrives the text
 * changes width: a headline that wrapped onto two lines now wraps onto three
 * and everything below it jumps (layout shift). A fallback face made from a
 * system font, scaled to the web font's measurements, makes the two
 * layouts nearly equal, so almost nothing moves. This is what next/font does;
 * the site loads its fonts from Fontsource, so the same numbers are produced here
 * from the metrics that ship with Next.
 *
 * A template whose text differs from ordinary mixed-case text can have faces of its own (TEMPLATE_FALLBACKS below), written to a
 * separate file and used only in that template's font stacks, so the shared faces and every other template stay exactly as they are.
 *
 *   node scripts/generate-font-fallbacks.mjs --apply   write src/app/font-fallbacks.css (and the template files) and add each fallback to the font stacks
 *   node scripts/generate-font-fallbacks.mjs --check   fail when a file or a stack is out of date (used by npm run check:fonts)
 */
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import {
  ARIAL_BOLD_OVER_REGULAR,
  FAMILIES as REGISTRY_FAMILIES,
  HEAVY_RANGE,
  HEAVY_WEIGHT,
  HEAVY_WEIGHTS,
  LIGHT_WEIGHTS,
  MEASURED,
  MEASURED_BY_WEIGHT,
  PARITY_CALIBRATION,
  ROLE_FALLBACKS,
  STACK_PROPERTIES,
  TEMPLATE_FALLBACKS,
  TIMES_ITALIC_OVER_REGULAR,
} from "./font-registry.mjs";
import { resolveTokens, resolveVar } from "./lib/template-css.mjs";

const require = createRequire(import.meta.url);
const { calculateSizeAdjustValues } = require("next/dist/server/font-utils");

const APP_DIR = join(process.cwd(), "src", "app");
const OUTPUT = join(APP_DIR, "font-fallbacks.css");

/** The font list (families, their imports, the measured template faces and the ratios) lives in scripts/font-registry.mjs. */
const FAMILIES = REGISTRY_FAMILIES.map(({ stack, google }) => [stack, google]);

const STACK_LINE = new RegExp(`^(\\s*(?:${STACK_PROPERTIES.join("|")}):\\s*)(.+?);\\s*$`);

function fallbackName(family) {
  return `${family} Fallback`;
}

const METRICS = require("next/dist/server/capsize-font-metrics.json");

/** The family's measurements, filed by Next under the family name in camelCase ("DM Sans" is "dMSans"). */
function entryOf(google) {
  return METRICS[google.replace(/\s+/g, "").replace(/^./, (letter) => letter.toLowerCase())];
}

function widthsOf(google) {
  const entry = entryOf(google);
  return { regular: entry.xWidthAvg, heavy: entry.variants?.[HEAVY_WEIGHT]?.xWidthAvg, italic: entry.variants?.italic?.xWidthAvg };
}

function face(name, system, m, sizeAdjust, extra) {
  return [
    "@font-face {",
    `  font-family: "${name}";`,
    ...extra,
    `  src: local("${system}");`,
    `  ascent-override: ${m.ascent}%;`,
    `  descent-override: ${m.descent}%;`,
    `  line-gap-override: ${m.lineGap}%;`,
    `  size-adjust: ${sizeAdjust.toFixed(2)}%;`,
    "}",
  ].join("\n");
}


/**
 * Shares the weights of one class between the measured ones: each weight goes to the nearest measured weight (the lower one when two
 * are equally near), and neighbouring weights that go to the same one become one range. Returns [] when nothing in the class is measured.
 */
function bandsOf(measured, classWeights) {
  const known = Object.keys(measured)
    .map(Number)
    .filter((weight) => classWeights.includes(weight))
    .sort((a, b) => a - b);
  const bands = [];
  for (const weight of classWeights) {
    if (known.length === 0) break;
    const nearest = known.reduce((best, candidate) => (Math.abs(candidate - weight) < Math.abs(best - weight) ? candidate : best));
    const last = bands[bands.length - 1];
    if (last?.weight === nearest) last.to = weight;
    else bands.push({ weight: nearest, from: weight, to: weight, size: measured[nearest] });
  }
  return bands;
}

function weightDescriptor({ from, to }) {
  return from === to ? `  font-weight: ${from};` : `  font-weight: ${from} ${to};`;
}

/**
 * The faces of one weight class made from per-weight measurements, or [] when the class has none (the caller then writes its single face).
 * `limits` are further descriptors every face gets (a role's space face is limited by unicode-range).
 */
function weightFaces(name, system, entry, measured, classWeights, limits = []) {
  return bandsOf(measured, classWeights).map((band) => face(name, system, overridesFor(entry, band.size), band.size, [weightDescriptor(band), ...limits]));
}

function buildCss() {
  const faces = FAMILIES.flatMap(([family, google]) => {
    const m = calculateSizeAdjustValues(google);
    const entry = entryOf(google);
    const measured = MEASURED[family] ?? {};
    const base = measured.regular ?? Number(m.sizeAdjust);
    const widths = widthsOf(google);
    const byWeight = { ...(MEASURED_BY_WEIGHT[family] ?? {}), ...(PARITY_CALIBRATION[family] ?? {}) };
    if (Object.keys(byWeight).length > 0 && m.fallbackFont !== "Arial") throw new Error(`${family}: faces by weight need the Arial stand-in`);
    const light = weightFaces(fallbackName(family), "Arial", entry, byWeight, LIGHT_WEIGHTS);
    const out = light.length > 0 ? light : [face(fallbackName(family), m.fallbackFont, overridesFor(entry, base), base, [])];
    // The heavy and the italic face have a size-adjust of their own, so their overrides are worked out against it. Copying the regular
    // face's overrides left the ascent and descent of every heavy face about 6 percent short, which moved the baseline of bold text.
    const heavyByWeight = weightFaces(fallbackName(family), "Arial Bold", entry, byWeight, HEAVY_WEIGHTS);
    if (heavyByWeight.length > 0) out.push(...heavyByWeight);
    else if (m.fallbackFont === "Arial" && widths.heavy) {
      const heavy = measured.heavy ?? (base * (widths.heavy / widths.regular)) / ARIAL_BOLD_OVER_REGULAR;
      out.push(face(fallbackName(family), "Arial Bold", overridesFor(entry, heavy), heavy, [`  font-weight: ${HEAVY_RANGE};`]));
    }
    if (m.fallbackFont === "Times New Roman" && widths.italic) {
      const italic = measured.italic ?? (base * (widths.italic / widths.regular)) / TIMES_ITALIC_OVER_REGULAR;
      out.push(face(fallbackName(family), "Times New Roman Italic", overridesFor(entry, italic), italic, ["  font-style: italic;"]));
    }
    return out;
  });
  return [
    "/* GENERATED by scripts/generate-font-fallbacks.mjs from the font metrics that ship with Next. Do not edit by hand: run `npm run fonts`. */",
    "/* Each face is a system font scaled to its web font's measurements, so the page lays out the same before and after the web font loads. */",
    "",
    faces.join("\n\n"),
    "",
  ].join("\n");
}

function scopedName(family, scope) {
  return `${family} ${scope} Fallback`;
}

/** An override is applied to the size-adjusted font size, so it is the web font's own measurement divided by the face's own size-adjust. */
/**
 * Chrome rounds the ascent and the descent of a face to whole pixels. The web font's own value lands exactly on a half at some common
 * sizes (Inter's ascent is 15.5px at 16px and rounds up to 16), and a fallback face whose override is the same figure to two decimals
 * rounds down (15), because Chrome's rounding point for an overridden face lies about 0.06 percent above the plain product of override
 * and size-adjust (measured by stepping the override of Arial at 107.12 percent: 90.48 gives 15px, 90.50 gives 16px). Raising the ascent
 * and the descent by 0.1 percent puts such a face on the same side as the web font, at no size where the web font is not on a half.
 * The line gap is not raised: it adds to the height of a line that has no line-height of its own.
 */
const ROUNDING_MARGIN = 1.001;

function overridesFor(entry, sizeAdjust) {
  const scale = (value, margin = 1) => ((Math.abs(value) / entry.unitsPerEm / (sizeAdjust / 100)) * 100 * margin).toFixed(2);
  return { ascent: scale(entry.ascent, ROUNDING_MARGIN), descent: scale(entry.descent, ROUNDING_MARGIN), lineGap: scale(entry.lineGap) };
}

function buildScopedCss({ scope, faces }) {
  const blocks = faces.flatMap(({ family, google, regular, heavy, italic, weights: fitted, calibrated }) => {
    const weights = fitted === undefined ? undefined : { ...fitted, ...(calibrated ?? {}) };
    const m = calculateSizeAdjustValues(google);
    const entry = entryOf(google);
    const name = scopedName(family, scope);
    if ((heavy !== undefined || weights !== undefined) && m.fallbackFont !== "Arial") throw new Error(`${family}: a heavy face or faces by weight need the Arial stand-in`);
    if (italic !== undefined && m.fallbackFont !== "Times New Roman") throw new Error(`${family}: an italic face needs the Times New Roman stand-in`);
    if (weights !== undefined && (regular !== undefined || heavy !== undefined)) throw new Error(`${family}: give either weights or regular and heavy, not both`);
    const regularSize = regular ?? MEASURED[family]?.regular ?? Number(m.sizeAdjust);
    const light = weights === undefined ? [] : weightFaces(name, "Arial", entry, weights, LIGHT_WEIGHTS);
    const out = light.length > 0 ? light : [face(name, m.fallbackFont, overridesFor(entry, regularSize), regularSize, [])];
    const heavyByWeight = weights === undefined ? [] : weightFaces(name, "Arial Bold", entry, weights, HEAVY_WEIGHTS);
    if (heavyByWeight.length > 0) out.push(...heavyByWeight);
    else if (heavy !== undefined) out.push(face(name, "Arial Bold", overridesFor(entry, heavy), heavy, [`  font-weight: ${HEAVY_RANGE};`]));
    if (italic !== undefined) out.push(face(name, "Times New Roman Italic", overridesFor(entry, italic), italic, ["  font-style: italic;"]));
    return out;
  });
  return [
    "/* GENERATED by scripts/generate-font-fallbacks.mjs. Do not edit by hand: run `npm run fonts`. */",
    `/* Fallback faces for the ${scope} template only, measured on its own text. Only the ${scope} font stacks name them; see TEMPLATE_FALLBACKS in the script. */`,
    "",
    blocks.join("\n\n"),
    "",
  ].join("\n");
}

/** The name of a role's face: the web font, then the hook in capitals ("ember-title" is "Ember Title"), then "Fallback". */
function roleFaceName(family, hook) {
  const label = hook
    .split("-")
    .map((part) => `${part[0].toUpperCase()}${part.slice(1)}`)
    .join(" ");
  return `${family} ${label} Fallback`;
}

/** The space characters, which a role may size on their own. */
const SPACE_RANGE = "U+0020, U+00A0";

/** One character as a unicode-range token: "V" is "U+0056". Roles size single characters whose width the whole-face figure cannot match. */
function glyphRange(character) {
  const [point, ...rest] = [...character];
  if (point === undefined || rest.length > 0) throw new Error(`a glyph figure needs exactly one character, got "${character}"`);
  return `U+${point.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`;
}

/** The characters a role sizes on their own, over every weight, in code point order. */
export function glyphsOf(weights) {
  return [...new Set(Object.values(weights).flatMap((value) => Object.keys(value.glyphs ?? {})))].sort((a, b) => a.codePointAt(0) - b.codePointAt(0));
}

/**
 * The stack of a role: the template's own stack for the role's property, with the fallback faces of the role's web font (the shared one and
 * the template's own) replaced by the role's face. Read from the template stylesheets, so the role never carries a second copy of a stack.
 */
function roleStack({ hook, template, property, family }) {
  const stack = resolveVar(resolveTokens({ theme: "default", mode: "light", accent: "blue", template }), property);
  if (stack === null) throw new Error(`${hook}: ${template} has no ${property}`);
  const replaced = new Set([`"${fallbackName(family)}"`, ...TEMPLATE_FALLBACKS.filter((entry) => entry.template === template).map((entry) => `"${scopedName(family, entry.scope)}"`)]);
  const own = `"${roleFaceName(family, hook)}"`;
  const tokens = stack.split(",").map((token) => token.trim());
  const out = [];
  for (const token of tokens) {
    const next = replaced.has(token) ? own : token;
    if (next !== out[out.length - 1]) out.push(next);
  }
  if (!out.includes(own)) throw new Error(`${hook}: the ${template} stack for ${property} has no fallback face of ${family} to replace`);
  return out.join(", ");
}

function buildRolesCss() {
  const blocks = ROLE_FALLBACKS.roles.map((role) => {
    const { hook, family, weights } = role;
    const google = FAMILIES.find(([stack]) => stack === family)?.[1];
    if (google === undefined) throw new Error(`${hook}: ${family} is not a registered family`);
    const entry = entryOf(google);
    if (calculateSizeAdjustValues(google).fallbackFont !== "Arial") throw new Error(`${hook}: a role face needs the Arial stand-in`);
    const name = roleFaceName(family, hook);
    const figure = (key) => Object.fromEntries(Object.entries(weights).filter(([, value]) => value[key] !== undefined).map(([weight, value]) => [weight, value[key]]));
    const faces = (measured, limits) => [
      ...weightFaces(name, "Arial", entry, measured, LIGHT_WEIGHTS, limits),
      ...weightFaces(name, "Arial Bold", entry, measured, HEAVY_WEIGHTS, limits),
    ];
    const rule = `[data-fb="${hook}"] {\n  font-family: ${roleStack({ hook, template: role.template, property: role.property, family })};\n}`;
    // Declared last, so a single character's face wins over the face of the letters and of the spaces.
    const glyphFaces = glyphsOf(weights).flatMap((character) => {
      const measured = Object.fromEntries(Object.entries(weights).filter(([, value]) => value.glyphs?.[character] !== undefined).map(([weight, value]) => [weight, value.glyphs[character]]));
      return faces(measured, [`  unicode-range: ${glyphRange(character)};`]);
    });
    return [...faces(figure("main"), []), ...faces(figure("space"), [`  unicode-range: ${SPACE_RANGE};`]), ...glyphFaces, rule].join("\n\n");
  });
  return [
    "/* GENERATED by scripts/generate-font-fallbacks.mjs. Do not edit by hand: run `npm run fonts`. */",
    "/* Fallback faces of single elements (see ROLE_FALLBACKS in the script). An element names its face with data-fb; the face is measured on that element's own text. */",
    "",
    blocks.join("\n\n"),
    "",
  ].join("\n");
}

/** Puts each known web font's fallback straight after it in a font stack. Returns the stack unchanged when it is already right. */
function withFallbacks(stack) {
  const tokens = stack.split(",").map((token) => token.trim());
  const out = [];
  for (let index = 0; index < tokens.length; index += 1) {
    out.push(tokens[index]);
    const match = FAMILIES.find(([family]) => tokens[index] === `"${family}"`);
    if (!match) continue;
    // A template's own face may stand between the web font and the shared fallback; it is never added here, only accepted.
    const own = TEMPLATE_FALLBACKS.map(({ scope }) => `"${scopedName(match[0], scope)}"`);
    let next = index + 1;
    while (own.includes(tokens[next])) {
      out.push(tokens[next]);
      next += 1;
    }
    if (tokens[next] !== `"${fallbackName(match[0])}"`) out.push(`"${fallbackName(match[0])}"`);
    index = next - 1;
  }
  return out.join(", ");
}

const GENERATED = ["font-fallbacks.css", ...TEMPLATE_FALLBACKS.map(({ file }) => file), ROLE_FALLBACKS.file];

function stylesheets() {
  return readdirSync(APP_DIR)
    .filter((name) => name.endsWith(".css") && !GENERATED.includes(name))
    .map((name) => join(APP_DIR, name));
}

function rewrite(path) {
  const before = readFileSync(path, "utf8");
  const after = before
    .split("\n")
    .map((line) => {
      const match = STACK_LINE.exec(line);
      return match ? `${match[1]}${withFallbacks(match[2])};` : line;
    })
    .join("\n");
  return { before, after };
}

const mode = process.argv[2];
if (mode !== "--apply" && mode !== "--check") {
  console.error("Use --apply or --check.");
  process.exit(2);
}

const outputs = [
  [OUTPUT, buildCss()],
  ...TEMPLATE_FALLBACKS.map((template) => [join(APP_DIR, template.file), buildScopedCss(template)]),
  [join(APP_DIR, ROLE_FALLBACKS.file), buildRolesCss()],
];
const problems = [];

for (const [path, css] of outputs) {
  let current = "";
  try {
    current = readFileSync(path, "utf8");
  } catch {
    current = "";
  }
  if (current !== css) problems.push(`${path.replace(`${process.cwd()}/`, "")} is missing or out of date`);
  if (mode === "--apply" && current !== css) writeFileSync(path, css);
}

let stacks = 0;
let stackText = "";
for (const path of stylesheets()) {
  const { before, after } = rewrite(path);
  const stackLines = before.split("\n").filter((line) => STACK_LINE.test(line));
  stacks += stackLines.length;
  stackText += stackLines.join("\n");
  if (before !== after) {
    problems.push(`${path.replace(`${process.cwd()}/`, "")} has a font stack without its fallback`);
    if (mode === "--apply") writeFileSync(path, after);
  }
}

for (const { scope, faces } of TEMPLATE_FALLBACKS) {
  for (const { family } of faces) {
    if (!stackText.includes(`"${scopedName(family, scope)}"`)) problems.push(`"${scopedName(family, scope)}" is generated but no font stack uses it`);
  }
}

const faceCount = (list) => list.reduce((sum, [, css]) => sum + css.split("@font-face").length - 1, 0);
const scopedFaces = faceCount(outputs.slice(1, -1));
const roleFaces = faceCount(outputs.slice(-1));

if (mode === "--check") {
  if (problems.length > 0) {
    for (const problem of problems) console.error(`FAIL ${problem}`);
    console.error("Run `npm run fonts` to fix.");
    process.exit(1);
  }
  console.log(`OK ${FAMILIES.length} families with fallback faces, ${scopedFaces} template-specific faces, ${roleFaces} faces of ${ROLE_FALLBACKS.roles.length} elements, ${stacks} font stacks checked`);
} else {
  console.log(`Wrote ${FAMILIES.length} families with fallback faces and ${scopedFaces} template-specific faces and ${roleFaces} faces of ${ROLE_FALLBACKS.roles.length} elements; ${problems.length === 0 ? "nothing else changed" : `${problems.length} change(s) applied`}.`);
  for (const problem of problems) console.log(`  ${problem}`);
}
