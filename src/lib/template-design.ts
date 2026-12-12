import tokens from "@/lib/generated/template-tokens.json";
import { TEMPLATE_OPTIONS, type Template } from "@/lib/appearance";
import { TEMPLATE_SOURCE } from "@/lib/template-registry";

/**
 * The design system of one template, as the Design Inspector shows it.
 *
 * Nothing in here is typed in by hand. The values are the template's own CSS
 * custom properties, read from the stylesheets by `npm run tokens` (see
 * scripts/extract-template-tokens.mjs) and checked for drift by
 * `npm run check:design`. A value a template does not declare is null, and the
 * inspector says so instead of filling it in.
 */

export interface TemplateColorTokens {
  background: string | null;
  backgroundElevated: string | null;
  surface: string | null;
  text: string | null;
  textMuted: string | null;
  textSubtle: string | null;
  primary: string | null;
  onPrimary: string | null;
  accent: string | null;
  link: string | null;
  border: string | null;
  borderStrong: string | null;
  success: string | null;
  danger: string | null;
  /** The coloured band the template puts behind a section (null when it has none). */
  bandBackground: string | null;
  bandBackgroundEnd: string | null;
  bandText: string | null;
  bandHighlight: string | null;
  bandSurface: string | null;
  bandOnSurface: string | null;
}

export interface TemplateTypographyTokens {
  heading: string | null;
  body: string | null;
  accent: string | null;
  displayWeight: string | null;
  headingTracking: string | null;
  displayTransform: string | null;
}

export interface TemplateLayoutTokens {
  container: string | null;
  navHeight: string | null;
  sectionGap: string | null;
  pad: string | null;
  radiusSm: string | null;
  radiusMd: string | null;
  radiusLg: string | null;
  radiusXl: string | null;
}

export interface TemplateAnimationTokens {
  durationMs: number | null;
  staggerMs: number | null;
  hoverMs: number | null;
  ease: string | null;
}

export interface TemplateDesignSystem {
  id: Template;
  name: string;
  sourcePdfPage: number | null;
  colors: { light: TemplateColorTokens; dark: TemplateColorTokens };
  typography: TemplateTypographyTokens;
  layout: TemplateLayoutTokens;
  animation: TemplateAnimationTokens;
}

/** The ranges the brief sets for a template's motion; `npm run check:design` holds every declared value to them. */
export const MOTION_RANGES = {
  durationMs: { min: 200, max: 700 },
  staggerMs: { min: 50, max: 120 },
  hoverMs: { min: 150, max: 300 },
} as const;

type TokenMap = Record<string, string>;
type TokenFile = { templates: Record<string, { light: TokenMap; dark: TokenMap }> };

const TOKEN_FILE = tokens as TokenFile;

function milliseconds(value: string | undefined): number | null {
  if (!value) return null;
  const match = /^([\d.]+)(ms|s)$/.exec(value.trim());
  if (!match) return null;
  const amount = Number(match[1]);
  return match[2] === "s" ? Math.round(amount * 1000) : amount;
}

function colorsOf(map: TokenMap): TemplateColorTokens {
  return {
    background: map["--color-bg"] ?? null,
    backgroundElevated: map["--color-bg-elevated"] ?? null,
    surface: map["--color-surface"] ?? null,
    text: map["--color-text"] ?? null,
    textMuted: map["--color-text-muted"] ?? null,
    textSubtle: map["--color-text-subtle"] ?? null,
    primary: map["--color-primary"] ?? null,
    onPrimary: map["--color-on-primary"] ?? null,
    accent: map["--color-accent"] ?? null,
    link: map["--color-link"] ?? null,
    border: map["--color-border"] ?? null,
    borderStrong: map["--color-border-strong"] ?? null,
    success: map["--color-success"] ?? null,
    danger: map["--color-danger"] ?? null,
    bandBackground: map["--band-bg"] ?? null,
    bandBackgroundEnd: map["--band-bg-end"] ?? null,
    bandText: map["--band-text"] ?? null,
    bandHighlight: map["--band-highlight"] ?? null,
    bandSurface: map["--band-surface"] ?? null,
    bandOnSurface: map["--band-on-surface"] ?? null,
  };
}

export function getDesignSystem(id: Template): TemplateDesignSystem {
  const entry = TOKEN_FILE.templates[id];
  const light = entry?.light ?? {};
  const dark = entry?.dark ?? {};
  const name = TEMPLATE_OPTIONS.find((option) => option.value === id)?.label ?? id;
  return {
    id,
    name,
    sourcePdfPage: TEMPLATE_SOURCE[id].sourcePdfPage,
    colors: { light: colorsOf(light), dark: colorsOf(dark) },
    typography: {
      heading: light["--font-heading"] ?? null,
      body: light["--font-body"] ?? null,
      accent: light["--font-accent"] ?? null,
      displayWeight: light["--display-weight"] ?? null,
      headingTracking: light["--heading-tracking"] ?? null,
      displayTransform: light["--display-transform"] ?? null,
    },
    layout: {
      container: light["--tpl-container"] ?? null,
      navHeight: light["--tpl-nav-height"] ?? null,
      sectionGap: light["--tpl-section-gap"] ?? null,
      pad: light["--tpl-pad"] ?? null,
      radiusSm: light["--radius-sm"] ?? null,
      radiusMd: light["--radius-md"] ?? null,
      radiusLg: light["--radius-lg"] ?? null,
      radiusXl: light["--radius-xl"] ?? null,
    },
    animation: {
      durationMs: milliseconds(light["--tpl-motion-duration"]),
      staggerMs: milliseconds(light["--tpl-motion-stagger"]),
      hoverMs: milliseconds(light["--tpl-hover-duration"]),
      ease: light["--tpl-motion-ease"] ?? null,
    },
  };
}

/** The first family of a font stack, without quotes: what a person would call the font. */
export function primaryFamily(stack: string | null): string | null {
  if (!stack) return null;
  const first = stack.split(",")[0]?.trim().replace(/^["']|["']$/g, "") ?? "";
  return first.replace(/ Variable$/, "") || null;
}
