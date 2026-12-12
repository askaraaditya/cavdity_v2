import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { FAMILIES, HEAVY_WEIGHTS, LIGHT_WEIGHTS, MEASURED, MEASURED_BY_WEIGHT, PARITY_CALIBRATION, ROLE_FALLBACKS, STACK_PROPERTIES, TEMPLATE_FALLBACKS } from "../../scripts/font-registry.mjs";

const require = createRequire(import.meta.url);
const metrics = require("next/dist/server/capsize-font-metrics.json");

test("every family is listed once, with imports no other family lists", () => {
  const stacks = FAMILIES.map((family) => family.stack);
  assert.equal(new Set(stacks).size, stacks.length, "a family is listed twice");
  const imports = FAMILIES.flatMap((family) => family.imports);
  assert.equal(new Set(imports).size, imports.length, "an import is listed under two families");
  for (const family of FAMILIES) assert.ok(family.imports.length > 0, `${family.stack} has no import`);
});

test("Next has metrics for every family, so the fallback faces can be made", () => {
  for (const { stack, google } of FAMILIES) {
    const key = google.replace(/\s+/g, "").replace(/^./, (letter) => letter.toLowerCase());
    assert.ok(Object.keys(metrics).some((name) => name.toLowerCase() === key.toLowerCase()), `no metrics for ${stack} (${google})`);
  }
});

test("a template face names a listed family and a template that has a fallback file", () => {
  const stacks = new Set(FAMILIES.map((family) => family.stack));
  for (const { scope, template, file, faces } of TEMPLATE_FALLBACKS) {
    assert.match(file, /^font-fallbacks-[a-z]+\.css$/, `${scope} file name`);
    assert.ok(template.length > 0);
    for (const face of faces) {
      assert.ok(stacks.has(face.family), `${scope} lists ${face.family}, which is not a registered family`);
      assert.ok(face.regular !== undefined || face.heavy !== undefined || face.italic !== undefined || face.weights !== undefined, `${scope} ${face.family} has no measured size-adjust`);
      if (face.weights !== undefined) assert.ok(face.regular === undefined && face.heavy === undefined, `${scope} ${face.family} gives weights and also regular or heavy`);
      const values = [face.regular, face.heavy, face.italic, ...Object.values(face.weights ?? {})].filter((number) => number !== undefined);
      for (const value of values) assert.ok(value > 60 && value < 150, `${scope} ${face.family}: ${value} is not a plausible size-adjust`);
      for (const weight of Object.keys(face.weights ?? {}).map(Number)) assert.ok([...LIGHT_WEIGHTS, ...HEAVY_WEIGHTS].includes(weight), `${scope} ${face.family}: ${weight} is not a weight a face can stand for`);
    }
  }
});

test("every stack property is a custom property", () => {
  for (const property of STACK_PROPERTIES) assert.match(property, /^--font-[a-z-]+$/);
});

test("the generated fallback stylesheets match the registry", () => {
  const result = spawnSync("node", ["scripts/generate-font-fallbacks.mjs", "--check"], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test("the font gate passes on the project", () => {
  const result = spawnSync("node", ["scripts/check-font-registry.mjs"], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

/** The ascent, descent and line gap a face ends up with are its override times its size-adjust, and must be the web font's own. */
test("every fallback face reproduces its web font's ascent, descent and line gap", () => {
  const googleOf = new Map(FAMILIES.map((family) => [family.stack, family.google]));
  const files = readdirSync("src/app").filter((name) => /^font-fallbacks(-[a-z]+)?\.css$/.test(name));
  assert.ok(files.length >= 2, "the fallback stylesheets are missing");
  let checked = 0;
  for (const file of files) {
    const css = readFileSync(`src/app/${file}`, "utf8");
    for (const [, body] of css.matchAll(/@font-face\s*\{([^}]*)\}/g)) {
      const name = /font-family:\s*"([^"]+)"/.exec(body)?.[1] ?? "";
      // "Inter Variable Fallback" belongs to "Inter Variable"; "Inter Variable Arcade Fallback" to "Inter Variable" too.
      const stack = [...googleOf.keys()].filter((candidate) => name.startsWith(`${candidate} `) && name.endsWith(" Fallback")).sort((a, b) => b.length - a.length)[0];
      const google = stack === undefined ? undefined : googleOf.get(stack);
      assert.ok(google, `${file}: ${name} does not belong to a registered family`);
      const key = google.replace(/\s+/g, "").replace(/^./, (letter) => letter.toLowerCase());
      const entry = metrics[key];
      const value = (property) => Number(new RegExp(`${property}:\\s*([0-9.]+)%`).exec(body)?.[1]);
      const sizeAdjust = value("size-adjust") / 100;
      for (const [property, expected] of [["ascent-override", entry.ascent], ["descent-override", Math.abs(entry.descent)], ["line-gap-override", entry.lineGap]]) {
        const effective = (value(property) / 100) * sizeAdjust;
        const wanted = expected / entry.unitsPerEm;
        // Never below the web font's figure, and above it by no more than the 0.1 percent rounding margin of the ascent and the descent.
        const margin = property === "line-gap-override" ? 0 : wanted * 0.0015;
        assert.ok(effective >= wanted - 0.0001 && effective <= wanted + margin + 0.0001, `${file}: ${name} ${property} gives ${(effective * 100).toFixed(2)}% of the font size, the web font has ${(wanted * 100).toFixed(2)}%`);
      }
      checked += 1;
    }
  }
  assert.ok(checked > 40, `only ${checked} faces were checked`);
});

test("a measured width belongs to a listed family and lies within a plausible range", () => {
  const families = new Set(FAMILIES.map((family) => family.stack));
  const MIN_PERCENT = 60;
  const MAX_PERCENT = 150;
  for (const [family, widths] of Object.entries(MEASURED)) {
    assert.ok(families.has(family), `MEASURED lists ${family}, which is not a registered family`);
    for (const [kind, value] of Object.entries(widths)) {
      assert.ok(
        value >= MIN_PERCENT && value <= MAX_PERCENT,
        `${family} ${kind} is ${value}%, outside ${MIN_PERCENT} to ${MAX_PERCENT}%`,
      );
    }
  }
});

test("the measured widths by weight belong to listed families, to weights a face can stand for, and to a plausible range", () => {
  const families = new Set(FAMILIES.map((family) => family.stack));
  for (const [family, byWeight] of Object.entries(MEASURED_BY_WEIGHT)) {
    assert.ok(families.has(family), `MEASURED_BY_WEIGHT lists ${family}, which is not a registered family`);
    assert.ok(Object.keys(byWeight).length > 0, `${family} has no weight`);
    for (const [weight, value] of Object.entries(byWeight)) {
      assert.ok([...LIGHT_WEIGHTS, ...HEAVY_WEIGHTS].includes(Number(weight)), `${family}: ${weight} is not a weight a face can stand for`);
      assert.ok(value > 60 && value < 150, `${family} ${weight}: ${value}% is not a plausible size-adjust`);
    }
  }
});

test("a parity calibration replaces a fitted figure that exists, stays near it, and is written into the generated faces", () => {
  // A calibrated figure is a correction of the fit, not a replacement of it: far from the fit means the wrong face or a typing error.
  const MAX_DISTANCE_PERCENT = 3;
  const families = new Set(FAMILIES.map((family) => family.stack));
  const css = readFileSync("src/app/font-fallbacks.css", "utf8");
  for (const [family, byWeight] of Object.entries(PARITY_CALIBRATION)) {
    assert.ok(families.has(family), `PARITY_CALIBRATION lists ${family}, which is not a registered family`);
    for (const [weight, value] of Object.entries(byWeight)) {
      const fitted = MEASURED_BY_WEIGHT[family]?.[weight];
      assert.ok(fitted !== undefined, `${family} ${weight}: there is no fitted figure to correct`);
      assert.ok(Math.abs(value - fitted) <= MAX_DISTANCE_PERCENT, `${family} ${weight}: ${value}% is more than ${MAX_DISTANCE_PERCENT} points from the fit ${fitted}%`);
    }
    const written = [...css.matchAll(/size-adjust:\s*([\d.]+)%/g)].map((match) => Number(match[1]));
    for (const value of Object.values(byWeight)) assert.ok(written.includes(value), `${family}: ${value}% is not in src/app/font-fallbacks.css, run npm run fonts`);
  }
});

test("a template's calibrated figures replace fitted weights of the same face and are written into its file", () => {
  const MAX_DISTANCE_PERCENT = 3;
  for (const { file, faces } of TEMPLATE_FALLBACKS) {
    const css = readFileSync(`src/app/${file}`, "utf8");
    const written = [...css.matchAll(/size-adjust:\s*([\d.]+)%/g)].map((match) => Number(match[1]));
    for (const { family, weights = {}, calibrated = {} } of faces) {
      for (const [weight, value] of Object.entries(calibrated)) {
        assert.ok(weights[weight] !== undefined, `${file} ${family} ${weight}: there is no fitted figure to correct`);
        assert.ok(Math.abs(value - weights[weight]) <= MAX_DISTANCE_PERCENT, `${file} ${family} ${weight}: ${value}% is more than ${MAX_DISTANCE_PERCENT} points from the fit ${weights[weight]}%`);
        assert.ok(written.includes(value), `${file}: ${value}% is not written, run npm run fonts`);
      }
    }
  }
});

test("each weight of a family's fallback is served by exactly one face", () => {
  // Two faces of one family that cover the same weight make the browser choose between them by its own rule.
  const files = readdirSync("src/app").filter((name) => /^font-fallbacks(-[a-z]+)?\.css$/.test(name));
  for (const file of files) {
    const css = readFileSync(`src/app/${file}`, "utf8");
    const covered = new Map();
    for (const [, body] of css.matchAll(/@font-face\s*\{([^}]*)\}/g)) {
      const name = /font-family:\s*"([^"]+)"/.exec(body)?.[1] ?? "";
      const style = /font-style:\s*(\w+)/.exec(body)?.[1] ?? "normal";
      const range = /font-weight:\s*(\d+)(?:\s+(\d+))?/.exec(body);
      const from = range ? Number(range[1]) : 400;
      const to = range ? Number(range[2] ?? range[1]) : 400;
      // Faces limited to other characters (a role's space face) do not compete with the face of the letters: they win the characters they name.
      const limit = /unicode-range:\s*([^;]+);/.exec(body)?.[1].trim() ?? "";
      const key = `${name}|${style}|${limit}`;
      for (const taken of covered.get(key) ?? []) {
        // A face without a weight is the regular face; the weighted faces of the same family may start above it (the legacy pair).
        const overlaps = from <= taken.to && taken.from <= to;
        const legacyPair = (!range && taken.from >= 600) || (taken.legacy && from >= 600);
        assert.ok(!overlaps || legacyPair, `${file}: ${name} ${style} has two faces that cover weight ${Math.max(from, taken.from)}`);
      }
      covered.set(key, [...(covered.get(key) ?? []), { from, to, legacy: !range }]);
    }
  }
});

test("a role gives one element a face of its own: its template, font, weights and figures are plausible, and its space face never comes before its letters", () => {
  const stacks = new Set(FAMILIES.map((family) => family.stack));
  const hooks = ROLE_FALLBACKS.roles.map(({ hook }) => hook);
  assert.equal(new Set(hooks).size, hooks.length, "a role is listed twice");
  for (const { hook, template, property, family, weights } of ROLE_FALLBACKS.roles) {
    assert.match(hook, new RegExp(`^${template}-[a-z0-9]+(-[a-z0-9]+)*$`), `${hook} does not start with its template`);
    assert.ok(STACK_PROPERTIES.includes(property), `${hook} names ${property}, which is not a stack property`);
    assert.ok(stacks.has(family), `${hook} lists ${family}, which is not a registered family`);
    assert.ok(Object.keys(weights).length > 0, `${hook} has no weight`);
    for (const [weight, figures] of Object.entries(weights)) {
      assert.ok([...LIGHT_WEIGHTS, ...HEAVY_WEIGHTS].includes(Number(weight)), `${hook}: ${weight} is not a weight a fallback face can stand for`);
      assert.ok(figures.main > 60 && figures.main < 150, `${hook} ${weight}: ${figures.main} is not a plausible size-adjust`);
      if (figures.space !== undefined) assert.ok(figures.space > 60 && figures.space < 150, `${hook} ${weight}: ${figures.space} is not a plausible size-adjust for the spaces`);
      for (const [character, figure] of Object.entries(figures.glyphs ?? {})) {
        assert.equal([...character].length, 1, `${hook} ${weight}: "${character}" is not one character`);
        assert.ok(figure > 60 && figure < 150, `${hook} ${weight}: ${figure} is not a plausible size-adjust for "${character}"`);
      }
    }
  }
  const css = readFileSync(`src/app/${ROLE_FALLBACKS.file}`, "utf8");
  const order = new Map();
  for (const [, body] of css.matchAll(/@font-face\s*\{([^}]*)\}/g)) {
    const name = /font-family:\s*"([^"]+)"/.exec(body)?.[1] ?? "";
    const ranged = /unicode-range:/.test(body);
    if (!ranged) assert.ok(!order.get(name), `${name}: a face of the letters comes after a face of the spaces, which would then lose them`);
    else order.set(name, true);
  }
});
