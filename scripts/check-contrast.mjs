#!/usr/bin/env node
/**
 * Verifies WCAG AA contrast for every theme x mode x accent combination
 * defined in src/app/globals.css.
 *
 * It reads the real stylesheet (no duplicated palette), replays the same
 * cascade the browser applies to <html data-theme data-accent data-mode>,
 * and checks the text roles the UI actually uses against every surface they
 * can sit on. Exit code 1 if anything is below its threshold.
 *
 *   npm run check:contrast            summary, failures only
 *   npm run check:contrast -- --all   every measured pair
 */
import { resolveTokens, resolveVar } from "./lib/template-css.mjs";

const showAll = process.argv.includes("--all");

const THEMES = ["default", "brutal", "aurora", "editorial"];
const TEMPLATES = ["canopy", "sendapp", "pipe", "sketch", "cape", "voltage", "atelier", "cobalt", "crimson", "folio", "ember", "float", "showcase", "arcade", "lineup", "glacier", "meadow", "voyage"];
/** Which decorative fills each template's components put --deco-ink text on. */
const DECO_TEXT_FILLS = {
  sendapp: ["pink", "coral"],
  sketch: ["pink", "coral", "yellow"],
  voltage: ["pink"],
  crimson: ["pink"],
};
const ACCENTS = ["blue", "violet", "emerald", "amber", "rose", "ink"];
const MODES = ["light", "dark"];
const AA_TEXT = 4.5;
const AA_UI = 3;

/* ---------- colour maths ---------- */
function parseColor(value) {
  const v = value.trim();
  let m = /^#([0-9a-f]{3})$/i.exec(v);
  if (m) return { r: parseInt(m[1][0] + m[1][0], 16), g: parseInt(m[1][1] + m[1][1], 16), b: parseInt(m[1][2] + m[1][2], 16), a: 1 };
  m = /^#([0-9a-f]{6})$/i.exec(v);
  if (m) return { r: parseInt(m[1].slice(0, 2), 16), g: parseInt(m[1].slice(2, 4), 16), b: parseInt(m[1].slice(4, 6), 16), a: 1 };
  m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(v);
  if (m) return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
  return null;
}

function color(tokens, name) {
  const raw = resolveVar(tokens, name);
  return raw ? parseColor(raw) : null;
}

function over(top, bottom) {
  const a = top.a;
  return { r: top.r * a + bottom.r * (1 - a), g: top.g * a + bottom.g * (1 - a), b: top.b * a + bottom.b * (1 - a), a: 1 };
}

/** A mix of two opaque colours, `share` of the first. Matches color-mix(in srgb) closely enough for a contrast gate. */
function mix(first, second, share) {
  return { r: first.r * share + second.r * (1 - share), g: first.g * share + second.g * (1 - share), b: first.b * share + second.b * (1 - share), a: 1 };
}

function luminance({ r, g, b }) {
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function ratio(fg, bg) {
  const l1 = luminance(fg);
  const l2 = luminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/* ---------- checks ---------- */
const failures = [];
let measured = 0;

function check(label, fg, bg, min, combo) {
  if (!fg || !bg) {
    failures.push({ combo, label, note: "token missing or not a plain colour" });
    return;
  }
  const value = ratio(fg, bg);
  measured++;
  const ok = value >= min;
  if (!ok) failures.push({ combo, label, value, min });
  if (showAll) console.log(`${ok ? "ok  " : "FAIL"} ${combo.theme}/${combo.mode}/${combo.accent}  ${label}  ${value.toFixed(2)} (min ${min})`);
}

for (const theme of THEMES) {
  for (const mode of MODES) {
    for (const accent of ACCENTS) {
      const combo = { theme, mode, accent };
      const t = resolveTokens(combo);
      const bg = color(t, "--color-bg");
      const glass = color(t, "--color-surface-glass");
      const surfaces = {
        bg,
        "bg-elevated": color(t, "--color-bg-elevated"),
        surface: color(t, "--color-surface"),
        "glass-over-bg": glass && bg ? over(glass, bg) : null,
      };

      for (const [surfaceName, surface] of Object.entries(surfaces)) {
        for (const role of ["--color-text", "--color-text-muted", "--color-text-subtle", "--color-link", "--color-link-2"]) {
          check(`${role.slice(8)} on ${surfaceName}`, color(t, role), surface, AA_TEXT, combo);
        }
      }

      // Status badges are text on a 10% tint of their own colour.
      for (const role of ["--color-success", "--color-danger"]) {
        const fg = color(t, role);
        for (const base of ["bg", "surface"]) {
          const baseColor = surfaces[base];
          if (fg && baseColor) check(`${role.slice(8)} badge on ${base}`, fg, over({ ...fg, a: 0.1 }, baseColor), AA_TEXT, combo);
        }
      }

      const onPrimary = color(t, "--color-on-primary");
      for (const fill of ["--color-primary", "--color-primary-hover", "--color-accent"]) {
        check(`on-primary on ${fill.slice(8)}`, onPrimary, color(t, fill), AA_TEXT, combo);
      }

      // Where a theme draws structure with a strong border, it must be visible against the page.
      check("border-strong on bg", color(t, "--color-border-strong"), bg, AA_UI, combo);
    }
  }
}

/* ---------- templates: they carry their own accent, so one pass per mode ---------- */
for (const template of TEMPLATES) {
  for (const mode of MODES) {
    const combo = { theme: "default", mode, accent: "blue", template };
    const label = (text) => text;
    const t = resolveTokens(combo);
    const bg = color(t, "--color-bg");
    const glass = color(t, "--color-surface-glass");
    const surfaces = {
      bg,
      "bg-elevated": color(t, "--color-bg-elevated"),
      surface: color(t, "--color-surface"),
      "glass-over-bg": glass && bg ? over(glass, bg) : null,
    };
    const tag = { ...combo, theme: `tpl:${template}`, accent: "-" };

    for (const [surfaceName, surface] of Object.entries(surfaces)) {
      for (const role of ["--color-text", "--color-text-muted", "--color-text-subtle", "--color-link", "--color-link-2"]) {
        check(label(`${role.slice(8)} on ${surfaceName}`), color(t, role), surface, AA_TEXT, tag);
      }
    }
    for (const role of ["--color-success", "--color-danger"]) {
      const fg = color(t, role);
      for (const base of ["bg", "surface"]) {
        const baseColor = surfaces[base];
        if (fg && baseColor) check(`${role.slice(8)} badge on ${base}`, fg, over({ ...fg, a: 0.1 }, baseColor), AA_TEXT, tag);
      }
    }
    const onPrimary = color(t, "--color-on-primary");
    for (const fill of ["--color-primary", "--color-primary-hover", "--color-accent"]) {
      check(`on-primary on ${fill.slice(8)}`, onPrimary, color(t, fill), AA_TEXT, tag);
    }
    check("border-strong on bg", color(t, "--color-border-strong"), bg, AA_UI, tag);

    // The secondary button paints its own fill (a token) and keeps the page's text colour on it.
    // A fill that is not a plain colour (a colour-mix) is skipped: it is a tint of the page itself.
    const secondaryFill = color(t, "--btn-secondary-bg");
    if (secondaryFill && bg) check("text on secondary button", color(t, "--color-text"), over(secondaryFill, bg), AA_TEXT, tag);

    // The band: hero, call to action and footer. Text must read on BOTH ends of its gradient.
    for (const end of ["--band-bg", "--band-bg-end"]) {
      const base = color(t, end);
      for (const role of ["--band-text", "--band-text-muted", "--band-highlight"]) {
        check(`${role.slice(2)} on ${end.slice(2)}`, color(t, role), base, AA_TEXT, tag);
      }
      const surface = color(t, "--band-surface");
      const onSurface = color(t, "--band-on-surface");
      if (surface && base && onSurface) check(`band-on-surface on band-surface over ${end.slice(2)}`, onSurface, over(surface, base), AA_TEXT, tag);
    }

    // Section skins (template-sections.css). A card on a band keeps its own surface and draws
    // muted text as a mix of its ink and that surface; a tint panel is the primary colour at 6%
    // over the page, with the page's own text roles on top.
    const bandSurface = color(t, "--band-surface");
    const bandInk = color(t, "--band-on-surface");
    for (const end of ["--band-bg", "--band-bg-end"]) {
      const base = color(t, end);
      if (!bandSurface || !bandInk || !base) continue;
      const cardBase = over(bandSurface, base);
      for (const share of [0.76, 0.68]) {
        check(`card muted text (${Math.round(share * 100)}% ink) on band card over ${end.slice(2)}`, mix(bandInk, cardBase, share), cardBase, AA_TEXT, tag);
      }
    }
    const primary = color(t, "--color-primary");
    if (primary && bg) {
      const tint = mix(primary, bg, 0.06);
      for (const role of ["--color-text", "--color-text-muted", "--color-text-subtle", "--color-link"]) {
        check(`${role.slice(8)} on tint panel`, color(t, role), tint, AA_TEXT, tag);
      }
    }

    // Sendapp paints two of its panels in decorative colours instead of the primary.
    for (const [fill, share] of template === "sendapp" ? (mode === "dark" ? [["pink", 0.12], ["yellow", 0.12]] : [["pink", 0.26], ["yellow", 0.3]]) : []) {
      const deco = color(t, `--deco-${fill}`);
      if (!deco || !bg) continue;
      const panel = mix(deco, bg, share);
      for (const role of ["--color-text", "--color-text-muted", "--color-text-subtle"]) {
        check(`${role.slice(8)} on sendapp ${fill} panel`, color(t, role), panel, AA_TEXT, tag);
      }
    }

    // Arcade paints its project cards as gradients with their own ink; the ink must read on both ends of every card.
    if (template === "arcade") {
      for (let n = 1; n <= 5; n++) {
        for (const end of [`--arc-c${n}`, `--arc-c${n}-end`]) {
          check(`arcade card ${n} ink on ${end.slice(2)}`, color(t, `--arc-c${n}-ink`), color(t, end), AA_TEXT, tag);
        }
      }
    }

    // Glacier's growth figures sit on white chips; the loss colour is kept for completeness of the token pair.
    if (template === "glacier") {
      check("growth figure on surface", color(t, "--gla-up"), color(t, "--color-surface"), AA_TEXT, tag);
    }

    // Voyage and Meadow set their headline straight on a painted sky: the text must read on every stop of it.
    if (template === "voyage") {
      for (const stop of ["--voy-sky-top", "--voy-sky-mid", "--voy-sky-low"]) {
        check(`voyage headline ink on ${stop.slice(2)}`, color(t, "--voy-ink"), color(t, stop), AA_TEXT, tag);
      }
    }
    if (template === "meadow") {
      for (const stop of ["--mea-sky-top", "--mea-sky-mid", "--mea-sky-horizon"]) {
        check(`meadow text on ${stop.slice(2)}`, color(t, "--color-text"), color(t, stop), AA_TEXT, tag);
        // The serif accent under the name is display-size (24px and up), so the large-text ratio applies.
        check(`meadow serif accent on ${stop.slice(2)}`, color(t, "--color-link"), color(t, stop), AA_UI, tag);
      }
    }
    // Lineup's pastel pills carry dark ink; every fill must hold it.
    if (template === "lineup") {
      for (const fill of ["coral", "white", "cream", "periwinkle", "sky", "peach", "mint"]) {
        check(`lineup pill ink on lin-${fill}`, color(t, "--lin-pill-ink"), color(t, `--lin-${fill}`), AA_TEXT, tag);
      }
      // The Gantt bars of the Process section: white on the blue bar, the dark ink on the other three.
      check("lineup bar text (white) on lin-bar-blue", color(t, "--lin-white"), color(t, "--lin-bar-blue"), AA_TEXT, tag);
      for (const fill of ["mint", "peach", "violet"]) {
        check(`lineup bar ink on lin-bar-${fill}`, color(t, "--lin-pill-ink"), color(t, `--lin-bar-${fill}`), AA_TEXT, tag);
      }
    }

    // A highlighted title word that sits on a filled pill.
    const hlBg = color(t, "--title-hl-bg");
    if (hlBg && hlBg.a > 0) {
      const hlColor = resolveVar(t, "--title-hl-color") === "inherit" ? color(t, "--color-text") : color(t, "--title-hl-color");
      check("title-highlight on its pill", hlColor, over(hlBg, bg), AA_TEXT, tag);
    } else {
      const hlRaw = resolveVar(t, "--title-hl-color");
      if (hlRaw && hlRaw !== "inherit") check("title-highlight on bg", color(t, "--title-hl-color"), bg, AA_TEXT, tag);
    }

    // The main button on a band (hero, call to action) uses its own fill and text pair.
    check("band-cta-fg on band-cta-bg", color(t, "--band-cta-fg"), color(t, "--band-cta-bg"), AA_TEXT, tag);

    // Pills and labels drawn in a template's decorative colours carry --deco-ink. Only the fills a template really paints text on.
    for (const fill of DECO_TEXT_FILLS[template] ?? []) {
      check(`deco-ink on deco-${fill}`, color(t, "--deco-ink"), color(t, `--deco-${fill}`), AA_TEXT, tag);
    }
  }
}

const total = THEMES.length * MODES.length * ACCENTS.length + TEMPLATES.length * MODES.length;
if (failures.length === 0) {
  console.log(`Contrast OK: ${measured} checks across ${total} combinations (theme x mode x accent, plus template x mode), all at or above AA.`);
  process.exit(0);
}

console.log(`Contrast FAILED: ${failures.length} of ${measured} checks below threshold (${total} combinations).`);
for (const f of failures) {
  const where = `${f.combo.theme}/${f.combo.mode}/${f.combo.accent}`;
  console.log(f.note ? `  ${where}  ${f.label}: ${f.note}` : `  ${where}  ${f.label}: ${f.value.toFixed(2)} < ${f.min}`);
}
process.exit(1);
