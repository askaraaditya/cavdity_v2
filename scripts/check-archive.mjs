/**
 * Checks a release archive: node scripts/check-archive.mjs <file.zip>
 *
 * It must be a sound ZIP with one top-level folder; hold what a build needs (package files, source, public, the example environment
 * file); hold nothing that must not travel (environment files with values, dependencies, build output, keys, logs); contain no
 * credential in any text file; and every public file the source points at must be in it.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";

const file = process.argv[2];
if (!file || !existsSync(file)) {
  process.stderr.write("usage: node scripts/check-archive.mjs <file.zip>\n");
  process.exit(2);
}

const problems = [];
const say = (text) => process.stdout.write(`${text}\n`);

const test = spawnSync("unzip", ["-tq", file], { encoding: "utf8" });
if (test.status !== 0) problems.push(`the archive failed its integrity test: ${(test.stdout + test.stderr).trim().split("\n").pop()}`);

const dir = mkdtempSync(join(tmpdir(), "archive-check-"));
try {
  const extract = spawnSync("unzip", ["-q", file, "-d", dir], { encoding: "utf8" });
  if (extract.status !== 0) {
    problems.push(`the archive could not be extracted: ${extract.stderr.trim()}`);
  } else {
    const top = readdirSync(dir);
    if (top.length !== 1 || !statSync(join(dir, top[0])).isDirectory()) problems.push(`expected one top-level folder, found: ${top.join(", ")}`);
    const root = join(dir, top[0] ?? "");

    for (const required of ["package.json", "package-lock.json", "src", "public", ".env.example", "docs/QUALITY-GATE.md", "scripts/quality-gate.mjs", "playwright.config.ts"]) {
      if (!existsSync(join(root, required))) problems.push(`missing: ${required}`);
    }

    const files = [];
    const walk = (folder) => {
      for (const name of readdirSync(folder)) {
        const path = join(folder, name);
        if (statSync(path).isDirectory()) walk(path);
        else files.push(path);
      }
    };
    walk(root);

    const forbidden = [/(^|\/)\.env($|\.local$|\.production$|\.development$)/, /(^|\/)node_modules\//, /(^|\/)\.next\//, /\.pem$/, /(^|\/)id_(rsa|ed25519)/, /\.log$/, /(^|\/)quality-report\/site-snapshot\.json$/, /(^|\/)__pycache__\//, /\.pyc$/];
    const secret = [/postgres(ql)?:\/\/[^\s:@]+:[^\s@]{3,}@/i, /AUTH_SECRET[ \t]*=[ \t]*\S{8,}/, /(api[_-]?key|secret|token|password)\s*[:=]\s*["'][A-Za-z0-9_\-/+]{16,}["']/i, /sk-[A-Za-z0-9]{20,}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/];
    const textFile = /\.(ts|tsx|js|mjs|cjs|json|css|md|txt|yml|yaml|env|example|sql|html|svg)$/i;
    for (const path of files) {
      const name = relative(root, path);
      if (forbidden.some((pattern) => pattern.test(name))) problems.push(`must not be in the archive: ${name}`);
      if (textFile.test(name) && statSync(path).size < 4 * 1024 * 1024) {
        const text = readFileSync(path, "utf8");
        for (const pattern of secret) {
          // The example environment file and the docs name the variables without values; a match there is a value only when it is not a placeholder.
          const match = pattern.exec(text);
          if (match && !/(example|placeholder|changeme|your[-_ ]|xxxx|<[^>]+>|\$\{)/i.test(match[0])) problems.push(`possible credential in ${name}`);
        }
      }
    }

    // Every public file that the source points at must exist.
    const publicRefs = /["'`](\/(?:images|fonts|icons|uploads|brand)\/[A-Za-z0-9_./-]+\.[a-z0-9]+)["'`]/g;
    for (const path of files.filter((entry) => /\/src\/.*\.(ts|tsx|css)$/.test(entry))) {
      for (const match of readFileSync(path, "utf8").matchAll(publicRefs)) {
        if (match[1].startsWith("/uploads/")) continue;
        if (!existsSync(join(root, "public", match[1]))) problems.push(`${relative(root, path)} points at ${match[1]}, which is not in public/`);
      }
    }
    say(`${files.length} files checked`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}

if (problems.length > 0) {
  for (const problem of problems) process.stderr.write(`FAIL ${problem}\n`);
  process.exit(1);
}
say("OK archive is sound, complete and free of environment files, dependencies and credentials");
