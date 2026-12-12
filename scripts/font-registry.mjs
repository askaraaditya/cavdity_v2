/**
 * The one list of web fonts the site ships, and of the fallback faces made for them. The fallback generator
 * (generate-font-fallbacks.mjs) writes the faces from it and the font gate (check-font-registry.mjs) checks the
 * stylesheets, the Fontsource files and every template's font stacks against it, so a font that is declared,
 * imported or named in a stack without being listed here fails the gate, and so does a listed font that nothing uses.
 */

/**
 * Every web font family.
 *   stack    the name a font stack uses (the family name inside the Fontsource stylesheet)
 *   google   the name the metrics shipped with Next are filed under
 *   imports  the exact import specifiers in src/app/layout.tsx that declare its faces
 */
export const FAMILIES = [
  {
    stack: "Inter Variable",
    google: "Inter",
    imports: ["@fontsource-variable/inter"],
  },
  {
    stack: "Poppins",
    google: "Poppins",
    imports: [
      "@fontsource/poppins/500.css",
      "@fontsource/poppins/600.css",
      "@fontsource/poppins/700.css",
    ],
  },
  {
    stack: "Space Grotesk",
    google: "Space Grotesk",
    imports: [
      "@fontsource/space-grotesk/latin-400.css",
      "@fontsource/space-grotesk/latin-500.css",
      "@fontsource/space-grotesk/latin-700.css",
    ],
  },
  {
    stack: "Instrument Sans Variable",
    google: "Instrument Sans",
    imports: ["@fontsource-variable/instrument-sans"],
  },
  {
    stack: "Bricolage Grotesque Variable",
    google: "Bricolage Grotesque",
    imports: ["@fontsource-variable/bricolage-grotesque/wght.css"],
  },
  {
    stack: "Instrument Serif",
    google: "Instrument Serif",
    imports: [
      "@fontsource/instrument-serif/latin-400.css",
      "@fontsource/instrument-serif/latin-400-italic.css",
    ],
  },
  {
    stack: "Archivo Variable",
    google: "Archivo",
    imports: ["@fontsource-variable/archivo/wdth.css"],
  },
  {
    stack: "Plus Jakarta Sans Variable",
    google: "Plus Jakarta Sans",
    imports: ["@fontsource-variable/plus-jakarta-sans"],
  },
  {
    stack: "Barlow Condensed",
    google: "Barlow Condensed",
    imports: [
      "@fontsource/barlow-condensed/latin-600.css",
      "@fontsource/barlow-condensed/latin-700.css",
    ],
  },
  {
    stack: "Yellowtail",
    google: "Yellowtail",
    imports: ["@fontsource/yellowtail/latin-400.css"],
  },
  {
    stack: "Manrope Variable",
    google: "Manrope",
    imports: ["@fontsource-variable/manrope"],
  },
  {
    stack: "Oswald",
    google: "Oswald",
    imports: [
      "@fontsource/oswald/latin-500.css",
      "@fontsource/oswald/latin-700.css",
    ],
  },
  {
    stack: "Montserrat Variable",
    google: "Montserrat",
    imports: ["@fontsource-variable/montserrat/wght.css"],
  },
  {
    stack: "Albert Sans Variable",
    google: "Albert Sans",
    imports: ["@fontsource-variable/albert-sans/wght.css"],
  },
  {
    stack: "Inter Tight Variable",
    google: "Inter Tight",
    imports: ["@fontsource-variable/inter-tight/wght.css"],
  },
  {
    stack: "Geist Variable",
    google: "Geist",
    imports: ["@fontsource-variable/geist/wght.css"],
  },
  {
    stack: "DM Sans Variable",
    google: "DM Sans",
    imports: ["@fontsource-variable/dm-sans/wght.css"],
  },
  {
    stack: "Anton",
    google: "Anton",
    imports: ["@fontsource/anton/latin-400.css"],
  },
];

/** Generic and system families a stack may name after the web fonts. They are not web fonts, so they need no face and no fallback. */
export const SYSTEM_FAMILIES = [
  "ui-sans-serif",
  "system-ui",
  "sans-serif",
  "serif",
  "cursive",
  "monospace",
  "Iowan Old Style",
  "Georgia",
  "Brush Script MT",
];

/** The custom properties that hold a font stack. Each is checked by the generator and by the gate. */
export const STACK_PROPERTIES = [
  "--font-body",
  "--font-heading",
  "--font-accent",
  "--font-display-xl",
];

/**
 * Next's numbers describe a font at its regular weight. Headlines are set heavy (600 to 900) and the
 * accent face is italic, and those are wider or narrower than the regular cut, so each family also gets
 * a heavy face (and, for the serif, an italic face). A web font's heavy cut is compared with the web
 * font's regular cut, and the system font's bold cut with its regular cut. The two ratios below were
 * measured on the metric-compatible Arimo and Tinos faces, whose letter widths equal Arial's and Times
 * New Roman's: the mean width of a to z, bold over regular and italic over regular.
 */
export const ARIAL_BOLD_OVER_REGULAR = 1.1001;
export const TIMES_ITALIC_OVER_REGULAR = 0.9721;
/** The weight whose letter widths stand in for the whole heavy range. */
export const HEAVY_WEIGHT = "700";
export const HEAVY_RANGE = "600 900";

/**
 * The size-adjust of the shared faces, fitted to the text the 19 templates actually show, by family and face. The two ratios above
 * come from the mean width of the letters a to z, which says little about a page's words: Inter's bold face is 0.7 percent wider
 * than the ratios give, Plus Jakarta Sans' 4.6 percent, Archivo's (set at width 125, as Voltage and Folio set it) 34 percent. The
 * fit shapes every text node of every template's home page, at 1440 and 390 pixels wide, with HarfBuzz in the web font file and in
 * the system font file the face stands in for, with no hinting and no rounding, and takes the total width of the one divided by
 * the other, weighted by font size, so that a heading counts for more than a label. A family or a face that has less than 60
 * characters of text on the pages is left out and keeps the figure derived from Next's metrics. Measure again when the content or
 * the fonts of a template change (the text is the site's own, so a different text gives slightly different figures).
 *
 * The scatter is what a size-adjust cannot remove: the same face is 98.8 to 102.4 percent of the web font for different phrases,
 * because the letters differ in width from font to font, so a line that sits within about one percent of the width of its box can
 * still wrap differently in the two fonts. The parity scan (tests/quality/font-parity.spec.ts) counts those widths.
 */
export const MEASURED = {
  "Albert Sans Variable": { regular: 103.36, heavy: 96.65 },
  "Archivo Variable": { heavy: 130.46 },
  "Barlow Condensed": { heavy: 68.34 },
  "Bricolage Grotesque Variable": { heavy: 101.42 },
  "DM Sans Variable": { heavy: 102.08 },
  "Geist Variable": { regular: 103.06, heavy: 102.04 },
  "Instrument Sans Variable": { regular: 103.06, heavy: 98.2 },
  "Instrument Serif": { regular: 82.56, italic: 87.99 },
  "Inter Tight Variable": { heavy: 94.59 },
  "Inter Variable": { regular: 106.8, heavy: 101.03 },
  "Manrope Variable": { regular: 100.57 },
  "Montserrat Variable": { heavy: 111.84 },
  Oswald: { heavy: 75.18 },
  "Plus Jakarta Sans Variable": { heavy: 103.26 },
  Poppins: { heavy: 106.41 },
  Yellowtail: { regular: 79.45 },
};

/**
 * The same fit, weight by weight. One figure for the whole heavy range (600 to 900) or for the whole light range (100 to 500) hides
 * how much the width of a variable font moves with its weight against the fixed ratio of Arial and Arial Bold: Inter at 500 is 105.5
 * percent of Arial, at 700 it is 102.1, at 800 it is 104.1, so a single "heavy" figure of 101.0 left bold text 1.0 to 3.0 percent
 * too narrow and medium text 0.8 percent too wide. Measured on the live page, the fallback of Inter at weight 700 was 0.8 percent
 * narrower than the web font and that was enough to move the two call-to-action buttons of Cape and Pipe onto one line at 414 px.
 *
 * Each figure is measured as above, for one weight, and only on text that can wrap (two words or more): a single word never wraps,
 * and the labels and numbers that are single words pulled the all-text figure away from the figure that decides a line break.
 * Only weights with at least 150 characters of such text on the 19 pages are listed. A weight that is not listed is served by the
 * nearest listed weight of its class (light 100 to 500, heavy 600 to 900; the lower one when two are equally near), and a family
 * with no figure for a class keeps the single face of the table above.
 */
export const MEASURED_BY_WEIGHT = {
  "Albert Sans Variable": { 300: 102.69, 400: 103.92, 500: 102.18, 600: 96.71 },
  "Archivo Variable": { 800: 130.23 },
  "Barlow Condensed": { 700: 68.26 },
  "Bricolage Grotesque Variable": { 600: 100.33, 700: 101.79, 800: 97.44 },
  "DM Sans Variable": { 700: 101.85 },
  "Geist Variable": { 400: 102.91, 500: 102.57, 700: 101.92 },
  "Instrument Sans Variable": { 400: 102.66, 500: 102.9, 600: 97.96 },
  "Inter Tight Variable": { 600: 93.57 },
  "Inter Variable": {
    400: 107.09,
    500: 105.47,
    600: 101.26,
    700: 102.07,
    800: 104.11,
  },
  "Manrope Variable": { 300: 100.02 },
  "Montserrat Variable": { 800: 112.08 },
  Oswald: { 700: 74.97 },
  "Plus Jakarta Sans Variable": { 800: 102.14 },
  Poppins: { 600: 105.98 },
};

/**
 * Figures that replace a fitted one (MEASURED_BY_WEIGHT above stays as the record of the fit) because the page itself shows a better
 * one. The fit above is the ratio of total advance widths over every text of the 19 pages, which is the right figure for the average
 * text and still lets a line that sits within a percent of the width of its box wrap differently in the two fonts. The parity scan
 * (tests/quality/font-parity.spec.ts) counts exactly those widths, so these figures were found by scanning the template that uses the
 * face with the fallback face at a series of sizes (the web font scan is kept, the fallback face is changed and nothing else) and
 * keeping a figure only when the number of differing widths fell on both of two grids of widths (320 to 1920 and the same range shifted
 * by 4 px, which the figure was not chosen on) and sat inside a plateau of neighbouring figures rather than on a single step. The
 * figures, the series and the counts are in docs/QUALITY-GATE.md, "Font parity, final remediation". A family that is shared by more
 * than one template (Inter) was scanned on all of them and left alone: every figure that helped one template moved a difference to
 * another, so there was no measured gain. Measure again when the text or the fonts change.
 *   Instrument Sans 400   102.66 -> 101.8   Sendapp (the only template that sets it outside an optional-display alias): 24 widths to 4
 *   Albert Sans 600       96.71 -> 96.3     Lineup: 2 widths to 0 (1 to 0 on the second grid)
 *
 * Rejected after the effect gate, and kept out of this table on purpose: Plus Jakarta Sans 800 at 100.0 (fitted 102.14). On the parity
 * scan it took Ember from 26 widths to 7 (24 to 7 on the second grid), but `font-windows` (fonts held back 2.5 s, 28 widths) then
 * measured a layout shift of 0.2118 at 375 px (limit 0.1; 0.1755 at 320 px in a one page at a time run), because the name of the hero
 * wraps in the web font and not in the fallback there. The name needs a figure of about 101.5 or more at 320 and 375, the highlighted
 * title needs about 101 or less at 1080 and 1180 (the web font is 2.18 percent narrower than the fitted face there), and both are set
 * in the same face at weight 800, so no single figure from 98 to 104 (step 0.25) leaves every one of the 28 widths whole; 102.14 leaves
 * the most phone widths whole and is the figure of the release that passed `font-windows`. A fit per group of characters
 * (unicode-range faces, 2 to 12 groups, advances measured in the browser) was tried on Ember and did not beat the single figure
 * (12 to 31 differing widths against 8 on the parity grid). The figures, the series and the counts are in docs/QUALITY-GATE.md.
 */
export const PARITY_CALIBRATION = {
  "Albert Sans Variable": { 600: 96.3 },
  "Instrument Sans Variable": { 400: 101.8 },
};

/** The weights a fallback face can stand for: the system font's regular face serves the light class, its bold face the heavy class. */
export const LIGHT_WEIGHTS = [100, 200, 300, 400, 500];
export const HEAVY_WEIGHTS = [600, 700, 800, 900];

/**
 * Faces that one template uses instead of the shared ones above, in its own font stacks only (the stack names the template face
 * first and keeps the shared face after it, so a device without the system font still ends up where it did before).
 *
 * Why a template can need its own: the shared faces are sized for ordinary mixed-case text, and for a heavy face the ratio above
 * is an average over the whole range. Cobalt sets its headings in capitals at weight 800 with tight tracking and its accent in
 * the serif italic, and there the shared faces come out 2 to 4 percent too wide, so a heading wraps onto one line more until
 * the web font arrives and the whole hero moves. Arcade sets its headings in Montserrat at weight 800, where the shared heavy
 * face is about 3.5 percent too narrow (a word fits on a line that the web font then wraps), and its labels in Inter at 700. The
 * figures below are measured per weight, on text that can wrap, by the method of MEASURED_BY_WEIGHT above: a heading is where one
 * wrongly fitting word adds a whole line, while single words and small text pulled a single all-text average about 0.4 percent
 * lower, and at 390 px that was enough for the hero headline to keep wrapping differently (a first all-text Montserrat value of
 * 111.88 still left a shift of 0.149 there).
 *
 * The size-adjust of each face below is measured, not derived. For every text node on the template's page (letter case
 * applied), the advance width in the web font file divided by the advance width in the system font file the face uses, shaped
 * with HarfBuzz (no hinting, no rounding), summed over the texts of that face and weighted by font size. Measuring the real text is
 * what makes the number right for capitals; a browser measurement at 1440 px gave the same values to two decimals. Measure again
 * when the template's headings, weights or fonts change. A face that is not listed here is the shared one; the regular face of a
 * family is measured too (the "regular" figure) where the shared one is off by enough to move a wrap.
 *
 * Voltage sets its headings in Archivo at weight 800 and width 125, the widest cut of the variable font. The shared Archivo face
 * is sized for the regular width, so a heading in it is about 26 percent too narrow (96 against a measured 131 percent of Arial
 * Bold) and every wrapped line below it moved when the web font arrived. Glacier's accent is the Yellowtail script, whose shared
 * face is about 3 percent too small, and its headings in Inter Tight at 600 and its small labels in Inter at 600 are 0.7 to 0.8
 * percent off, which is enough to move a word onto the next line near some widths.
 *
 * The overrides are not copied from the shared face: a browser applies ascent-override and descent-override to the
 * size-adjusted font size, so each is the web font's own measurement divided by that face's own size-adjust.
 *
 * A face may carry `calibrated`, figures by weight that replace the fitted ones of `weights` for the same reason as PARITY_CALIBRATION
 * above (found by scanning this template's own page, kept only where both grids of widths improved): Cobalt's Inter at 400 107.08 -> 106.2
 * and at 600 99.19 -> 98.4 (7 widths to 3, 4 to 3 on the second grid), Voltage's Inter at 500 104.42 -> 107.0 (3 widths to 2, 4 to 3).
 */
export const TEMPLATE_FALLBACKS = [
  {
    scope: "Cobalt",
    template: "cobalt",
    file: "font-fallbacks-cobalt.css",
    faces: [
      {
        family: "Inter Variable",
        google: "Inter",
        weights: { 400: 107.08, 500: 104.42, 600: 99.19, 700: 102.65 },
        calibrated: { 400: 106.2, 600: 98.4 },
      },
      {
        family: "Bricolage Grotesque Variable",
        google: "Bricolage Grotesque",
        weights: { 800: 97.44 },
      },
      { family: "Instrument Serif", google: "Instrument Serif", italic: 87.48 },
    ],
  },
  {
    scope: "Arcade",
    template: "arcade",
    file: "font-fallbacks-arcade.css",
    faces: [
      {
        family: "Inter Variable",
        google: "Inter",
        weights: { 400: 107.01, 500: 106.45, 600: 101.47, 700: 102.73 },
      },
      {
        family: "Montserrat Variable",
        google: "Montserrat",
        weights: { 800: 112.08 },
      },
    ],
  },
  {
    scope: "Glacier",
    template: "glacier",
    file: "font-fallbacks-glacier.css",
    faces: [
      {
        family: "Inter Variable",
        google: "Inter",
        weights: { 400: 107.16, 500: 104.42, 600: 101.69 },
      },
      {
        family: "Inter Tight Variable",
        google: "Inter Tight",
        weights: { 600: 93.57 },
      },
      { family: "Yellowtail", google: "Yellowtail", regular: 77.87 },
    ],
  },
  {
    scope: "Voltage",
    template: "voltage",
    file: "font-fallbacks-voltage.css",
    faces: [
      {
        family: "Inter Variable",
        google: "Inter",
        weights: { 400: 107.16, 500: 104.42, 600: 101.15, 800: 104.11 },
        calibrated: { 500: 107.0 },
      },
      {
        family: "Archivo Variable",
        google: "Archivo",
        weights: { 800: 130.79 },
      },
    ],
  },
];

/**
 * Faces of single elements, "roles". A figure for a whole face is a compromise between every text the face sets: a line that sits within
 * a percent of the width of its box wraps in the web font and not in the fallback (or the other way round) at a few widths of the
 * screen, and the parity scan (tests/quality/font-parity.spec.ts) counts exactly those widths. Two elements that share one web face
 * (the name and the highlighted title of the hero are both Plus Jakarta Sans 800) can need different figures. A role gives one element
 * a fallback face of its own: the element carries `data-fb="<hook>"`, a rule in the generated stylesheet puts the role's face in place
 * of the shared one in that element's font stack, and nothing else changes (the web font is the same, the stack is the template's own).
 *
 *   hook      the value of the element's data-fb attribute; it starts with the template it belongs to
 *   template  the template whose font stack the role restates (the stack is read from the template stylesheets, never copied here)
 *   property  the stack property the element takes its font from
 *   family    the web font of the element, as the stack names it
 *   weights   the weights the element sets, each with the size-adjust of its letters ("main") and, where the spaces need a figure of their own,
 *             the size-adjust of the space characters ("space", a face limited by unicode-range to U+0020 and U+00A0) and, where single
 *             letters need one, "glyphs": a size-adjust per character, each a face limited by unicode-range to that character and
 *             declared after the others so it wins
 *
 * Every figure was found by scanning the template the way the parity gate does (the web font scan kept, only the role's face changed) and
 * is kept only where it lowered the differing widths on both grids of widths and sat inside a plateau of neighbouring figures; the series,
 * the counts and the figures that were refused are in docs/QUALITY-GATE.md. Measure again when the text or the fonts of a template change.
 */
export const ROLE_FALLBACKS = {
  file: "font-fallbacks-roles.css",
  roles: [
    {
      hook: "ember-name",
      template: "ember",
      property: "--font-heading",
      family: "Plus Jakarta Sans Variable",
      weights: {
        800: { main: 102.14, space: 112.35 },
      },
    },
    {
      hook: "ember-title",
      template: "ember",
      property: "--font-heading",
      family: "Plus Jakarta Sans Variable",
      weights: {
        800: {
          main: 107.96,
          space: 71.5,
          glyphs: { s: 102.56, V: 81.71, n: 83.91, D: 88.31 },
        },
      },
    },
    {
      hook: "ember-cta",
      template: "ember",
      property: "--font-body",
      family: "Inter Variable",
      weights: {
        700: { main: 102.07, space: 112.28 },
      },
    },
    {
      hook: "ember-chips",
      template: "ember",
      property: "--font-body",
      family: "Inter Variable",
      weights: {
        600: { main: 99.74 },
      },
    },
    {
      hook: "glacier-intro",
      template: "glacier",
      property: "--font-body",
      family: "Inter Variable",
      weights: {
        400: { main: 106.09, space: 117.88 },
        600: { main: 100.67, space: 111.86 },
      },
    },
    {
      hook: "glacier-sub",
      template: "glacier",
      property: "--font-body",
      family: "Inter Variable",
      weights: {
        600: { main: 101.69, space: 91.52 },
      },
    },
    {
      hook: "glacier-name",
      template: "glacier",
      property: "--font-heading",
      family: "Inter Tight Variable",
      weights: {
        600: { main: 94.51 },
      },
    },
    {
      hook: "glacier-title",
      template: "glacier",
      property: "--font-heading",
      family: "Inter Tight Variable",
      weights: {
        600: {
          main: 93.15,
          space: 93.57,
          glyphs: { "&": 79.53, S: 109.21 },
        },
      },
    },
    {
      hook: "voltage-name",
      template: "voltage",
      property: "--font-heading",
      family: "Archivo Variable",
      weights: {
        800: {
          main: 131.51,
          space: 132.42,
          glyphs: { B: 112.96 },
        },
      },
    },
    {
      hook: "voltage-pill",
      template: "voltage",
      property: "--font-heading",
      family: "Archivo Variable",
      weights: {
        800: { main: 130.79, space: 117.71 },
      },
    },
    {
      hook: "voyage-name",
      template: "voyage",
      property: "--font-heading",
      family: "DM Sans Variable",
      weights: {
        700: { main: 101.85, space: 112.03 },
      },
    },
    {
      hook: "voyage-title",
      template: "voyage",
      property: "--font-heading",
      family: "DM Sans Variable",
      weights: {
        700: {
          main: 101.82,
          space: 101.77,
          glyphs: { V: 89.79, "&": 97.11 },
        },
      },
    },
    {
      hook: "voyage-chips",
      template: "voyage",
      property: "--font-heading",
      family: "DM Sans Variable",
      weights: {
        700: { main: 100.29, space: 101.85, glyphs: { m: 115.52 } },
      },
    },
    {
      hook: "sketch-cta",
      template: "sketch",
      property: "--font-body",
      family: "Inter Variable",
      weights: {
        500: { main: 109, space: 105.47 },
      },
    },
    {
      hook: "float-chips",
      template: "float",
      property: "--font-body",
      family: "Inter Variable",
      weights: {
        400: { main: 97.45, space: 136.54 },
      },
    },
    {
      hook: "folio-cta",
      template: "folio",
      property: "--font-body",
      family: "Inter Variable",
      weights: {
        700: { main: 102.07, space: 112.28 },
      },
    },
    {
      hook: "folio-brand",
      template: "folio",
      property: "--font-heading",
      family: "Archivo Variable",
      weights: {
        800: { main: 128.93, space: 117.21 },
      },
    },
    {
      hook: "folio-role",
      template: "folio",
      property: "--font-body",
      family: "Inter Variable",
      weights: {
        400: { main: 103.85, space: 107.09 },
      },
    },
    {
      hook: "folio-tag",
      template: "folio",
      property: "--font-body",
      family: "Inter Variable",
      weights: {
        700: { main: 98.17, space: 105.52 },
      },
    },
    {
      hook: "cobalt-tag",
      template: "cobalt",
      property: "--font-body",
      family: "Inter Variable",
      weights: {
        600: {
          main: 102.02,
          space: 89.31,
          glyphs: { B: 82.42, E: 78.72 },
        },
      },
    },
    {
      hook: "cobalt-note",
      template: "cobalt",
      property: "--font-body",
      family: "Inter Variable",
      weights: {
        400: { main: 104.08 },
      },
    },
    {
      hook: "atelier-cta",
      template: "atelier",
      property: "--font-body",
      family: "Inter Variable",
      weights: {
        500: { main: 109.76, space: 105.47 },
      },
    },
    {
      hook: "canopy-chips",
      template: "canopy",
      property: "--font-body",
      family: "Inter Variable",
      weights: {
        400: { main: 106.02 },
      },
    },
    {
      hook: "classic-intro",
      template: "classic",
      property: "--font-body",
      family: "Inter Variable",
      weights: {
        400: { main: 107.09, space: 112.44 },
        500: { main: 105.47, space: 110.74 },
      },
    },
    {
      hook: "crimson-cta",
      template: "crimson",
      property: "--font-body",
      family: "Inter Variable",
      weights: {
        600: { main: 101.26, space: 111.39 },
      },
    },
    {
      hook: "sendapp-name",
      template: "sendapp",
      property: "--font-heading",
      family: "Bricolage Grotesque Variable",
      weights: {
        700: { main: 103.32 },
      },
    },
    {
      hook: "sendapp-pill1",
      template: "sendapp",
      property: "--font-heading",
      family: "Bricolage Grotesque Variable",
      weights: {
        700: { main: 103.83 },
      },
    },
    {
      hook: "sendapp-pill2",
      template: "sendapp",
      property: "--font-heading",
      family: "Bricolage Grotesque Variable",
      weights: {
        700: { main: 100.77 },
      },
    },
  ],
};
