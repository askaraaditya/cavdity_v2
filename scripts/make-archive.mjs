/**
 * Builds the release archive from the working tree and checks it: node scripts/make-archive.mjs [output.zip]
 *
 * What goes in is the source a build needs and the documentation and tests that belong to it. What stays out is anything that is
 * generated (dependencies, build output, test output, the type-check cache), anything local (environment files with values, logs,
 * editor and OS files) and anything that must never travel (keys, certificates). The list is explicit, so a new file is in the
 * archive unless this list names it, and `scripts/check-archive.mjs` then fails the archive when a credential or a forbidden file got in.
 *
 * The archive has one top-level folder, `cavdity-portfolio`. The script ends with the archive check and exits with its result.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync, statSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";

const ROOT = process.cwd();
const FOLDER = "cavdity-portfolio";
const output = resolve(process.argv[2] ?? join(ROOT, "..", "cavdity-portfolio-production.zip"));

/** zip -x patterns, relative to the folder inside the archive. */
const EXCLUDE = [
  "node_modules/*",
  ".next/*",
  "out/*",
  "build/*",
  "coverage/*",
  "quality-report/*",
  "test-results/*",
  "playwright-report/*",
  ".vercel/*",
  ".git/*",
  ".env",
  ".env.local",
  ".env.production",
  ".env.development",
  ".env.test",
  "*.log",
  "*.pem",
  "*.tsbuildinfo",
  "*__pycache__/*",
  "*.pyc",
  "*/.DS_Store",
  ".DS_Store",
];

if (!existsSync(join(ROOT, "package.json")) || !existsSync(join(ROOT, "src"))) {
  process.stderr.write("Run this from the project root (the folder with package.json).\n");
  process.exit(2);
}
if (!existsSync(join(ROOT, ".env.example"))) {
  process.stderr.write(".env.example is missing: the archive has to say which variables a deployment needs.\n");
  process.exit(2);
}

// zip stores paths as given, so a link named after the folder lets the archive carry one top-level folder without copying the tree.
const staging = mkdtempSync(join(tmpdir(), "make-archive-"));
try {
  symlinkSync(ROOT, join(staging, FOLDER), "dir");
  rmSync(output, { force: true });
  const args = ["-q", "-r", "-X", output, FOLDER, "-x", ...EXCLUDE.map((pattern) => `${FOLDER}/${pattern}`)];
  const zip = spawnSync("zip", args, { cwd: staging, encoding: "utf8" });
  if (zip.status !== 0) {
    process.stderr.write(`zip failed: ${(zip.stdout + zip.stderr).trim()}\n`);
    process.exit(1);
  }
} finally {
  rmSync(staging, { recursive: true, force: true });
}

const size = statSync(output).size;
process.stdout.write(`${basename(output)}: ${(size / 1024 / 1024).toFixed(1)} MB, ${readdirSync(ROOT).length} entries at the top of the tree\n`);
const check = spawnSync("node", [join(ROOT, "scripts", "check-archive.mjs"), output], { stdio: "inherit" });
process.exit(check.status ?? 1);
