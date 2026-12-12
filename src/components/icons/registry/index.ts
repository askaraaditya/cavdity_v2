import { DESIGN_GLYPHS } from "./design";
import { EDUCATION_GLYPHS } from "./education";
import { ENGINEERING_GLYPHS } from "./engineering";
import { INTERFACE_GLYPHS } from "./interface";
import { PROGRAMMING_GLYPHS } from "./programming";
import type { GlyphCategory, GlyphDef } from "./types";

export { BRANDS, type BrandDef, type BrandName } from "./brands";
export { GLYPH_CATEGORIES, GLYPH_CATEGORY_LABELS, type GlyphCategory, type GlyphDef } from "./types";

/** Every built-in line icon, by name. */
export const GLYPHS = {
  ...ENGINEERING_GLYPHS,
  ...PROGRAMMING_GLYPHS,
  ...EDUCATION_GLYPHS,
  ...DESIGN_GLYPHS,
  ...INTERFACE_GLYPHS,
} as const satisfies Record<string, GlyphDef>;

export type GlyphName = keyof typeof GLYPHS;

export const GLYPH_NAMES = Object.keys(GLYPHS) as GlyphName[];

const CATEGORY_MEMBERS: Record<GlyphCategory, readonly string[]> = {
  engineering: Object.keys(ENGINEERING_GLYPHS),
  programming: Object.keys(PROGRAMMING_GLYPHS),
  education: Object.keys(EDUCATION_GLYPHS),
  design: Object.keys(DESIGN_GLYPHS),
  interface: Object.keys(INTERFACE_GLYPHS),
};

/** The family a built-in icon belongs to. */
export function glyphCategory(name: GlyphName): GlyphCategory {
  const match = (Object.keys(CATEGORY_MEMBERS) as GlyphCategory[]).find((category) => CATEGORY_MEMBERS[category].includes(name));
  // Every key comes from exactly one of the five files above, so a match always exists.
  return match ?? "interface";
}

export function isGlyphName(value: string): value is GlyphName {
  return Object.hasOwn(GLYPHS, value);
}

/** "circuit-board" becomes "Circuit board". */
export function glyphLabel(name: string): string {
  const spaced = name.replace(/-/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
