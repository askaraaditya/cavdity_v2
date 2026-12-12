/**
 * One line icon on a 24 by 24 grid. `d` holds the stroked paths; `tint` lists
 * the indexes of closed paths that also get a soft fill in the templates that
 * ask for one (see --icon-tint in src/app/icons.css).
 */
export interface GlyphDef {
  readonly d: readonly string[];
  readonly tint?: readonly number[];
}

/** The five families the admin library groups built-in icons by. */
export const GLYPH_CATEGORIES = ["engineering", "programming", "education", "design", "interface"] as const;
export type GlyphCategory = (typeof GLYPH_CATEGORIES)[number];

export const GLYPH_CATEGORY_LABELS: Record<GlyphCategory, string> = {
  engineering: "Engineering and industrial",
  programming: "Programming and technology",
  education: "Education and productivity",
  design: "Design and creative",
  interface: "System and interface",
};

/** Shorthand used by the category files: `def(paths, tintIndexes)`. */
export function def(d: readonly string[], tint?: readonly number[]): GlyphDef {
  return tint ? { d, tint } : { d };
}
