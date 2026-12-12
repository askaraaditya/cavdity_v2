import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fontFilesFor } from "../../src/lib/fonts/template-fonts.ts";
import { FAMILIES } from "../../scripts/font-registry.mjs";

const fontFilesSource = readFileSync("src/lib/fonts/font-files.ts", "utf8");
const IMPORTS = [...fontFilesSource.matchAll(/^import \w+ from "([^"]+\.woff2)";$/gm)].map((match) => match[1]);
const KEYS = [...fontFilesSource.matchAll(/^ {2}"([^"]+)": \w+,$/gm)].map((match) => match[1]);
const tokens = JSON.parse(readFileSync("src/lib/generated/template-tokens.json", "utf8")).templates;
/** Appearance.ts pulls in modules the bare Node runner cannot resolve, so the lists are read from the sources they are declared in. */
const TEMPLATE_VALUES = Object.keys(tokens);
const THEME_BLOCK = readFileSync("src/lib/appearance.ts", "utf8").match(/export const THEME_OPTIONS = options\(\[([\s\S]*?)\] as const\)/)?.[1] ?? "";
const THEME_VALUES = [...THEME_BLOCK.matchAll(/value: "([a-z]+)"/g)].map((match) => match[1]);

/** The slug Fontsource gives a family in its file names ("Inter Tight" is inter-tight). */
const slug = (family) => family.toLowerCase().replace(/\s+/g, "-");
const SLUG_BY_STACK = new Map(FAMILIES.map(({ stack, google }) => [stack, slug(google)]));

/** The extra-large display stack some templates set; the token file does not carry it, so it is read from the template styles. */
const DISPLAY_XL_BY_TEMPLATE = new Map();
for (const file of ["templates.css", "templates-v3.css", "templates-extra.css"]) {
  const css = readFileSync(`src/app/${file}`, "utf8");
  for (const block of css.matchAll(/\[data-template="([a-z]+)"\][^{]*\{([^}]*)\}/g)) {
    const stack = block[2].match(/--font-display-xl:\s*([^;]+);/)?.[1];
    if (stack) DISPLAY_XL_BY_TEMPLATE.set(block[1], stack);
  }
}

const firstFamily = (stack) => stack.split(",")[0].trim().replace(/^"|"$/g, "");

/** The web families the font roles of a template name first. */
function roleFamilies(template) {
  const found = new Set();
  const stacks = ["--font-body", "--font-heading", "--font-accent"].map((property) => tokens[template].light[property]);
  if (DISPLAY_XL_BY_TEMPLATE.has(template)) stacks.push(DISPLAY_XL_BY_TEMPLATE.get(template));
  for (const stack of stacks) {
    const first = firstFamily(stack);
    if (SLUG_BY_STACK.has(first)) found.add(SLUG_BY_STACK.get(first));
  }
  return found;
}

/** The family a file belongs to, from its name: inter-tight-latin-wght-normal belongs to inter-tight. */
const familyOfFile = (file) => file.replace(/-latin-.*$/, "");

test("the lists the table is checked against were found", () => {
  assert.ok(TEMPLATE_VALUES.length >= 19, `only ${TEMPLATE_VALUES.length} templates were found in the tokens`);
  assert.ok(THEME_VALUES.includes("default") && THEME_VALUES.length >= 4, `the themes were not found: ${THEME_VALUES.join(",")}`);
});

test("every imported font file exists and is listed under the name Fontsource gives it", () => {
  assert.ok(IMPORTS.length > 0, "no font file is imported");
  assert.equal(IMPORTS.length, KEYS.length, "the imports and the FONT_FILES entries are not the same number");
  for (const path of IMPORTS) {
    assert.ok(existsSync(`node_modules/${path}`), `${path} is imported but is not installed`);
    const name = path.split("/").pop().replace(/\.woff2$/, "");
    assert.ok(KEYS.includes(name), `${name} is imported but has no entry in FONT_FILES`);
    assert.match(name, /-latin-/, `${name} is not the Latin subset`);
  }
});

test("the table lists every template, and every theme of the classic template, with files that exist", () => {
  for (const template of TEMPLATE_VALUES) {
    for (const theme of template === "classic" ? THEME_VALUES : ["default"]) {
      const files = fontFilesFor(template, theme);
      assert.ok(files.length > 0, `${template} ${theme} lists no font file`);
      assert.equal(new Set(files).size, files.length, `${template} ${theme} lists a file twice`);
      for (const file of files) assert.ok(KEYS.includes(file), `${template} ${theme} lists ${file}, which FONT_FILES does not have`);
    }
  }
});

test("a template preloads every family its font roles name first, and only registered families", () => {
  const registered = new Set(SLUG_BY_STACK.values());
  for (const template of TEMPLATE_VALUES) {
    const preloaded = new Set(fontFilesFor(template, "default").map(familyOfFile));
    for (const family of preloaded) assert.ok(registered.has(family), `${template} preloads ${family}, which is not a registered family`);
    for (const family of roleFamilies(template)) assert.ok(preloaded.has(family), `${template} names ${family} first in a font role but does not preload it`);
  }
});
