# ROADMAP.md

**Status:** ACTUAL for the 'already implemented' section, TARGET/planning for the rest  
**Dependency:** Each item's dependency is listed inline in its own bullet.  
**Technical Debt / Known Issues:** N/A — this file organizes debt/status tracked in PRODUCT.md, doesn't introduce new debt.  
**Evidence:** Cross-references PRODUCT.md/DESIGN-SPEC.md/ADMIN-CMS-SPEC*.md rather than duplicating their evidence.  
**Related Files:** PRODUCT.md, DESIGN-SPEC.md, ADMIN-CMS-SPEC.md and all addenda, QUALITY-GATE.md  
**Verification:** N/A — planning document, not itself a claim requiring test evidence.  

*(No fabricated date/version number: this project has no git tags or CI-generated version yet, see QUALITY-GATE.md. Recency is tracked by which conversation turn last touched the file, not a calendar date, since no automated versioning exists.)*

Organizes existing requirements from `PRODUCT.md`, `DESIGN-SPEC.md`, and
`ADMIN-CMS-SPEC*.md` into sequence. Adds no new requirements of its own.

Per the execution mode now in effect: nothing in this file is built
until an explicit `IMPLEMENT` / `BUILD` / `START CODING` / `EXECUTE`
instruction names it specifically. This file does not set priority; it
only records what's already been scoped, so a future IMPLEMENT command
has a clear, unambiguous target instead of requiring re-explanation.

---

## Already implemented (see `PRODUCT.md` for verified status detail)

- Public site: Hero, About, Skills (DB-backed), Experience/Education
  (DB-backed), Projects (DB-backed), Contact, Social Dock, Reaction Bar,
  dark/light/system mode, SEO basics. Every word on it is editable from
  `/admin/content`.
- Admin CMS: login/logout (rate-limited), route protection, overview
  dashboard, Projects CRUD (with thumbnail and video upload), Skills CRUD
  (categories + skills), Testimonials CRUD, Experience and Education CRUD,
  Content editor (all texts), Profile editor, mobile admin navigation (top
  bar + drawer).
- Appearance and Templates (IMPLEMENTED, partly TESTED, see
  `ARCHITECTURE.md`): admin-controlled theme, layouts, motion and nineteen
  website templates, preview-before-save, realtime refresh of open pages,
  optional Numbers band, Call to action and draggable Project gallery.
- Scroll behaviour (IMPLEMENTED, TESTED in headless Chromium, see
  `ARCHITECTURE.md`): a different entrance effect per template that the admin
  can override, three progress styles, parallax and a self-drawing line, with
  no scroll handler for parallax and nothing hidden without JavaScript.
- Infra: PostgreSQL + Drizzle ORM, Auth.js, deployment guide.

## Not started, no blockers, ready whenever named by an IMPLEMENT command

Ordered here by dependency, not by AI-assigned priority — each item only
needs what's listed above it, nothing external.

**DONE (this EXECUTE pass):**
- ~~Container/max-width consistency cleanup~~ — `Container` component
  built, all 5 public sections + 3 admin pages migrated, verified via
  tsc/eslint/build + full 20-check e2e regression. See `DESIGN.md`.
- ~~Unused design token cleanup~~ — corrected a wrong prior claim
  (`--radius-lg`/`--shadow-xs` are actually used, verified by grep
  before touching anything) and removed the 5 tokens that were
  genuinely unused. See `DESIGN.md`.
- ~~Role enforcement~~ — `requireSuperAdmin()` now gates delete
  operations (Projects, Skills, Testimonials). Verified with a real
  second `ADMIN` test user (UI check) plus direct source review
  (server-side check). SQL injection resistance also actively tested at
  the same time (7 classic payloads against login, all rejected). See
  `SECURITY.md`, `PRODUCT.md` audit log entries 4-5.
- ~~Clickjacking fix + broader security testing round~~ — real
  vulnerability found (login page could be framed by a cross-origin
  attacker page) and fixed (`X-Frame-Options`, CSP `frame-ancestors`).
  XSS, JWT tampering, open redirect, IDOR also actively tested. See
  `SECURITY.md`, `PRODUCT.md` audit log entry 7.
- ~~One additional CMS content type (Testimonials)~~ — full CRUD, e2e
  tested (6 checks), deliberately distinct visual identity from
  Projects/Skills. Also consolidated 3 near-duplicate delete-button
  components into one generic, prop-driven `InlineDeleteButton`, and
  built `StarRating` as a genuine two-context (interactive/read-only)
  reusable component. See `DESIGN.md`, `PRODUCT.md` audit log entry 8.

- ~~Project photo and video upload, aspect-ratio and mobile layout fixes~~
  — migration 0004, upload presets, `ImageUploadField`/`VideoUploadField`,
  dock and grid overflow fixes, 44px tap targets; `e2e_media.py` 89 of 89.
  See `PRODUCT.md` audit entries 10b to 14. Real Cloudinary upload still
  unverified.
- ~~Profile editor and hero photo~~ — migration 0005, `/admin/profile`,
  `ProfilePhoto`; `e2e_profile.py` 62 of 62. The photo itself has to be
  uploaded by the owner (it shows an initials monogram until then).
- ~~Next.js 16.2.12 to 16.4.3~~ — removes the intermittent stuck
  Server Action in the admin (audit entry 15; cause not identified).
- ~~Server Actions origin allow-list limited to development~~ — audit
  entry 16, `SECURITY.md` CSRF row.

**Remaining:**

1. **Public CV download** (`ADMIN-CMS-SPEC-ADDENDUM-5.md`): file
   storage + a `cv_versions` table + "always latest" download link. No
   AI/LLM dependency, separable from the CV Intelligence analysis layer.
2. **Git hooks (Husky/lint-staged/commitlint)** (`QUALITY-GATE.md`): no
   external dependency, no blocker, purely local tooling config.
3. **Audit log table + logging in existing server actions**
   (Addendum 7): additive schema change, straightforward to layer onto
   the CRUD actions that already exist for Projects/Skills/Testimonials.
   *(Update 2026-12-10: the account-level part of this is built as `security_events`, an activity log of sign-ins, password and two-step changes and device sign-outs, shown on `/admin/security`. The content-level audit log of Addendum 7, who edited which page, is still not built.)*
4. **Role gating on create and edit** (`requireAdmin()` only checks that a
   session exists; only deletes need `SUPER_ADMIN`).
5. **HTTP 404 status** for `/admin/projects/{unknown-id}` (currently 200
   with the not-found UI), and a full CSP beyond `frame-ancestors`. (The
   triage of `npm audit` is done and the four production advisories are
   patched, see `SECURITY.md`.)
6. **Move the Playwright scripts into the repo and add CI** so the
   evidence in the docs can be re-run (see `QUALITY-GATE.md`).
7. **Visual refresh and richer admin components** requested after the
   first release ("boring" feedback): needs a scoping pass, because it
   touches the design tokens in `DESIGN.md` versus the v2 target in
   `DESIGN-SPEC.md`.
8. **Another CMS content type** (Certificates,
   FAQ, or Gallery) — same proven pattern, picking one doesn't block
   picking another later.
9. **Layout shift on `cobalt`**: done (2026-11-19). `cobalt` has its own
   measured fallback faces, 0.0066 worst of 90 natural loads, 280 of 280 in the
   suite (`QUALITY-GATE.md`).
9a. **Same fix for `arcade`**: done (2026-11-20). Fallback faces of its own,
   worst 0.0064 with the fonts forced late at the five suite viewports, 338 of
   338 in the suite, pixel-identical (`QUALITY-GATE.md`). Narrow width windows
   remain when the fonts are forced late (328, 392 and 1080 px); closing them
   needs a change beyond the font faces and approval.
9b. **Scroll-reveal gap in the shared `Reveal`** (open finding 5): the three
   failures were the test routine (fixed); the gap itself (nodes a jump skips
   stay pending until the visitor scrolls back, never while in view) is
   unchanged. A fix changes behaviour for all 19 templates, so it needs
   approval. After it, rerun the suite.
9c. **Shared fallback generator** (open findings 3 and 4): heavy and italic
   faces get wrong override values, and `glacier` and `voltage` shift above 0.1
   when the fonts are forced late. Correcting it changes the fallback rendering
   of the other templates, so it needs approval and a pixel baseline and a
   forced-swap measurement per template.
9d. **Typed line of the call-to-action band** (open finding 1): `meadow` fails
   two suite checks; all 17 templates that show the band have a 5 px width
   window. One element in the shared `CtaBand` repairs it (proved in the
   browser, not applied). Needs approval; then rerun the suite.
10. **Development-tooling advisories** (`SECURITY.md`): 13 in the linter and
    `drizzle-kit` chains, none in the production tree. Patch releases exist
    for most; `eslint-config-next` is also still one patch behind `next`.
    Take them as one deliberate step with a full lint and suite run.

## Blocked, cannot be implemented as specified without an external decision

- **CV Intelligence System** (`ADMIN-CMS-SPEC-ADDENDUM-5.md`): CV upload
  → AI parsing → skill/project diff → admin approval → website sync.
  Blocked on: a real LLM API (e.g. Anthropic) and an explicit decision
  from you to provide/pay for API access. Per your own rule, this may
  not be simplified to keyword-matching and relabeled as AI.

## Large, needs its own scoping pass before it can even be staged

- **Visual/no-code Website Builder** ("Website Operating System" vision,
  `DESIGN-SPEC.md`): drag-and-drop page/section/layout/theme builder
  replacing the current CRUD-based admin. This is architecturally
  different from everything built so far (needs a page/section schema
  stored in the database plus a client-side rendering/editing engine).
  Comparable in scope to a product like Webflow's core editor. Before
  this can be broken into shippable slices the way the CMS content types
  were, it needs answers to at minimum: what subset of "visual editing"
  is actually required first (reordering existing sections? full
  drag-and-drop layout? both?), and what the section-schema data model
  looks like. Not staged into slices yet because those answers don't
  exist yet.
- **Full visual redesign** (`DESIGN-SPEC.md`): new color/font direction,
  custom SVG illustration system, expanded motion system, five new page
  sections. Needs one final decision on the color/font conflict noted in
  `DESIGN-SPEC.md` (the message specified `#0B5FFF`/Space Grotesk, which
  differs from what's already implemented) before any of it is staged.
- **Story Engine & Narrative Management System** (`ADMIN-CMS-SPEC-ADDENDUM-8.md`):
  shares a database-backed section-schema foundation with the visual
  builder above. Scoping them together, not separately, avoids building
  two different section-rendering systems (a "No Duplication" violation
  waiting to happen). Story Analytics sub-item additionally blocked on
  no analytics pipeline existing at all.
- **Full CI/CD + testing framework buildout** (`QUALITY-GATE.md`): needs
  the project to actually live in a version-controlled GitHub repo with
  CI enabled before most of it (GitHub Actions, CodeQL, Dependabot) can
  exist at all. A real decision point: which test framework (Cypress vs.
  the existing Playwright scripts) rather than both, to avoid duplicate
  tooling.
- **Permission system expansion (6 roles)** (`ADMIN-CMS-SPEC-ADDENDUM-7.md`):
  now supersedes the smaller "role enforcement" item above in scope, not
  in place of it. Needs a decision on whether permissions are role-level
  or need per-feature granularity (a `permissions` table vs. just an
  expanded enum) before schema work starts.

---

## Documentation map

This project now has more spec/status documents than average for its
size, on purpose, per the documentation discipline established over this
conversation. To keep it from becoming its own maintenance burden:

**Exists, maintained:** `README.md` (setup), `PRODUCT.md` (real feature
status), `DESIGN.md` (real design tokens/components), `DESIGN-SPEC.md`
(target design), `ADMIN-CMS-SPEC.md` + `ADMIN-CMS-SPEC-ADDENDUM-*.md`
(target CMS features, numbered chronologically), `ROADMAP.md` (this
file), `QUALITY-GATE.md` (target engineering stack vs actual),
`SECURITY.md` (real security posture), `DATABASE.md` (real schema),
`DEPLOYMENT.md` (real deploy steps).

**Requested but deliberately not created as separate files, to avoid
duplicate documentation:**
- `API.md` — the project has no public API surface beyond `/api/contact`
  and Auth.js's own routes; documenting it separately from the code
  itself (which is short and already commented) would duplicate, not add.
- `ARCHITECTURE.md` — covered by `README.md`'s project structure section
  and `DATABASE.md`; a separate file would restate the same folder tree.
- `COMPONENTS.md` — covered by `DESIGN.md`'s component inventory table.
- `CHANGELOG.md` — this project has no release/version numbering scheme
  yet (no CI/CD, no tagged releases per `QUALITY-GATE.md`); a changelog
  without releases to changelog would be an empty ritual, not real
  documentation. Worth creating once versioned releases exist.
- `SETUP.md` — covered by `README.md`'s "Getting started" section.

If any of these five later diverge from where their content currently
lives (project grows a real API surface, gets versioned releases, etc.),
split them out then, not preemptively.

## Traceability convention

Requirement traceability (Requirement ID → Feature ID → Component ID →
Database Table → API Endpoint/Server Action → Admin Module → Test
Evidence → Docs) applies from this point forward to anything built. IDs
are only assigned to things that exist; nothing below is retroactively
invented for unbuilt features, that would just be a second copy of the
same fiction QUALITY-GATE.md warns against.

**ID format:** `REQ-NNN` (requirement) → `FEAT-NNN` (feature) → maps to
one or more component files, one or more DB tables, one or more server
actions.

**Retroactively assigned, because these are real and have evidence:**

| Req ID | Feature ID | Feature | Component(s) | DB Table(s) | Server Action(s) | Admin Route | Test Evidence |
|---|---|---|---|---|---|---|---|
| REQ-001 | FEAT-PROJECTS | Projects CMS | `ProjectCard.tsx`, `ProjectForm.tsx`, `Projects.tsx` | `projects` | `createProject`, `updateProject`, `deleteProject` | `/admin/projects` | `e2e_test.py` (10 checks), `race_condition_test.py` |
| REQ-002 | FEAT-SKILLS | Skills CMS | `SkillCategoryForm.tsx`, `SkillRow.tsx`, `AddSkillForm.tsx`, `SkillBar.tsx`, `Skills.tsx` | `skill_categories`, `skills` | `createSkillCategory`, `updateSkillCategory`, `deleteSkillCategory`, `createSkill`, `updateSkill`, `deleteSkill` | `/admin/skills` | `skills_e2e_test.py` (7 checks) |
| REQ-003 | FEAT-AUTH | Admin auth | `LoginForm.tsx`, `SignOutButton.tsx` | `users` | `authenticate` | `/admin/login` | `e2e_test.py` (login/logout steps) |
| REQ-004 | FEAT-CONTACT | Contact form | `ContactForm.tsx` | none (email/log only) | `/api/contact` route | n/a (public) | Manual curl verification (documented in conversation record) |
| REQ-005 | FEAT-TESTIMONIALS | Testimonials CMS | `TestimonialForm.tsx`, `TestimonialCard.tsx`, `StarRating.tsx`, `InlineDeleteButton.tsx` | `testimonials` | `createTestimonial`, `updateTestimonial`, `deleteTestimonial` | `/admin/testimonials` | `testimonials_e2e_test.py` (6 checks) |
| REQ-006 | FEAT-PROJECT-MEDIA | Project photo and video | `ImageUploadField.tsx`, `VideoUploadField.tsx`, `ProjectForm.tsx`, `ProjectCard.tsx` | `projects` (`thumbnail_url`, `video_url`) | `createProject`, `updateProject`, `/api/upload` route | `/admin/projects` | `e2e_media.py` (89 checks), `upload_test.py` |
| REQ-007 | FEAT-PROFILE | Profile editor and hero photo | `ProfileForm.tsx`, `AdminField.tsx`, `ProfilePhoto.tsx` | `profile` | `saveProfile` | `/admin/profile` | `e2e_profile.py` (62 checks) |

Future requirements get the next `REQ-00N` when they move from
`ADMIN-CMS-SPEC-ADDENDUM-*.md` into actual implementation, not before.

## How an IMPLEMENT command should reference this file

Naming an item from the "ready whenever" list above is unambiguous and
can proceed directly, following the same implement → test → verify →
update `DESIGN.md`/`PRODUCT.md` cycle already used for Projects and
Skills.

Naming an item from the "blocked" or "needs scoping" sections should be
expected to produce clarifying questions before code, not code itself.
That's not a refusal, it's the same dependency-first rule you established
for CV Intelligence, applied consistently.
