import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const registry = JSON.parse(readFileSync("src/lib/fonts/optional-faces.json", "utf8"));
const css = readFileSync("src/app/font-optional.css", "utf8");

test("the font display gate passes on the project", () => {
  const result = spawnSync("npx", ["tsx", "scripts/check-font-display.ts"], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test("the optional stylesheet is what the generator writes", () => {
  const result = spawnSync("node", ["scripts/generate-optional-fonts.mjs", "--check"], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test("every face in the optional stylesheet is an alias family loaded with optional, never with swap", () => {
  const faces = [...css.matchAll(/@font-face\s*{([^}]*)}/g)].map((match) => match[1]);
  assert.ok(faces.length > 10, `only ${faces.length} faces`);
  for (const body of faces) {
    const family = /font-family:\s*"([^"]+)"/.exec(body)?.[1] ?? "";
    assert.ok(family.endsWith(" Optional"), `${family} is not an alias family`);
    assert.match(body, /font-display:\s*optional/, `${family} is not loaded with optional`);
    assert.doesNotMatch(body, /font-display:\s*(swap|auto|block|fallback)/, `${family} also names another display`);
  }
});

test("only the listed templates get a block, and the alias reaches only the fonts the list names", () => {
  const selectors = [...css.matchAll(/^(html[^{]+)\{/gm)].map((match) => match[1].trim());
  const expected = new Set(registry.entries.map((entry) => (entry.template === "classic" ? `html:not([data-template])[data-theme="${entry.theme}"]` : `html[data-template="${entry.template}"]`)));
  assert.deepEqual(new Set(selectors), expected);
  for (const [, block] of css.matchAll(/^html[^{]+\{([^}]*)\}/gm)) {
    for (const [, family] of block.matchAll(/"([^"]+ Optional)"/g)) {
      assert.ok(registry.entries.some((entry) => `${entry.family} Optional` === family), `${family} is used but not listed`);
    }
  }
});

test("a stack that uses an alias is followed by the family's fallback face, or by another stack as it was before", () => {
  for (const [, block] of css.matchAll(/^html[^{]+\{([^}]*)\}/gm)) {
    for (const [, name, stack] of block.matchAll(/(--[a-z-]+):\s*([^;]+);/g)) {
      for (const [, family] of stack.matchAll(/"([^"]+) Optional"/g)) {
        assert.match(stack, new RegExp(`"${family} Optional",\\s*("${family}[^"]*Fallback"|var\\()`), `${name}: ${family} Optional is not followed by its fallback face or another stack`);
      }
    }
  }
});

test("the policy stays targeted: fewer than half the templates, and at most two fonts each", () => {
  const perTemplate = new Map();
  for (const entry of registry.entries) perTemplate.set(entry.template, (perTemplate.get(entry.template) ?? 0) + 1);
  assert.ok(perTemplate.size < 19 / 2, `${perTemplate.size} templates`);
  for (const [template, count] of perTemplate) assert.ok(count <= 2, `${template} lists ${count} fonts`);
});
