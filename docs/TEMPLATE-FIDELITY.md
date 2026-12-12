# Template fidelity: how close each template is to its PDF page

The owner supplied a 45-page PDF of web designs and asked for templates that
look like those pages from Hero to Contact: font, style, layout, palette, UI and
animation. This file records, per template, **what was taken from the page, what
is only a match in spirit, what was added by us, and what does not match**. It
is written so the claim can be checked, not to sound good.

Status words follow the project: NOT STARTED, IN PROGRESS, IMPLEMENTED, TESTED,
PRODUCTION READY. Nothing here is PRODUCTION READY: only Chromium was used, no
real phone, tablet or screen reader.

## How to read the labels

| Label | Meaning |
|---|---|
| SOURCE | Seen on the PDF page. |
| MATCHED | Built to look like the SOURCE item. Where a number is given, it was measured from the rendered PDF page (colour sampling at 90 dpi), not guessed. |
| EXTENSION | Not on the PDF page. Added by us so the rest of the site (about, skills, experience, contact) has the same look as the hero. |
| Pass | Same within what could be measured or seen by eye. |
| Partial | Same role or family, but visibly different. |
| Fail | Not matched. The reason is in the notes. |

Only **colour** was measured against the PDF. Fonts, layout and animation were
compared by eye against the rendered page, so those cells can be wrong by a few
degrees even where they say Pass. For the five newest templates (Arcade,
Lineup, Glacier, Meadow, Voyage) there is also a table of pixel sizes measured
on the rendered site at five screen sizes; those numbers describe the site, not
the PDF (see "Sources and limits" below).

## What was never copied

No logo, photo, brand name, headline or other copy from the PDF was reused. The
portrait in each source is a photograph of a person; here the hero shows the
owner's own uploaded photo, or the initials when none is uploaded. Characters
and artwork on page 9 are protected works and were not redrawn. Every word on
the site comes from the owner's profile and the editable copy on
`/admin/content`.

## Rules that decide where we differ on purpose

1. **Contrast comes first.** Text and controls must reach WCAG AA, and
   `npm run check:contrast` (3112 checks over 84 combinations) is a gate. Where
   a source colour cannot carry white text at 4.5 to 1, the fill is darkened and
   the original colour is kept for decoration only. Ember's orange and Folio's
   light blue are the two cases.
2. **Content is data.** A source that shows a photo, a price or a client logo
   shows the owner's data here, or an empty state; nothing is invented.
3. **Section order and visibility** are the owner's, not the template's.

## Summary table

| Template | PDF page | Color | Font | Hero | Grid | Card | Footer |
|---|---|---|---|---|---|---|---|
| Folio | 24 | Pass | Partial | Pass | Partial | Pass | Not comparable |
| Voltage | 31 | Pass | Pass | Partial | Partial | Pass | Not comparable |
| Float | 32 | Pass | Pass | Pass | Partial | Partial | Not comparable |
| Ember | 35 | Fail (AA) | Partial | Partial | Not comparable | Pass | Not comparable |
| Atelier | 36 | Pass | Pass | Partial | Not comparable | Partial | Not comparable |
| Cobalt | 37 | Pass | Partial | Pass | Partial | Partial | Not comparable |
| Crimson | 38 | Pass | Pass | Pass | Partial | Partial | Not comparable |
| Showcase | 9 | Partial | Partial | Partial | Not comparable | Partial | Not comparable |
| Arcade | 19 | Partial | Partial | Partial | Not comparable | Partial | Not comparable |
| Lineup | 28 | Pass | Partial | Not comparable (page shows About, not a hero) | Not comparable | Partial | Not comparable |
| Glacier | 33 | Partial | Partial | Pass | Not comparable | Pass | Not comparable |
| Meadow | 34 | Partial | Partial | Partial | Not comparable | Not comparable | Not comparable |
| Voyage | 39 | Partial | Partial | Partial | Not comparable | Partial | Not comparable |

"Not comparable" means the PDF page does not show that part (most pages are a
cropped hero or a few sections), so there is nothing to check it against. The
footer of every template is the one shared footer, drawn with that template's
tokens; it was never compared with a source footer.

## Folio (page 24, light-blue and cream social-media deck)

| Item | Label | Detail |
|---|---|---|
| Cream ground | MATCHED | `#fffff2`, sampled from the page (it was `#faf6e6` before this audit). |
| Blue | MATCHED | Deep blue `#1d74c9` (page: `#186cb4`). Light blue `#36a9e2` (page: `#36a8de`) is used for the folder and the gradient frame, not for text. |
| Dark pills | MATCHED | The call-to-action pill is `#1f1f1f`, like the source's dark chips. |
| Big wide heavy word | MATCHED (approx.) | Archivo 800 at 125% width. The page uses a wider face; Archivo is the closest self-hosted one. |
| Folder with tabs | MATCHED | Hero card and the folder-tab notch on band sections. |
| Floating chips on the folder | MATCHED | Skill categories, from the owner's data. |
| Ruled-paper lines | EXTENSION | Not on the page. |
| Metric circles with "+" | Partial | Rounded count tiles (projects, skills, categories), real counts. |
| Work process row with round icons | NOT STARTED | The CMS has a Process section now, but Folio does not draw it. |

Why Color is Pass although the band is not the light blue: white text on
`#36a9e2` is 2.7 to 1, so the bands use the deep blue.

## Voltage (page 31, electric violet and lime studio site)

| Item | Label | Detail |
|---|---|---|
| Violet-blue | MATCHED | `#240aef` (page: `#240cf0`; it was `#2626ff` before this audit). |
| Lime | MATCHED | `#ccff00` (page: `#ccfc00`; it was `#c6f135`). |
| Extra-wide heavy caps | MATCHED | Archivo 800, 125% width, upper case. |
| Lime pill behind the role words | MATCHED | |
| Ticker band under the hero | MATCHED | Skills ticker; the page has two crossing tapes, here one straight band. |
| White cards with a dark inner box | MATCHED (approx.) | White cards with a 2 px dark outline and an offset lime shadow on hover. |
| Blueprint grid, hazard stripe, numbered eyebrows | EXTENSION | |
| Portrait cut-out over the headline | Partial | A framed monogram or the owner's photo beside the headline, not overlapping it. |

## Float (page 32, quiet white page with a pile of folders)

| Item | Label | Detail |
|---|---|---|
| White ground, near-black text | MATCHED | `#ffffff`, `#191919`. |
| Folder colours | MATCHED | Blue-violet `#6666e2` (page: `#5858e8`), plus a coral, a yellow and a pink for the other folders. |
| One oversized light word | MATCHED | Manrope 300; the word is `hero.portfolioWord` (editable). The real name is the first, screen-reader-only part of the h1. |
| Meta row, edition pill, plus sign | MATCHED | |
| Shelf under the folders, then index pills | MATCHED | Pills are the owner's skill categories. |
| Years on the folder tabs | EXTENSION | Count back from the current year. |
| Leaning card with a list | Partial | Lists the owner's top skills. |

## Ember (page 35, orange marketing-agency hero)

| Item | Label | Detail |
|---|---|---|
| Orange | **Fail on purpose** | Page `#f64e0c`. Buttons and text use `#cc450c`, because white on `#f64e0c` is about 3.6 to 1 and fails AA for small text. `#f64e0c` is kept for decoration (`--deco-coral`). |
| Two-line headline, second line orange | MATCHED | Name, then the role in orange. |
| Round stats row with dividers | MATCHED | Real counts. |
| Orbiting ribbon with words | Partial | A text ring around the portrait; the page shows a 3D ribbon around a rendered head. |
| Glass feature cards on the right | Partial | Skill chips. |
| "Latest work" card, bottom left | NOT STARTED | |
| Warm white ground | MATCHED | `#fbf8f5` (page `#f6f2f0`, which sits inside the photo frame). |

## Atelier (page 36, ivory editorial page with a serif headline)

| Item | Label | Detail |
|---|---|---|
| Ivory ground | MATCHED | `#fbfaf6` (page: `#fbfaf6`; it was `#f6f3ee`). |
| Serif headline in roman and italic | MATCHED | Instrument Serif 400, two lines, the second in italic. |
| Black pill buttons | MATCHED | |
| Floating frosted cards around the portrait | Partial | Frosted cards appear on the other sections; the hero keeps one portrait card. |
| Rounded outer frame in lavender | NOT STARTED | |
| Ghost section numerals | EXTENSION | |

## Cobalt (page 37, cobalt and white designer site)

| Item | Label | Detail |
|---|---|---|
| Cobalt | MATCHED | `#2035ff` (page: `#1e30fc`; it was `#2640ff`). |
| Serif italic over a heavy blue sans line | MATCHED | Instrument Serif italic over Bricolage Grotesque 800. The page's sans is wider and heavier, so Font is Partial. |
| Blue band with a serif italic title and tilted pills | MATCHED | Pills are the owner's skill categories. |
| Pricing plan | NOT STARTED | The CMS has a Pricing section now (the owner types the prices), but Cobalt does not draw it. |

## Crimson (page 38, black and red portfolio)

| Item | Label | Detail |
|---|---|---|
| Black and red | MATCHED | Black `#0d0d0e` (page `#070707`), red `#c8101e` (the page's giant word fades from `#b40c18`). |
| Giant condensed word behind the portrait | MATCHED | Anton, with the red fading downward. |
| Script greeting | MATCHED | Yellowtail (added in this audit; it was an italic serif). |
| Condensed headings in capitals | MATCHED | Barlow Condensed 700. |
| Figures column at the right | MATCHED | Real counts. |
| Numbered projects with arrows, Education and Skills, Work Process, quote card with a signature, "Let's work together" contact with a laptop | NOT STARTED or Partial | Projects, skills and contact exist but in the shared layouts; the CMS has a Process section but Crimson does not draw it, and there is no quote card. |

## Showcase (page 9, dark gallery of game and art screens)

Page 9 is a collage of three screens, not one site. What was taken:

| Item | Label | Detail |
|---|---|---|
| Near-black ground | MATCHED | `#02070b` (page `#02060a`). |
| Red | Partial | The page's red is bright (`#f83030`) and fills a whole band. White text on it is about 3.7 to 1 and fails AA, so the band is a dark red (`#8e191c` to `#291b1f`) and the dark-mode primary is `#e33d37`, close to the page's red but not equal. |
| Red artwork band with a character-sheet panel | MATCHED (idea) | The panel lists the owner's top skills as animated stat bars. The artwork is the owner's showcase project in greyscale tinted by the red band; with no project it is the initials. |
| Concentric arcs and tiles on an arc ("Gather here") | Partial | Arcs behind the contact section; the tiles are not built. |
| Curved gallery | NOT STARTED | |
| Oswald 700 caps, serif italic accent | Partial | The page's type is not one family; this is the closest single pairing. |

## The five newest templates (pages 19, 28, 33, 34, 39)

Evidence for each is in `docs/fidelity/`: the PDF crop on the left and the site
on the right (1440x900, light, production build). Sampled colours and their
nearest site token are in `docs/fidelity/colour-samples.md`.

### Arcade (page 19, dark games site with colourful character cards)

![Arcade against page 19](fidelity/arcade-page19-hero.jpg)

| Item | Label | Detail |
|---|---|---|
| Near-black screen ground | MATCHED | `#101012` (page `#0f0f12`, distance 0.6). White text on it. |
| Centred bold headline, small paragraph, two buttons | MATCHED | Name in white, role in the cyan highlight `#7be0f5` (the page's cyan-teal `#7ec6cb` is 13 away). |
| Perspective grid floor | MATCHED (approx.) | Faint lines in CSS gradients. |
| Fan of rotated colour cards with a name and a rating pill | MATCHED (idea) | Cards are the owner's projects (title, role, year); the large letter stands in for the artwork. At most five are shown (the page shows five; the owner's latest projects fill them, so four here because four are published). |
| Characters, floating 3D props, console logo, search bar, coin counter | Not reproduced | Protected artwork and app chrome. The site's own header is used. |
| Rounded device frame on a grey backdrop | Not reproduced | The hero is full width. The grey `#545d75` is only the backdrop of the page. |
| Card colours (purple, red, blue, teal) | Partial | Chosen by eye next to the page, not sampled card by card. |
| About (player card with figure tiles), Experience (level cards), Contact (framed panel), Footer (index) | EXTENSION | The page shows none of them. |

### Lineup (page 28, an About panel and a project timeline)

![Lineup against page 28](fidelity/lineup-page28-hero.jpg)
![Lineup About against page 28](fidelity/lineup-page28-about.jpg)

| Item | Label | Detail |
|---|---|---|
| Electric blue | MATCHED | `#1152f4` (page `#1252f3`, distance 0.6). |
| Huge light-weight word in white at the lower left of a blue panel | MATCHED | Albert Sans 300, the word is `hero.portfolioWord` (editable). On the page the word is "About"; here the hero has a different job. |
| Tilted pastel pills at the right | MATCHED (idea) | The owner's skill categories with an initial in a dark disc, in place of the brand logos on the page. No third-party logo is used. |
| Project Line on a week grid with coloured bars | MATCHED (idea) | The Process section's "gantt" arrangement: bars on a week grid, one lane per step, from the owner's Process items. |
| Coloured figure tiles | EXTENSION | The About "giant" arrangement. |
| Dark navy frame around the blue panel | Not reproduced | |
| Hero | EXTENSION | The page shows an About panel, not a hero. |
| Ground | Partial | A periwinkle `#e8ecff`; the page's white is the card behind the grid. |

### Glacier (page 33, light site with before and after profile cards)

![Glacier against page 33](fidelity/glacier-page33-hero.jpg)

| Item | Label | Detail |
|---|---|---|
| Pale blue gradient, white pill navigation with a blue button | MATCHED | The navigation uses the site's own links. |
| Two-line tight bold headline with an inline badge | MATCHED | Inter Tight 600, tracking -0.04em. The badge holds the owner's initials, not the LinkedIn logo. |
| Blue glowing button | MATCHED | |
| Two tilted cards joined by a curved arrow, with floating metric chips | MATCHED (idea) | "Profile" (initials, name, role, one line) and "Core toolkit" (the owner's top skills as bars), plus a chip with the project count. The page shows a photo and follower counts. |
| "Before" and "After" captions | Partial | Labelled "Profile" and "Core toolkit"; the site has no before and after data. |
| Mid blues of the gradient (`#b0d1f4`, `#719fd2`) | Partial | Built from tokens by eye; the nearest tokens are 15.6 and 36.2 away. |
| Script accent (Yellowtail) | EXTENSION | Not on the page. |

### Meadow (page 34, landscape photograph with a centred headline)

![Meadow against page 34](fidelity/meadow-page34-hero.jpg)

| Item | Label | Detail |
|---|---|---|
| Floating white pill navigation with a dark button | MATCHED | |
| Centred headline, short paragraph, a filled and an outlined button, "Scroll" cue | MATCHED | The headline is the owner's name; the role sits below it in serif italic (Instrument Serif, `#b4541c`). |
| Photograph of an alpine meadow | **Not matched** | The site draws an original flat SVG landscape (mountains, hills, a hut, trees, flowers). It is not a copy or a trace of the photograph, and it looks nothing like one. Only the composition and mood (soft sky, hills, flowers at the bottom) carry over. |
| Small pill above the headline | Not reproduced on purpose | Project rule: no small badge above a hero heading. |
| Colours | Partial | Warm paper `#faf6f1` and a painted palette chosen by eye. Sampled photo colours (`#22372b`, `#867157`, `#534c3e`) are 20 to 38 away from the nearest token and were not reproduced. |
| Letter About, journal Experience, postcard Contact, wordmark Footer | EXTENSION | |

### Voyage (page 39, travel site with a plane hero)

![Voyage against page 39](fidelity/voyage-page39-hero.jpg)
![Voyage Process against page 39](fidelity/voyage-page39-process.jpg)

| Item | Label | Detail |
|---|---|---|
| Rounded sky card with the headline at the left and the plane at the right | MATCHED (composition) | The site's plane is an original flat white paper-plane shape, not the photograph of an airliner in clouds. |
| Blue primary button with a white secondary | MATCHED | |
| Notched corner link with avatars ("Know more" on the page) | MATCHED (idea) | "See the work" with the project initials. |
| Rounded sans type (DM Sans 700) | Partial | Nearest free match by eye; the page's face was not identified. |
| Logo strip, destination photo cards, promo with a photograph | Not reproduced | Third-party logos and photographs. |
| "Journey made simple" three steps with a raised blue centre card | Partial | The Process section's "steps" arrangement is four numbered circles in a row with checks. The raised centre card is not reproduced. The section is an EXTENSION built in the page's colours. |
| Sky blues (`#c8dce8`, `#7ba3c6`) | Partial | Nearest tokens are 7.7 and 31.0 away. |

## Measured sizes of the five newest templates

These are measured on the rendered site by the test suite (Chromium, local
production build, computed styles and layout), light and dark. They describe
the **site**. The PDF pages are small JPEG pictures, so no pixel size of the
PDF was read; any statement that a size "matches" the page is a comparison by
eye. Header height, body size and the sizes of the headline are identical in
light and dark; the two layout shift values are light / dark.

The "section top padding" the suite reads is 96 px for every template at every
size: it is the shared section padding, not each template's own gap token
(`--tpl-section-gap`: Arcade 112, Lineup 96, Glacier 120, Meadow 128, Voyage 104
px). Do not read it as a per-template match.

**Arcade**

| Screen | h1 size (px) | h1 lines | Header (px) | Body (px) | Page height (px) | Worst layout shift, light / dark |
| --- | --- | --- | --- | --- | --- | --- |
| 1440x900 | 52 | 2 | 64 | 16 | 9755 | 0.0016 / 0.0012 |
| 1280x800 | 52 | 2 | 64 | 16 | 9755 | 0.003 / 0.0017 |
| 768x1024 | 48 | 3 | 64 | 16 | 12437 | 0.0038 / 0.004 |
| 390x844 | 36 | 5 | 64 | 16 | 16483 | 0.0037 / 0.0044 |
| 360x800 | 36 | 5 | 64 | 16 | 17139 | 0.0039 / 0.0038 |

**Lineup**

| Screen | h1 size (px) | h1 lines | Header (px) | Body (px) | Page height (px) | Worst layout shift, light / dark |
| --- | --- | --- | --- | --- | --- | --- |
| 1440x900 | 168 | 1 | 64 | 16 | 11020 | 0.0047 / 0.0051 |
| 1280x800 | 168 | 1 | 64 | 16 | 11020 | 0.0047 / 0.0055 |
| 768x1024 | 115.2 | 1 | 64 | 16 | 12653 | 0.0124 / 0.0126 |
| 390x844 | 60 | 1 | 64 | 16 | 16222 | 0.0148 / 0.018 |
| 360x800 | 60 | 1 | 64 | 16 | 16809 | 0.0154 / 0.0147 |

**Glacier**

| Screen | h1 size (px) | h1 lines | Header (px) | Body (px) | Page height (px) | Worst layout shift, light / dark |
| --- | --- | --- | --- | --- | --- | --- |
| 1440x900 | 60 | 2 | 56 | 16 | 10539 | 0.0007 / 0.0009 |
| 1280x800 | 60 | 2 | 56 | 16 | 10539 | 0.0013 / 0.001 |
| 768x1024 | 43.008 | 2 | 56 | 16 | 12232 | 0.0028 / 0.0029 |
| 390x844 | 36 | 4 | 56 | 16 | 16488 | 0.0072 / 0.0071 |
| 360x800 | 36 | 4 | 56 | 16 | 16996 | 0.0235 / 0.0083 |

**Meadow**

| Screen | h1 size (px) | h1 lines | Header (px) | Body (px) | Page height (px) | Worst layout shift, light / dark |
| --- | --- | --- | --- | --- | --- | --- |
| 1440x900 | 88 | 2 | 56 | 16 | 10116 | 0.0007 / 0.0011 |
| 1280x800 | 88 | 2 | 56 | 16 | 10113 | 0.0011 / 0.0009 |
| 768x1024 | 61.44 | 2 | 56 | 16 | 10924 | 0.0027 / 0.0021 |
| 390x844 | 44 | 3 | 56 | 16 | 13687 | 0.0029 / 0.0042 |
| 360x800 | 44 | 3 | 56 | 16 | 14266 | 0.0143 / 0.0142 |

**Voyage**

| Screen | h1 size (px) | h1 lines | Header (px) | Body (px) | Page height (px) | Worst layout shift, light / dark |
| --- | --- | --- | --- | --- | --- | --- |
| 1440x900 | 56 | 3 | 56 | 16 | 10057 | 0.0009 / 0.0007 |
| 1280x800 | 56 | 3 | 56 | 16 | 10057 | 0.0016 / 0.0011 |
| 768x1024 | 36 | 2 | 56 | 16 | 12125 | 0.0017 / 0.0009 |
| 390x844 | 36 | 4 | 56 | 16 | 16675 | 0.005 / 0.0041 |
| 360x800 | 36 | 5 | 56 | 16 | 17354 | 0.0044 / 0.0055 |

### Tokens per template

Read from the stylesheets (`src/lib/generated/template-tokens.json`), light mode
unless noted.

| Template | Background | Text | Primary | Accent | Display face and weight | Tracking | Radius sm / md / lg / xl (px) | Container (px) | Navigation (px) |
|---|---|---|---|---|---|---|---|---|---|
| Arcade | `#f4f2fb` (dark `#101012`) | `#101012` | `#6f45e0` | `#3d54d8` | Montserrat 800 | -0.02em | 8 / 14 / 20 / 28 | 1200 | 64 |
| Lineup | `#e8ecff` (dark `#070127`) | `#070127` | `#1152f4` | `#4f4ee0` | Albert Sans 300 | -0.03em | 6 / 12 / 20 / 32 | 1280 | 72 |
| Glacier | `#f6f9ff` (dark `#060d1f`) | `#0a1128` | `#1470e6` | `#1259c9` | Inter Tight 600 | -0.04em | 8 / 14 / 22 / 32 | 1120 | 56 |
| Meadow | `#faf6f1` (dark `#14131a`) | `#1c1b22` | `#1c1b22` | `#b4541c` | Geist 700 (accent Instrument Serif) | -0.035em | 6 / 10 / 16 / 24 | 1100 | 56 |
| Voyage | `#eef1f7` (dark `#0b1220`) | `#161616` | `#1f6fe0` | `#1a62c8` | DM Sans 700 | -0.03em | 8 / 14 / 22 / 30 | 1240 | 56 |

Faces are Fontsource packages with a metric-adjusted fallback
(`src/app/font-fallbacks.css`; Cobalt also has fallback faces of its own in
`src/app/font-fallbacks-cobalt.css`, because its capital headings and serif italic
need their own measurements, and Arcade in `src/app/font-fallbacks-arcade.css`,
measured on its heavy Montserrat headings and heavy Inter text; its final look
is pixel-identical to before). The PDF's own faces were not identified; each is
the nearest free face by eye.

### Motion tokens

Defined in `src/lib/motion.ts` (the hero and shared reveal), `src/lib/scroll.ts`
(the scroll effect) and the template's `--tpl-motion-*` properties. Every value
is a token; reduced motion shows everything at rest.

| Template | Reveal duration | Easing | Stagger | Hover | Scroll effect, progress indicator | Tilt on pointer |
|---|---|---|---|---|---|---|
| Arcade | 480 ms | cubic-bezier(0.34, 1.3, 0.64, 1) (slight overshoot) | 60 ms | 200 ms | pop, ring | yes |
| Lineup | 650 ms | cubic-bezier(0.16, 1, 0.3, 1) | 70 ms | 220 ms | slide, rail | no |
| Glacier | 700 ms | cubic-bezier(0.22, 1, 0.36, 1) | 60 ms | 220 ms | rise, ring | no |
| Meadow | 700 ms | cubic-bezier(0.22, 1, 0.36, 1) | 80 ms | 240 ms | drift, rail | no |
| Voyage | 600 ms | cubic-bezier(0.16, 1, 0.3, 1) | 50 ms | 200 ms | curtain, bar | yes |

The PDF is a still picture, so none of these timings was read from it. They are
chosen to suit each page's character (Arcade playful, Meadow slow, Lineup quick).

### Sources and limits

- The PDF pages are rasters. Colours are sampled from the rendered page at low
  resolution and compared to the site's tokens by CIE76 distance; a distance
  under about 2 is not visible. Large distances are listed, not hidden.
- Fonts are nearest free matches chosen by eye, never identified.
- Sizes of the PDF are estimated by eye. Sizes of the site are measured.
- Artwork is original (SVG and CSS). No photograph, character, logo or copy of
  the PDF is used.
- Only Chromium was used. The test machine's Arial and Times New Roman are
  metric-compatible stand-ins (Arimo, Tinos).
- Priority when these conflict: the visual match to the PDF, then the template's
  own consistency, then animation.
- Where the site is not like the PDF (Meadow's imagery above all, Voyage's hero
  picture and process section, Arcade's characters) the table above says so.
  Nothing here is PRODUCTION READY.

## Sections the PDF shows that the CMS does not have

Services, Pricing, Process and FAQ now exist in the CMS (`section_items`,
`/admin/services`, `/admin/pricing`, `/admin/process`, `/admin/faq`), but only
the five newest templates (Arcade, Lineup, Glacier, Meadow, Voyage) draw them.
The older templates were not touched, so the blocks their pages show remain
**NOT STARTED** there:

- Services (Cobalt's pill cloud is skills, not services)
- Pricing plan (Cobalt; the section exists in the CMS, Cobalt does not draw it)
- Work Process (Folio, Crimson do not draw it)
- FAQ
- Quote or testimonial card with a signature (Crimson; Testimonials exist but use the shared card)

## Below the hero

The first version of every template changed only the hero, so scrolling showed
a plain page. Each template now also skins the sections below the hero
(`TEMPLATE_SECTION_SKIN`, see `ARCHITECTURE.md`): skills, experience, projects,
testimonials and contact are plain, tinted or a colour band, with that
template's own motifs. This is an **EXTENSION** for every template: the PDF
pages mostly stop at the hero, so the lower sections were designed to be
consistent with it, not copied.

## What was checked, and what was not

| Check | Result |
|---|---|
| Colour contrast over every template, both modes | 3112 of 3112 pass (`npm run check:contrast`) |
| 14 older templates x light and dark x 320, 768, 1440 px: no overflow, one h1, no headline word split, no console errors | 141 of 141 pass (`e2e_templates.py`, run when there were 14 templates) |
| All 19 templates x light and dark x 1440x900, 1280x800, 768x1024, 390x844, 360x800 (sections, content parity, overflow, console, layout shift, reveal, links, menu, axe A and AA, stress text, edited copy) | 5570 of 5570 pass |
| Colours sampled from the PDF | Pages 24, 31, 35, 37, 38, 32, 9, and 19, 28, 33, 34, 39 (see `docs/fidelity/colour-samples.md`). Page 36 is almost white and gave the ground only. |
| Pixel sizes of the site for the five newest templates | Measured, tables above. The PDF has no measurable pixel sizes. |
| Side-by-side picture of PDF and site | Arcade, Lineup (hero and About), Glacier, Meadow, Voyage (hero and Process) in `docs/fidelity/` |
| Hero layout, fonts, animation compared with the page | By eye only |
| Layout shift | Not zero: worst lab value 0.0235 over the 19 templates (Glacier, light, 360x800) |
| Real phone, tablet, Safari, Firefox, screen reader, Lighthouse | NOT TESTED |
