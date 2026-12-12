/**
 * The font gate. Checks the font registry (scripts/font-registry.mjs) against the real files, with no browser:
 *
 *   layout.tsx          every Fontsource import is in the registry and every registry import is made
 *   Fontsource files    each face names its registry family, has a font-display that never hides text (swap, fallback or
 *                       optional), and points at woff2 files that exist and are real woff2
 *   fallback faces      every web font has its metric-adjusted fallback with plausible size-adjust and overrides, and every
 *                       template face lives in its own file, which layout.tsx imports
 *   the 19 templates   (light and dark) every web font in a font stack is followed by its fallback, no stack names a family
 *                       that is neither registered nor a system font, a template face is used only by its own template, and
 *                       the primary font of each role has the weight the template sets (a missing weight is faked or
 *                       replaced by the nearest one)
 *   usage               every registered font appears in some font stack
 *   element faces       every role of ROLE_FALLBACKS (a fallback face of one element) belongs to a template and a registered font,
 *                       has its face and its rule in the generated stylesheet, and is named by a data-fb attribute in the source;
 *                       no data-fb attribute in the source lacks a role
 *
 * Every failure names the template, the font and the file. `--json <path>` writes the per-template summary (families,
 * weights, fallbacks) for the quality-gate report. Run with `npm run check:font-registry`.
 */
import { existsSync, readFileSync, readdirSync, openSync, readSync, closeSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { FAMILIES, ROLE_FALLBACKS, STACK_PROPERTIES, SYSTEM_FAMILIES, TEMPLATE_FALLBACKS } from "./font-registry.mjs";
import { CSS_FILES, resolveTokens, resolveVar } from "./lib/template-css.mjs";

const ROOT = process.cwd();
const APP_DIR = join(ROOT, "src", "app");
const MODULES = join(ROOT, "node_modules");
const MODES = ["light", "dark"];
/** Text must never be invisible while a web font loads. */
const SAFE_DISPLAY = ["swap", "fallback", "optional"];
const REQUIRED_ROLES = ["--font-body", "--font-heading", "--font-accent"];

const failures = [];
const rel = (path) => path.replace(`${ROOT}/`, "");
function fail({ template = "-", font = "-", file, message }) {
  failures.push(`FAIL template=${template} font="${font}" file=${rel(file)}: ${message}`);
}

/* ---------- templates ---------- */
const appearance = readFileSync(join(ROOT, "src", "lib", "appearance.ts"), "utf8");
const optionsBlock = /export const TEMPLATE_OPTIONS = options\(\[([\s\S]*?)\] as const\);/.exec(appearance)?.[1] ?? "";
const TEMPLATES = [...optionsBlock.matchAll(/value: "([a-z]+)"/g)].map((match) => match[1]);
if (TEMPLATES.length < 19) fail({ file: join(ROOT, "src", "lib", "appearance.ts"), message: `found ${TEMPLATES.length} templates in TEMPLATE_OPTIONS, expected 19 or more` });

/* ---------- layout.tsx imports ---------- */
const layoutPath = join(APP_DIR, "layout.tsx");
const layout = readFileSync(layoutPath, "utf8");
const imported = [...layout.matchAll(/^import "(@fontsource[^"]+)";/gm)].map((match) => match[1]);
const registered = FAMILIES.flatMap((family) => family.imports);
for (const spec of imported) if (!registered.includes(spec)) fail({ font: spec, file: layoutPath, message: "imported but not in the font registry" });
for (const spec of registered) if (!imported.includes(spec)) fail({ font: spec, file: layoutPath, message: "in the font registry but not imported" });

/* ---------- Fontsource faces ---------- */
function stylesheetOf(spec) {
  const direct = join(MODULES, spec);
  return spec.endsWith(".css") ? direct : join(direct, "index.css");
}

function parseFaces(path) {
  const css = readFileSync(path, "utf8");
  return [...css.matchAll(/@font-face\s*{([^}]*)}/g)].map((match) => {
    const body = match[1];
    const read = (name) => new RegExp(`${name}:\\s*([^;]+);`).exec(body)?.[1].trim();
    const weight = (read("font-weight") ?? "400").split(/\s+/).map(Number);
    return {
      family: (read("font-family") ?? "").replace(/^['"]|['"]$/g, ""),
      style: read("font-style") ?? "normal",
      display: read("font-display"),
      min: weight[0],
      max: weight[weight.length - 1],
      sources: [...body.matchAll(/url\(([^)]+)\)\s*format\('([^']+)'\)/g)].map((src) => ({ url: src[1].replace(/^['"]|['"]$/g, ""), format: src[2] })),
      dir: dirname(path),
    };
  });
}

function isWoff2(path) {
  const fd = openSync(path, "r");
  const buffer = Buffer.alloc(4);
  readSync(fd, buffer, 0, 4, 0);
  closeSync(fd);
  return buffer.toString("latin1") === "wOF2";
}

/** The faces each family really declares, read from the Fontsource stylesheets the registry lists. */
const facesOf = new Map();
for (const family of FAMILIES) {
  const faces = [];
  for (const spec of family.imports) {
    const path = stylesheetOf(spec);
    if (!existsSync(path)) {
      fail({ font: family.stack, file: path, message: "Fontsource stylesheet does not exist (is the package installed?)" });
      continue;
    }
    for (const face of parseFaces(path)) {
      if (face.family !== family.stack) fail({ font: family.stack, file: path, message: `face is declared as "${face.family}", the registry names it "${family.stack}"` });
      if (!SAFE_DISPLAY.includes(face.display ?? "")) fail({ font: family.stack, file: path, message: `font-display is "${face.display ?? "missing"}"; use swap, fallback or optional so text is never invisible` });
      const woff2 = face.sources.filter((src) => src.format.startsWith("woff2"));
      if (woff2.length === 0) fail({ font: family.stack, file: path, message: "face has no woff2 source" });
      for (const src of face.sources) {
        const file = join(face.dir, src.url);
        if (!existsSync(file)) fail({ font: family.stack, file, message: "font file referenced by the stylesheet does not exist" });
        else if (src.format.startsWith("woff2") && !isWoff2(file)) fail({ font: family.stack, file, message: "file is not a valid woff2 font" });
      }
      faces.push(face);
    }
  }
  if (faces.length === 0) fail({ font: family.stack, file: layoutPath, message: "no face is declared for this family" });
  facesOf.set(family.stack, faces);
}

function covers(family, weight, style) {
  return (facesOf.get(family) ?? []).some((face) => face.style === style && face.min <= weight && weight <= face.max);
}

/* ---------- fallback faces ---------- */
const ROLES_FILE = join(APP_DIR, ROLE_FALLBACKS.file);
const FALLBACK_FILES = [join(APP_DIR, "font-fallbacks.css"), ...TEMPLATE_FALLBACKS.map(({ file }) => join(APP_DIR, file)), ROLES_FILE];
const IMPORT_OF = (file) => `import "./${file.split("/").pop()}";`;
const fallbackFaces = new Map();
for (const path of FALLBACK_FILES) {
  if (!existsSync(path)) {
    fail({ file: path, message: "fallback stylesheet is missing (run npm run fonts)" });
    continue;
  }
  if (!layout.includes(IMPORT_OF(path))) fail({ file: path, message: "fallback stylesheet is not imported by layout.tsx" });
  const css = readFileSync(path, "utf8");
  for (const match of css.matchAll(/@font-face\s*{([^}]*)}/g)) {
    const body = match[1];
    const name = /font-family:\s*"([^"]+)"/.exec(body)?.[1] ?? "";
    const number = (property) => Number(new RegExp(`${property}:\\s*([\\d.]+)%`).exec(body)?.[1]);
    const face = { name, file: path, sizeAdjust: number("size-adjust"), ascent: number("ascent-override"), descent: number("descent-override"), lineGap: number("line-gap-override"), local: /src:\s*local\("[^"]+"\)/.test(body) };
    if (!face.local) fail({ font: name, file: path, message: "fallback face has no local() source" });
    for (const [key, low, high] of [["sizeAdjust", 60, 150], ["ascent", 50, 160], ["descent", 5, 70]]) {
      if (!(face[key] >= low && face[key] <= high)) fail({ font: name, file: path, message: `${key} ${face[key]} is missing or outside ${low} to ${high} percent` });
    }
    if (!Number.isFinite(face.lineGap)) fail({ font: name, file: path, message: "line-gap-override is missing" });
    fallbackFaces.set(name, [...(fallbackFaces.get(name) ?? []), face]);
  }
}
for (const { stack } of FAMILIES) if (!fallbackFaces.has(`${stack} Fallback`)) fail({ font: stack, file: FALLBACK_FILES[0], message: `no "${stack} Fallback" face` });

const scopedNames = new Map();
for (const { scope, template, faces } of TEMPLATE_FALLBACKS) {
  for (const { family } of faces) scopedNames.set(`${family} ${scope} Fallback`, template);
}

/* ---------- stacks ---------- */
function splitStack(stack) {
  const names = [];
  let current = "";
  let quote = false;
  let depth = 0;
  for (const char of stack) {
    if (char === '"') quote = !quote;
    if (!quote && char === "(") depth += 1;
    if (!quote && char === ")") depth -= 1;
    if (char === "," && !quote && depth === 0) {
      names.push(current.trim());
      current = "";
    } else current += char;
  }
  if (current.trim()) names.push(current.trim());
  return names.map((name) => name.replace(/^"|"$/g, ""));
}

function declaringFile(template, property) {
  const marker = template === "classic" ? ":root" : `[data-template="${template}"]`;
  for (const name of [...CSS_FILES].reverse()) {
    const text = readFileSync(join(APP_DIR, name), "utf8");
    if (text.includes(marker) && text.includes(`${property}:`)) return join(APP_DIR, name);
  }
  return join(APP_DIR, "globals.css");
}

const webNames = new Set(FAMILIES.map(({ stack }) => stack));
const summary = {};
const usedFamilies = new Set();

for (const template of TEMPLATES) {
  summary[template] = {};
  for (const mode of MODES) {
    const tokens = resolveTokens({ theme: "default", mode, accent: "blue", template });
    const displayWeight = Number(tokens["--display-weight"] ?? 600);
    for (const property of STACK_PROPERTIES) {
      const stack = resolveVar(tokens, property);
      const file = declaringFile(template, property);
      if (stack === null) {
        if (REQUIRED_ROLES.includes(property)) fail({ template, file, message: `${property} is not defined (${mode})` });
        continue;
      }
      const names = splitStack(stack);
      names.forEach((name, index) => {
        if (webNames.has(name)) {
          usedFamilies.add(name);
          // Faces the template owns may stand between the web font and the shared fallback.
          let next = index + 1;
          while (scopedNames.get(names[next]) === template) next += 1;
          if (names[next] !== `${name} Fallback`) fail({ template, font: name, file, message: `${property} names the font without its "${name} Fallback" face (${mode})` });
        } else if (name.endsWith(" Fallback")) {
          const base = name.slice(0, -" Fallback".length);
          const owner = scopedNames.get(name);
          if (owner !== undefined) {
            if (owner !== template) fail({ template, font: name, file, message: `${property} uses a face that belongs to the ${owner} template (${mode})` });
          } else if (!webNames.has(base)) fail({ template, font: name, file, message: `${property} names a fallback face for an unregistered font (${mode})` });
        } else if (!SYSTEM_FAMILIES.includes(name) && !name.startsWith("var(")) {
          fail({ template, font: name, file, message: `${property} names a family that is neither a registered web font nor a system font (${mode})` });
        }
      });

      const primary = names.find((name) => webNames.has(name));
      if (primary !== undefined && mode === "light") {
        // Only the body and heading roles have a weight the stylesheets fix (400 and the template's display weight). The
        // accent and decorative faces are used at the weight of the element they sit in, which the browser gate checks by
        // reading the computed weight and style of every text node.
        const weight = property === "--font-heading" ? displayWeight : 400;
        if ((property === "--font-body" || property === "--font-heading") && !covers(primary, weight, "normal")) {
          fail({ template, font: primary, file, message: `${property} needs weight ${weight}, which no Fontsource file of the font provides (the browser would fake it or use the nearest weight)` });
        }
        summary[template][property.replace("--font-", "")] = {
          primary,
          weight,
          scopedFaces: names.filter((name) => scopedNames.get(name) === template),
          italic: facesOf.get(primary)?.some((face) => face.style === "italic") ?? false,
        };
      }
    }
  }
}

/* ---------- element faces: every role has its face, its rule and its hook ---------- */
function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx$/.test(entry.name) ? [path] : [];
  });
}

const hooksInSource = new Map();
for (const path of sourceFiles(join(ROOT, "src"))) {
  for (const match of readFileSync(path, "utf8").matchAll(/\b(?:data-)?fb=\{?"([a-z0-9-]+)"/g)) hooksInSource.set(match[1], [...(hooksInSource.get(match[1]) ?? []), path]);
}
const rolesCss = existsSync(ROLES_FILE) ? readFileSync(ROLES_FILE, "utf8") : "";
const roleHooks = new Set();
for (const role of ROLE_FALLBACKS.roles) {
  const { hook, template, property, family } = role;
  const subject = { template, font: family, file: ROLES_FILE };
  if (roleHooks.has(hook)) fail({ ...subject, message: `role "${hook}" is listed twice` });
  roleHooks.add(hook);
  if (!TEMPLATES.includes(template)) fail({ ...subject, message: `role "${hook}" names the template "${template}", which does not exist` });
  if (!hook.startsWith(`${template}-`)) fail({ ...subject, message: `role "${hook}" must start with its template, "${template}-"` });
  if (!webNames.has(family)) fail({ ...subject, message: `role "${hook}" names "${family}", which is not a registered web font` });
  if (!STACK_PROPERTIES.includes(property)) fail({ ...subject, message: `role "${hook}" names "${property}", which is not a font stack property` });
  const tokens = resolveTokens({ theme: "default", mode: "light", accent: "blue", template });
  const stack = resolveVar(tokens, property);
  if (stack === null || splitStack(stack).find((name) => webNames.has(name)) !== family) {
    fail({ ...subject, message: `role "${hook}": the ${template} stack for ${property} does not start with "${family}", so the role would change the font of the element` });
  }
  if (!fallbackFaces.has(`${family} ${hook.split("-").map((part) => part[0].toUpperCase() + part.slice(1)).join(" ")} Fallback`)) fail({ ...subject, message: `role "${hook}" has no face in ${rel(ROLES_FILE)} (run npm run fonts)` });
  if (!rolesCss.includes(`[data-fb="${hook}"]`)) fail({ ...subject, message: `role "${hook}" has no rule in ${rel(ROLES_FILE)} (run npm run fonts)` });
  for (const [weight, figures] of Object.entries(role.weights)) {
    for (const [character, figure] of Object.entries(figures.glyphs ?? {})) {
      if ([...character].length !== 1) fail({ ...subject, message: `role "${hook}" ${weight}: "${character}" is not one character` });
      if (!(figure > 60 && figure < 150)) fail({ ...subject, message: `role "${hook}" ${weight}: ${figure} is not a plausible size-adjust for "${character}"` });
    }
  }
  if (!hooksInSource.has(hook)) fail({ ...subject, message: `no component sets data-fb="${hook}", so the role face is never used` });
}
for (const [hook, files] of hooksInSource) {
  if (!roleHooks.has(hook)) fail({ font: hook, file: files[0], message: `data-fb="${hook}" has no role in ROLE_FALLBACKS (scripts/font-registry.mjs)` });
}

/* ---------- usage: every registered font is named by some font stack in the stylesheets ---------- */
const stylesheetText = CSS_FILES.map((name) => readFileSync(join(APP_DIR, name), "utf8")).join("\n");
for (const { stack } of FAMILIES) {
  const named = stylesheetText.split("\n").some((line) => STACK_PROPERTIES.some((property) => line.includes(`${property}:`)) && line.includes(`"${stack}"`));
  if (!named) fail({ font: stack, file: layoutPath, message: "imported and registered, but no font stack names it (unused font)" });
}

const jsonIndex = process.argv.indexOf("--json");
if (jsonIndex !== -1 && process.argv[jsonIndex + 1]) {
  const faceCount = [...facesOf.values()].reduce((sum, faces) => sum + faces.length, 0);
  writeFileSync(process.argv[jsonIndex + 1], JSON.stringify({ templates: TEMPLATES.length, families: FAMILIES.length, faces: faceCount, roles: ROLE_FALLBACKS.roles.length, failures: failures.length, summary }, null, 2));
}

if (failures.length > 0) {
  for (const line of failures) console.error(line);
  console.error(`\n${failures.length} font registry problem(s).`);
  process.exit(1);
}
const faceTotal = [...facesOf.values()].reduce((sum, faces) => sum + faces.length, 0);
console.log(`OK ${TEMPLATES.length} templates x ${MODES.length} modes, ${FAMILIES.length} families, ${faceTotal} Fontsource faces, ${[...fallbackFaces.values()].flat().length} fallback faces, ${ROLE_FALLBACKS.roles.length} element faces, ${usedFamilies.size} families in use`);
