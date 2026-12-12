import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { loadSyntheticItalicExceptions, matchSyntheticItalic } from "../../scripts/lib/font-exceptions.mjs";
import { FAMILIES } from "../../scripts/font-registry.mjs";

/** The three the site owner approved on 2026-11-25. The list is closed: a fourth one needs the owner's approval and a change to this test. */
const APPROVED = [
  { id: "SI-001", template: "crimson", family: "Yellowtail", fontWeight: 400, element: "p.font-accent" },
  { id: "SI-002", template: "glacier", family: "Yellowtail", fontWeight: 400, element: "p.mt-6" },
  { id: "SI-003", template: "sendapp", family: "Bricolage Grotesque Variable", fontWeight: 700, element: "span.inline-block" },
];

const { approval, exceptions } = loadSyntheticItalicExceptions();

test("the list holds exactly the three approved synthetic italics", () => {
  assert.deepEqual(
    exceptions.map(({ id, template, family, fontWeight, element }) => ({ id, template, family, fontWeight, element })),
    APPROVED,
  );
  assert.ok(exceptions.every((entry) => entry.fontStyle === "italic"));
});

test("the approval is recorded with who gave it, when, and what was decided", () => {
  assert.match(approval.on, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(approval.by.length > 0);
  assert.match(approval.decision, /font-style: normal/);
});

test("every entry names a registered family that really has no italic face", () => {
  const registered = new Map(FAMILIES.map((family) => [family.stack, family.imports]));
  for (const entry of exceptions) {
    const imports = registered.get(entry.family);
    assert.ok(imports, `${entry.id}: ${entry.family} is not a registered family`);
    for (const specifier of imports) {
      // "@fontsource/yellowtail/400.css" -> the package folder and its files
      const [scope, name] = specifier.startsWith("@") ? specifier.split("/").slice(0, 2) : [undefined, specifier.split("/")[0]];
      const folder = `node_modules/${scope ? `${scope}/` : ""}${name}/files`;
      assert.ok(existsSync(folder), `${entry.id}: ${folder} is missing`);
      const italic = readdirSync(folder).filter((file) => /italic/i.test(file));
      assert.deepEqual(italic, [], `${entry.id}: ${entry.family} now ships italic files, so the exception is out of date and must be removed`);
    }
    // the stylesheets the site actually loads must not declare an italic face either
    const css = (readdirSync("src/app").filter((file) => file.endsWith(".css") && !file.startsWith("font-fallbacks")).map((file) => readFileSync(`src/app/${file}`, "utf8")).join("\n"));
    assert.ok(!new RegExp(`font-family:\\s*"${entry.family}"[^}]*font-style:\\s*italic`).test(css), `${entry.id}: a stylesheet declares an italic face of ${entry.family}`);
  }
});

test("an exception covers only the exact use it names", () => {
  const [crimson] = exceptions;
  const use = { family: "Yellowtail", style: "italic", weight: 400, element: "p.font-accent", text: "Hello, I'm" };
  assert.equal(matchSyntheticItalic(exceptions, "crimson", use)?.id, "SI-001");
  const near = [
    ["another template", "meadow", use],
    ["another family", "crimson", { ...use, family: "Inter Variable" }],
    ["another weight", "crimson", { ...use, weight: 700 }],
    ["upright text", "crimson", { ...use, style: "normal" }],
    ["another element", "crimson", { ...use, element: "h1.font-accent" }],
    ["another text", "crimson", { ...use, text: "Welcome" }],
  ];
  for (const [what, template, candidate] of near) assert.equal(matchSyntheticItalic(exceptions, template, candidate), undefined, `${what} must not be covered by ${crimson.id}`);
});

test("a malformed list is refused with the entry named", () => {
  assert.throws(() => loadSyntheticItalicExceptions("/nonexistent-folder"));
});
