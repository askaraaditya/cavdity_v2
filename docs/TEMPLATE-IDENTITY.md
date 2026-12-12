# Template identity: one reference page, one template

This file records what each of the 45 pages of the reference PDF is, which
template (if any) it became, and what is still to build. It exists so the
status of every page is written down once, honestly, instead of being claimed.

Status words are the project's own: NOT STARTED, IN PROGRESS, IMPLEMENTED,
TESTED, PRODUCTION READY. Nothing here is PRODUCTION READY: every check so far
ran in Chromium only, on a desktop-class machine, with no real phone or tablet.

## What the 45 pages actually are

The PDF is not 45 website designs. Reading every page:

| Kind | Pages | Count |
| --- | --- | --- |
| Website designs (a hero and sections are visible) | 9, 19, 24, 28, 31, 32, 33, 34, 35, 36, 37, 38, 39 | 13 |
| Posters, covers, icon sheets, colour sheets, moodboards | 1 to 8, 10 to 18, 20 to 23, 25 to 27, 29, 30 | 26 |
| Photographs of a person, no design on them | 40 to 45 | 6 |

Consequences, stated plainly:

- A website page gives a real hero and a hint of the sections. What it does not
  show (usually About, Experience, Contact, Footer) is marked EXTENSION: designed
  here in that page's visual language, not copied from it.
- A poster page gives a visual identity (palette, type, motif, shape language)
  and no website at all. Every section of a template built from it is an
  EXTENSION. It can still be a template with its own identity; it cannot be
  called a copy of the page.
- Pages 40 to 45 are photographs. They carry no design, so they are not
  templates. They look like personal photos meant for the portfolio; they belong
  in the profile photo and media library, not in a template.

So the honest target is up to 39 template identities (13 websites plus 26
posters), not 45. Merging pages is not allowed, so each of the 39 stays separate.

## Status per page

"Built" means the template exists in the code today. `TEMPLATE-FIDELITY.md`
records how closely each of the thirteen PDF-built heroes matches its page.

TESTED here means the automated suite passed for that template and nothing
more: Chromium only, no real device, no screen reader. It does not mean the
template looks the same as its page. How close it is, and where it is not, is
written per template in `TEMPLATE-FIDELITY.md` and, for the five newest, backed
by side-by-side images in `docs/fidelity/`. The same status is shown on
`/admin/templates/manager`, where it is derived from the stored test results
(`src/lib/generated/template-test-results.json`), not typed by hand.

| Page | What it shows | Kind | Template | Status |
| --- | --- | --- | --- | --- |
| 1 | Green cutting-mat desk, sticker lettering "Creative block" | Poster | none | NOT STARTED |
| 2 | 3D hand holding glossy blue app tiles | Poster | none | NOT STARTED |
| 3 | "Design System", pale grid, stacked plugin cards | Poster | none | NOT STARTED |
| 4 | "Fonts" glossy folder with letter tiles | Poster | none | NOT STARTED |
| 5 | "Study well", hand-painted blue lettering | Poster | none | NOT STARTED |
| 6 | "Roomly" sticker collage on white | Poster | none | NOT STARTED |
| 7 | "Designer portfolio" on a desktop with folders | Poster | none | NOT STARTED |
| 8 | Illustrator-style window, red script "portfolio" | Poster | none | NOT STARTED |
| 9 | Black gallery with a red artwork band | Website | Showcase | TESTED |
| 10 | "Photostyle" frosted folder with photos | Poster | none | NOT STARTED |
| 11 | Frosted folders with soft shadows | Poster | none | NOT STARTED |
| 12 | "Introducing Library", blue gradient with hand lettering | Poster | none | NOT STARTED |
| 13 | Blue "Portfolio" with an editor toolbar | Poster | none | NOT STARTED |
| 14 | Lime UI kit with phone screens | Poster | none | NOT STARTED |
| 15 | "Design" with a glossy blue 3D cross | Poster | none | NOT STARTED |
| 16 | "My everyday tools in Figma" | Poster | none | NOT STARTED |
| 17 | Phone mockup, dark card with a portrait | Poster | none | NOT STARTED |
| 18 | Sheet of blue 3D interface icons | Icon sheet | none | NOT STARTED |
| 19 | Dark games site with colourful character cards | Website | Arcade | TESTED |
| 20 | Blue poster with a rotated card | Poster | none | NOT STARTED |
| 21 | Blue lanyard and badge | Poster | none | NOT STARTED |
| 22 | Blue desk calendar with a ringed date | Poster | none | NOT STARTED |
| 23 | Blue zipper with huge lettering | Poster | none | NOT STARTED |
| 24 | "Portfolio" with a blue folder and tabs | Website | Folio | TESTED |
| 25 | "Colour palette" on a blue gradient | Colour sheet | none | NOT STARTED |
| 26 | "Sexy Blue" gradient with swatches | Colour sheet | none | NOT STARTED |
| 27 | Photo collage "Visual preview" | Poster | none | NOT STARTED |
| 28 | Blue "About" panel with a project timeline | Website section | Lineup | TESTED |
| 29 | "Recap" blue collage with red string | Poster | none | NOT STARTED |
| 30 | "What I can help with" cards on a grey cutout | Poster | none | NOT STARTED |
| 31 | Pop blue and lime, extra-wide caps | Website | Voltage | TESTED |
| 32 | Minimal white with a pile of folders | Website | Float | TESTED |
| 33 | Light site, "Turn your LinkedIn" hero with before and after cards | Website | Glacier | TESTED |
| 34 | Landscape photo hero, "Design with ease" | Website | Meadow | TESTED |
| 35 | White and orange, "We build brands" with a ring of text | Website | Ember | TESTED |
| 36 | Warm paper, serif "A clearer mind" | Website | Atelier | TESTED |
| 37 | Cobalt "I'm ui/ux designer" with a pricing plan | Website | Cobalt | TESTED |
| 38 | Near-black and red "Portfolio", condensed caps | Website | Crimson | TESTED |
| 39 | Travel site with a plane hero | Website | Voyage | TESTED |
| 40 to 45 | Photographs of a person | Photo | not a template | n/a |

Templates that exist and are not from a PDF page: Classic (the original look),
Canopy, Sendapp, Pipe, Sketch, Cape. They came from the earlier set of reference
images and are kept as they are.

Count today: 19 templates, 13 of them from PDF pages (6 + 13). Every one of the
13 website pages now has a template. 26 pages remain, all of them posters,
covers or colour sheets, and each is NOT STARTED. Pages 40 to 45 are
photographs and are not templates.

Page 28 is a section of a site (an About panel and a project timeline), not a
whole site. Lineup takes its identity from that page (electric blue, light
weight display type, pastel pills, a week-grid timeline); its hero is an
EXTENSION in that language.

## What changed in this step: every template has its own arrangement

Before, the templates differed in palette, type, shapes and hero, but every
section under the hero (About, Experience, Contact, Footer) kept one shared
structure. That is the "same website, different colours" result the brief
rules out.

Now each of those sections has several arrangements, and each template names
its own in `src/lib/section-layouts.ts`:

| Section | Arrangements |
| --- | --- |
| About | standard, editorial, profile card, statement, player, giant, duo, letter, ticket |
| Experience | columns, ledger, rail, levels, lanes, route, journal |
| Contact | split, invitation, frame, pills, postcard, boarding |
| Footer | plain, band, wordmark, centered, index |
| Projects (admin choice) | grid, list, bento, depth, spotlight, editorial |
| Skills (admin choice) | bars, chips, deck, ledger |
| Testimonials (admin choice) | grid, wall, statement |

The last five About arrangements (player, giant, duo, letter, ticket), the last
four Experience arrangements (levels, lanes, route, journal) and the last three
Contact arrangements (pills, postcard, boarding) were added for the five newest
templates, one each, so none of them reuses an earlier template's piece:

| Template | Page | About | Experience | Contact | Footer |
| --- | --- | --- | --- | --- | --- |
| Arcade | 19 | player | levels | frame | index |
| Lineup | 28 | giant | lanes | pills | band |
| Glacier | 33 | duo | columns | invitation | centered |
| Meadow | 34 | letter | journal | postcard | wordmark |
| Voyage | 39 | ticket | route | boarding | band |

Glacier reuses the Experience columns and the Contact invitation; the others
reuse a Footer. The combination is still unique for every template.

Services, Pricing, Process and FAQ are optional sections that exist only for
these five templates. Each has several arrangements (Services: cards, rows,
fan, columns; Pricing: cards, passes, list; Process: steps, gantt, rail; FAQ:
accordion, split, grid), their content lives in `section_items` and is edited
on `/admin/services`, `/admin/pricing`, `/admin/process` and `/admin/faq`. The
fourteen earlier templates do not show them and are unchanged.
All 19 templates have a different combination of About, Experience, Contact and
Footer. The same content (the same data rows and copy keys) fills every
arrangement, so switching template never loses a word. The admin Templates page
lists every template's arrangement in a table.

Not yet true, and not claimed: the hero, skin and arrangements still come from
a fixed set, so two templates can share one arrangement of a single section
(four templates use the editorial About, for example). The combination is
unique, the individual pieces are not. The five newest templates are the
exception for About, Contact and (mostly) Experience: those pieces are their own.

## How to add the next template

1. Read the page. Write down kind, palette (sampled, with AA fixes noted),
   type, composition, motif, motion. Mark each section SOURCE, MATCHED or
   EXTENSION.
2. Add the token block (`templates-v2.css` or a new file), register the name in
   `TEMPLATE_OPTIONS`, `TEMPLATE_RECOMMENDED`, `TEMPLATE_STYLE`,
   `TEMPLATE_BAND_HERO`, `TEMPLATE_SECTION_SKIN` (appearance.ts),
   `TEMPLATE_FULL` (motion.ts), `TEMPLATE_SCROLL` (scroll.ts), `TEMPLATE_LAYOUTS`
   (section-layouts.ts), the fonts in `layout.tsx` and `scripts/check-contrast.mjs`.
3. Write the hero component (`src/components/templates/Hero<Name>.tsx`) and wire
   it in `TemplateHero.tsx`. Give it a composition that no other hero has.
4. Pick or add arrangements for About, Experience, Contact and Footer.
5. Run the template suite (see "Checks that back this file") and look at the
   page in light and dark at 360, 390, 768, 1280 and 1440 before changing the
   status above. Add the template's row to `src/lib/template-registry.ts` so it
   appears in the Template Manager, and store its results in
   `src/lib/generated/template-test-results.json`; the status shown there is
   derived from those results.

## Checks that back this file

- The template suite (Playwright, Python, Chromium, local production build):
  19 templates, light and dark, at 1440x900, 1280x800, 768x1024, 390x844 and
  360x800. Per template 280 checks (330 for the five newest, which add their
  optional sections): sections render, every published project and timeline
  entry appears, no horizontal overflow, no console error or failed request,
  layout shift under 0.1, scroll reveal completes (and reduced motion shows
  everything), in-page links resolve, outside links open safely, LinkedIn,
  Instagram and e-mail links are present, menu navigation, axe-core WCAG 2.x A
  and AA, stress text (the longest names and titles), edited copy reaches the
  page. Last full run: 5570 passed, 0 failed. Per-template counts and the list
  of what each run covered are in `src/lib/generated/template-test-results.json`.
- Admin section data (85 passed, 0 failed): Services, Pricing, Process and FAQ
  create, edit, draft (hidden from visitors), publish again and delete; the
  edited item shows on each of the five templates; a missing title is refused; a
  `javascript:` button link is refused; markup in a title is shown as text and
  never run; the FAQ JSON-LD stays valid; projects, skills, testimonials and the
  timeline are untouched. Reordering and bulk actions were not exercised by this
  run.
- Template Manager actions (35 passed, 0 failed): apply (with and without the
  recommended layouts), a forged template value refused, save and reset a
  template's section order, a forged order cannot add unsupported sections,
  duplicate a setup, rename, apply and delete it, markup and a 200 character
  name in a preset name, no content row changed, anonymous requests sent to the
  login.
- Template Manager and the section admin pages (448 passed, 0 failed): 14
  admin pages (templates, manager and its filters, detail, compare, services,
  pricing, process, FAQ) at 1440x900, 768x1024, 390x844 and 360x800 in light and
  dark: no horizontal overflow, axe WCAG A and AA, no console errors.
- `npm run check:contrast`: 3112 checks at or above AA across 84 theme, mode,
  accent and template combinations.
- `npm run check:fonts`, `check:design`, `check:svg` and `check:assets`.

**The suite scripts are not part of this repository.** They ran from the build
environment, so these numbers are recorded, not reproducible from a clone until
the scripts are moved into the repo. Older notes in this repository that cite
`e2e_layouts.py` and `e2e_templates.py` refer to an earlier generation of the
same harness.

A bug the visual check found and the tests now guard: in the framed contact
layout on templates whose contact section is a coloured band, the panel kept
light text on a light surface. The frame now brings its own surface and text
colours, like a card does.
