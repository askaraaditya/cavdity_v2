#!/usr/bin/env node
/**
 * Writes src/lib/generated/template-tokens.json: the design tokens of every
 * template, read from the real stylesheets by replaying the browser's cascade
 * (scripts/lib/template-css.mjs). The Design Inspector of the Template Manager
 * shows these values, so what it shows can never differ from what the site
 * paints.
 *
 *   npm run tokens            rewrite the file
 *   npm run tokens -- --check fail when the file is out of date
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { CSS_FILES, resolveTokens, resolveVar } from "./lib/template-css.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const outPath = join(here, "..", "src", "lib", "generated", "template-tokens.json");

const TEMPLATES = ["classic", "canopy", "sendapp", "pipe", "sketch", "cape", "voltage", "atelier", "cobalt", "crimson", "folio", "ember", "float", "showcase", "arcade", "lineup", "glacier", "meadow", "voyage"];
const MODES = ["light", "dark"];

/** The tokens the inspector shows, grouped as the design system types are. */
export const TOKEN_NAMES = [
  "--color-bg", "--color-bg-elevated", "--color-surface", "--color-text", "--color-text-muted", "--color-text-subtle",
  "--color-primary", "--color-on-primary", "--color-accent", "--color-link", "--color-border", "--color-border-strong",
  "--color-success", "--color-danger",
  "--band-bg", "--band-bg-end", "--band-text", "--band-text-muted", "--band-highlight", "--band-surface", "--band-on-surface",
  "--font-heading", "--font-body", "--font-accent", "--display-weight", "--heading-tracking", "--display-transform",
  "--radius-sm", "--radius-md", "--radius-lg", "--radius-xl",
  "--tpl-container", "--tpl-nav-height", "--tpl-section-gap", "--tpl-pad",
  "--tpl-motion-duration", "--tpl-motion-ease", "--tpl-motion-stagger", "--tpl-hover-duration",
];

function tokensFor(template, mode) {
  // "classic" sets no data-template: it is the default theme with the blue accent, as the live site renders it.
  const combo = { theme: "default", accent: "blue", mode, template: template === "classic" ? undefined : template };
  const resolved = resolveTokens(combo);
  const out = {};
  for (const name of TOKEN_NAMES) {
    const value = resolveVar(resolved, name);
    if (value !== null && value !== undefined) out[name] = value;
  }
  return out;
}

export function buildTokens() {
  const templates = {};
  for (const template of TEMPLATES) {
    templates[template] = {};
    for (const mode of MODES) templates[template][mode] = tokensFor(template, mode);
  }
  return { generatedFrom: CSS_FILES.map((file) => `src/app/${file}`), templates };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = `${JSON.stringify(buildTokens(), null, 2)}\n`;
  if (process.argv.includes("--check")) {
    const current = existsSync(outPath) ? readFileSync(outPath, "utf8") : "";
    if (current !== text) {
      console.error("template-tokens.json is out of date. Run: npm run tokens");
      process.exit(1);
    }
    console.log("template-tokens.json is up to date.");
  } else {
    writeFileSync(outPath, text);
    console.log(`Wrote ${outPath}`);
  }
}
