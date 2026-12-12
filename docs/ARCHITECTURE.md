# ARCHITECTURE.md

How the public site is composed and who controls what. This file describes
**what the code does today** (ACTUAL) and keeps what is still missing apart
(NOT STARTED). The target the project was briefed with lives in
`DESIGN-SPEC.md` and the `ADMIN-CMS-SPEC*.md` files; nothing here claims to
meet it.

Status words used below: NOT STARTED, IN PROGRESS, IMPLEMENTED, TESTED,
PRODUCTION READY. Nothing in this repository is PRODUCTION READY: that word
needs an independent audit, load testing and a real deployment, none of which
has happened.

## The rule that shapes everything

The **admin** decides how the site looks and behaves. Visitors get no style
switcher, no template picker and no admin link anywhere in the public UI.
Whatever the admin saves is what every visitor sees, including a visitor who
already has the page open (see "Realtime"). That covers **words** as well as
looks: every text a visitor can read is an editable key (see "Editable words").

## Two admin pages, one settings row

| Page | Controls | Written by |
|---|---|---|
| `/admin/appearance` | Theme, component style, accent, colour mode, hero / projects / skills / navigation layouts, animation level, skills ticker, progress bar, visitor mode switch | `src/lib/actions/appearance.ts` |
| `/admin/templates` | The website template (14), testimonials layout, Numbers band, Call to action, Project gallery, "use this template's recommended layout" | `src/lib/actions/templates.ts` |

Both write the single `site_settings` row (see `DATABASE.md`), validate every
field with Zod against the allowed values in `src/lib/appearance.ts`, require
an admin session, then call `revalidatePath("/", "layout")`. Each page owns
its own fields (`APPEARANCE_FIELDS`, `TEMPLATE_FIELDS`), so saving one never
overwrites the other.

**Preview on site** stores the unsaved choices in an httpOnly cookie
(`appearance_preview`, `src/lib/preview.ts`). The cookie is honoured only when
the request has an admin session, so a forged cookie changes nothing for
anyone else; the public page shows a banner with an Exit button while a
preview is open. Saving clears the preview.

## Editable words

`/admin/content` edits every word on the public site; `/admin/experience`
edits the jobs and studies; the tagline stays on `/admin/profile`.

| Piece | Where | What it does |
|---|---|---|
| Registry | `src/lib/copy/registry.ts` + `groups/*.ts` | The single source of truth: 142 keys, each with its default text, kind, length limit, allowed placeholders and a hint. The `CopyKey` union and the nested `SiteCopy` type (`copy.hero.primaryCta`) are derived from it, so a missing or misspelt key is a type error |
| Storage | table `site_copy` (see `DATABASE.md`) | One row per edited key. No row means the default. A value equal to its default deletes the row |
| Read | `getSiteCopy()` in `src/lib/queries/copy.ts` | React `cache`d per request. Every stored value is re-validated; an invalid one falls back to the default. If the database cannot be read the site shows the defaults |
| Server components | `const copy = await getSiteCopy()` | Footer, Stats, About, Contact, CtaBand, Experience, not-found, layout metadata |
| Client components | `useCopy()` from `CopyProvider` (mounted in the root layout) | Hero templates, Navbar, Skills, Projects, forms, error and loading pages. The provider only imports the *type* of the registry, so default texts are not shipped in client JavaScript |
| Admin form | `src/components/admin/ContentForm.tsx` | Search, group index, per-field Reset, live counters, the same validation as the server, sticky save bar, "Start over" for a Super Admin |

**Rules every text follows**

- Placeholders: `{brand}`, `{name}`, `{role}`, `{tagline}` are filled when the copy is built. Per-text placeholders such as `{year}`, `{count}`, `{focus}`, `{title}`, `{category}` are filled by the component with `fill()`. An unknown `{word}` is rejected on save.
- Kinds: `line`, `text`, `paragraphs`, `url` (https only), `email`, `phone`, `language`, `locale`. Each has a length limit.
- A heading's "highlighted words" must appear inside the heading exactly as written (checked on save). Blank is allowed and means no highlight.
- Optional texts can be blank, and the element they belong to is then left out (a social icon, an About figure, the call-to-action lead line).
- Links are never typed as raw HTML: WhatsApp is built from the digits of the number, the mail link from the validated address.
- **Adding a new visible word means adding a registry key.** A literal in a component is a defect, because the admin could not change it.

Saving (`src/lib/actions/copy.ts`) needs an admin session, validates the whole
submission with the same functions the form uses, compares with what is
stored, and writes only the changed keys in one transaction. It then calls
`revalidatePath("/", "layout")`. Resetting every text needs `SUPER_ADMIN`.
Not every template shows every text; a hint on the field says where a text is
used when a template leaves it out (for example the Cobalt hero has a chat
button instead of the two hero buttons).

**Robustness of long text.** Because anyone can type any text, the site must
not break when a text is long: `body` sets `overflow-wrap: anywhere`, buttons
wrap a label that is longer than their container (`Button.tsx`), and the
stress run in the verification record fills every text at its limit and with
36-character unbroken words.

## Token layers

Every visual value is a CSS custom property. Five attributes on `<html>` (or on
any element that should carry its own look) select which values apply:

| Attribute | Values | Set from |
|---|---|---|
| `data-theme` | default, brutal, aurora, editorial | Appearance |
| `data-components` | glass, solid, outline, brutal, soft | Appearance |
| `data-accent` | blue, violet, emerald, amber, rose, ink | Appearance |
| `data-mode` | light, dark (next-themes) | visitor, or locked by admin |
| `data-motion` | full, subtle, off | Appearance |
| `data-scroll-effect` | rise, zoom, stamp, slide, pop, wipe, snap, drift, curtain, tilt, slice, swing (resolved: the admin's pick, or the template's own) | Appearance |
| `data-scroll-depth` | on, off | Appearance |
| `data-template` | canopy, sendapp, pipe, sketch, cape, voltage, atelier, cobalt, crimson, folio, ember; absent for classic | Templates |

Cascade rules a template relies on (they are why a template cannot half-apply):

1. `templates.css` and `templates-extra.css` load after `globals.css`. A
   template block `[data-template="x"]` has the same specificity as a theme
   block, so it wins on source order and re-declares the **complete** token set.
2. The dark variant is `[data-template="x"]:is([data-mode="dark"], html[data-mode="dark"] [data-scope="admin"])`
   (specificity 0,3,1). It must beat the theme's dark rule, so it redefines
   every colour, shadow, band, frame and decoration token too.
3. A neutral block (`:root, [data-theme]`) gives template-only tokens a harmless
   default, so the classic look is untouched.
4. Previews (admin thumbnails) use `data-scope="preview"` plus class
   `theme-scope`, which re-establishes page colours and font inside the admin
   shell; the admin shell itself is pinned (`data-scope="admin"`) and is never
   restyled by a template.

Template-only tokens: `--font-accent`, `--font-display-xl`, `--heading-tracking`,
`--display-stretch`, `--display-transform`, `--title-hl-*` (the highlighted word
in a heading), `--band-*` (the coloured hero / call-to-action / footer band),
`--frame-gradient`, `--deco-*`.

`.band-grid` and `.band-glow` replace `background-image`, which would wipe the
gradient `.band` paints; both therefore restate that gradient as their bottom
layer. (This was a real bug found in screenshots: the Voltage and Crimson heroes
lost their blue and dark band and their white text became unreadable.)

### Contrast gate

`npm run check:contrast` (`scripts/check-contrast.mjs`) replays the CSS for
every theme x mode x accent and every template x mode and fails if any text
role, band colour, highlight pill or call-to-action button falls below WCAG AA.
Last run: **3112 checks across 84 combinations, all at or above AA.** It checks
the tokens, not rendered pixels; text over a photo is not covered.

## The 19 templates

"Style" is the design family. Faces come from Fontsource (self-hosted, no
runtime request to a font CDN).

| Template | Style | Display face | Accent face | Band hero | Recommended layout (nav / projects / skills / testimonials) |
|---|---|---|---|---|---|
| classic | Glass, solid, outline, brutal or soft: your own mix | per Theme | per Theme | no | bar / grid / bars / grid |
| canopy | Minimalism and flat design | Bricolage Grotesque 700 | same | no | bar / bento / chips / grid |
| sendapp | Neo-brutalism with clay colours | Bricolage Grotesque 700 | same | no | bar / grid / chips / grid |
| pipe | Gradient and bento | Bricolage Grotesque 700 | same | yes | floating / bento / bars / wall |
| sketch | Soft light with gradient frames | Bricolage Grotesque 700 | Instrument Serif italic | no | bar / grid / chips / wall |
| cape | Glassmorphism on dark | Bricolage Grotesque 600 | Instrument Serif italic | yes | floating / grid / bars / grid |
| voltage | Pop colour, blueprint grid, extra-wide caps | Archivo 800, 125% width, caps | same | yes | bar / bento / chips / grid |
| atelier | Editorial serif with frosted glass cards | Instrument Serif 400 | same | no | floating / depth / deck / wall |
| cobalt | Bold two-font contrast in white and cobalt | Bricolage Grotesque 800 | Instrument Serif italic | no | bar / grid / chips / wall |
| crimson | Dark, condensed and sharp-cornered | Barlow Condensed 700 (Anton for the oversized word) | Instrument Serif italic | yes | bar / list / chips / grid |
| folio | Paper, folder tabs and wide heavy type | Archivo 800 | same | no | dock / grid / deck / grid |
| ember | Warm minimal with glass and a text ring | Plus Jakarta Sans 800 | same | no | floating / depth / bars / wall |
| float | Quiet, light, one oversized word over a pile of folders | Manrope 300 | Inter | no | bar / grid / bars / grid |
| showcase | Dark gallery with a red artwork band and a stat panel | Oswald 700, caps | Instrument Serif italic | yes | bar / bento / chips / wall |
| arcade | Dark game screen, perspective floor and a fan of colour project cards | Montserrat 800 | same | yes | bar / depth / chips / wall |
| lineup | Electric blue panel, one huge light word, pastel pills, ruled rows | Albert Sans 300 | same | no | bar / editorial / ledger / statement |
| glacier | Cool blue gradient, tight bold type, two profile cards, script accent | Inter Tight 600 | Yellowtail (script) | no | floating / grid / bars / wall |
| meadow | Warm paper, a painted landscape drawn in SVG, serif italic accent | Geist 700 | Instrument Serif italic | no | floating / spotlight / chips / statement |
| voyage | Open sky card, paper plane, rounded sans and a notched corner link | DM Sans 700 | same | no | floating / grid / chips / grid |

Recommended layouts are applied **only when the admin switches on "Use this
template's recommended layout"**, never silently. The four structural values
(navigation, projects, skills, ticker) come from the server-side table
`TEMPLATE_RECOMMENDED`, not from the form, so a tampered request can pick a
template but not arbitrary layout values.

Each template has its own hero component (`src/components/templates/Hero*.tsx`)
behind one switch (`TemplateHero.tsx`); an unknown or classic value falls back
to the original hero. Everything else on the page (section headings, cards,
buttons, footer, call to action) reads the same tokens, so the template carries
from the first screen to the footer.

### Where the designs came from

The first five templates follow hero layouts the owner supplied; the other
thirteen were built from a 45-page PDF of web designs the owner supplied:
Voltage, Atelier, Cobalt, Crimson, Folio, Ember, Float and Showcase first, then
Arcade (page 19), Lineup (page 28), Glacier (page 33), Meadow (page 34) and
Voyage (page 39). How closely each one matches its page, and where it
deliberately differs, is recorded in `docs/TEMPLATE-FIDELITY.md`; for the five
newest, side-by-side images and sampled colours are in `docs/fidelity/`. From those designs only
**structure, colour mood and type pairing** were taken. No logo, photo, brand
name or copy was reused, and every text on the page comes from the owner's own
profile, skills and projects. Pages 40 to 45 of the PDF are personal photos
and were deliberately not used. Two designs from the earlier list (a scrapbook
and a toolbox style) and the 26 poster, cover and colour-sheet pages are
**NOT STARTED**; the arcade style is now the Arcade template.

### Section skins (below the hero)

A template does not stop at the first screen. `TEMPLATE_SECTION_SKIN` in
`src/lib/appearance.ts` says, per template, which sections (about, skills,
projects, experience, testimonials, contact) are `plain`, `tint` (a faint wash
of the template's primary colour) or `band` (a full colour band that reuses the
hero's `--band-*` tokens). `sectionSkinAttributes()` turns that into
`data-skin-<section>` attributes on `<main>`, and `src/app/template-sections.css`
styles them, together with each template's own motif (grid, hazard stripe,
ruled paper, ghost numerals, arcs and so on), drawn only from tokens and
gradients. The table is server-side code, so a request cannot choose it. Motifs
are hidden in forced-colours mode and animation respects reduced motion.
Content is never part of the skin: with an empty database the sections show a
neutral empty state, and Experience and Testimonials leave themselves out.

### Section arrangements (below the hero)

A skin changes the surface and the motif of a section; it does not change how
the section is built. Each template therefore also names an arrangement for
About, Experience, Contact and the footer in `TEMPLATE_LAYOUTS`
(`src/lib/section-layouts.ts`): About is standard, editorial, a profile card or
a statement; Experience is columns, a ledger of ruled rows or a numbered rail;
Contact is split, an invitation or a framed panel; the footer is plain, band,
wordmark, centered or an index. `src/app/page.tsx` passes the arrangement down
and each section file (`About.tsx`, `Experience.tsx`, `Contact.tsx`,
`Footer.tsx`) renders the matching component from `src/components/sections/layouts/`
or `FooterLayouts.tsx`. Projects, Skills and Testimonials gained one or two
arrangements each (spotlight and editorial; ledger; statement) that the admin
chooses on the Appearance page, with a recommendation per template. The content
is the same rows and copy keys in every arrangement, so switching template never
loses text. A section's `data-layout` attribute names the arrangement in use,
and `src/app/section-layouts.css` holds only what utilities cannot express (the
counted rail, fluid wordmark type, the contact frame's own surface). The admin
Templates page lists every template's arrangement. The status of each reference
page, and what is still to build, is in `docs/TEMPLATE-IDENTITY.md`.

### Optional sections, section order and the Template Manager

Arcade, Lineup, Glacier, Meadow and Voyage also have four optional sections:
Services, Pricing, Process and FAQ. The other fourteen templates do not show
them and are unchanged (`supportedSections()` in `src/lib/sections.ts` returns
the four extra ids only for those five).

- **Data.** One table, `section_items`, holds all four kinds (`kind`, title,
  body, a short meta line such as a price or a timing, a list of points, an
  optional button label and link, an icon reference, a "highlighted" flag, status,
  sort order). The admin pages are
  `/admin/services`, `/admin/pricing`, `/admin/process` and `/admin/faq`, each
  with `/new` and `/[id]`. The wording of each form (what a "title" is called
  for a Pricing plan) comes from `src/lib/section-admin.ts`. A button link must
  be an https: or mailto: link, a page of this site or an anchor, never
  `javascript:` or `data:`. A draft never reaches a visitor.
- **Arrangements.** Each template names one arrangement per optional section in
  `TEMPLATE_EXTRA_LAYOUTS` (`src/lib/section-layouts.ts`): Services as cards,
  rows, a fan or columns; Pricing as cards, passes or a list; Process as steps,
  a gantt grid or a rail; FAQ as an accordion, a split or a grid. The FAQ also
  writes `FAQPage` JSON-LD, escaped and parsed in the tests.
- **Order and visibility.** `site_settings.section_config` (jsonb) stores, per
  template, the order of its sections and which are switched off.
  `resolveArrangement()` cleans whatever is stored: section ids the template does
  not support are dropped, every supported section appears once, new sections keep
  their default place, and a value that does not parse is ignored. Each template
  reads only its own entry, so switching template never changes another
  template's arrangement.
  `HomeComposition` renders the page from it, and the same component renders the
  public home page and `/preview/[template]`.
- **Template Manager** (`/admin/templates/manager`, `/admin/templates/[template]`,
  `/admin/templates/compare`). It lists all 45 reference pages with a thumbnail,
  the source page, the template built from it and its status; whole-page and
  per-section previews; the Design Inspector (the template's own CSS custom
  properties, read from the stylesheets by `npm run tokens` and checked by
  `npm run check:design`, with unknown values shown as unknown); a side-by-side
  compare; the section order editor; and a way to apply a template. Previews are
  drawn by `/preview/[template]`: the proxy lets only a signed-in admin set the
  template and colour mode through two request headers, nothing is saved, and
  visitors cannot reach it.
- **Presets** (`template_presets` table, at most 30). A preset keeps what the
  admin controls on top of a base template: page blocks, navigation, projects
  and skills layouts, and the section order and visibility. A template's design
  is code, so a preset cannot copy a design, and "duplicate" means a preset.
- **Status is computed, not typed.** `templateStatus()` in
  `src/lib/template-registry.ts` returns IMPLEMENTED until the stored test
  results (`src/lib/generated/template-test-results.json`) show a run with no
  failure, then TESTED. The code cannot return PRODUCTION READY (see
  `HIGHEST_COMPUTED_STATUS`); a reference page with no template is NOT STARTED.

### Motion and reveal details added with these templates

- Reveal (`src/components/ui/Reveal.tsx`): below-fold nodes start pending and
  are shown by an IntersectionObserver. A second observer with a zero root
  margin catches nodes in the last stretch of the page that the main margin
  never reaches. This is a reasoned fix: no failing page was ever confirmed to
  need it, and it is covered only by the general "every node ends visible" check.
- The call-to-action band types its lead sentence word by word. Invisible copies
  of the sentence for every word sit in the same grid cell, so the band keeps the
  height of the longest one and nothing shifts (a 360 px layout shift of 0.11 in
  one template dropped to about 0.02).
- Font fallbacks: metric-adjusted fallback faces
  (`scripts/generate-font-fallbacks.mjs`, `src/app/font-fallbacks.css`, gate
  `npm run check:fonts`) and `FontWarmup` keep the first paint from moving when a
  face loads.
  A template whose text the shared faces do not match can name faces of its own:
  `TEMPLATE_FALLBACKS` in the script generates them into a separate file per
  template (today `src/app/font-fallbacks-cobalt.css`, used by the three
  `cobalt` font stacks in `templates-extra.css`, and
  `src/app/font-fallbacks-arcade.css`, used by the three `arcade` font stacks in
  `templates-v3.css`). The values come from shaping the
  template's real text in the web font and in the system font, and the script's
  check fails if such a face is generated but no stack uses it. `npm run fonts`
  regenerates all of these files; no other template names the `cobalt` or `arcade`
  faces. Heavy faces of `arcade` are measured on headings of 20 px and larger.
- Font fallbacks, calibration against the parity scan (2026-12-02, additive to
  the two paragraphs above). Template faces also exist for `glacier`
  (`font-fallbacks-glacier.css`) and `voltage` (`font-fallbacks-voltage.css`).
  `PARITY_CALIBRATION` in `scripts/font-registry.mjs` and the optional
  `calibrated` figures of a template face replace a fitted `size-adjust` where
  scanning the template with the fallback face showed fewer differing widths on
  two grids of widths and the figure sat on a plateau: Instrument Sans 400 in
  `sendapp`, Albert Sans 600 in `lineup`, Inter 400 and 600 in `cobalt`, Inter
  500 in `voltage`. A figure is kept only after the `font-windows` scan (28
  widths) also passes with it; the Plus Jakarta Sans 800 figure that helped the
  parity scan for `ember` failed that scan and was taken out again. The
  `font-parity` spec now reads each page once its heights have settled (three
  agreeing readings a frame apart). The evidence, the rejected figures and the
  61 widths of 13 templates that are still different are in `QUALITY-GATE.md`
  ("Font parity remediation") and `docs/evidence/font-parity/`.
- Font fallbacks per element (2026-12-07, additive to the paragraphs above; it
  closes the 61 widths). A hero element whose line breaks the shared and template
  faces could not match has its own faces, listed in `ROLE_FALLBACKS`
  (`scripts/font-registry.mjs`): per weight a main face for the letters, an
  optional space face (`unicode-range: U+0020, U+00A0`) and optional single
  character faces (`unicode-range: U+XXXX`, declared last), all
  `size-adjust` percentages with the same ascent, descent and line gap
  overrides as the shared faces. An entry names a hook, a template, the font
  property (`--font-heading` or `--font-body`), the family and the figures per
  weight. `npm run fonts` writes `src/app/font-fallbacks-roles.css` (imported
  in `src/app/layout.tsx` after the template files): the faces, and for each
  hook the unlayered rule `[data-fb="<hook>"] { font-family: ... }`, which is
  the template's own stack with the role face in place of the shared
  fallback, so it wins over the layered utilities. The hook is the attribute
  `data-fb="<template>-<role>"` on the element (`HeroIntro` and `HeroActions` in
  `HeroBits.tsx` and `SplitWords` take an `fb` prop; the hero of each
  template sets it on its own elements). 28 elements in 13 templates have one.
  `npm run check:fonts` fails on an unknown template, family, property or
  weight, on a glyph that is not one character, on a figure outside 60 to
  150 percent, and on a role without a hook rule. A hook has no effect on the web
  page: the faces are used only while a web font is absent. The figures were
  fitted to the default copy (see `QUALITY-GATE.md`, "Per-element fallback
  faces", which also lists the limits and the procedure to refit them), so
  changing the default hero copy, a font or a hero size means running the strict
  `font-parity` spec again.

### Fonts

Coolvetica is a licensed font and is **not bundled**. Bricolage Grotesque is the
closest free face to that tight, heavy headline look and is used where a
template calls for it. To use Coolvetica: buy or license it, convert it to
WOFF2, load it with `@font-face` in `src/app/globals.css`, and put
`"Coolvetica"` first in `--font-heading` of the templates that should use it
(the font stacks are in `templates.css` and `templates-extra.css`).

## Page composition

`src/app/page.tsx` renders, in order, with each optional block controlled from
the Templates page:

1. Navigation: bar, floating pill, or bottom dock (`nav_style`)
2. Template hero
3. Numbers band (`show_stats`): counts of published projects, skills and categories, computed from the database
4. Skills ticker (`show_marquee`)
5. About (words and four figures from the Content page), Skills (`skills_layout`), Experience (published rows of `timeline_entries`; a column or the whole section is left out when it has no published entry)
6. Projects (`projects_layout`), then Project gallery (`show_gallery`)
7. Testimonials (`testimonials_layout`), Contact
8. Call to action (`show_cta`)
9. Footer (plain for classic, a coloured band for every other template)

The Project gallery lists published projects that have a thumbnail (at most
six, at least two or it leaves itself out). On a wide screen with a mouse the
cards can be dragged and a Reset button puts them back; on touch screens, with
animation off, or on narrow screens they are a plain grid. Every card is also an
ordinary link, so nothing depends on dragging.

## Scroll behaviour

Three things move while a visitor scrolls. The admin controls all three on
`/admin/appearance` (Motion and extras tab); visitors get no switch. Each
template has its own character, so changing template changes how the page
moves as well as how it looks.

| Part | Choices | Where |
|---|---|---|
| Entrance effect | auto (the template's own), or one of 12: rise, zoom, stamp, slide, pop, wipe, snap, drift, curtain, tilt, slice, swing | `site_settings.scroll_effect`, `html[data-scroll-effect]` |
| Progress style | auto, bar (top edge), rail (right edge), ring (progress ring around a back-to-top button) | `site_settings.scroll_indicator` |
| Depth | on or off: images drift inside their frames, and on screens 88rem (1408px) wide and up a line draws itself down the margins | `site_settings.scroll_depth`, `html[data-scroll-depth]` |

What "auto" means is one table, `TEMPLATE_SCROLL` in `src/lib/scroll.ts`
(classic follows its theme). The form, the Zod schema, the layout and the
tests all read that file.

How it is built:

1. **Entrance** (`Reveal.tsx` + `scroll.css`). The server HTML is fully
   visible. In the browser a shared `IntersectionObserver` hides only the nodes
   that start below the fold (`data-reveal="pending"`), plays the keyframes when
   one nears the screen (`shown`) and marks it `done` on `animationend`.
   Nodes already on screen, scrolled past, or any node for a visitor who prefers
   reduced motion or when the admin chose "off", are never hidden. "Subtle"
   swaps every effect for one 8 px fade. Positions are read in one batch before
   anything is written, so mounting 21 nodes costs one layout.
2. **Parallax** (`[data-parallax="frame"]` on project thumbnails). A CSS view
   timeline (`animation-timeline: view()`) inside `@supports`, so no scroll
   handler runs; browsers without view timelines show the still image.
   **Constraint:** an ancestor with `overflow: hidden` is a scroll container and
   freezes the timeline, so the card and its image frame use `overflow-clip`.
3. **Self-drawing line** (`src/components/ui/svg-follow-scroll.tsx`). This is the
   Skiper UI "SVG follow scroll" (Skiper19) stroke, with its published path
   unchanged (40 curve segments). `pathLength` follows `useScroll` through a
   spring. A page is taller than one stroke, so the stroke is repeated down the
   zone (About to Testimonials), mirrored every other time, each repeat drawing as
   its own part scrolls by. **It is drawn in the margins only.** A mask clears the
   content column (72rem, the `Container` "content" width), because a visible line
   under small text cannot keep WCAG AA contrast for every theme: replaying the
   tokens, muted text tolerates an overlay of at most about 20%, link text about
   7% and subtle text about 1%, which is invisible. In the margin there is no text
   to read, so the line can be bold. The margin needs width, so the line is drawn
   from 88rem (1408px), not for visitors who prefer reduced motion, and only with
   animation set to Full. Decorative (`aria-hidden`, no pointer events) and behind
   the content. The mask is on each repeat rather than on the whole run (measured:
   about half the slow frames).
4. **Progress** (`ScrollProgress.tsx`). Bar and rail are `aria-hidden`; the ring
   is a real button labelled by the editable text `footer.backToTop`, out of the
   tab order while hidden, and hands focus to `main` when it returns to the top.
5. **Scrollbar.** `scrollbar-width: thin` and a colour taken from the text token.

Not built, on purpose: forced scroll snapping (it traps keyboard and
screen-reader users and fights variable-height sections), a smooth-scroll
library such as Lenis (it replaces native scrolling and breaks find-in-page and
anchor links; the page already uses CSS `scroll-behavior: smooth`), infinite
scroll and a virtual list (the page is finite and has a handful of items; the
skills ticker is the only endless motion and it pauses for reduced motion).

## Realtime: an open page follows the admin

1. `getContentVersion()` (`src/lib/queries/version.ts`) returns an opaque MD5
   fingerprint of the settings, edited texts (`site_copy`), published
   experience entries and the other content rows, memoised for 5 seconds.
2. `<LiveSync version=...>` (`src/components/LiveSync.tsx`) polls
   `/api/site-version` every 15 seconds and on window focus; when the value
   changes it calls `router.refresh()`.
3. The endpoint exposes only the hash, never row data.

Verified (see below): an anonymous page left open switched template within the
25 second test window, with no reload. Worst case today is the poll interval.
There is no WebSocket or server push.

## Verification record

Run in the build sandbox against a local PostgreSQL and a production build
(`next build` then `next start`), Chromium via Playwright (Python). The scripts
live outside the repository; results are recorded here and in `QUALITY-GATE.md`.

The table is the record of the 2026-11-17 run. After the dependency update of
2026-11-19 (`next` 16.4.6, `zod` 4.6.7, see `SECURITY.md`) the typecheck, lint,
static gates, build, Template Manager and section admin checks, and the 19-template
suite were run again. The `cobalt` layout shift that showed up then has since been
fixed with fallback faces of its own (`font-fallbacks-cobalt.css`), and so was
`arcade` on 2026-11-20 (`font-fallbacks-arcade.css`). The last full suite run
(2026-11-20) is 5720 of 5722; the 2 failures are `meadow`'s layout shift at
390x844, from the typed line of the call-to-action band. The scroll-reveal
failures of the run before were the test routine (details and open findings in
`QUALITY-GATE.md`).

Later runs (2026-11-28 and 2026-11-29, `QUALITY-GATE.md`) replace that figure: the
`meadow` shift is fixed, the regression suite is 4762 passed plus 760 stress and
copy checks passed (5522, 0 failed), the three admin flows are 568 passed, and the
strict font parity check is still FAILED.

Latest runs (2026-12-02, `QUALITY-GATE.md`, "Font parity remediation"): the same
regression and stress counts (4762 and 760, 0 failed) on the final build; the
strict font parity check is FAILED with 61 widths in 13 templates (target 0) and
the late-font layout-shift scan is unstable for `ember` at 1080 to 1180 px (one of
three runs passed); the three admin flows are 568 passed with the site saved as
`showcase` in light mode, and `admin-sections` and `manager-mobile` are also 533
passed with it saved as `atelier` in dark mode, after two admin contrast fixes
(the first run in dark mode had 32 contrast failures). Status: NOT PRODUCTION
READY.

Latest runs (2026-12-07, `QUALITY-GATE.md`, "Per-element fallback faces"): with the
per-element fallback faces the strict font parity check PASSES (0 widths in 19
templates, 3794 compared), the late-font layout-shift scan passed 19 of 19 in four
runs (worst scan 0.0549, limit 0.1), the regression and stress suites are 4762 and
760 passed, the admin flows are 85, 35 and 448 passed (and 85 and 448 with the site
saved as `atelier` in dark mode), and the static gate is 11 of 11. TESTED in
Chromium, lab only; Firefox, WebKit, Cypress, real devices and field metrics stay
NOT TESTED.

Update 2026-12-08 (additive): five fallback figures (`glacier-title`, `voltage-name`,
`voyage-chips`, `float-chips`, `folio-role` in `scripts/font-registry.mjs`, with the
generated `src/app/font-fallbacks-roles.css`) were refitted so that the held-out
grid of the fitting harness also shows no difference for them. Only those five
templates were re-run on the new build: font parity 5 of 5, late-font scan 5 of 5 in
two runs (worst 0.0476), regression 1260 and stress 200 checks, no failure; the other
14 templates are unchanged files and were not re-run
(`QUALITY-GATE.md`, "Refit of the five residual elements").

Update 2026-12-11 (additive): admin account security, an upload file signature check,
two response headers (`Strict-Transport-Security`, `Permissions-Policy`), an empty
first-run state (the seed no longer adds example projects) and a sidebar fix were
added. Run on the final build: static gate 11 of 11 (58 unit tests), `next build` with
no warning, empty first run 266 of 266 (19 templates at 1440 and 390 px), account
security 68 of 68, password reset command 15 of 15, upload check 10 of 10, sidebar
reach 12 of 12, `admin-sections` 85 of 85, `manager-actions` 35 of 35,
`manager-mobile` 480 of 480 (the 15th page is `/admin/security`), and the dark mode
repeat of `admin-sections` and `manager-mobile` (85 and 480). The 19-template browser,
regression and stress steps are carried from the release of 2026-12-09 because a
recursive comparison shows no public file changed; they were not re-run
(`QUALITY-GATE.md`, "Admin account security, upload check and empty first run").

| Check | Result |
|---|---|
| `tsc --noEmit`, `eslint . --max-warnings=0` | clean |
| `next build` | succeeds |
| `npm run check:contrast` | 3112 / 3112 |
| `npm run check:design`, `npm run check:fonts` | 245 checks over 19 templates and 45 reference slots, 17 fallback faces and 63 font stacks |
| 19-template suite (light and dark at 1440x900, 1280x800, 768x1024, 390x844, 360x800: sections, content parity, overflow, console, layout shift, reveal, links, menu, axe A and AA, stress text, edited copy) | 5570 / 5570 (280 per older template, 330 per newest) |
| Admin Services, Pricing, Process, FAQ flow | 85 / 85 |
| Template Manager pages (14 pages x 4 sizes x light and dark) | 448 / 448 |
| Template Manager actions (apply, recommended layouts, forged values, section order, presets, markup names, anonymous gates) | 35 / 35 |
| `npm run check:svg`, `npm run check:assets` (the SVG sanitiser and the asset pipeline, including `autoSkillGlyphFor`) | 120 / 120, 183 / 183 |
| `e2e_templates.py` (admin page, save, preview, forged cookie, tampered values, realtime, gallery, dock, deck, 14 templates x light/dark x 320 / 390 / 768 / 1440 px: no overflow, one h1, no headline word split) | 141 / 141 |
| `e2e_layouts.py` (each of the 14 templates renders its own About, Experience, Contact and Footer arrangement and all 14 combinations differ; every piece of content is on the page; heading levels never skip; the footer links to every section and to the e-mail; GitHub, LinkedIn and Instagram are reachable on every template; the contact frame stays at 4.5:1 or better; the sideways project strip works by keyboard; no console errors) | 103 / 103 |
| `e2e_assets.py` (Asset Manager: uploads and refusals, stored content, library filters, XSS in a name, serving headers, picker by keyboard, tampered icon values, public icons in four Skills layouts at 390 and 1280 px, bundle check, replace, restore, delete, built-in library page, fallback glyphs, widths 320 to 1440) | 120 / 120 |
| Regression: `e2e_media.py`, `e2e_profile.py`, `e2e_appearance.py`, `e2e_admin_ui.py` | 89 / 89, 62 / 62, 40 / 40, 35 / 35 |
| Regression: e2e, skills, testimonials, role, XSS and JWT, cookie and open redirect, login, upload (no real Cloudinary), race, CSRF (6 outcomes), clickjacking | all pass |
| Console errors or warnings over the whole templates run | none |
| `e2e_copy.py` (editable words: unauthenticated gates, validation messages, edit and save, 14 templates x 1440 / 390 px show the edited words, links built from e-mail / WhatsApp / GitHub, live update of an already open page, per-field reset, blank optional hides its element, markup and SQL-looking text stay literal, JSON-LD stays valid JSON, forged save without a session writes nothing, ADMIN cannot reset all or replay it, Experience create / edit / draft / delete, malformed and unknown ids, no console errors) | 366 / 366 |
| `e2e_copy_stress.py` (14 templates x 320 / 390 / 768 / 1024 / 1440 px: default texts, every text at its maximum length, every free text as one 36-character unbroken word; no text past the viewport or clipped by a narrower box) | 210 / 210 |
| `e2e_scroll.py` (server HTML has no hidden nodes and works with JavaScript off; each of 14 templates resolves to its own effect, keyframes and indicator; below-fold nodes start pending and all end visible, shown and at rest with nothing clipped left behind; each of 12 effects plays its own keyframes; slide alternates sides; bar, rail and ring render alone, fill to the end, and the ring is hidden then reachable and returns focus; line is decorative, pixel-exact and drawn by pathLength; parallax uses a view timeline and really moves, in grid and depth layouts; no line on a phone; reduced motion, motion off and subtle; admin form lists 13 and 4 options, saves, previews without saving, rejects `x' OR 1=1--` and `ring; DROP TABLE site_settings--`; the line is the published Skiper19 path, fits its viewBox, repeats mirrored and masked, is decorative, is not drawn below 1408px or for reduced motion; in all 14 templates (classic included), at 1440 and 1920 px, no text reaches into the margins where the line shows; no overflow at 320, 390 and 1440 px) | 111 / 111 |
| Scroll smoothness (`perf_scroll.py`: classic, cape, ember x depth on and off x desktop and phone x CPU 1x and 4x, a 36 px per frame scroll over the whole page, headless Chromium with software rendering) | phone size: median frame 16.7 ms in all 12 runs. Desktop size: median 33 ms at 1x and 50 to 67 ms at 4x CPU throttle, almost all of it the panel blur (see below); 1 long task in 24 runs; layout shift 0.0007 to 0.0038. Depth on versus off differs little (the trail costs a few extra slow frames at 4x) |
| Registry sanity (142 defaults valid, bad stored values fall back, hostile input rejected, bidi characters stripped) | 0 failures |

### Found by looking at screenshots (fixed)

- Voltage and Crimson hero bands were transparent (grid and glow classes replaced the band gradient).
- Voltage headline split a word across lines (font size too large for its column).
- Folio crashed with React error 441 when its dock navigation rendered: the dock's icon components were passed from a server component to a client component.
- Folio headline split a word; its top strip sat under the dock's brand chip; two floating chips covered the folder's own text.
- Ember and Atelier headings sat against the floating navigation; Ember's ring text overran its own start, and its cards covered the ring.
- After saving with "recommended layout" on, the Templates form kept reading as changed and hid its "Saved" message.

### Found by the editable-words tests (fixed)

- The Ember hero grid had no explicit single column, so at 320 px its widest row set the column width and the heading and intro ran past the screen edge (hidden by the section's `overflow-hidden`, so the older overflow check could not see it). Present before the words feature; found by the new text-position check.
- A button label at its 40-character limit stayed on one line and pushed the page wider at 320 px. Buttons now wrap a label longer than their container.
- Long unbroken words in headings, eyebrows, footer and cards widened the page in every template (9 of 60 passes on the first stress run). `overflow-wrap: anywhere` on `body` fixed all of them.
- The footer copyright line did not wrap an 80-character name.
- First stress draft flagged the intentional "skip to content" link and ellipsised text; the detector now ignores those two, so the numbers above are not inflated by them.

### Found by the scroll tests (fixed)

- **Parallax did nothing.** The first run of `e2e_scroll.py` failed 1 check: the image kept the same transform at every scroll position, because its timeline was stuck at 50%. A view timeline binds to the nearest ancestor that is a scroll container, and `overflow: hidden` makes one. Fixed with `overflow-clip` on the project card and image frame. The hero portrait is not given parallax, because every hero section is `overflow-hidden`; it keeps its float.
- **No panel was ever blurred in Chrome, Edge or Firefox.** `.glass` wrote `backdrop-filter` and then `-webkit-backdrop-filter`; the production minifier kept only the second, which Safari reads and the others ignore. Cards were plain translucent panels there, and the sticky bar showed page text sharply through itself (visible in a screenshot as "Projects" printed over a heading). Fixed by writing only the unprefixed property and letting the build add the prefix; the compiled rule now has both. **Cost, measured:** with the blur rendering, desktop-size scrolling in software rendering went from a 16.7 ms median frame to 33 ms; the radius barely matters (8px, 12px and 20px within noise), having the filter on many layers is the cost. Expected to be cheap on a real GPU, not measured. If it ever feels heavy, Appearance > Components > Solid, Outline, Soft or Brutal draw no blur.
- **Hydration error #418 for visitors who prefer reduced motion.** Found when a stress run left the call-to-action band on: the typed words chose their markup from framer-motion's `useReducedMotion`, which reports the visitor's real setting on the first client render while the server cannot, so the trees differed. Fixed with a `useSyncExternalStore` whose server snapshot is `false` (the pattern `DraggableGallery` uses). Two checks added to `e2e_scroll.py`; see audit entry 22 in `docs/PRODUCT.md`.
- Earlier in the same pass `/og-image.png` (referenced by the page metadata) returned 404 and `/favicon` had no PNG. They are now generated from the live brand name, role and tagline (`opengraph-image`, `twitter-image`, `icon`, `apple-icon`) and all answer 200 as PNG.

### Found by the account security checks (fixed)

- **The sidebar footer was pushed out of reach.** The new Security item made the admin navigation taller than a 900 px viewport, so the account footer (the "Admin" label, theme toggle and Sign out) sat below the fold. The `manager-mobile` axe check reported 8 contrast failures on that label (the clipped text measured against the page background); the cause was layout, not a token. The navigation now scrolls and the footer stays pinned; `sidebar-reach` checks it at three viewports.
- A lookup of security event names used a plain object, so a name such as `constructor` returned an inherited function. It now reads own keys only (unit tests cover this and the same case in the upload type check).
- `.env.example` said that changing `AUTH_SECRET` turns two-step sign-in off. The code does something different (the sealed secret becomes unreadable, authenticator codes stop working, recovery codes still work); the text and `DEPLOYMENT.md` were corrected.
- The first `empty-projects` run failed axe contrast at 390 px on `classic`: the hero scroll hint was mid-fade. The test now waits for the entrance animation; the page was not changed.

### Not verified

- **Cypress.** A spec and config are in the repository (see `README.md`) but the Cypress binary cannot be downloaded in the build sandbox, so they have **never been run**. Status: NOT TESTED.
- Lighthouse scores. No Lighthouse run has been made; "Performance 100" is a target, not a result.
- **Scroll smoothness on real hardware.** The frame-time numbers come from headless Chromium with software rendering; they show no long task and no layout jank, but are not a phone measurement. Firefox shows still images (no view timelines) and Safari was not tried.
- Real Cloudinary uploads, real e-mail delivery, any browser other than Chromium, any real phone or tablet.
- Real HTTPS: the `Secure` flag of the session cookie and how a browser applies the HSTS header were not observed. The written CI workflow and Dependabot file have never run on GitHub. The sign-in limits live in process memory, so they are per instance.
- Screen-reader testing with a real screen reader.

## NOT STARTED

Blocks from the brief that do not fit a portfolio or need their own CMS model:
Team, Before and after, Waitlist, Newsletter and Logo cloud sections (Pricing,
How it works as Process, Services and FAQ now exist, for the five newest
templates only); a world map / location section (needs a CMS location field);
file-upload drop zone component; GSAP-based effects (Framer Motion is the
animation library here); a glass folder card component (the supplied source was
truncated); AdaptTable; blog and certificates CMS; analytics dashboard; the
scrapbook and toolbox templates and the 26 poster pages from the PDF. Also not editable from
the admin yet: the site's canonical URL (`siteConfig.url`), robots and sitemap
rules, favicon and manifest, and analytics or search-console codes (none exist
today); the section anchors (`#about`, `#skills` and so on) are part of the
page structure and stay fixed. Experience and Education moved to the database
and the About figures are editable, so those earlier gaps are closed.

The stack is fixed by the project rules (Next.js, React, TypeScript, Tailwind),
so no Java, and no second language was introduced.
