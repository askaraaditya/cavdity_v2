# DESIGN-SPEC.md

**Status:** TARGET  
**Dependency:** Final color/font decision needed before implementation starts (see conflict table below).  
**Technical Debt / Known Issues:** N/A — this file describes intent, not implementation, so it has no technical debt of its own.  
**Evidence:** N/A — no implementation exists yet to provide evidence.  
**Related Files:** DESIGN.md (actual), ROADMAP.md, ADMIN-CMS-SPEC-ADDENDUM-8.md  
**Verification:** N/A until IMPLEMENT is issued for an item in this file.  

*(No fabricated date/version number: this project has no git tags or CI-generated version yet, see QUALITY-GATE.md. Recency is tracked by which conversation turn last touched the file, not a calendar date, since no automated versioning exists.)*

Relationship to `docs/DESIGN.md`: this file is the target. `docs/DESIGN.md`
is the result. When something here gets built, tested, and verified,
`docs/DESIGN.md` is updated to describe it truthfully. Until then, an item
listed here has an honest status of `NOT IMPLEMENTED` in `docs/PRODUCT.md`,
not "done," not "in progress" unless work has actually started.

This file exists so that target requirements aren't lost, without
`docs/DESIGN.md` ever being asked to describe something that isn't real.

---

## Visual direction (proposed, not yet built)

Color, typography, and illustration direction from the redesign brief:

- Primary: `#0B5FFF` (current implementation: `#0a66ff`, close but not
  identical, needs a final decision when this is built)
- Heading font: Space Grotesk / Satoshi / Clash Display (current: Poppins)
- Body font: Inter / Manrope / Geist (current: Inter, already matches one option)
- Card radius: 24px (current: already 24px via `--radius-xl`, this one
  already matches)
- Custom SVG illustration system: orbit, blob, dot matrix, blueprint grid,
  constellation, wireframe (current: none, no custom SVG system exists)
- Motion system: parallax, mouse tracking, SVG drawing/clipPath animation,
  pinned/horizontal scroll, magnetic buttons, cursor interaction (current:
  fade/lift scroll reveals only, via Framer Motion)
- Landing page sections: Hero, About, Journey, Experience, Education,
  Projects, Skills, Technology, Certificates, Achievements, Gallery,
  Testimonials, Blog, FAQ, Contact, Footer (current: Hero, About, Skills,
  Experience, Projects, Contact, Footer — Journey, Certificates,
  Achievements, Gallery, Testimonials, Blog, FAQ don't exist)
- Hero: no small badge/pill above the heading (current: badge still
  present, this is the oldest open item from this spec, first flagged
  several messages ago)

## Admin CMS "Website Operating System" vision (proposed, not yet built)

A visual/no-code builder layer on top of the current CRUD-based CMS:
drag-and-drop page builder, section builder, layout engine (grid/flex/
masonry/bento), design engine (switchable design systems), template
engine (clone/version/rollback templates), full theme engine (unlimited
palettes/typography/motion packs), and an "anti AI loop" requirement that
every generated section/card/animation be visually distinct while staying
within one identity.

**Current implementation reality**: the CMS is CRUD-based (Projects,
Skills), not a visual builder. Admin edits data through forms, not by
dragging layout elements around. This is a fundamentally different
architecture from what's described here, not a smaller version of it. Building
toward this target means, at minimum: a layout schema stored in the
database (not React components), a client-side canvas/renderer that reads
that schema, and a way to edit it visually, that then has to stay in sync
with Next.js's server-rendering model. This is comparable in scope to
Webflow's or Framer's core product.

## How this gets worked, incrementally, not faked

Per the workflow this file's own instructions describe (Implement → Test
→ Verify → Update DESIGN.md), each of the following is a separate,
independently shippable slice. None of them are started yet:

1. Hero badge removal + copy pass (zero new dependencies, cheapest,
   done as part of this same response).
2. One new content-backed section, fully CMS-editable, following the
   Projects/Skills pattern (candidate: Testimonials or Certificates,
   whichever has real content available).
3. Custom SVG illustration set (art asset work, not really an "engine,"
   a fixed set of illustrations used consistently).
4. Visual/no-code builder layer. This is the large one; it needs its own
   scoping conversation (data model for a page/section schema, a
   rendering engine, an editing UI) before any code gets written, the
   same way the CV Intelligence module needed an API key decision before
   any code got written.

No part of item 4 will be simulated, mocked, or faked to look complete.
It will show as `NOT IMPLEMENTED` in `docs/PRODUCT.md` until it's real,
per the status discipline already established for this project.
