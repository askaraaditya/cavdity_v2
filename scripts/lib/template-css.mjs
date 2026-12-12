/**
 * Reads the real template stylesheets and replays the cascade the browser
 * applies to <html data-theme data-accent data-mode data-template>. Shared by
 * the contrast gate (check-contrast.mjs) and the design-token extraction
 * (extract-template-tokens.mjs), so both see exactly the same values and
 * there is no second copy of any palette.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
// Order matters: each file is loaded after the previous one, so its rules win ties on source order.
export const CSS_FILES = ["globals.css", "templates.css", "templates-extra.css", "templates-v2.css", "templates-v3.css"];
const cssPaths = CSS_FILES.map((file) => join(here, "..", "..", "src", "app", file));

/* ---------- parse top-level rule blocks ---------- */
const source = cssPaths.map((path) => readFileSync(path, "utf8")).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");

function topLevelBlocks(text) {
  const blocks = [];
  let depth = 0;
  let start = 0;
  let selectorStart = 0;
  let selector = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "{") {
      if (depth === 0) {
        selector = text.slice(selectorStart, i).trim();
        start = i + 1;
      }
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0) {
        blocks.push({ selector, body: text.slice(start, i) });
        selectorStart = i + 1;
      }
    } else if (ch === ";" && depth === 0) {
      selectorStart = i + 1;
    }
  }
  return blocks;
}

function declarations(body) {
  const out = {};
  for (const part of body.split(";")) {
    const idx = part.indexOf(":");
    if (idx === -1) continue;
    const name = part.slice(0, idx).trim();
    if (name.startsWith("--")) out[name] = part.slice(idx + 1).trim().replace(/\s+/g, " ");
  }
  return out;
}

/** Split a selector list on top-level commas (commas inside :is(...) stay). */
function splitSelectors(selector) {
  const parts = [];
  let depth = 0;
  let current = "";
  for (const ch of selector) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      parts.push(current.trim());
      current = "";
    } else current += ch;
  }
  parts.push(current.trim());
  return parts.filter(Boolean);
}

const rules = [];
topLevelBlocks(source).forEach((block, order) => {
  if (block.selector.startsWith("@")) return;
  const decls = declarations(block.body);
  if (Object.keys(decls).length === 0) return;
  for (const entry of splitSelectors(block.selector)) {
    rules.push({ entry, decls, order });
  }
});

/** Returns the cascade rank of a selector entry for this combo, or null when it does not apply. */
function applies(entry, combo) {
  const theme = /\[data-theme="([a-z]+)"\]/.exec(entry)?.[1];
  const accent = /\[data-accent="([a-z]+)"\]/.exec(entry)?.[1];
  const template = /\[data-template="([a-z]+)"\]/.exec(entry)?.[1];
  const dark = entry.includes('[data-mode="dark"]');
  if (entry.includes("[data-components")) return null;
  // A template rule only applies to its own template; a look without a template ignores them all.
  if (template && template !== combo.template) return null;
  if (entry.startsWith(":root[data-mode") && entry.includes(":not([data-accent])")) return null;
  if (entry === "[data-theme]") return null;
  if (theme && theme !== combo.theme) return null;
  if (accent && accent !== combo.accent) return null;
  if (!theme && !accent && !template && entry !== ":root") return null;
  if (dark && combo.mode !== "dark") return null;
  return dark ? 1 : 0;
}

export function resolveTokens(combo) {
  const matching = rules
    .map((rule) => ({ rule, rank: applies(rule.entry, combo) }))
    .filter((item) => item.rank !== null)
    .sort((a, b) => a.rank - b.rank || a.rule.order - b.rule.order);
  const tokens = {};
  for (const { rule } of matching) Object.assign(tokens, rule.decls);
  return tokens;
}


export function resolveVar(tokens, name, depth = 0) {
  const raw = tokens[name];
  if (raw === undefined || depth > 8) return null;
  const ref = /^var\((--[a-z0-9-]+)\)$/.exec(raw);
  return ref ? resolveVar(tokens, ref[1], depth + 1) : raw;
}

