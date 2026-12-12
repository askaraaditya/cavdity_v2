import type { Template, Theme } from "@/lib/appearance";
import type { FontFile } from "./font-files";

/**
 * The font files each template asks for while its page loads: the families of its body, heading and accent fonts (the
 * three faces FontWarmup uses on every page) and whatever the first screen sets in another face. They were taken from the
 * requests a real page makes, template by template and theme by theme, and the browser gate (tests/quality/font-preload.spec.ts)
 * compares this table with those requests again, so a template whose fonts change and a table that was not updated fail
 * there and name the template and the file.
 *
 * Preloading starts the download while the stylesheets are still being fetched, so the font is more likely to be there when
 * the first text is drawn and the page is laid out once. A file is only listed if the page uses it: a preloaded file that
 * nothing uses is a wasted request and a console warning.
 */
const TEMPLATE_FILES: Record<Exclude<Template, "classic">, readonly FontFile[]> = {
  canopy: ["bricolage-grotesque-latin-wght-normal", "inter-latin-wght-normal"],
  sendapp: ["bricolage-grotesque-latin-wght-normal", "instrument-sans-latin-wght-normal", "inter-latin-wght-normal"],
  pipe: ["bricolage-grotesque-latin-wght-normal", "inter-latin-wght-normal"],
  sketch: ["bricolage-grotesque-latin-wght-normal", "instrument-serif-latin-400-italic", "inter-latin-wght-normal"],
  cape: ["bricolage-grotesque-latin-wght-normal", "instrument-sans-latin-wght-normal", "instrument-serif-latin-400-italic", "inter-latin-wght-normal"],
  voltage: ["archivo-latin-wdth-normal", "inter-latin-wght-normal"],
  atelier: ["instrument-serif-latin-400-italic", "instrument-serif-latin-400-normal", "inter-latin-wght-normal"],
  cobalt: ["bricolage-grotesque-latin-wght-normal", "instrument-serif-latin-400-italic", "inter-latin-wght-normal"],
  crimson: ["anton-latin-400-normal", "barlow-condensed-latin-600-normal", "barlow-condensed-latin-700-normal", "inter-latin-wght-normal", "yellowtail-latin-400-normal"],
  folio: ["archivo-latin-wdth-normal", "inter-latin-wght-normal"],
  ember: ["inter-latin-wght-normal", "plus-jakarta-sans-latin-wght-normal"],
  float: ["inter-latin-wght-normal", "manrope-latin-wght-normal"],
  showcase: ["instrument-serif-latin-400-italic", "inter-latin-wght-normal", "oswald-latin-700-normal", "space-grotesk-latin-700-normal"],
  arcade: ["inter-latin-wght-normal", "montserrat-latin-wght-normal"],
  lineup: ["albert-sans-latin-wght-normal", "inter-latin-wght-normal"],
  glacier: ["inter-latin-wght-normal", "inter-tight-latin-wght-normal", "yellowtail-latin-400-normal"],
  meadow: ["geist-latin-wght-normal", "instrument-serif-latin-400-italic", "inter-latin-wght-normal"],
  voyage: ["dm-sans-latin-wght-normal", "inter-latin-wght-normal"],
};

/** Only the classic template takes its fonts from the theme; every other template sets its own. */
const CLASSIC_THEME_FILES: Record<Theme, readonly FontFile[]> = {
  default: ["inter-latin-wght-normal", "poppins-latin-500-normal", "poppins-latin-600-normal"],
  brutal: ["inter-latin-wght-normal", "space-grotesk-latin-400-normal", "space-grotesk-latin-500-normal", "space-grotesk-latin-700-normal"],
  aurora: ["bricolage-grotesque-latin-wght-normal", "instrument-sans-latin-wght-normal", "inter-latin-wght-normal"],
  editorial: ["instrument-sans-latin-wght-normal", "instrument-serif-latin-400-italic", "instrument-serif-latin-400-normal", "inter-latin-wght-normal"],
};

/**
 * The files of a template as the table lists them, by name. This module holds names only and imports no font file, so the
 * browser gate can read the table in Node; src/components/FontPreload.tsx turns the names into URLs.
 */
export function fontFilesFor(template: Template, theme: Theme): readonly FontFile[] {
  return template === "classic" ? CLASSIC_THEME_FILES[theme] : TEMPLATE_FILES[template];
}
