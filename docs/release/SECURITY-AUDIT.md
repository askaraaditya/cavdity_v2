# Security audit of the release candidate

## Update for the release of 2026-12-11 (read this first)

Subject of this update: `cavdity-portfolio-production.zip` of 2026-12-11, which adds admin account security, an upload content check, two response
headers, an empty first-run state and a sidebar fix. The sections below it (the updates of 2026-12-09, 2026-12-07 and 2026-12-03 and the audit
of 2026-11-29) are kept unchanged; their file counts and the clean build and smoke test they mention describe those archives, not this one.

What changed since the release of 2026-12-09 (a recursive comparison of the working tree with the extracted previous archive, documents,
evidence and tests aside): the admin sign-in and account security code (`src/auth.ts`, `src/proxy.ts`, `src/lib/security/`, `src/lib/actions/auth.ts`,
`src/lib/actions/security.ts`, `src/app/admin/security/`, `src/components/admin/security/`, the login form, the sidebar, the admin field and the
admin navigation), `src/lib/env.ts`, the upload route and `src/lib/upload-signature.ts`, the database schema, migration `0013_account_security`
and the seed, `next.config.ts` (two response headers), one script entry in `package.json`, `scripts/admin-reset-password.ts`,
`scripts/quality-gate.mjs`, `.github/` and `.env.example`. `package-lock.json` is identical: no dependency changed. No public page, template,
component, design token, font or public API changed.

| Check in this pass | Result | Status |
|---|---|---|
| `npm audit --omit=dev` (static gate on the final tree, 2026-12-11) | 0 vulnerabilities | VERIFIED |
| Static gate on the final tree (typecheck, lint, design, contrast, svg, assets, fonts, font registry, font display, unit tests, audit) | 11 of 11 passed; 58 unit tests, 24 of them new for account security, upload signatures and configuration | VERIFIED |
| Production build of the final tree | Compiled with no warning | VERIFIED |
| Account security through the real pages (`account-security`) | 68 of 68: password change signs other devices out, a copied cookie is refused after sign-out, two-step codes computed independently, replay refused, recovery code works once, exactly five code attempts, a flood of direct requests to the sign-in route, activity log | VERIFIED |
| Password reset command (`reset-password-cli`) | 15 of 15: unknown account, weak password, good reset, sessions cleared, two-step kept, `--disable-two-step`, no password in the output | VERIFIED |
| Upload content check (`upload-guard`) | 10 of 10 against the running server; a real upload to the media service was not run | VERIFIED for the check, NOT VERIFIED against the service |
| Sidebar reach (`sidebar-reach`) | 12 of 12: Sign out stays inside the viewport and the last link scrolls into view at 1440x900, 1280x720 and 1024x600 | VERIFIED |
| Admin flows | `admin-sections` 85 of 85, `manager-actions` 35 of 35, `manager-mobile` 480 of 480 (15 pages), and the dark mode repeat of `admin-sections` (85) and `manager-mobile` (480) | VERIFIED |
| Empty first-run state | 266 of 266: 19 templates at 1440 and 390 px with no published project | VERIFIED |
| Response headers on `/` and `/admin/login` (curl) | `Strict-Transport-Security` (no `includeSubDomains`, no `preload`), `Permissions-Policy`, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy` present | VERIFIED for presence; browser behaviour over HTTPS not observed |
| 19-template browser, regression and stress steps | Carried from the release of 2026-12-09, not re-run: no public file changed (see `docs/release/gate-report.json`) | CARRIED |
| Secret scan of the release tree and of the archive | Run on the finished archive; the result is given with the delivery, not written here because the archive cannot contain its own scan. A scan of the evidence folder of this release found none of the admin password, `AUTH_SECRET`, the database URL or the admin e-mail | see delivery |
| Security headers and anonymous redirects on a build made from the extracted archive | Run on the finished archive, same reason | see delivery |

Section 5 below lists the findings as recorded in the earlier audit; the table that follows states where each one stands in this release.

How the findings of section 5 stand after this pass:

| Id | Status after this pass |
|---|---|
| S-01 | Owner action still required. The Security page (`/admin/security`) now shows a checklist of the settings the owner must make; it cannot know the public contact e-mail's relation to the login on a live site |
| S-02 | Largely closed. Built and tested: password change with a policy (12 characters or more, at most 72 bytes, common passwords, e-mail and name refused), TOTP two-step sign-in with replay protection and eight one-time recovery codes, a list of signed-in devices with per-device sign-out, an activity log, and a command-line password reset. Not built: forgot-password by e-mail and a QR code for the authenticator (the secret is typed in). A leaked password can now be revoked from the UI |
| S-03 | Open and unchanged. A strict nonce-based script policy is deferred; it has to be tested on all 19 templates |
| S-04 | Header part closed: `Strict-Transport-Security` and `Permissions-Policy` are sent (presence verified with curl). NOT VERIFIED: how a browser treats HSTS over a real HTTPS host. The site uses none of the browser features the second header switches off (a search of `src` found no use) |
| S-05 | NOT VERIFIED. The `Secure` cookie flag cannot be observed without HTTPS |
| S-06 | Partly closed. Uploads are now checked by file signature (unit tests and `upload-guard`, 10 of 10). A real upload to the media service was never run |
| S-07 | Open and unchanged. Delete actions need `SUPER_ADMIN`; create and edit are open to every admin |
| S-08 | Closed for new installations: the seed no longer creates example projects (`SEED_EXAMPLE_PROJECTS=true` brings them back for a demo). An existing database keeps whatever it holds; the empty state of the public site was verified on all 19 templates |
| S-09 | Open and unchanged (development tooling only; the production audit reports 0) |
| S-10 | A workflow (`.github/workflows/quality.yml`) and `.github/dependabot.yml` are written. They were never run on GitHub, so they are NOT VERIFIED |

New findings of this pass:

| Id | Finding | Status |
|---|---|---|
| S-11 | Adding the Security item made the admin sidebar list taller than a 900 px viewport and pushed the account footer (the "Admin" label, theme toggle and Sign out) out of reach. The axe contrast check on 8 manager-mobile pages caught it | Fixed: the nav scrolls and the footer stays pinned; `sidebar-reach` guards it |
| S-12 | `.env.example` said that changing `AUTH_SECRET` turns two-step off. The code makes the sealed authenticator secret unreadable instead: codes stop working, recovery codes still work | Comment corrected; `DEPLOYMENT.md` explains the way back (`npm run admin:reset-password -- --email <address> --disable-two-step`) |
| S-13 | The sign-in limits are kept in process memory. On a host that runs several instances, or restarts them often, the limit is per instance and weaker | Open; written in `docs/SECURITY.md` and `DEPLOYMENT.md`. A shared store would close it |
| S-14 | Sessions from before this release carry no device id and are refused | By design: every admin signs in again once after the upgrade |

Owner actions of section 6 still apply, with these changes: sign in once after the upgrade, then change the password and turn on two-step sign-in at
`/admin/security`; keep the authenticator secret and the recovery codes somewhere safe (they are shown once); and set `AUTH_SECRET` to 32 or more
characters. Example projects are no longer created by the seed.
This is a self-audit, not an independent penetration test, and the account security code was written and reviewed by the same party. The release
verdict is in `docs/release/QUALITY-REPORT.md`; it covers the quality gate (Chromium, lab) and is not a security certification.

---

## Update for the release of 2026-12-09 (earlier release, kept)

Subject of this update: `cavdity-portfolio-production.zip` of 2026-12-09, which refits five font fallback figures. The sections below it (the
update of 2026-12-07, the update of 2026-12-03 and the audit of 2026-11-29) are kept unchanged; their file counts and the clean build and smoke
test they mention describe those archives, not this one.

What changed since the release of 2026-12-07 (a recursive comparison of the working tree with the extracted previous archive): the figures of five
entries in `scripts/font-registry.mjs`, the generated stylesheet `src/app/font-fallbacks-roles.css` (only five font families differ), and
documents and evidence. No other file under `src`, `scripts`, `tests` or the project root differs. `package.json` and `package-lock.json` are
identical: no dependency changed. No authentication, authorisation, upload, validation, header, database or API code changed, and the admin
flows were therefore not re-run on this build.

| Check in this pass | Result | Status |
|---|---|---|
| `npm audit --omit=dev` (static gate on the final tree, 2026-12-09) | 0 vulnerabilities | VERIFIED |
| Static gate on the final tree (typecheck, lint, design, contrast, svg, assets, fonts, font registry, font display, unit tests, audit) | 11 of 11 passed | VERIFIED |
| Regression and stress suites on the five templates whose CSS changed | 1260 and 200 checks, 0 failed | VERIFIED |
| Admin flows | Not re-run on this build: no admin or server code changed (previous run: `admin-sections` 85 of 85, `manager-actions` 35 of 35, `manager-mobile` 448 of 448, and the dark mode repeat) | NOT RE-RUN |
| Secret scan of the release tree and of the archive | Run on the finished archive; the result is given with the delivery, not written here because the archive cannot contain its own scan | see delivery |
| Security headers and anonymous redirects on a build made from the extracted archive | Run on the finished archive, same reason | see delivery |

Findings S-01 to S-10 below are unchanged and still open; this pass did not close any of them. Owner actions of section 6 still apply.
This is a self-audit, not an independent penetration test. The release verdict is in `docs/release/QUALITY-REPORT.md`; it covers the
quality gate (Chromium, lab) and is not a security certification.

## Update for the release of 2026-12-07 (earlier release, kept)

Subject of this update: `cavdity-portfolio-production.zip` of 2026-12-07, the per-element font fallback release. The sections below it
(the update of 2026-12-03 and the audit of 2026-11-29) are kept unchanged; their file counts and the clean build and smoke test they
mention describe those archives, not this one.

What changed in the code since the release of 2026-12-03 (a full `diff -r` of the two source trees): the figures of the font fallback
faces of 28 hero elements and their generator and check (`scripts/font-registry.mjs`, `scripts/generate-font-fallbacks.mjs`,
`scripts/check-font-registry.mjs`), one new generated stylesheet (`src/app/font-fallbacks-roles.css`) and its import in `src/app/layout.tsx`,
a static `data-fb` attribute with a fixed string literal on the hero elements of 13 template components, `HeroBits.tsx`, `ui/SplitWords.tsx`
and `sections/Hero.tsx` (the value is never taken from the database or from user input), one unit test file and the documents.
`package.json` and `package-lock.json` are identical: no dependency changed. No authentication, authorisation, upload, validation, header,
database or API code changed. The tests under `tests/quality` and `tests/regression` are identical to the previous archive.

| Check in this pass | Result | Status |
|---|---|---|
| `npm audit --omit=dev` (static gate on the final tree, 2026-12-07) | 0 vulnerabilities | VERIFIED |
| Static gate on the final tree (typecheck, lint, design, contrast, svg, assets, fonts, font registry, font display, unit tests, audit) | 11 of 11 passed | VERIFIED |
| Admin flows on the final build, site saved as `showcase` light: anonymous gates, forged template value, forged section order, hostile markup and over-long input, real admin forms | `admin-sections` 85 of 85, `manager-actions` 35 of 35, `manager-mobile` 448 of 448 | VERIFIED |
| The same flows with the site saved as `atelier` in dark mode | `admin-sections` 85 of 85, `manager-mobile` 448 of 448 | VERIFIED |
| Regression and stress suites, 19 templates | 4762 and 760 checks, 0 failed | VERIFIED |
| Source patterns (`any`, `innerHTML`, `eval`, `document.write`, `TODO`, `FIXME`) | The static gate (typecheck, lint, design check) passes; no source file other than the ones listed above changed | VERIFIED |
| Secret scan of the release tree and of the archive | Run on the finished archive; the result is given with the delivery, not written here because the archive cannot contain its own scan | see delivery |
| Security headers and anonymous redirects on a build made from the extracted archive | Run on the finished archive, same reason | see delivery |

Findings S-01 to S-10 below are unchanged and still open; this pass did not close any of them. Owner actions of section 6 still apply.
This is a self-audit, not an independent penetration test. The release verdict is in `docs/release/QUALITY-REPORT.md`; it covers the
quality gate (Chromium, lab) and is not a security certification.

---

## Update for the release of 2026-12-03 (earlier release, kept)

Subject of this update: `cavdity-portfolio-production.zip` of 2026-12-03, the font parity remediation release. The text below the line
"Audit of 2026-11-29" is the audit of the earlier archive, kept unchanged. Its figures (601 files, the "Subject" line, the clean build
and the smoke test) describe that archive, not this one.

What changed in the code since the audit of 2026-11-29 (a full `diff -r` of the two source trees): the figures of the font fallback faces
and their generator (`scripts/font-registry.mjs`, `scripts/generate-font-fallbacks.mjs`, `src/app/font-fallbacks.css`,
`src/app/font-fallbacks-cobalt.css`, `src/app/font-fallbacks-voltage.css`), the neutral values of the highlight variables in
`src/app/templates.css`, one class name in `src/components/admin/IconPicker.tsx`, the font parity spec, one test helper, one unit test
file and the documents. `package.json` and `package-lock.json` are identical: no dependency changed. No authentication, authorisation,
upload, validation, header, database or API code changed.

| Check in this pass | Result | Status |
|---|---|---|
| `npm audit --omit=dev` (static gate on the final tree, 2026-12-03) | 0 vulnerabilities | VERIFIED |
| Admin flows on the final build, site saved as `showcase` light: anonymous gates, forged template value, forged section order, hostile markup and over-long input, real admin forms | `admin-sections` 85 of 85, `manager-actions` 35 of 35, `manager-mobile` 448 of 448 | VERIFIED |
| The same flows with the site saved as `atelier` in dark mode | `admin-sections` 85 of 85, `manager-mobile` 448 of 448 | VERIFIED |
| Regression and stress suites, 19 templates | 4762 and 760 checks, 0 failed | VERIFIED |
| Source patterns (`any`, `innerHTML`, `eval`, `document.write`, `TODO`, `FIXME`) | The static gate (typecheck, lint, design check) passes; no source file other than the ones listed above changed | VERIFIED |
| Secret scan of the release tree and of the archive | Run on the finished archive; the result is given with the delivery, not written here because the archive cannot contain its own scan | see delivery |
| Security headers and anonymous redirects on a build made from the extracted archive | Run on the finished archive, same reason | see delivery |

Findings S-01 to S-10 below are unchanged and still open; this pass did not close any of them. Owner actions of section 6 still apply.
The release verdict is in `docs/release/QUALITY-REPORT.md` (NOT PRODUCTION READY: the font parity gate fails, which is a layout quality
finding, not a security finding).
That verdict was superseded by the release of 2026-12-07 above.

---

# Audit of 2026-11-29

Date: 2026-11-29. Subject: `cavdity-portfolio-production.zip` (601 files, Next.js 16.4.6, React 19.2.4, Node 22.23.4).
Method: checks run against this build in this environment (Chromium, local database, no real HTTPS, no real host).
Status words: VERIFIED means a test or scan in this pass produced the evidence named in the row. RECORDED means the claim comes
from `docs/SECURITY.md` (earlier passes) and was not run again here. NOT VERIFIED means no evidence exists.

This is a self-audit. No independent penetration test or third-party review was done, so nothing here is called PRODUCTION READY on
security grounds alone; the release verdict is in `QUALITY-REPORT.md`.

## 1. What leaves the building: the archive

| Check | Result | Status |
|---|---|---|
| Archive check (`scripts/check-archive.mjs`) | 601 files, one top-level folder, no `.env*` except `.env.example`, no `node_modules`, no `.next`, no key or certificate, no log, no Python bytecode, no credential pattern | VERIFIED |
| The check rejects a bad archive | A test archive holding `.env.local` and `__pycache__/a.pyc` failed with exit 1 and named both files | VERIFIED |
| Independent scan for secret values | Every value of the local `.env.local` (database URL, `AUTH_SECRET`, admin seed e-mail and password, auth URLs) and the local database password were searched in all files of the extracted archive. No password, secret or database URL was found. Two harmless matches: the `http://localhost:3100` auth URL in a test and a document, and the admin seed e-mail, which is the same address as the public contact e-mail in `src/lib/site-config.ts` | VERIFIED |
| Evidence archive | Built from result files, logs and screenshots of tests; checked with the same value scan before it was written | VERIFIED |
| `.env.example` | Names the variables only, no values | VERIFIED |

Finding S-01 (low): the admin login e-mail and the public contact e-mail are the same address, so a visitor can guess the admin login.
The password is not in the archive. Use another address for the admin account (see section 5).

## 2. Dependencies

| Check | Result | Status |
|---|---|---|
| `npm audit --omit=dev` (what runs in production) | 0 vulnerabilities, in the working tree and again in the folder extracted from the archive | VERIFIED |
| `npm audit` (everything) | 13 advisories (11 moderate, 2 high). Both high ones are transitive packages of the development tooling (`brace-expansion`, `js-yaml`, reached through the lint and build tooling). None is in the production dependency tree. Not fixed in this pass: the fixes need major version changes of the tooling, and the production audit is clean | VERIFIED (counts), RECORDED (triage in `docs/SECURITY.md`) |
| Lock file | `package-lock.json` is in the archive; `npm ci` succeeded in a clean folder in 60 s | VERIFIED |

## 3. Application checks run in this pass

| Area | What was done | Result | Status |
|---|---|---|---|
| Admin routes without a session | Anonymous requests to `/admin/templates/manager`, `/admin/templates/meadow`, `/admin/templates/compare` and the preview of a template | All redirect to the login with a callback URL; the preview is not drawn | VERIFIED (admin flow, 35 checks) |
| Forged form values | The template value changed to `x'; DROP TABLE site_settings;--` in the apply form | Refused with a validation message; the settings table and row unchanged | VERIFIED |
| Forged section order | An order naming sections a template has no design for | The unknown sections are dropped | VERIFIED |
| Markup in stored text | `<script>` and `<img onerror>` in a preset name, in service, pricing, process and FAQ titles | Shown as text, never run, no injected element, also in the admin lists | VERIFIED (admin flow, 85 and 35 checks) |
| Structured data | FAQ JSON-LD built from user text | `<` is escaped (`safeJson`), the block still parses as JSON | VERIFIED |
| Dangerous links | A `javascript:` link in a button field | Refused | VERIFIED |
| Over-long input | A 200-character preset name | Refused | VERIFIED |
| Source patterns | No `any`, no `innerHTML`, no `eval`, no `document.write`, no `TODO` or `FIXME` in `src`. `dangerouslySetInnerHTML` is used twice, only for JSON-LD, only through `safeJson`. `console.log` appears only in the seed command-line script | VERIFIED (search of the source) |
| Production smoke test, clean build | `/admin` and `/preview/*` redirect an anonymous visitor to the login; `/admin/login` 200; `robots.txt` disallows `/admin`; unknown page 404; no link to the admin in the public HTML; `X-Frame-Options: DENY`, `frame-ancestors`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` present; no `X-Powered-By` | VERIFIED |
| Regression and stress suites | 5522 checks over 19 templates, 0 failed (layout, navigation, content, long and hostile text) | VERIFIED |

## 4. Recorded in earlier passes and not re-run here

Password hashing with bcrypt cost 12; JWT sessions; login and contact rate limits (5 per minute per IP); Zod validation on every server
action; parameterised queries only (7 SQL injection payloads on the login form); stored XSS in project titles; JWT tampering; open
redirect; IDOR; CSRF on Server Actions with foreign and `null` origins; clickjacking fix; upload authorisation and type allowlist; SVG
sanitiser allowlist for the Asset Manager. Details and evidence: `docs/SECURITY.md`. Status: RECORDED.

## 5. Open findings and gaps (not hidden)

| Id | Finding | Severity | Status |
|---|---|---|---|
| S-01 | Admin e-mail equals the public contact e-mail | Low | Open; owner action below |
| S-02 | No password change, forgot-password, reset-password, 2FA, session list or device management in the admin. The only way to change the password is to write a new bcrypt hash into the `users` row. A leaked password cannot be revoked from the UI | Medium | Open. These are items of the project directive that are not built; each is a new feature with its own admin page and was not started in this quality pass |
| S-03 | Content-Security-Policy is `frame-ancestors` only; there is no `script-src` or `style-src`. XSS defence relies on React escaping and the checks above | Medium | Open (also in `docs/SECURITY.md`); a strict policy needs nonce handling for the framework scripts and the inline theme script and would have to be tested on all 19 templates |
| S-04 | No `Strict-Transport-Security` and no `Permissions-Policy` header from the app | Low | Open. HSTS is normally added by the host on HTTPS; NOT VERIFIED here because no HTTPS host was available |
| S-05 | The `Secure` flag of the session cookie was never observed over real HTTPS | Medium | NOT VERIFIED (plain HTTP only) |
| S-06 | Uploads are checked by declared type and size, not by file signature; a real Cloudinary upload was never run | Low | Open; NOT VERIFIED against the real service |
| S-07 | Role checks: delete actions need `SUPER_ADMIN`; create and edit are open to every admin. Only one admin account exists in practice | Low | Open |
| S-08 | `npm run db:seed` creates four example projects and the admin account. The projects are not real work | Content risk | Open; replace them in `/admin/projects` before sharing the site (listed in `DEPLOYMENT.md`) |
| S-09 | Two high advisories in development tooling (section 2) | Low for production | Open |
| S-10 | No automated dependency or secret scanning in CI (there is no CI) | Low | Open; `npm run quality-gate` runs the audit by hand |

## 6. Owner actions before the first deployment

1. Set a long random `AUTH_SECRET` and the real `DATABASE_URL`, `AUTH_URL` and site address in the host's environment, never in a file in the repository.
2. Use a long random `ADMIN_SEED_PASSWORD` and an admin e-mail that is not the public contact address; remove `ADMIN_SEED_PASSWORD` from the environment after the account exists.
3. Replace the four example projects with real work.
4. After deployment, log in over HTTPS once and check that the session cookie carries `Secure` and `HttpOnly` (closes S-05), and check the response headers of the live address (closes S-04).
5. Keep `.env.local` out of any archive, ticket, screenshot or chat. If it ever left the machine, change the database password and `AUTH_SECRET` and sign every admin out.

## 7. Not tested

Firefox, WebKit and Cypress runs; real devices; real HTTPS; real Cloudinary and Resend services; a third-party penetration test; load and denial-of-service tests; a strict Content-Security-Policy.
