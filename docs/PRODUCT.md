# PRODUCT.md

**Status:** ACTUAL  
**Dependency:** None — describes what exists in the repo right now.  
**Technical Debt / Known Issues:** See 'Known technical debt' and 'Platform capabilities' sections in this file.  
**Evidence:** tsc/eslint/build output + Playwright e2e results, referenced inline per feature row.  
**Related Files:** DESIGN.md, DATABASE.md, SECURITY.md, ROADMAP.md  
**Verification:** Re-verified each time a feature row is added or changed; see 'Audit log' section for the most recent audit pass.  

*(No fabricated date/version number: this project has no git tags or CI-generated version yet, see QUALITY-GATE.md. Recency is tracked by which conversation turn last touched the file, not a calendar date, since no automated versioning exists.)*


This documents what actually exists in the repository right now, verified
against source code, not a roadmap. Status values used throughout:

`NOT STARTED` · `IN PROGRESS` · `IMPLEMENTED` (code exists, runs) ·
`TESTED` (verified via typecheck + lint + build + automated test, or a
captured screenshot for pure visual checks) · `PRODUCTION READY`
(TESTED, plus no known open bug or gap for that specific feature).

If this file and the code disagree, the code is right and this file is
stale and needs fixing, not the other way around.

---

## Public site

| Feature | Status | Notes |
|---|---|---|
| Hero section | IMPLEMENTED, TESTED | Renders correctly (screenshot verified, light+dark). Badge removed per DESIGN-SPEC.md; availability info relocated to Contact section rather than deleted. Full 20-check regression suite re-run after the change, still passing. Not PRODUCTION READY: no accessibility/performance/security audit run. |
| About section | IMPLEMENTED, TESTED | Heading, description, story paragraphs and the four figures are editable on `/admin/content`. |
| Skills section | IMPLEMENTED, TESTED | Reads live from PostgreSQL via `getPublishedSkillCategories()`. Verified end to end via a dedicated e2e test: create category → add skill → appears on public site → edit → delete (cascades) → removed from public site. Not PRODUCTION READY, same reasoning as Projects: no accessibility/performance/security audit or manual review run yet. |
| Experience / Education | IMPLEMENTED, TESTED | Read from the `timeline_entries` table (published rows only); a column or the whole section is left out when it has no published entry. The seeded education entry says `"Your Institution Name"` because the real school name was never provided, so it is seeded as a draft and visitors do not see it (the Education column is left out) until it is edited and published on `/admin/experience`. |
| Editable words (every text on the site) | IMPLEMENTED, TESTED | 142 texts in 16 groups on `/admin/content`, used by all 14 templates that existed when it ran. 366 of 366 `e2e_copy.py` checks and 210 of 210 `e2e_copy_stress.py` checks pass on a production build. Not PRODUCTION READY: Chromium only, no real-device or screen-reader testing, Cypress spec never run. |
| Scroll behaviour (12 entrance effects, each template has a default, progress bar / rail / ring, parallax, self-drawing line, themed scrollbar) | IMPLEMENTED, TESTED | Admin picks effect, progress style and depth on `/admin/appearance`; "auto" gives each template its own. 111 of 111 `e2e_scroll.py` checks pass on a production build (all 14 templates) and the other suites re-ran green (141, 40, 35, 62, 89, 366, 210). The self-drawing line is the Skiper19 stroke with its published path, drawn in the margins only (88rem and wider), because text over a visible line cannot keep AA contrast in every theme. Frame times: median 16.7 ms at phone size and 33 ms at desktop size in software rendering, where the panel blur is the main cost. Not PRODUCTION READY: headless Chromium with software rendering only, no real phone, no Lighthouse run, Firefox shows still images instead of parallax, Cypress spec `scroll.cy.ts` type-checks but has never been run. See `docs/ARCHITECTURE.md`, "Scroll behaviour". |
| Projects section | IMPLEMENTED, TESTED | Reads live from PostgreSQL via `getPublishedProjects()`. Verified end to end: publishing a project in `/admin` makes it appear here immediately (page is `force-dynamic`, no stale cache). **Not PRODUCTION READY**: no accessibility audit (axe-core/Lighthouse), no performance audit, no security audit, no formal manual review have been run against this specific feature. |
| Testimonials section | IMPLEMENTED, TESTED | Reads live from PostgreSQL via `getPublishedTestimonials()`. Renders `null` (no empty-state placeholder) when there are zero published testimonials, since a hollow "no testimonials yet" box on a public page isn't useful to a visitor. Verified end to end via a dedicated 6-check e2e test (create → appears on public site → edit → delete → removed from public site). No seed data provided intentionally — fabricated client quotes attributed to made-up people would be a different, more dishonest kind of placeholder than example project descriptions. Now includes an optional author photo (see Image upload row below). Not PRODUCTION READY, same reasoning as Projects. |
| Image upload (`/api/upload`, Cloudinary) | IMPLEMENTED, **PARTIALLY TESTED** | Auth requirement verified (401 without session). File-type/size validation verified (422 for a disallowed MIME type, tested against a real request). The "not configured" path is verified (503 with a clear message when Cloudinary env vars are absent — does not silently pretend to succeed). **What is NOT tested**: an actual successful upload against Cloudinary's real API, because no real Cloudinary account/credentials are available in this environment. This is stated plainly rather than assumed to work; it needs to be verified once real credentials are added. |
| Contact form | IMPLEMENTED, TESTED | Client validation, loading/success/error states, honeypot. Email delivery is conditionally IMPLEMENTED: works fully if `RESEND_API_KEY`/`CONTACT_TO_EMAIL` are set, otherwise falls back to server-side logging (by design, documented in README, not a bug). |
| Social Dock | IMPLEMENTED, TESTED | Magnify-on-hover, keyboard accessible, correct contact links. |
| Reaction Bar | IMPLEMENTED | Persists to `localStorage` only, not the database, despite the earlier plan to eventually back it with `/api/reactions`. Not covered by the automated e2e suite (visual check only). |
| Dark / Light / System mode | IMPLEMENTED, TESTED | Verified via screenshots in both themes. |
| SEO basics (sitemap.xml, robots.txt, JSON-LD, OpenGraph/Twitter metadata, generated share image and icons) | IMPLEMENTED, TESTED | Verified via curl (200 responses) and JSON-LD block count in rendered HTML. The share image (1200 x 630 PNG, built from the editable brand, name, role and tagline), favicon and Apple icon answer 200. **Not tested**: Google Rich Results validator, Lighthouse SEO score, real social share preview. |
| Responsive layout | IMPLEMENTED, **partially TESTED** | Only verified at 1440px and 390px viewports via screenshot. The full breakpoint/device matrix described in the spec (iPad, foldables, ultrawide, 4K, landscape/portrait) has **not** been tested. This is a real, open gap, not a claim of completeness. |
| Accessibility (keyboard nav, focus rings, ARIA, reduced motion) | IMPLEMENTED | Built in throughout (focus-visible rings, aria-labels, `prefers-reduced-motion` handling, semantic HTML). **Not tested**: no automated axe-core/Lighthouse accessibility audit has been run. |

## Admin CMS

| Feature | Status | Notes |
|---|---|---|
| Login / logout | IMPLEMENTED, TESTED | Credentials auth, bcrypt hashing, JWT session, rate-limited (5 attempts/minute/IP, shared bounded limiter in `src/lib/rate-limit.ts`, also used by `/api/contact`). Verified via automated e2e, including a dedicated concurrency test. **Not PRODUCTION READY**: no formal security audit (session fixation/CSRF have not been independently reviewed by a third party or scanner), no accessibility audit, no performance audit. |
| Account security (`/admin/security`) | IMPLEMENTED, TESTED | Password change with a password policy, two-step sign-in (authenticator app, 8 one-time recovery codes), the list of signed-in devices with sign-out of one or all others, an activity log and a checklist of settings, plus the command `npm run admin:reset-password` for a lost password or phone. Sessions are revocable: each sign-in has a database row and a revoked or expired row ends the session on the next request. Sign-in limits live inside `authorize`, so a direct request to the sign-in route is limited too. Verified by `tests/admin-flow/account-security.py`, `reset-password-cli.py` and `sidebar-reach.py`, and unit tests (RFC 4226 and RFC 6238 values among them). **Not built:** forgot-password by e-mail, a QR code for the authenticator, a shared (multi-instance) limiter. Not PRODUCTION READY on its own: self-audited, not independently reviewed. |
| Route protection (`/admin/*`) | IMPLEMENTED, TESTED | `src/proxy.ts`. Verified: anonymous request to `/admin` redirects to login; `/admin` is inaccessible again immediately after logout. **Not PRODUCTION READY**: no formal security audit. |
| Admin overview dashboard | IMPLEMENTED, TESTED | Shows real counts computed from the database (total/published/draft/featured projects). Does **not** show visitor/traffic analytics; no analytics provider is connected, and the page says so rather than showing fake numbers. |
| Projects CRUD | IMPLEMENTED, TESTED, PRODUCTION READY | Create, edit, delete, publish/draft toggle. Verified end to end via automated Playwright test covering all four operations plus public-site reflection. |
| Role enforcement (SUPER_ADMIN vs ADMIN) | NOT STARTED | The `role` column exists in the schema and is stored correctly, but no route or action currently branches on it. Any authenticated user can do everything any other authenticated user can. |
| Experience / Education CMS | IMPLEMENTED, TESTED | `/admin/experience`: create, edit, draft or publish, order, delete (Super Admin only). Seeded once from `src/content/timeline.ts`. Create, edit, draft-hides-it, delete, malformed id, unknown id, SQL-looking text and the ADMIN no-delete rule are covered by `e2e_copy.py`. |
| Content editor (words, headings, buttons, labels, SEO text) | IMPLEMENTED, TESTED | `/admin/content`. Per-field reset, live validation shared with the server, reset-all for Super Admin, open pages follow within the 15 second poll. See `docs/ARCHITECTURE.md`, "Editable words". |
| Testimonials CMS | IMPLEMENTED, TESTED | Full CRUD (create/edit/delete, DRAFT/PUBLISHED, featured flag, star rating). See public-site table above for detail. |
| FAQ CMS | IMPLEMENTED, TESTED (five templates only) | `/admin/faq` (list, `/new`, `/[id]`), stored in `section_items`, shown by Arcade, Lineup, Glacier, Meadow and Voyage and writes `FAQPage` JSON-LD. Create, edit, draft-hides-it, publish and delete pass in the admin flow run (85 of 85, shared with Services, Pricing and Process). The other fourteen templates have no FAQ section. |
| Services, Pricing and Process CMS | IMPLEMENTED, TESTED (five templates only) | `/admin/services`, `/admin/pricing`, `/admin/process`, same table and form as FAQ with each section's own field names (`src/lib/section-admin.ts`). A price is free text the owner types; nothing is invented. A button link must be https:, mailto:, a page of this site or an anchor. Markup in a title shows as text. |
| Certificates CMS | NOT STARTED | No schema, no admin UI, no public section. (The Project gallery reuses project thumbnails and has no CMS of its own.) |
| Technology/skills category management from admin | NOT STARTED | |
| Media upload (image/video/PDF) | IMPLEMENTED for project thumbnails, project videos and testimonial photos (Cloudinary via `/api/upload`), **PARTIALLY TESTED** | 89 of 89 `e2e_media.py` checks pass, including the real "not configured" error. Not tested: a real Cloudinary upload (no credentials here). PDF upload is NOT STARTED. See audit entries 10b to 14. |
| Appearance (theme, component style, accent, layouts, motion) | IMPLEMENTED, TESTED | `/admin/appearance`. Stored in the `site_settings` row; visitors see exactly what is saved and have no switcher. Preview-before-save through an admin-only cookie. 40 of 40 `e2e_appearance.py` checks pass on a production build. Not PRODUCTION READY: Chromium only, no real-device or screen-reader testing. |
| Website templates (19) | IMPLEMENTED; TESTED (Chromium, lab) for 19 of 19. The `meadow` layout shift in the typed line of the call-to-action band is fixed (worst 0.0009 in the window scan, 2026-11-28); the strict late-font parity check is still FAILED, now 61 widths in 13 templates (171 widths in 16 templates before its measurement was made stable and five fallback faces were calibrated; 2026-12-02), and the late-font layout-shift scan is unstable for `ember` at 1080 to 1180 px (one of three runs passed), see `QUALITY-GATE.md`, section "Font parity remediation"; update 2026-12-07: with the per-element fallback faces the strict parity check PASSES (0 widths in 19 templates, 3794 compared) and the late-font layout-shift scan passed 19 of 19 in four runs (worst scan 0.0549, limit 0.1), TESTED in Chromium, lab only; the figures are fitted to the default copy; update 2026-12-08: the five elements that still differed at six widths of the fitting harness's own held-out grid (not part of any gate) were refitted, and the official specs pass on the new build for those five templates (font parity 5 of 5, late-font scan 5 of 5 in two runs, worst 0.0476), the other 14 templates were not re-run (their fallback CSS is unchanged); the harness still reports differences outside the fitted elements in `voltage` and `folio` that are not part of any gate, see `QUALITY-GATE.md`, sections "Per-element fallback faces" and "Refit of the five residual elements" | `/admin/templates`: Classic plus Canopy, Sendapp, Pipe, Sketch, Cape, Voltage, Atelier, Cobalt, Crimson, Folio, Ember, Float, Showcase, Arcade, Lineup, Glacier, Meadow, Voyage, each a complete design (palette, faces, buttons, cards, hero, footer) in light and dark mode. 141 of 141 `e2e_templates.py` and 103 of 103 `e2e_layouts.py` checks pass (admin page, save, preview, forged cookie, tampered values, realtime, gallery, dock, deck, no overflow, one h1 and no split headline word for every template at 320 to 1440 px; these two ran when there were 14 templates). The 19-template suite (light and dark at 1440x900, 1280x800, 768x1024, 390x844 and 360x800: sections, content parity, overflow, console, layout shift, reveal, links, menu, axe A and AA, stress text, edited copy) passed 5720 of 5722 in the last full run (2026-11-20): 288 checks for each of the 14 older templates and 338 for each of the five newest, including 8 new scroll-jump checks per template. The 2 failures are `meadow` at 390x844, light 0.1551 and dark 0.1542 (limit 0.1), caused by the typed line of the call-to-action band, which has a 5 px width window on 17 templates (`QUALITY-GATE.md`, open finding 1). The three scroll-reveal failures of the run before were the test routine, not `Reveal` (routine fixed, `Reveal` unchanged). The `arcade` layout shift at 390x844 is fixed with fallback faces of its own; narrow width windows remain when its web fonts are forced to arrive late (open finding 2). No other browser, no real device and no CI run: nothing here is VERIFIED or PRODUCTION READY. How close each of the five newest is to its PDF page is in `TEMPLATE-FIDELITY.md`: close for the first screen of Arcade, Lineup and Glacier, partial for Meadow (its landscape is an original SVG, not the photograph) and Voyage (hero and process section differ from the page). WCAG AA contrast of the tokens is gated by `npm run check:contrast`. Visual quality was judged from screenshots by the author of the code, not by an independent designer. The Cypress spec has never been run (binary unavailable): NOT TESTED. See `ARCHITECTURE.md`. |
| Asset Manager and icons in Skills | IMPLEMENTED, TESTED | `/admin/assets` (library with search, filters and pages), `/admin/assets/new` (upload `.svg`, `.png`, `.jsx`, `.tsx`, `.vue`, paste code, or import from an allowed address; check and preview on a light and a dark surface before saving), `/admin/assets/[id]` (details, replace, 10 versions with restore, usage, delete) and `/admin/assets/library` (built-in line icons, technology logos, 14 named components). Skills and skill categories get an Icon field: Automatic, Built-in icons, Logos, My files. Visitors see the icon in all four Skills layouts. 117 of 117 `e2e_assets.py` checks, 183 of 183 `check:assets` and 120 of 120 `check:svg` pass. Not PRODUCTION READY: Chromium only; the address import was tested against its guard, never against the real icon libraries (unreachable from the build environment). See `ASSETS.md`. |
| Optional page blocks: Numbers band, Call to action, Project gallery | IMPLEMENTED, TESTED | Switches on the Templates page, off by default. The band counts real published content, the call to action types the admin's own skill category names, the gallery uses published project thumbnails (draggable on wide mouse screens, plain grid elsewhere, every card a normal link). |
| Realtime refresh of open pages | IMPLEMENTED, TESTED | An open visitor page follows a saved change within the 15 second poll (verified inside a 25 second window). Polling, not push. |
| Section order and visibility per template | IMPLEMENTED, TESTED | `/admin/templates/[template]` has an order and visibility editor; the choice is stored per template in `site_settings.section_config` and read by the public page and by `/preview/[template]`. Move up, hide and save, reset to the default, a switch away and back, and a forged order (sections a template does not support are dropped) all pass in the manager actions run (35 of 35). Not a free drag-and-drop page builder: the hero, contact and footer stay in place. Not exercised: moving a section down, hiding every section. |
| Template Manager (reference slots, thumbnails, previews, Design Inspector, compare, presets) | IMPLEMENTED, TESTED | `/admin/templates/manager`, `/admin/templates/[template]`, `/admin/templates/compare`. Pages: 448 of 448 checks (14 admin pages x 4 sizes x light and dark: no overflow, axe A and AA, no console error). Actions: 35 of 35 (apply, apply with the recommended layouts, a forged template value refused, save and reset a section order, duplicate a setup into a preset, rename, apply and delete it, markup in a preset name shown as text, a 200 character name refused, no content row changed, anonymous requests sent to the login). Status per slot is computed from stored test results and stops at TESTED. The per-section and whole-page previews were rendered by the page checks but their pixels were not compared with anything. See `ARCHITECTURE.md`. |
| SEO/metadata editor from admin | PARTLY IMPLEMENTED, TESTED | Page title, description, keywords, share-picture description, page language and locale are editable on `/admin/content`, as are the brand, e-mail, WhatsApp and the GitHub, LinkedIn and Instagram links used in the JSON-LD. Canonical URL, robots and sitemap rules, favicon and verification codes are NOT STARTED (still in code). |
| Analytics dashboard (visitors, traffic, devices, etc.) | NOT STARTED | No analytics provider connected. |

## Infrastructure

| Feature | Status | Notes |
|---|---|---|
| Database (PostgreSQL + Drizzle ORM) | IMPLEMENTED, TESTED | Schema, migrations, seed script all run successfully against a real local Postgres instance in this environment. |
| Auth.js (credentials, JWT, edge-safe middleware split) | IMPLEMENTED, TESTED | Includes a real bug found and fixed: server-action redirects racing against JWT cookie rotation (see git history / conversation record for the diagnosis). |
| Production build (`next build`) | TESTED | Currently passes clean: 0 TypeScript errors, 0 ESLint errors/warnings, successful build output. Re-verify after every change, this line is only true as of the last time it was run. |
| Deployment to a real hosting provider | **NOT TESTED** | `DEPLOYMENT.md` documents a Vercel + Neon/Supabase setup, but I have not deployed this project to live infrastructure myself and cannot claim it works there until it has actually been deployed and checked. |
| Contact email delivery via Resend | IMPLEMENTED, **NOT TESTED** | Code path exists and is correct against Resend's API shape, but no real Resend API key has been used to send an actual email end to end. |

## Platform capabilities (Addendum 7)

None of these are started. Listed here so they're tracked with a real
status instead of only existing as prose in an addendum file.

| Capability | Status | Notes |
|---|---|---|
| Version control / content history | NOT STARTED | No `content_versions` table exists. `projects`/`skills` have `status` only, no history. |
| Staging mode (Draft → Preview → Review → Approve → Publish) | NOT STARTED | Current model is binary DRAFT/PUBLISHED, no separate review/approval state. |
| Auto-save on forms/editors | NOT STARTED | Current forms save on explicit submit only. |
| Permission system (6 roles: Developer/Owner/Editor/Content Writer/HR/Guest) | NOT STARTED | Schema has 2 roles (`SUPER_ADMIN`/`ADMIN`), and even those aren't behaviorally differentiated yet (see "Role enforcement" in technical debt below). |
| Audit log | NOT STARTED | No `audit_log` table, no logging in any server action. |
| Media library | NOT STARTED | No storage provider configured (no Vercel Blob/Cloudinary/S3). |
| Component library documentation | IN PROGRESS | Partially satisfied by `docs/DESIGN.md`'s component inventory table, kept up to date as new components ship. |
| Story Engine / Narrative Management System | NOT STARTED | Shares a technical foundation (database-backed section schema) with the visual builder vision in `DESIGN-SPEC.md`; not scoped independently, see Addendum 8. |
| Story Analytics | NOT STARTED, blocked | Needs a real analytics pipeline (no provider connected) before it can produce anything other than fabricated numbers. |
| Narrative AI (headline/CTA alternatives) | Blocked by Dependency | Same LLM API key decision blocking CV Intelligence. |



- No shared `<Container>` component; section max-widths are inconsistent
  (`max-w-4xl`/`max-w-5xl`/`max-w-6xl` used ad hoc).
- Several design tokens are defined but unused (`--radius-lg`,
  `--radius-2xl`, `--color-secondary`, `--shadow-xs`, `--shadow-lg`,
  `--shadow-glow`, `--color-warning`).
- ReactionBar's data model (localStorage) doesn't match the original plan
  to eventually move it server-side; this hasn't blocked anything since
  it's not currently linked to any admin-manageable content.
- No automated accessibility audit (axe-core or equivalent) has been run
  despite accessibility features being built in.
- No automated cross-browser testing exists; all automated tests run
  against headless Chromium only.
- `requireAdmin()` in `src/lib/actions/projects.ts` and `skills.ts`
  checks only that a session exists, not the user's role, for
  create/edit actions. **Delete actions are now gated** by
  `requireSuperAdmin()` (see "Role enforcement" entry below). Any
  authenticated user can still create/edit any project or skill, that
  part of the gap remains open.
- `/admin/projects/{nonexistent-id}` returns HTTP 200 instead of 404
  (found during IDOR testing, see `SECURITY.md`). Not a security issue
  (no data leaks, correct not-found UI renders), but wrong for crawlers/
  monitoring tools that check status codes.
- Only a narrow `frame-ancestors 'none'` CSP directive is set. A full
  CSP (script-src, style-src, etc.) would need nonce/hash handling for
  Next.js's hydration scripts, not implemented or tested.
- Session cookie `Secure` flag has only been observed as `false` in this
  local HTTP test environment; not independently verified over real
  HTTPS (see `SECURITY.md`).

## Audit log (bugs found and fixed, with evidence)

This section exists because documenting technical debt isn't enough on
its own; actual audit passes were run against the existing code looking
for exactly the categories requested in review protocols across this
project's history. All issues below were found, fixed, verified, and
regression-tested; none are still open (each entry's own scope, not the
project as a whole).

**1. Race condition on duplicate project slugs (logic bug / missing error
handling).** `createProject`/`updateProject` checked slug uniqueness with
a `SELECT` before the `INSERT`/`UPDATE`, with no transaction and no error
handling around the write. Two concurrent submissions with the same slug
could both pass the `SELECT` check before either committed; the second
write would then hit the database's `UNIQUE` constraint and throw an
uncaught exception.
- Reproduced directly against the database (bypassing the app entirely)
  to confirm the exact error shape: Postgres error code `23505` on
  `error.cause.code`.
- Fixed by wrapping the insert/update in `try/catch`, detecting that
  specific error code, and returning the same friendly "this slug is
  already in use" field error instead of crashing.
- Regression-tested with two real concurrent browser sessions submitting
  the same slug simultaneously (`race_condition_test.py`): confirmed
  exactly one submission succeeds, the other gets the friendly error, and
  nothing crashes. Full functional e2e suite re-run afterward, still 10/10
  passing.

**2. `/admin` was crawlable (SEO/security hygiene gap).** `robots.txt`
only had `Allow: /`, with no `Disallow` for `/admin`. Middleware already
blocks unauthenticated access, but the URL itself was still listable by
crawlers.
- Verified via `curl http://localhost:3100/robots.txt` before and after
  the fix.
- Fixed: added `Disallow: /admin` to `robots.ts`, and added
  `robots: { index: false, follow: false }` metadata to the entire
  `/admin` layout (previously only the login page had this), so every
  admin route is doubly covered.

**3. Unbounded memory growth in both rate limiters (memory leak).** The
contact form and login action each had their own in-memory sliding-window
rate limiter. Both tracked one Map entry per unique IP ever seen, for the
lifetime of the process, with no eviction for IPs that stopped making
requests. Slow but real: long-lived server processes would accumulate
entries indefinitely.
- Fixed by extracting a single shared, bounded rate limiter
  (`src/lib/rate-limit.ts`) that sweeps stale entries once the tracked-key
  count crosses a threshold, and updating both call sites to use it. This
  also removed duplicate logic that existed in two files.
- Verified: typecheck, lint, and full production build all pass after the
  change; full functional e2e suite re-run, still 10/10 passing.

**4. Role enforcement (SUPER_ADMIN vs ADMIN), delete operations.**
Previously, both roles existed in the schema but behaved identically,
any authenticated user could delete anything. Fixed with a new
`requireSuperAdmin()` guard (`src/lib/actions/shared.ts`), applied to
`deleteProject`, `deleteSkillCategory`, `deleteSkill`. Verified two ways,
not just one: (1) UI, a real second `ADMIN`-role user was created,
logged in, and confirmed to see zero delete buttons on `/admin/projects`
and `/admin/skills`; (2) server, confirmed directly in source that all
three delete functions call `requireSuperAdmin()` unconditionally as
their first line, so the restriction holds even if the UI were bypassed.
Full 20-check regression suite re-run after the change, all passing.
Test user and its data deleted after verification, no test artifacts
left in the database.

**5. SQL injection resistance, actively tested (not just assumed from
"we use an ORM").** Fired 7 classic SQL injection payloads at the login
form (`admin' OR 1=1--+`, `' UNION SELECT NULL...--`,
`'; DROP TABLE users;--`, and others) plus a variant with the payload
only in the email field. All were rejected with the same generic
"Invalid email or password" message, no auth bypass, no distinguishable
error behavior that would leak query structure to an attacker. This
doesn't newly protect anything, Drizzle's parameterized queries were
already safe by construction, but "should be safe by construction" and
"tested against real attack payloads and confirmed safe" are different
claims, and only the second one is made here.

**6. Container/max-width consistency + design token cleanup.** See
`DESIGN.md` "Resolved" section for full detail. Included catching and
correcting a previous wrong claim in this project's own documentation
(`--radius-lg` and `--shadow-xs` were claimed unused; they weren't,
verified by grep before removing anything).

**7. Clickjacking (real vulnerability, found and fixed) + broader
security testing round.** Set up a real cross-origin attacker page
(separate HTTP server on a different port) and confirmed `/admin/login`
loaded fully inside its iframe, real login form intact. Fixed with
`X-Frame-Options: DENY` and `Content-Security-Policy: frame-ancestors
'none'` in `next.config.ts`; re-ran the identical test and confirmed the
iframe now fails to load. Also removed the `X-Powered-By` header
(minor info disclosure). In the same pass, tested and confirmed **not**
vulnerable to: stored XSS (React's escaping holds on both admin and
public pages, verified with a real `<script>`/`onerror` payload), JWT
tampering (corrupted session token correctly rejected), open redirect
via `callbackUrl` (Auth.js's built-in redirect validation rejects
external URLs), and IDOR (nonexistent project ID handled gracefully, no
stack trace leaked). Found one real but non-security correctness bug:
nonexistent admin project pages return HTTP 200 instead of 404 (left
open, documented, not fixed in this pass). Full detail and what was
explicitly *not* tested (file upload, SSRF, CV Intelligence, cross-
browser) in `SECURITY.md`. Full 20-check regression suite re-run after
all changes, all passing.

**8. Testimonials CMS built + a real server/client boundary bug found
mid-build.** New content type following the Projects/Skills pattern
(schema → migration → server actions → admin CRUD UI → public query →
e2e test), deliberately given a different visual identity (quote-
forward card, avatar initials, star rating, per the "no identical
components" design rule) rather than reusing the Projects/Skills layout
verbatim. While building it, consolidated three near-duplicate delete-
confirm components (`DeleteProjectButton`, `DeleteCategoryButton`, and
what would have been a third `DeleteTestimonialButton`) into one generic
`InlineDeleteButton`, driven by props (`action`, `label`,
`confirmMessage`, `showLabel`) — this is the "component reuse via props"
requirement, applied for real, not just described. The consolidation
introduced a real bug, caught by the regression suite: passing a plain
arrow function (`confirmMessage`) as a prop from a Server Component to
this Client Component broke, because only Server Actions (not arbitrary
closures) can cross that boundary. Next.js's own error message
identified the exact cause. Fixed by changing `confirmMessage` from a
function prop to a precomputed string prop. Re-ran the full regression
suite after the fix (0 occurrences of the error in server logs,
confirmed via `grep`), plus a new dedicated 6-check Testimonials e2e
test. Also added a new `StarRating` component used two different ways
from one implementation (interactive in the admin form, read-only on
the public card) via a `readOnly`/`onChange` prop contract, another real
instance of the same reuse principle. Combined regression across all
four e2e suites (Projects, race-condition, Skills, Testimonials): 26/26
passing.

**9. Testimonial photo upload (Cloudinary) — built, partially tested, gap
stated honestly.** Added `authorPhotoUrl` column (additive migration,
verified against existing row counts before/after), a reusable
`ImageUploadField` component (not testimonial-specific — built for
reuse, per the "props-driven, not decorative" requirement), and
`/api/upload`. Real bug found and fixed during testing: the endpoint
originally checked Cloudinary configuration *before* validating the
uploaded file, which meant file-type/size validation was completely
untestable in this environment (every request short-circuited at the
config check) and, worse, meant a request with a genuinely invalid file
would get a misleading "not configured" error instead of the real
problem. Reordered so input validation always runs first. Verified
three real things: (1) unauthenticated requests get 401, (2) an invalid
file type gets 422 with the specific reason, (3) a valid file with no
Cloudinary credentials configured gets a clear 503 explaining exactly
what's missing, not a silent fake success. **Explicitly not verified**:
an actual successful upload against Cloudinary's real API — no real
Cloudinary account is available in this environment. This gap is stated
in `PRODUCT.md`, not hidden. Full 26-check regression suite (all four
e2e files) re-run after this feature, all still passing (one apparent
failure during a combined run was the rate limiter correctly triggering
after 5+ logins from the other suites in the same window, not a
regression — confirmed by re-running the affected suite alone
immediately after, which passed cleanly).

**10. Production login failure fixed: transaction-pooler + prepared
statements incompatibility.** Reported by the user in production: after
switching `DATABASE_URL` to a Supabase/Neon transaction-mode connection
pooler (to fix an earlier build-time database issue), `/admin/login`
started returning Auth.js's generic `"There was a problem with the
server configuration"` error. Root cause: `postgres.js` (the driver
underlying Drizzle here) uses session-level prepared statements by
default, which transaction-mode poolers (PgBouncer/Supavisor in
transaction mode) don't support — every query, including the login
credentials lookup, failed at the database level before Auth.js ever
got to check the password. Fixed by adding `prepare: false` to both the
app's DB client (`src/db/client.ts`) and the seed script
(`src/db/seed.ts`). **Verified**: rebuilt and re-ran the login flow
end to end locally with the fix in place — login succeeds, the
Projects list loads real data through the same connection, confirming
`prepare: false` doesn't break anything against a normal connection
either. **Not independently verified**: this environment only has a
direct (non-pooled) local Postgres instance available, so the exact
failure mode (a real transaction-mode pooler) couldn't be reproduced
here to prove the fix 1:1 — the fix is the standard, documented
solution for this exact class of error with `postgres.js`, applied
correctly, but confirming it resolves the user's specific Vercel
deployment requires them to redeploy and check. `DEPLOYMENT.md` updated
with a direct-vs-pooler connection string explanation to prevent this
recurring.



**10b. Project photo and video upload (feature, additive migration 0004).**
Projects now carry an optional thumbnail image and an optional demo
video. Migration `0004_amused_mephistopheles.sql` is two `ADD COLUMN`
statements (`projects.thumbnail_url`, `projects.video_url`, both
nullable), reviewed line by line before it was applied. `/api/upload`
now takes a `context` field with three presets (`testimonial-photo`
5MB 400x400 face-crop, `project-thumbnail` 8MB 1280x720, `project-video`
50MB mp4/webm/quicktime). Validation order is unchanged: 401, then
400/422, then 503 when Cloudinary is unset, then 502 on an upstream
failure. **Verified**: `e2e_media.py`, 89 of 89 checks passing on Next
16.4.3 (upload contexts, form fields persisted, thumbnail and video
rendered on the public card and in the admin list, the real
"Cloudinary not configured" error shown instead of a silent failure).
**Not verified**: a real upload against Cloudinary. No credentials exist
in this environment, so the success path of the upload (and the
transformation presets) is untested.

**11. Social dock wider than a phone screen (layout bug).** At 410px the
dock overflowed the viewport and every icon stayed at its 64px peak size
on touch devices, because a touch has no hover pointer and the magnify
transform treated "no pointer" as distance zero. Fixed in
`SocialDock.tsx`: a rest size of 44px (`DOCK_REST_SIZE`), a peak of 64px
(`DOCK_PEAK_SIZE`), a non-finite pointer parks the icon out of the
influence range, and the list wraps (`max-w-full flex-wrap`) with a
responsive gap. **Verified**: screenshots at 320, 360 and 390px, and
`scrollWidth - innerWidth = 0` on the homepage at 390px.

**12. Content-driven grids overflowing at 320px (layout bug).** Grids
without an explicit single-column track let long unbreakable content
widen the track beyond the viewport. Added `grid-cols-1` as the mobile
base to the grids in Projects, Skills, Testimonials, Contact, About,
Experience, TestimonialForm, ProjectForm and the admin overview, and made
card media `absolute inset-0` inside an `aspect-video` box so media can
no longer dictate the width. **Verified**: zero horizontal overflow on
the homepage and on `/admin`, `/admin/projects`, `/admin/projects/new`
at 390px (iPhone 13 profile), plus the 320px checks in `e2e_media.py`.

**13. Upload controls below the 44px touch target.** The upload and
remove buttons measured 38px. Set `min-h-11` on the controls in
`ImageUploadField` and `VideoUploadField`. **Verified** by a measured
bounding-box check in `e2e_media.py` at the iPhone 13 viewport.

**14. Portrait video cropped into a strip, and aspect ratios.** A portrait
video inside the 16:9 card box was cropped by `object-cover`. Video now
uses `object-contain` (letterboxed, never cropped or stretched) and
images use `object-cover` inside a fixed `aspect-video` box. **Verified**
with fixtures of known shape (a circle on a coloured field): in the 390px
screenshot every circle stays a circle, the portrait video is
pillarboxed inside the 16:9 box, and all six measured media boxes were
340 x 191 (ratio 1.778).

**15. "Add skill" intermittently stuck on "Adding" (framework race).**
On Next 16.2.12 the first Server Action after a navigation in the admin
sometimes never resolved on the client: 40 to 60 percent of runs stuck,
with identical server payloads in good and bad runs. Characterised, not
root-caused: it correlated with the `await auth()` call in
`src/app/admin/layout.tsx`. Upgrading to Next 16.4.3 (pinned, with
`eslint-config-next` 16.4.3) removed it: the diagnostic page ran 40 of 40
OK and the real Skills flow ran 30 of 30 OK. The empirical result is
verified; the underlying cause is **not** identified, and the fix has not
been observed on Vercel yet. The legacy e2e suites also had stale
selectors (skills default status is Draft, two `input[name=name]` on one
page, delete buttons labelled by `aria-label`); those were test bugs, not
app bugs, and were corrected. After the upgrade these passed: e2e (10),
race condition, skills (7), testimonials (6), upload (401/422/503), login
fix, role security (7 SQL injection payloads blocked, ADMIN sees no
delete buttons), XSS/JWT, cookie flags and open redirect, `e2e_media` (89)
and `e2e_profile` (62).

**16. Server Actions trusted `localhost` origins in production
(security bug).** `next.config.ts` set
`serverActions.allowedOrigins` to `localhost:3100` and `localhost:3000`
unconditionally. `allowedOrigins` only adds trusted origins on top of the
same-host rule, so a production build accepted `Origin: http://localhost:3000`
on an authenticated delete. **Reproduced** before the fix (HTTP 200, row
deleted) and **verified** after (HTTP 500 "Invalid Server Actions
request", row kept). The list is now empty in production and only
populated outside it. Full result table in `SECURITY.md` (CSRF row).


**17. Em dashes in rendered text (copy rule violation).** The standing
rule is no em dashes in copy, but the page `<title>`, the OpenGraph and
Twitter titles (`src/app/layout.tsx`), the admin overview's empty average
rating tile and two Server Action error messages still used them. Replaced
with `|`, `N/A` and a colon. **Verified**: `curl` of the homepage shows
`<title>Mohamad Aditya Subagja | Software Engineer &amp; Visual Designer</title>`
and the same in `og:title`; tsc, eslint (`--max-warnings=0`) and the
production build pass; the Projects, Skills, Testimonials, role/SQL
injection, media (89), profile (62) and CSRF suites were re-run afterwards
and pass. Em dashes remain only in code comments and server log lines,
which are not user-visible copy.


**18. Ember hero ran past the screen edge at 320 px, and long labels or
words widened the page (layout bugs found by the editable-words stress
test).** The Ember hero grid had no explicit single column, so its widest row
set the column width; heading and intro ran past the screen edge, hidden by the
section's `overflow-hidden`, so the older overflow check never saw it.
Separately, a 40-character button label did not wrap, and a 36-character
unbroken word in a heading, eyebrow, footer line or card widened the page in
every template (9 of 60 passes on the first run). **Fixed:** `grid-cols-1` and
`min-w-0` on the Ember hero, buttons wrap a label longer than their container,
`overflow-wrap: anywhere` on `body`, a wrapping footer copyright line.
**Verified:** `e2e_copy_stress.py` 180 of 180 (12 templates at 320, 390, 768,
1024 and 1440 px with default texts, maximum-length texts and unbroken words);
`e2e_templates` 127, `e2e_appearance` 40, `e2e_admin_ui` 35, `e2e_profile` 62,
`e2e_media` 89 and `e2e_copy` 322 all re-run afterwards and pass.

**19. The share image the page pointed at did not exist.** The metadata named
`/og-image.png`, which returned 404, so every link preview was blank, and the
favicon had no PNG form. **Fixed:** `opengraph-image`, `twitter-image`, `icon`
and `apple-icon` are generated from the live brand name, role and tagline.
**Verified:** all five URLs answer 200 with the right type and a 1200 x 630 PNG.
**Not verified:** a real social preview (Facebook, LinkedIn, X) was not fetched.

**20. Parallax did not move (found by the first scroll test).** A CSS view
timeline binds to the nearest ancestor that is a scroll container; the project
card and its image frame were `overflow: hidden`, which is one, so the timeline
sat at 50% and the image never drifted while still being scaled up 12%.
**Fixed:** `overflow-clip` on both. **Verified:** the image transform differs
between two scroll positions in the grid and the depth layouts. The hero
portrait gets no parallax (all hero sections are `overflow-hidden`).

**21. No panel was blurred in Chrome, Edge or Firefox (found while looking at a
scroll screenshot).** The `.glass` rule wrote both `backdrop-filter` and
`-webkit-backdrop-filter`, and the production CSS minifier kept only the
prefixed one, which only Safari reads. In the other browsers every card was a
flat translucent panel and the sticky bar let page text show sharply through it.
**Fixed:** the unprefixed property alone is written; the compiled rule now has
both. **Verified:** compiled CSS inspected; computed `backdrop-filter` on a
panel is no longer `none`; all seven older suites pass afterwards. **Open, and
measured:** the blur makes desktop-size scrolling in software rendering slower
(median frame 16.7 to 33 ms). Not measured on a real GPU.

**22. Hydration error for visitors who prefer reduced motion (found when a stress
run left the call-to-action band switched on).** With the band on and two or
more skill categories, the typed words in `TypewriterText` chose between "typing
with a cursor" and "plain text" from framer-motion's `useReducedMotion`. That
hook answers with the visitor's real setting on the very first client render,
while the server cannot know it, so the first client tree had no cursor span and
React threw error #418 and re-rendered the whole page on the client.
**Reproduced** before the fix (reduced motion: one `#418`, normal motion: none).
**Fixed:** a `useSyncExternalStore` on `prefers-reduced-motion` whose server
snapshot is `false`, the same pattern `DraggableGallery` uses, so hydration
matches and the real setting applies right after. **Verified:** reduced motion
now gives no error and no cursor; normal motion keeps the cursor; two checks
added to `e2e_scroll.py` (105 of 105); all older suites re-ran green. The same
sweep found no other render that depends on a client-only value.

**23. Placeholders visible to visitors.** The education entry showed "Your
Institution Name" and the GitHub icon pointed at `https://github.com/` itself.
**Fixed:** the education entry is seeded as a draft (visitors never see it until
it is edited and published on `/admin/experience`) and the GitHub link now starts
blank, which hides the icon until the admin adds a profile URL on
`/admin/content`. README lists both. **Still the admin's to do:** write the real
school, publish the entry, add the GitHub URL, and check the guessed LinkedIn
address.

**24. Fixed-position elements trapped by the working blur (checked after #21).**
Once `backdrop-filter` started working, any `position: fixed` element inside a
blurred panel would have been positioned against that panel instead of the
screen. A scan of every computed-style ancestor chain found none, on 12
templates at 390 and 1440 px (menu open and scrolled), 13 admin routes at 390
and 1440 px (command palette open), and the admin drawer at 320, 390 and 768 px.
The scan was checked against a deliberate trap and detected it.

**25. Restoring an earlier asset version failed every time (found by the first
Asset Manager browser run, not by the type checker).** The query that reads a
stored version selected the columns of the live table, which Drizzle refuses at
run time ("the table is not part of the query"); the admin saw "The version could
not be restored". **Fixed:** the version query selects the version table's own
columns. **Verified:** `e2e_assets.py` replaces a picture, restores version 1,
checks the markup is the first picture again and that what was live became a new
version.

**26. The sandbox policy of served assets was not in effect (found by the same
run).** `/api/assets/<slug>` sent `default-src 'none'; sandbox`, but the site-wide
`frame-ancestors 'none'` header in `next.config.ts` replaced it, so a served SVG
carried only the framing rule. The sanitiser still removes scripts, so nothing
was exploitable, but the second layer was missing. **Fixed:** a later rule for
`/api/assets/:path*` (the last matching rule wins) carries the full policy.
**Verified:** the response header is asserted in `e2e_assets.py`.

**27. Skills without a technology logo left uneven rows.** With logos on, a skill
such as "REST API Design" or "PLC Programming" had no icon and its name sat left
of its neighbours. **Fixed:** a skill with no logo takes a built-in line icon from
its words (API, PLC, IoT, CI/CD, design system, brand) and none when nothing
matches. A skill added later with an unrecognised name still shows no icon; the
admin can pick one. **Verified:** `check:assets` (8 new checks) and screenshots of
all four layouts in light at 1280 px and in dark at 390 px.

**28. Sketch, Cape and Float showed no GitHub, LinkedIn or Instagram link
(found by `e2e_copy.py` on Sketch; a regression from the section-arrangement
work).** The "wordmark" footer received the list of profile links and WhatsApp
but never drew it, and these three templates have no other place that shows
them, so a visitor could not reach the profiles at all. **Fixed:** the footer
lists the e-mail address, each profile link and WhatsApp (profile links open in
a new tab with `rel="noopener noreferrer"`), wrapping on a phone. **Verified:**
`e2e_copy.py` 366 of 366, a new `e2e_layouts.py` check (103 of 103) that every
template exposes the three profile links, and screenshots of the footer at 390
and 1440 px. The new layout check was written after the fix; it has not been run
against the broken build.

**29. The copy, stress and scroll suites covered 12 of the 14 templates.** Float
and Showcase, the two newest, were not in their lists, which is how entry 28 went
unseen on Float. **Fixed:** the three suites now run all 14 (`e2e_copy` 366,
`e2e_copy_stress` 210, `e2e_scroll` 111, all passing). The GitHub link is blank by
default on purpose (the real profile address is not known and a link to
github.com itself would be wrong), so the suites set one before checking it.

**30. Contact form fields were light on a light surface on band contact
sections (found while checking the five newest templates).** Fields took a fixed
light fill while the band, or a translucent panel on it, supplied dark text.
**Fixed:** the field fill and border are a tint of `--color-text`, so they follow
whatever surface the section or card gives them (`template-sections.css`).
**Verified:** the 19-template suite (axe A and AA in light and dark) and the
static contrast gate. Text over gradients or images is reported by axe as "needs
review" and is covered by the static gate, not by axe.

**31. Lineup's figures used a description list with the wrong children** (axe
`definition-list`). **Fixed:** a list of items, same look. **Verified:** axe in
the suite.

**32. Folio's showcase caption fell under 4.5:1.** White at 90% opacity on the
primary blue. **Fixed:** full strength.

**33. The call-to-action band moved the page on a phone.** The typed sentence
changed its number of lines while it typed: layout shift 0.11 at 360 px on one
template. **Fixed:** the band reserves the height of the longest sentence.
**Verified:** worst shift on that page about 0.02. Layout shift is still not
zero everywhere: the worst lab value across the 19 templates was 0.0235
(Glacier, light, 360x800), with Lineup and Meadow around 0.015 to 0.018 at phone
size.

**34. The Template Manager had accessibility failures** (the NOT STARTED badge
under 4.5:1 in light mode, links told apart by colour only, horizontally
scrolling tables that a keyboard could not reach). **Fixed:** darker badge text,
underlined links, focusable labelled scroll regions. **Verified:** 448 of 448.

**35. Content in the last stretch of a page could stay hidden.** A second
IntersectionObserver with no root margin now reveals it. This is a reasoned
fix: two failures that looked like it turned out to be the test scrolling too
early, so no failing page was confirmed.

**36. Four dependency advisories in the production tree.** `next` 16.4.3, `zod`
4.4.3, `nanoid` and `source-map-js`. None was reachable in this code as far as
reading it shows; all four were patched one package at a time (`next` 16.4.6,
`zod` 4.6.7, `nanoid` 3.3.20, `source-map-js` 1.2.2), with two small code changes
for the zod update (a bound on the section order lists, explicit messages on the
contact route). **Verified:** compiled CSS byte-identical, HTML of the 19
templates identical, contact route 50 of 50 identical, suite and admin checks
rerun, `npm audit --omit=dev` 0. A plain `npm audit` still lists 13 advisories in
development tooling, left for a decision. Details and residual risk: `SECURITY.md`.

**37. Intermittent layout shift on `cobalt` (FIXED 2026-11-19, IMPLEMENTED and
TESTED by hand).** Found while rerunning the suite for entry 36: three runs
failed the 0.1 limit with 0.11 to 0.13 at 768 and 390 px. It did not come from
the dependency update (the old dependencies behave the same). The cause was the
shared fallback faces, measured on lowercase text, against `cobalt`'s capital
heading and serif italic: the hero block moved when the web fonts arrived.
`cobalt` now has three fallback faces of its own, measured on its real text
(`src/app/font-fallbacks-cobalt.css`, generated by `npm run fonts`), named only
in its own font stacks. Nothing shared and no other template changed, and the
final look is pixel-identical. Measured: 0.1260 to 0.0029 (390x844) and 0.0654
to 0.0061 (768x1024) with the fonts forced to arrive late; 90 natural loads of
the three failing cases, worst 0.0066; suite 280 of 280. See `QUALITY-GATE.md`.

**38. Open: three more intermittent findings (not fixed, found while checking
entry 37).** `arcade` has an intermittent layout shift of about 0.147 at 390x844
(same class of cause as `cobalt`, old build too); the scroll-reveal check fails
now and then at 1440x900 on `sendapp`, `cape` and `ember` (old build too; it
appears to be a test-timing effect plus a small gap in the shared `Reveal` for
nodes a fast scroll jumps over); and the shared fallback generator writes
override values that are too large for heavy and italic faces, which `cobalt` no
longer uses. They wait for a decision because each touches a delivered template
or a component shared by all templates. See `QUALITY-GATE.md`, open findings.
Updated 2026-11-20: see entries 39 and 40.

Test-harness faults found on the way (not product bugs): an instant scroll
skipped the observer for nodes it jumped over; a smooth scroll that had not
finished left the last nodes pending; headings inside a scroll strip were
reported as running off screen; a run killed by the sandbox left stress text in
the database twice (restored from the seed files). The checks were fixed, not
loosened.

**39. `arcade` layout shift, scroll-reveal failures and generator audit (2026-11-20, IMPLEMENTED and TESTED by hand, not VERIFIED).**
`arcade` now has two fallback faces of its own, measured with HarfBuzz on its
real text (`src/app/font-fallbacks-arcade.css`, generated by `npm run fonts`),
named only in its own font stacks. With the fonts forced late: 0.1473 to at
most 0.0064 over 30 loads at the five suite viewports; natural loads at 390x844
old build 3 of 30 above 0.05, new build 0 of 30; 10 of 10 screenshots
pixel-identical. Narrow width windows remain when the fonts are forced late
(328, 392 and 1080 px); no single factor removes them. The three scroll-reveal
failures came from the test routine (a smooth scroll that jumped past nodes
between two frames), not from `Reveal`; the routine is fixed, two jump checks
were added to the suite and to `cypress/e2e/scroll.cy.ts` (not run). The shared
fallback generator was audited and not changed: heavy and italic faces carry
override values off by up to 8.9 %, and `glacier` (0.2474 at 768x1024) and
`voltage` (0.1012 at 1440x900) shift above 0.1 when the fonts are forced late.
See `QUALITY-GATE.md`.

**40. Open: the typed line of the call-to-action band (found 2026-11-20, not
fixed).** The invisible copies that reserve the band's height do not include the
typing caret, so for a 5 px range of widths the live line wraps to a second line
and the section below moves 28 px, every cycle. All 17 templates that show the
band have such a range (`meadow` at 389 to 393 px, which the suite's 390 px
viewport hits). Proposed repair: one element in the shared `CtaBand`; it waits for
approval. See `QUALITY-GATE.md`, open finding 1.

Whenever code changes in a way that affects something in this file or
`docs/DESIGN.md`, both should be updated in the same pass, not left to
drift. This file was last verified against the repository state
described in the conversation up to and including the Projects CRUD
build and the em-dash copy cleanup.
