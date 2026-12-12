/**
 * Size and shape limits for uploaded visual assets. They bound the work the
 * parser can be made to do (a file is rejected, never truncated) and keep a
 * single asset small enough to sit comfortably in the database and the page.
 */
export const ASSET_LIMITS = {
  /** SVG, JSX and Vue source text, in bytes. */
  sourceBytes: 256 * 1024,
  /** A PNG file, in bytes. Stays under the 1 MB request limit of a server action. */
  pngBytes: 512 * 1024,
  /** The longest side of a PNG, in pixels. */
  pngMaxSide: 2048,
  /** Elements in one SVG. */
  maxElements: 3000,
  /** Nesting depth of one SVG. */
  maxDepth: 24,
  /** Characters in one path's `d` attribute. */
  maxPathLength: 60_000,
  /** Characters in any other attribute value. */
  maxAttributeLength: 2_000,
  /** Characters in a `points` list. */
  maxPointsLength: 20_000,
  /** Characters of text inside <text>, <tspan>, <title> or <desc>. */
  maxTextLength: 200,
  /** Admin-entered fields. */
  nameMax: 80,
  tagMax: 24,
  tagsMax: 12,
  noteMax: 300,
  licenseMax: 120,
} as const;
