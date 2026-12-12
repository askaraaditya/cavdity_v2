# SECURITY.md

**Status:** ACTUAL (implemented section) + gap list (known limitations, not a target spec)  
**Dependency:** None for the implemented section. Gap items depend on decisions noted in ROADMAP.md.  
**Technical Debt / Known Issues:** See 'Known gaps' table, including the development-tooling advisories that remain open.  
**Evidence:** Per-row 'Verified how' column links each claim to a specific test or code location.  
**Related Files:** QUALITY-GATE.md, PRODUCT.md, ROADMAP.md  
**Verification:** Race-condition claim verified via race_condition_test.py; rate-limit and auth claims verified via e2e_test.py.  

*(No fabricated date/version number: this project has no git tags or CI-generated version yet, see QUALITY-GATE.md. Recency is tracked by which conversation turn last touched the file, not a calendar date, since no automated versioning exists.)*


Documents what's actually implemented. Not a wishlist — see
`docs/QUALITY-GATE.md` for the target checklist and gap analysis.

## Implemented and verified

| Measure | Where | Verified how |
|---|---|---|
| Password hashing (bcrypt, cost 12) | `src/db/seed.ts`, `src/auth.ts` | Code review; passwords never stored plain |
| Session management (JWT, Auth.js) tied to a revocable device session | `src/auth.ts`, `src/auth.config.ts`, `src/lib/security/accounts.ts` | e2e: login persists across pages, logout clears session. Each sign-in also writes an `admin_sessions` row whose id is carried in the JWT as `sid`; a request is accepted only while that row exists, belongs to the user and has not expired (7 days). **Tested** in `tests/admin-flow/account-security.py`: a cookie copied before sign-out is refused afterwards, and a token without `sid` is invalid |
| Supabase Data API closed on the production database | Production project `cavdity-portfolio`; `DEPLOYMENT.md`, "Database Supabase di production" | Row Level Security enabled with no policy on all 15 tables in `public`, `anon` and `authenticated` privileges revoked. The Supabase security advisor reports only the informational "RLS enabled, no policy" for each table (no warning or error), and a privilege query on the production database shows neither role can select, insert, update or delete on any table in `public`. NOT VERIFIED: a request with the public key from outside (the build sandbox could not reach the host) |
| Route protection (`/admin/*`) | `src/proxy.ts` | e2e: anonymous request redirects to login; re-protected immediately after logout |
| Rate limiting (login, contact form) | `src/lib/rate-limit.ts`, `src/lib/security/login-guard.ts` | Shared, bounded, sliding-window; 5 attempts/minute/IP on the contact form and on the sign-in form action. The sign-in itself (`authorize`, so a direct request to `/api/auth/callback/credentials` is covered) also limits per e-mail and address (10 per 15 minutes), per address (40), per e-mail (60), and authenticator code attempts per account (5 per 15 minutes, counted only after the password was right). State is in the memory of one process: with several server instances each counts on its own. **Tested**: 5 code attempts then the 6th refused; a flood of direct requests refused |
| Input validation | Every server action, `/api/contact` | Zod schemas, no unvalidated input reaches the database |
| Parameterized queries | All of `src/db/`, `src/lib/actions/`, `src/lib/queries/` | Drizzle ORM only, no raw SQL string concatenation anywhere in the codebase. **Actively tested**: 7 classic SQL injection payloads (`admin' OR 1=1--+`, `' UNION SELECT NULL...--`, `'; DROP TABLE users;--`, etc.) fired at the login form; all rejected with a generic "Invalid email or password," no auth bypass, no error leaking query structure. |
| Appearance and Template settings | `src/lib/actions/appearance.ts`, `src/lib/actions/templates.ts` | Admin session required; every field validated by Zod against the allowed values; the recommended layout is read from a server-side table, not the form. **Tested** with `x' OR 1=1--` in the template field and `1; DROP TABLE site_settings` in a boolean field: both rejected with "not valid", the table and row unchanged. The scroll fields (`scrollEffect`, `scrollIndicator`, `scrollDepth`, migration 0009) go through the same Zod enums; `x' OR 1=1--` as an effect and `ring; DROP TABLE site_settings--` as a progress style were both rejected and the row stayed unchanged (`e2e_scroll.py`) |
| Preview cookie | `src/lib/preview.ts` | httpOnly; honoured only for a request with an admin session. **Tested:** a forged `appearance_preview` cookie without a session changes nothing and shows no banner |
| Editable words | `src/lib/actions/copy.ts`, `src/lib/copy/validate.ts` | Admin session required to save; reset-all needs `SUPER_ADMIN`. The server validates the whole submission (same functions as the form), ignores unknown keys, strips control and bidirectional-override characters, accepts only https links and builds WhatsApp and mail links from validated digits and addresses. Texts are rendered by React as text; the JSON-LD block escapes `<`. **Tested** (`e2e_copy.py`): `<img onerror>` and `</script><script>` typed into texts render as plain words and the JSON-LD still parses; `javascript:` and `http:` links are rejected; `' OR 1=1 --` is stored as data; a save replayed without a session writes nothing; an ADMIN replaying the reset-all request does not wipe the texts |
| Experience entries | `src/lib/actions/timeline.ts` | Zod schema with length limits, uuid check on ids, delete needs `SUPER_ADMIN`. **Tested** with SQL-looking text (stored as data, table intact) and with malformed and unknown ids (404) |
| Asset Manager (uploads, pasted code, address import, served files) | `src/lib/assets/`, `src/lib/actions/assets.ts`, `src/app/api/assets/[slug]/route.ts` | Admin session on every action; delete needs `SUPER_ADMIN`; per-user rate limits on the check and the import. An allowlist sanitiser refuses scripts, handlers, `foreignObject`, `style`, outside references and entity declarations; stored markup is rebuilt from the cleaned tree and sanitised again on render and on serving; PNGs are parsed, CRC-checked and rebuilt without metadata; JSX and Vue are read as text and never run. The address import allows `https` and listed hosts only, resolves and refuses any non-public address, pins the connection, limits redirects, size and time. Served files carry `nosniff`, `default-src 'none'; sandbox; frame-ancestors 'none'` and a fixed content type; drafts are served only to a signed-in admin. **Tested** (`e2e_assets.py`, `check:svg`, `check:assets`): seven malicious SVGs, a fake PNG, an oversized file, six hostile addresses, tampered icon values (`asset:../../etc/passwd`, an unknown glyph, a missing asset), a name containing `<img onerror>`, wildcard characters in the search, traversal slugs, a draft requested by a visitor. A real defect found on the way: the global `frame-ancestors` header replaced the route's policy; fixed with a later `/api/assets/:path*` rule and asserted by the suite |
| Realtime endpoint | `src/app/api/site-version/route.ts` | Returns only an opaque MD5 fingerprint, never row data |
| Honeypot spam field | `src/components/ContactForm.tsx`, `src/app/api/contact/route.ts` | Hidden field bots fill, humans don't |
| Generic auth error messages | `src/lib/actions/auth.ts` | Never reveals whether an email exists in the system |
| `/admin` excluded from search indexing | `src/app/robots.ts`, `src/app/admin/layout.tsx` | Both `Disallow: /admin` in robots.txt and `noindex` meta on the whole admin layout |
| CSRF protection on mutations | Next.js Server Actions (framework-level Origin vs Host check) plus `serverActions.allowedOrigins` in `next.config.ts` (development only) | Framework behaviour, not custom code, but now **tested with real cross-origin requests**: foreign origins and `Origin: null` are rejected, see the CSRF row in "Security testing round 2" |
| Race-condition-safe writes | `src/lib/actions/projects.ts` | Reproduced the race directly against Postgres, fixed with proper error handling, verified with a real concurrent-request test (`race_condition_test.py`) |
| Environment secrets | `.env.local` (gitignored), `.env.example` | `DATABASE_URL`, `AUTH_SECRET`, `RESEND_API_KEY`, `CLOUDINARY_*` never hardcoded, never committed |
| Image and video upload authorization + validation | `src/app/api/upload/route.ts` | Requires an authenticated session (401 without one, verified). A `context` field selects a preset, each with its own server-side type allowlist and size cap: `testimonial-photo` (JPEG/PNG/WebP/GIF, 5MB), `project-thumbnail` (images, 8MB), `project-video` (mp4/webm/quicktime, 50MB); an unknown context falls back to the strictest image preset. Violations return 422, enforced before any upload attempt and verified against real requests. Fails with a clear 503 rather than a silent success when Cloudinary isn't configured (verified). The file is buffered in memory and sent to Cloudinary with `upload_stream`; it is never written to this server's disk (checked in the route source), so there is no local filename or path to traverse. **Not tested:** a successful upload against the real Cloudinary API (no credentials here). |
| Password policy and password change | `src/lib/security/password-policy.ts`, `src/lib/security/accounts.ts`, `src/lib/actions/security.ts` | 12 or more characters, at most 72 bytes (the bcrypt limit), not on a list of common passwords, not containing the e-mail or the name. Changing it asks for the current password (limited to 8 tries per 15 minutes), signs out every other device and is logged. **Tested**: unit tests and `account-security.py` |
| Two-step sign-in (TOTP) and recovery codes | `src/lib/security/totp.ts`, `secret-box.ts`, `recovery-codes.ts`, `accounts.ts` | RFC 6238 (HMAC-SHA1, 30 seconds, 6 digits, one step of drift) with replay protection (`totp_last_step`); the secret is stored sealed with AES-256-GCM under a key derived from `AUTH_SECRET`; 8 one-time recovery codes stored only as SHA-256 hashes, consumed atomically under a row lock. **Tested**: the RFC 4226 and RFC 6238 test values, replay, drift, wrong key, one-time codes (unit); setup, sign-in with a code, recovery code use, turning off (`account-security.py`, with codes computed independently in Python) |
| Device sessions and activity log | `src/lib/security/accounts.ts`, `src/app/admin/security/page.tsx` | The signed-in devices are listed with a label made from the browser and system (never the raw header); each can be signed out and the revocation applies to the very next request. Login, failed login, logout, password change, two-step changes, recovery code use and session revocation are written to `security_events` (the 15 newest are shown). **Tested** in `account-security.py` |
| Password reset command | `scripts/admin-reset-password.ts` (`npm run admin:reset-password`) | Needs access to the database, so it is the owner's tool, not a web page. Refuses an unknown account or a weak password and then changes nothing; on success signs every device out and logs the reset; `--disable-two-step` also clears the authenticator and recovery codes. The password is read without echo or from `ADMIN_NEW_PASSWORD` and is never printed. **Tested**: `tests/admin-flow/reset-password-cli.py` |
| Upload content check | `src/lib/upload-signature.ts`, `src/app/api/upload/route.ts` | The first bytes of the file must match the declared type (JPEG, PNG, GIF, WebP, MP4, QuickTime, WebM); a page, script or text file renamed to an image is refused with 422 before anything is sent on. **Tested**: unit tests and `tests/admin-flow/upload-guard.py` (10 checks). A real upload to the media service was never run |
| `Strict-Transport-Security` and `Permissions-Policy` headers | `next.config.ts` | `max-age=31536000` without `includeSubDomains` or `preload`; camera, microphone, geolocation, payment, USB and browsing-topics are switched off (the site uses none of them). Header presence **verified** with curl on `/` and `/admin/login`; how a browser acts on HSTS over HTTPS was not observed |

## Known gaps (not hidden, not yet fixed)

| Gap | Impact | Notes |
|---|---|---|
| No role-based authorization | Resolved for delete operations; still a gap for create/edit | `requireSuperAdmin()` now gates `deleteProject`, `deleteSkillCategory`, `deleteSkill` — verified with a real second `ADMIN`-role test user: delete buttons don't render in their UI, and the server action itself calls `requireSuperAdmin()` unconditionally as its first line (checked directly in source, not just inferred from the UI test). Create/edit actions still only check that a session exists, not role — any authenticated user can still create/edit content, just not delete it. |
| ~~No 2FA~~ Two-step sign-in is built | Optional, not forced: an admin who never turns it on still signs in with a password only | Authenticator app (TOTP) and recovery codes, see the table above. The `/admin/security` checklist flags it while it is off. No QR code is shown (the secret and the `otpauth` address are given as text). Authenticator codes stop working if `AUTH_SECRET` is changed; recovery codes keep working |
| ~~No password change, session or device management~~ Built. Still missing: forgot-password by e-mail | Password change, the device list with sign-out, an activity log and a command-line reset exist (table above). A lost password without access to the database cannot be recovered from the web | A mail-based reset would need a mail service and a token flow that is deliberately not added without a decision; the command `npm run admin:reset-password` is the supported route |
| No formal penetration test / third-party security audit | Everything above is self-verified, not independently reviewed | Per the project's own status rules, this means nothing here can be marked `PRODUCTION READY`, only `TESTED` |
| No CSP (Content-Security-Policy) header configured | XSS defense relies on React's default escaping, not a defense-in-depth header | Next.js supports this via `next.config.ts` headers; not yet added |
| No dependency vulnerability scanning in CI | `npm audit --omit=dev` is clean as of 2026-11-19 (see the section below), but it is run by hand; a full `npm audit` still lists 13 advisories in development tooling | Triaged and documented below; not automated, so a new advisory is only noticed when someone runs the command again |
| CI and Dependabot files exist but were never run | `.github/workflows/quality.yml` (static gate and a build against a Postgres service) and `.github/dependabot.yml` are written and parse as YAML | NOT VERIFIED: the repository has never been pushed to GitHub, so neither has run. Treat them as unproven until the first run |
| Login limits live in process memory | With several server instances (serverless) each instance counts attempts on its own, so the limits slow an attack down but do not cap it | A shared store (a database table or a key-value service) would be needed for a hard cap; not built |
| No secret scanning / SAST tooling | Relies on developer discipline (`.gitignore`, never hardcoding) rather than automated enforcement | Part of the CI/CD gap in `QUALITY-GATE.md` |

## `npm audit`: status after the dependency update (2026-11-19)

`npm audit --omit=dev` (the packages that run in production or are bundled into it) reports **0 vulnerabilities** after the update below. That is a scanner result, not a security review, and it does not make the project `PRODUCTION READY`. A plain `npm audit` still reports 13 advisories, all in development tooling; they are listed further down and were deliberately not touched.

### What was reported on 2026-11-17 and what was done

Four advisories were reported (1 moderate, 3 high). Each was read before anything was changed, the dependency update was done by hand, one package at a time, and the whole browser suite was run again afterwards. `npm audit fix` and `npm update` were not used: a dry run showed they would also pull in unrelated platform packages. A copy of `package.json`, the lockfile and the audit output taken before the change is kept outside the repository, so the change can be rolled back.

| Package | Before, after | Advisory and affected range | Reachable in this codebase? | What changed |
|---|---|---|---|---|
| `nanoid` | 3.3.16, 3.3.20 | GHSA-2v37-7h3g-55p8, high, before 3.3.18: a custom generator can loop forever when its size is zero | No. Build-time dependency of PostCSS; nothing in `src/` calls it. | Lockfile only (transitive patch release). |
| `source-map-js` | 1.2.1, 1.2.2 | GHSA-68fv-2mgg-jv7q, high, 1.0.0 to 1.2.1: event-loop denial of service through crafted source-map offsets | No. Build-time dependency of PostCSS and Tailwind; never loaded by the running server. | Lockfile only (transitive patch release). |
| `zod` | 4.4.3, 4.6.7 | GHSA-mrhx-c7xc-m3w5, high, before 4.6.6: memory exhaustion while validating oversized collections that have a size limit | Limited, see the residual risk below. | `package.json` range raised to `^4.6.7`, plus the two small code changes described next. |
| `next` | 16.4.3, 16.4.6 | GHSA-mfr8-8qww-v76h, moderate, 16.3.0 to 16.4.4: information disclosure across root params when `use cache` is combined with `unstable_cache()` | No. Neither `use cache` nor `unstable_cache` is used in `src/` or `next.config.ts`. | Exact pin raised to `16.4.6`. Patched anyway, because the pin is cheap and the same release train carried other fixes. |

How each version was chosen: the packages of the old and the new Next release were compared file by file. Peer dependencies, engines and declared dependencies are identical; the only bundled change is an internal one (a JWT helper inside Next's compiled folder is swapped for another), and the documentation changes touch no API this project uses. The lockfile was edited for the four packages above only, so no other package changed version and nothing was added or removed.

Two small code changes follow from the zod update:

- `src/lib/actions/sections.ts`: the order and hidden lists of the section arrangement form are now bounded with `.max(SECTION_IDS.length)`. From zod 4.6.6 an explicit size limit is checked before the elements are parsed, so a forged oversized list is refused cheaply. A real form never sends more than one entry per section.
- `src/app/api/contact/route.ts`: every limit now carries its own message. The text of a failed check is returned to the visitor, and the library's default wording changed between releases (the honeypot field would have said what to leave empty). The wording a visitor sees is unchanged for the cases the form can produce.

### Evidence that the update did not change the product

| Check | Result |
|---|---|
| Compiled CSS (all content-hashed chunks) before and after | Byte-identical |
| Server-rendered HTML of all 19 templates before and after | Identical after normalising build hashes. One template (`sendapp`) sometimes streams three inner sections as separate chunks; after resolving the streamed segments the page is identical. |
| Public contact route, 50 requests (valid, invalid, over-long, honeypot, wrong types, forged headers) | Same status and body as before the Next update |
| zod schemas, 2113 inputs against the old and the new library | 2109 identical; the 4 differences are wording of a message and the early size check |
| `tsc --noEmit`, `eslint . --max-warnings=0`, `check:design`, `check:contrast`, `check:fonts`, `check:svg`, `check:assets` | All clean (245, 3112 of 3112, 17 font families with fallback faces plus 10 template-specific faces, 120 of 120, 183 of 183) |
| `next build` on 16.4.6 | Succeeded on the first attempt. |
| 19-template browser suite | First run after the update: 5568 passed, 2 failed, both the intermittent layout shift on `cobalt`, which the old dependencies show too. After the `cobalt` font fix: 5567 passed, 3 failed, each one intermittent scroll-reveal check on `sendapp`, `cape` and `ember`, which the old build shows too (see `QUALITY-GATE.md`). Neither comes from the dependency update. Latest full run (2026-11-20, after the `arcade` font fix and the test-routine fix, `npm audit --omit=dev` 0): 5720 passed, 2 failed (`meadow` layout shift at 390x844, not security related). |
| Admin Services, Pricing, Process, FAQ flow; Template Manager actions; Template Manager pages | 85 of 85; 35 of 35; 448 of 448 |

### Residual risk and what was not done

- **zod, collections without a size limit.** npm's metadata lists 4.6.6 as the fix. The secondary sources found (the GitHub advisory page itself could not be opened from the test sandbox) say the early check only applies when a collection has an explicit limit. Where that is true, an unbounded array is still walked in full. In this project the only array fields are `points` (at most 12, enforced) and the two arrangement lists (bounded as of this update); the public contact schema has no collection at all; the admin forms need a login. The contact route still reads the request body without a size cap before parsing it, which is an older gap and is unchanged.
- **`eslint-config-next` is still 16.4.3** while `next` is 16.4.6. It is a lint-only package with no advisory against it; raising it can change lint rules, and the point of this pass was to change no behaviour. It can follow in a later pass.
- **Development-tooling advisories (not reported by `npm audit --omit=dev`, not changed).** A full `npm audit` lists 13 (11 moderate, 2 high), none in the production build: `brace-expansion` (GHSA-mh99-v99m-4gvg, GHSA-rgw5-rvv9-x895) and `minimatch` (GHSA-g3hv-75wg-m249) through the ESLint and typescript-eslint chain; `js-yaml` (GHSA-5p4m-2wfm-xmqj, GHSA-2883-xcg3-v3hh) through ESLint; `esbuild` (GHSA-67mh-4wv8-2f99, development server only) through `drizzle-kit`, where npm's only offered fix is a major downgrade of `drizzle-kit` and should not be taken. The first three groups have patch fixes, but they sit in the linter that gates every release, so they are left for an explicit decision.
- **Third-party sources.** The advisory texts were read through npm metadata, web search results and a comparison of the published packages, not through the GitHub advisory pages. The reachability statements above come from reading this repository, not from the advisories.
- **Build notice on 16.4.3.** The old Next version intermittently ended `next build` with a security notice about this advisory (the retry succeeded). The notice contained instructions addressed to an AI agent; they are tool output, not part of this project, and were not followed. It did not appear on the 16.4.6 build, which was run once.

## Security testing round 2 — real attacks attempted, with evidence

Everything below was actually executed against the running app in this
environment, not inferred from "we use React/Next.js so it should be
fine." Where a real bug was found, it was fixed and the exact same test
was re-run to prove the fix, not just assumed to work.

| Test | Method | Result | Evidence |
|---|---|---|---|
| **Clickjacking** | Served a real cross-origin attacker page (separate HTTP server, different port = different origin) with `/admin/login` in an iframe | **VULNERABLE, then fixed.** Before: login form loaded fully inside the iframe (19,524 bytes, real email/password inputs present). Added `X-Frame-Options: DENY` + `Content-Security-Policy: frame-ancestors 'none'` in `next.config.ts`. After: iframe fails to load (`chrome-error://chromewebdata/`, 39 bytes, no form). Same test, both states captured. |
| **X-Powered-By disclosure** | `curl -I` | Was present (`X-Powered-By: Next.js`), removed via `poweredByHeader: false` | Verified absent after fix via `curl -I \| grep -i x-powered-by` |
| **SQL Injection** | 7 classic payloads (`admin' OR 1=1--+`, UNION-based, `DROP TABLE`, etc.) fired at the login form | Not vulnerable | All rejected with generic error, no auth bypass |
| **Stored XSS** | `<script>...</script><img src=x onerror=...>` submitted as a project title AND description, checked on both the admin list and the live public homepage | Not vulnerable | Payload appears HTML-escaped (`&lt;script&gt;`) in page source on both pages; `window.__xss_fired` flags never set on either page |
| **JWT tampering** | Flipped a character in the session cookie's JWT value, then requested `/admin` | Not vulnerable | Tampered session rejected, redirected to `/admin/login` |
| **Session cookie flags** | Inspected cookies after real login | `HttpOnly: true` on all three Auth.js cookies (session-token, csrf-token, callback-url) | Confirmed via `context.cookies()`; `Secure` flag is `false` in this test environment because it's plain HTTP — **this specific flag has not been verified over real HTTPS**, stated as an open item, not assumed fine |
| **Open redirect** | `callbackUrl=https://evil-phishing-site.example.com` on the login URL, then completed a real login | Not vulnerable | Final URL after login was the app's own origin (`/`), not the attacker domain — Auth.js's built-in redirect callback rejected the external URL |
| **IDOR** | Authenticated request to `/admin/projects/00000000-0000-0000-0000-000000000000` (a well-formed but nonexistent UUID) | Handled gracefully, no data/stack-trace leak | `notFound()` UI rendered, no internal file paths or stack traces in the response body |
| **CSRF** (Server Actions) | Logged in as SUPER_ADMIN, then sent the real `deleteTestimonial` Server Action (`Next-Action` header, action id read from `.next/server/server-reference-manifest.json`) to a freshly inserted probe row, varying only the `Origin` header. A browser cannot send a custom-header request cross-origin without a CORS preflight, so this models the strongest request a cross-site page could cause. Script: `csrf_real.py`, run against a production build (`next start`) on Next 16.4.3 | **One real bug found and fixed; one case documented as not exploitable.** Control `Origin` = Host: HTTP 200, row deleted (proves the test can succeed). `Origin: http://localhost:8080`, `https://evil.example` and `Origin: null`: HTTP 500, "Invalid Server Actions request", row kept. **Bug:** `Origin: http://localhost:3000` was accepted (HTTP 200, row deleted) because `next.config.ts` listed localhost in `serverActions.allowedOrigins` unconditionally; now empty in production, re-run: HTTP 500, row kept. Result after the fix: 6 of 6 expected outcomes. | A request with **no** `Origin` header is accepted by Next.js (it is how non-browser clients and server-to-server calls look). Browsers always attach `Origin` to a cross-site POST, so this is not a browser CSRF path, and exploiting it needs the victim's session cookie in a non-browser client, at which point the session is already compromised. Stated as an accepted framework behaviour, not hidden. Separately, `/api/contact` is public and unauthenticated by design, so a cross-site POST to it is not a CSRF concern. |

**One real bug found, not a security hole but a correctness issue:**
`/admin/projects/{nonexistent-id}` returns HTTP `200` instead of `404`
(the not-found UI renders correctly, no data leaks, verified above under
IDOR) — this affects crawler/monitoring correctness, not security. Not
fixed in this pass; noted as a small open item.

## What was NOT tested (stated plainly, not silently skipped)

Per the review protocol's own checklist, several requested categories
don't apply to this codebase and testing them would produce fake
results:

- **Real Cloudinary upload**: validation, auth and the unconfigured
  path are tested (see the upload row above), but no successful upload
  against the real Cloudinary API has been run (no credentials here).
  Magic-byte sniffing of the file contents is not implemented: the
  allowlist checks the declared MIME type only, so a file whose bytes
  do not match its declared type is not detected here.
- **SSRF**: no server-side feature makes outbound requests to
  user-supplied URLs (the `liveUrl`/`repoUrl` project fields are stored
  and displayed as `<a href>` links, never fetched server-side).
- **CV Intelligence security testing** (PDF/DOCX parsing, OCR, password-
  protected files, etc.): the CV Intelligence feature itself doesn't
  exist yet (`Blocked by Dependency`, see `ROADMAP.md`). Cannot security-
  test a feature that hasn't been built.
- **Cross-browser testing** (Firefox, Safari, Edge): only Chromium is
  available in this environment (see `QUALITY-GATE.md`).
- **Full CSP** (script-src, style-src, etc. beyond `frame-ancestors`):
  a strict CSP requires nonce/hash handling for Next.js's hydration
  scripts, which hasn't been implemented or tested. Only the narrow,
  safe `frame-ancestors 'none'` directive was added in this pass.

