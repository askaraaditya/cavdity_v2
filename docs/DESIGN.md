# DESIGN.md

**Status:** ACTUAL  
**Dependency:** None — pulled directly from src/app/globals.css and component files.  
**Technical Debt / Known Issues:** See 'Known inconsistencies' section.  
**Evidence:** Values copied from live globals.css; component table cross-checked against src/components/.  
**Related Files:** DESIGN-SPEC.md (target), PRODUCT.md, QUALITY-GATE.md  
**Verification:** Updated in the same pass as any token/component change (e.g. Hero badge removal).  

*(No fabricated date/version number: this project has no git tags or CI-generated version yet, see QUALITY-GATE.md. Recency is tracked by which conversation turn last touched the file, not a calendar date, since no automated versioning exists.)*


This file documents the design system as it actually exists in the
codebase today. Every value below is pulled directly from
`src/app/globals.css` and the component files, not from a wishlist.
If you change a token in code, update this file in the same commit,
otherwise it stops being a source of truth and becomes fiction.

## Color

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--color-primary` | `#0a66ff` | same | CTAs, links, active states |
| `--color-primary-hover` | `#0b5cf0` | same | Button hover |
| `--color-accent` | `#60a5fa` | same | Gradient endpoints (Hero heading, skill bars) |
| `--color-bg` | `#f8fafc` | `#09090b` | Page background |
| `--color-bg-elevated` | `#ffffff` | `#0f0f12` | Cards that sit above the page (inputs, elevated surfaces) |
| `--color-surface-glass` | `rgba(255,255,255,0.6)` | `rgba(24,24,27,0.6)` | `.glass` utility background |
| `--color-border` | `rgba(15,23,42,0.08)` | `rgba(250,250,250,0.08)` | Hairlines, dividers, glass border |
| `--color-text` | `#111827` | `#fafafa` | Primary text |
| `--color-text-muted` | `#4b5563` | `#a1a1aa` | Body copy, descriptions |
| `--color-text-subtle` | `#6b7280` | `#71717a` | Captions, metadata |
| `--color-success` | `#16a34a` | same | Status badges, form success |
| `--color-danger` | `#dc2626` | same | Form errors, delete actions |

Theme switching is class-based (`.dark` on `<html>`), driven by
`next-themes` via `ThemeProvider`. Light, dark and system are all
supported and persisted.

## Radius

| Token | Value | Used for |
|---|---|---|
| `--radius-sm` | 6px | Focus ring offset, small chips |
| `--radius-md` | 10px | Inputs, buttons (non-pill) |
| `--radius-lg` | 16px | Nothing yet in active use |
| `--radius-xl` | 24px | GlassCard (the default card shape) |
| `--radius-full` | 9999px | Pills, dock, avatar-style buttons |

## Shadow

| Token | Value | Used for |
|---|---|---|
| `--shadow-xs` | `0 1px 2px rgba(15,23,42,.04)` | Reserved |
| `--shadow-sm` | `0 2px 8px rgba(15,23,42,.06)` | Primary button default state |
| `--shadow-md` | `0 8px 24px rgba(15,23,42,.08)` | Primary button hover |
| `--shadow-glass` | `0 8px 32px rgba(15,23,42,.10)` | GlassCard hover, Social Dock, mobile menu |

## Motion

| Token | Value |
|---|---|
| `--ease-out-expo` | `cubic-bezier(0.16, 1, 0.3, 1)` |
| `--ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` |
| `--duration-fast` | 150ms |
| `--duration-base` | 250ms |
| `--duration-slow` | 450ms |

Scroll-triggered reveals go through the single `<Reveal>` component
(`src/components/ui/Reveal.tsx`), staggered per section by index. Since the
scroll update the entrance is plain CSS (`src/app/scroll.css`): twelve
keyframe sets, one per template character, chosen by
`html[data-scroll-effect]`. Hero uses its own staggered variant
(`container`/`item` in `Hero.tsx`) because it needs to run on mount, not
on scroll. `prefers-reduced-motion` disables all animation durations
globally (see `globals.css`) and `scroll.css` never hides a node for such a
visitor.

Scroll tokens (declared on `:root` in `scroll.css`):

| Token | Value |
|---|---|
| `--scroll-distance`, `--scroll-distance-long` | 28px, 56px |
| `--scroll-duration`, `--scroll-duration-quick`, `--scroll-duration-long` | 0.7s, 0.5s, 1.1s |
| `--scroll-ease-out`, `-soft`, `-sharp`, `-spring` | four cubic-beziers |
| `--parallax-shift`, `--parallax-scale` | 5%, 1.12 |
| `--scroll-trail-width`, `-opacity`, `-cap`, `-join` | per effect; width in the stroke's own units (its box is about 1300 wide): 6 for drift, 12 for tilt, 20 for most, up to 30 and square for stamp |
| `--scroll-trail-column`, `--scroll-trail-fade` | 72rem (the `Container` "content" width), 1.5rem: the span the line is masked out of, and the soft edge beside it |

Every effect animates only transform, opacity and, for wipe, curtain and slice,
`clip-path`, and every keyframe uses `animation-fill-mode: backwards` so
the element ends on its own style with nothing left behind.

## Typography

- Body: Inter Variable (`--font-sans`), self-hosted via Fontsource.
- Headings/display: Poppins 500/600/700 (`--font-display`), self-hosted
  via Fontsource.
- Scale is Tailwind's default type scale (`text-sm` through `text-7xl`),
  no custom fluid clamp() scale defined yet.

## Layout

- `--container-max`: 1440px (referenced, not yet enforced by a shared
  `<Container>` component; sections currently use `max-w-6xl`/`max-w-4xl`
  directly, which is a real inconsistency worth fixing).
- Spacing follows Tailwind's default 4px-based scale used directly as
  utility classes (`p-6`, `gap-4`, etc.), not a separate custom scale.

## Components (actual inventory)

| Component | File | Notes |
|---|---|---|
| Button | `components/ui/Button.tsx` | 4 variants (primary/secondary/ghost/glass), 3 sizes, loading state, renders as `<button>` or `<a>`. A label stays on one line while it fits and wraps only when it is longer than its container |
| GlassCard | `components/ui/GlassCard.tsx` | The one card shape used everywhere (`.glass` + `radius-xl`) |
| SectionHeading | `components/ui/SectionHeading.tsx` | Eyebrow + H2 + description, used at the top of every section |
| Container | `components/ui/Container.tsx` | Named width tokens (`narrow`/`form`/`content`); exports `containerSizes` for the one legitimate case (Hero's `motion.div`) that can't use the component directly |
| Reveal | `components/ui/Reveal.tsx` | Scroll-triggered fade/lift wrapper |
| SocialDock | `components/SocialDock.tsx` | Magnify-on-hover dock, framer-motion `useSpring`. Constants `DOCK_REST_SIZE` 44, `DOCK_PEAK_SIZE` 64, `DOCK_INFLUENCE` 140. A non-finite pointer (touch) parks icons at rest size; the list wraps on narrow screens |
| ReactionBar | `components/ReactionBar.tsx` | localStorage-persisted emoji reactions |
| ProjectCard | `components/ProjectCard.tsx` | Reads from the `Project` DB type. Media header is an `aspect-video` box: video uses `object-contain` (never cropped or stretched), thumbnail uses `object-cover` |
| ProfilePhoto | `components/ProfilePhoto.tsx` | Hero photo (props: `name`, `avatarUrl`, `alt`). Null URL renders an initials monogram. Floating motion |
| MotionProvider | `components/MotionProvider.tsx` | Wraps the app in `MotionConfig reducedMotion="user"`, so every framer-motion animation respects the OS reduced-motion setting |
| ContactForm | `components/ContactForm.tsx` | Client validation + `/api/contact` |
| SkillBar | `components/SkillBar.tsx` | Extracted from Skills section so the parent can be an async server component; animated width via framer-motion `whileInView` |
| StarRating | `components/ui/StarRating.tsx` | One implementation, two contexts via props: interactive (`onChange`, used in the Testimonial admin form) or read-only (`readOnly`, used on the public TestimonialCard) |
| TestimonialCard | `components/TestimonialCard.tsx` | Deliberately different composition from ProjectCard: quote-forward, avatar-initials circle, star rating footer — same design tokens, different visual identity, per the "no identical section/card shapes" design rule |

### Admin-only components

| Component | File | Notes |
|---|---|---|
| AdminSidebar | `components/admin/AdminSidebar.tsx` | Nav: Overview, Profile, Projects, Skills, Testimonials. Desktop: fixed 256px side rail. Below `md`: 56px top bar plus a slide-in drawer (`w-72 max-w-[85vw]`) with body-scroll lock |
| AdminField | `components/admin/AdminField.tsx` | Props-driven labelled input/textarea (props: `label`, `name`, `defaultValue`, `error`, `hint`, `placeholder`, `required`, `type`) wiring `aria-describedby` and `aria-invalid` to hint and error text. Used by ProfileForm |
| VideoUploadField | `components/admin/VideoUploadField.tsx` | Video counterpart of ImageUploadField (props: `name`, `label`, `defaultValue`). Same upload, loading and error contract. Preview is a real `<video controls playsInline>` in an `aspect-video` box with `object-contain`. Accepts mp4, webm, quicktime |
| SignOutButton | `components/admin/SignOutButton.tsx` | Client-side `next-auth/react` signOut, deliberately not a custom server action (see race-condition fix history) |
| LoginForm | `components/admin/LoginForm.tsx` | Posts to the rate-limited `authenticate` server action |
| ProjectForm | `components/admin/ProjectForm.tsx` | Shared create/edit form, `useActionState` + client-side redirect on success |
| SkillCategoryForm | `components/admin/SkillCategoryForm.tsx` | Shared create/edit form for skill categories, same pattern as ProjectForm |
| AddSkillForm | `components/admin/AddSkillForm.tsx` | Compact inline form appended to each category card |
| SkillRow | `components/admin/SkillRow.tsx` | View mode + inline edit toggle + inline delete (via InlineDeleteButton), all in one row |
| TestimonialForm | `components/admin/TestimonialForm.tsx` | Shared create/edit form, uses `StarRating` interactively and `ImageUploadField` for the author photo |
| ImageUploadField | `components/admin/ImageUploadField.tsx` | Not testimonial-specific — reusable upload control (props: `name`, `label`, `defaultValue`, `previewShape` of `circle`, `square` or `wide`, and `context` of `testimonial-photo` or `project-thumbnail`) handling the full client-side flow: file pick → upload to `/api/upload` → real loading/error states → hidden input carrying the resulting URL |
| InlineDeleteButton | `components/admin/InlineDeleteButton.tsx` | Generic confirm-then-delete control, prop-driven (`action`, `label`, `confirmMessage`, `showLabel`). Replaces what were three near-identical components (`DeleteProjectButton`, `DeleteCategoryButton`, and what would have been a third for Testimonials) — the consolidation flagged as "a reasonable next cleanup, not done yet" in the previous version of this file is now done. |

## Icons and illustrations

Three kinds of picture sit in the icon slots of the site, and they share one
size table (`ICON_SIZES` in `src/components/icons/Icon.tsx`):

| Size | px | For |
|---|---|---|
| `inline` | 14 | next to running text, inside a badge |
| `sm` | 16 | inside a small button or chip |
| `md` | 20 | buttons, list rows, form fields (default) |
| `nav` | 24 | navigation, section headings |
| `lg` | 32 | dashboard cards, empty-state headers |
| `feature` | 64 | a feature or category on its own |

- **Built-in line icons** (`Icon`, 121 of them in five families: engineering 27,
  programming 15, education 20, design 15, interface 44). 24 by 24 grid, drawn
  in the current text colour; stroke weight, end caps and the soft fill come
  from the template (`src/app/icons.css`), so one icon suits every template.
  `NamedIcons.tsx` gives the common ones the names an engineer looks for
  (`CircuitIcon`, `PLControllerIcon`, `ArduinoIcon`, ...).
- **Technology logos** (`BrandMark`, 68, from Simple Icons under CC0): one filled
  path each, drawn in the text colour and never in the brand's own colours, so
  they match every template in both modes. They are server-only; the logo data
  never reaches the public first-load scripts.
- **Admin-added files** (`AssetGraphic`, from the Asset Manager): an SVG is drawn
  inline so it can follow the text colour when the admin chose that; a PNG is a
  plain image. See `ASSETS.md`.

`SlotIcon` draws whichever of the three a skill or category uses. An icon is
decorative (hidden from screen readers) because the name is always written beside
it, and it takes the primary colour inside a small `IconSlot`, so no component
sets a colour of its own. A slot with nothing to show renders nothing and leaves
no gap.

## Themes and website templates

The token set above is the **classic** look. On top of it the admin can pick
one of nineteen complete website templates (`data-template` on `<html>`), each of
which re-declares the whole token set in light and dark mode, plus template-only
tokens for display face, highlighted words, coloured bands, gradient frames and
decoration. The cascade rules, the template table (faces, style, recommended
layout) and the contrast gate are described in `ARCHITECTURE.md`; the tokens
themselves live in `src/app/templates.css`, `src/app/templates-extra.css`, `src/app/templates-v2.css`
and `src/app/templates-v3.css`; `src/lib/generated/template-tokens.json` is
extracted from them by `npm run tokens` and checked by `npm run check:design`.
A template never touches the admin shell, which stays on the default look.

## Known inconsistencies (tracked honestly, not hidden)

Both previously-listed items here (container width, unused tokens) were
resolved — see "Resolved since the last version of this file" above.
None currently open.

## Resolved since the last version of this file

- Hero's small availability badge above the heading has been removed
  (per Addendum 2 and DESIGN-SPEC.md, which both prohibit small badges/
  pills above the Hero heading). The information itself wasn't deleted:
  it now appears as plain text in the Contact section's description
  ("Available for select freelance projects right now..."). Verified via
  screenshot and full regression suite (20/20 e2e checks) after the
  change.
- Container width inconsistency fixed: a shared `Container` component
  (`src/components/ui/Container.tsx`) now defines the three widths
  actually in use (`narrow`/`form`/`content`) in one place. All 5 public
  sections and 3 admin pages now use it. Hero uses the same token value
  via an exported constant (`containerSizes.narrow`) since it needs
  `motion.div`, which `Container` doesn't render.
- Unused design token cleanup, corrected: the original claim in this
  file that `--radius-lg` and `--shadow-xs` were unused was **wrong** —
  both are used (`Contact.tsx`, `SocialDock.tsx`), verified by grep
  before touching anything. What was actually unused and has now been
  removed from `globals.css`: `--radius-2xl`, `--color-secondary`,
  `--shadow-lg`, `--shadow-glow`, `--color-warning`. All five had zero
  usages outside their own definition.
- Both fixes verified: `tsc --noEmit`, `eslint --max-warnings=0`,
  `next build`, and the full 20-check e2e regression suite, all passing
  after the change.
