import albertSansLatinWghtNormal from "@fontsource-variable/albert-sans/files/albert-sans-latin-wght-normal.woff2";
import antonLatin400Normal from "@fontsource/anton/files/anton-latin-400-normal.woff2";
import archivoLatinWdthNormal from "@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2";
import barlowCondensedLatin600Normal from "@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff2";
import barlowCondensedLatin700Normal from "@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2";
import bricolageGrotesqueLatinWghtNormal from "@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2";
import dmSansLatinWghtNormal from "@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2";
import geistLatinWghtNormal from "@fontsource-variable/geist/files/geist-latin-wght-normal.woff2";
import instrumentSansLatinWghtNormal from "@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2";
import instrumentSerifLatin400Italic from "@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2";
import instrumentSerifLatin400Normal from "@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2";
import interLatinWghtNormal from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2";
import interTightLatinWghtNormal from "@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2";
import manropeLatinWghtNormal from "@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2";
import montserratLatinWghtNormal from "@fontsource-variable/montserrat/files/montserrat-latin-wght-normal.woff2";
import oswaldLatin700Normal from "@fontsource/oswald/files/oswald-latin-700-normal.woff2";
import plusJakartaSansLatinWghtNormal from "@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2";
import poppinsLatin500Normal from "@fontsource/poppins/files/poppins-latin-500-normal.woff2";
import poppinsLatin600Normal from "@fontsource/poppins/files/poppins-latin-600-normal.woff2";
import spaceGroteskLatin400Normal from "@fontsource/space-grotesk/files/space-grotesk-latin-400-normal.woff2";
import spaceGroteskLatin500Normal from "@fontsource/space-grotesk/files/space-grotesk-latin-500-normal.woff2";
import spaceGroteskLatin700Normal from "@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff2";
import yellowtailLatin400Normal from "@fontsource/yellowtail/files/yellowtail-latin-400-normal.woff2";

/**
 * The Latin file of every web font face a template asks for while its page loads, by the name Fontsource gives the file.
 * Each value is the URL the bundler serves the file from, which is the same URL the Fontsource stylesheet points at, so a
 * preload link and the stylesheet share one request. Only the Latin subset is listed: it is the one the page text needs,
 * and a browser fetches the other subsets only for characters outside it.
 */
export const FONT_FILES = {
  "albert-sans-latin-wght-normal": albertSansLatinWghtNormal,
  "anton-latin-400-normal": antonLatin400Normal,
  "archivo-latin-wdth-normal": archivoLatinWdthNormal,
  "barlow-condensed-latin-600-normal": barlowCondensedLatin600Normal,
  "barlow-condensed-latin-700-normal": barlowCondensedLatin700Normal,
  "bricolage-grotesque-latin-wght-normal": bricolageGrotesqueLatinWghtNormal,
  "dm-sans-latin-wght-normal": dmSansLatinWghtNormal,
  "geist-latin-wght-normal": geistLatinWghtNormal,
  "instrument-sans-latin-wght-normal": instrumentSansLatinWghtNormal,
  "instrument-serif-latin-400-italic": instrumentSerifLatin400Italic,
  "instrument-serif-latin-400-normal": instrumentSerifLatin400Normal,
  "inter-latin-wght-normal": interLatinWghtNormal,
  "inter-tight-latin-wght-normal": interTightLatinWghtNormal,
  "manrope-latin-wght-normal": manropeLatinWghtNormal,
  "montserrat-latin-wght-normal": montserratLatinWghtNormal,
  "oswald-latin-700-normal": oswaldLatin700Normal,
  "plus-jakarta-sans-latin-wght-normal": plusJakartaSansLatinWghtNormal,
  "poppins-latin-500-normal": poppinsLatin500Normal,
  "poppins-latin-600-normal": poppinsLatin600Normal,
  "space-grotesk-latin-400-normal": spaceGroteskLatin400Normal,
  "space-grotesk-latin-500-normal": spaceGroteskLatin500Normal,
  "space-grotesk-latin-700-normal": spaceGroteskLatin700Normal,
  "yellowtail-latin-400-normal": yellowtailLatin400Normal,
} as const;

export type FontFile = keyof typeof FONT_FILES;
