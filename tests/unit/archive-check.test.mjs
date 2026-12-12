import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

/** scripts/check-archive.mjs must accept a clean release and refuse each thing that must not travel. */
// The samples are put together here so that this file itself holds nothing that looks like a credential, and passes the check it tests.
const SAMPLE_SECRET = ["0123456789", "abcdef", "0123456789", "abcdef"].join("");
const SAMPLE_URL = ["postgres", "://", "admin", ":", "sample-pass", "@", "db.internal:5432/app"].join("");
const CLEAN = {
  "package.json": "{}",
  "package-lock.json": "{}",
  "src/app/page.tsx": 'export default function Page() { return null; }\n',
  "public/images/logo.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\"/>",
  // Two empty variables in a row: the empty value must not be read as the name on the next line.
  ".env.example": ["DATABASE_URL=postgresql://<user>:<password>@<host>:5432/<database>", "AUTH_SECRET=", "NEXTAUTH_SECRET=", ""].join("\n"),
  "docs/QUALITY-GATE.md": "# Quality gate\n",
  "scripts/quality-gate.mjs": "// gate\n",
  "playwright.config.ts": "export default {};\n",
};

function archive(extra = {}) {
  const dir = mkdtempSync(join(tmpdir(), "archive-test-"));
  const root = join(dir, "project");
  for (const [name, content] of Object.entries({ ...CLEAN, ...extra })) {
    const path = join(root, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
  const file = join(dir, "release.zip");
  const zip = spawnSync("zip", ["-qr", file, "project"], { cwd: dir });
  assert.equal(zip.status, 0, "zip must run");
  const result = spawnSync("node", ["scripts/check-archive.mjs", file], { encoding: "utf8" });
  rmSync(dir, { recursive: true, force: true });
  return result;
}

test("a clean release passes", () => {
  const result = archive();
  assert.equal(result.status, 0, result.stderr);
});

test("an environment file with values is refused", () => {
  const result = archive({ ".env.local": `${"AUTH_SECRET"}=${SAMPLE_SECRET}\n` });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /\.env\.local/);
});

test("a database password in source is refused", () => {
  const result = archive({ "src/lib/db.ts": `export const url = "${SAMPLE_URL}";\n` });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /possible credential in project\/src\/lib\/db\.ts|possible credential in src\/lib\/db\.ts/);
});

test("dependencies and build output are refused", () => {
  const result = archive({ "node_modules/left-pad/index.js": "module.exports = 1;\n", ".next/BUILD_ID": "x" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /node_modules/);
  assert.match(result.stderr, /\.next/);
});

test("a public file that the source points at must exist", () => {
  const result = archive({ "src/components/Logo.tsx": 'export const LOGO = "/images/missing-logo.png";\n' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /missing-logo\.png/);
});

test("a missing required file is reported", () => {
  const dir = mkdtempSync(join(tmpdir(), "archive-test-"));
  mkdirSync(join(dir, "project", "src"), { recursive: true });
  writeFileSync(join(dir, "project", "src", "a.ts"), "export {};\n");
  spawnSync("zip", ["-qr", join(dir, "release.zip"), "project"], { cwd: dir });
  const result = spawnSync("node", ["scripts/check-archive.mjs", join(dir, "release.zip")], { encoding: "utf8" });
  rmSync(dir, { recursive: true, force: true });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /missing: package\.json/);
});
