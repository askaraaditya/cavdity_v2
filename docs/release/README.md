# Release documents, 2026-12-11

This folder describes the archive it ships in. Nothing in it was edited to improve a result.

| File | What it is |
| --- | --- |
| `QUALITY-REPORT.md` | The verdict and every step of the quality gate with status, time and test counts. Written by `scripts/render-quality-report.mjs` from `gate-report.json`; do not edit it by hand |
| `gate-report.json` | The machine-readable report the verdict is computed from. The steps of this release come from the result files and logs in `docs/evidence/final-validation/account-security-build/` (the final build); the 19-template browser, regression and stress steps are carried from the release of 2026-12-09 (`docs/evidence/final-validation/role-fallbacks-build/` and `residual-refit-build/`) and say so in their detail |
| `SECURITY-AUDIT.md` | The self-audit of the earlier archive with an update section for each release, the findings S-01 to S-10 and, in the update of 2026-12-11, where each stands and the new findings S-11 to S-14 |
| `RELEASE-MANIFEST.json` | The verdict, the blocking steps (none), what the archive contains and what it leaves out |
| `SHA256SUMS.txt` | The SHA-256 of every other file in the archive. Check it from the project folder with `sha256sum -c docs/release/SHA256SUMS.txt` |

## Verdict

**PRODUCTION READY**, by the rule of `scripts/render-quality-report.mjs`: PRODUCTION READY only when every mandatory step has PASSED.
All 45 mandatory steps passed (50 steps in all, 8913 of 8913 counted tests; the 5 other steps are NOT TESTED and are not mandatory).
The count includes the full run of 19 templates and the re-run of five templates of the release of 2026-12-09, which are therefore counted twice (see `QUALITY-REPORT.md`).

What this release adds to the release of 2026-12-09:

* Admin account security at `/admin/security`: password change with a policy, TOTP two-step sign-in with eight one-time recovery codes, a list of signed-in devices with per-device sign-out, an activity log, sign-in limits inside the sign-in itself, and a command to reset a password (`npm run admin:reset-password`). Tested through the real pages (68 of 68 and 15 of 15).
* A file signature check on uploads (10 of 10 against the running server; a real media upload was never run).
* `Strict-Transport-Security` and `Permissions-Policy` response headers (presence checked with curl).
* An empty first-run state: the seed no longer adds example projects, and the public site shows a readable empty message on all 19 templates (266 of 266).
* A sidebar fix found by the admin accessibility check: the account footer is no longer pushed out of reach (12 of 12).

## What the verdict covers and what it does not

* Covered: Chromium (Playwright chromium-1243) in lab conditions, one machine with software rendering, the 19 templates in light and dark mode.
* Carried, not re-run: the 19-template browser steps (`sweep`, `fonts-delayed`, `font-windows`, `font-parity`, `font-exceptions`, `font-preload`, `cta-typing`, `reveal`, `links`, `visual`), the regression suite (4762), the stress suite (760) and the five-template steps on the final build of 2026-12-09. A recursive comparison of this tree with the archive of 2026-12-09 shows no change in any public page, component, template, design token, font, stylesheet or public API, and `package-lock.json` is identical. If a public file changes, those steps must be re-run.
* NOT TESTED, never counted as passed: Firefox, WebKit, Cypress, real devices, other operating systems (the fallback figures were measured with the Arial of this machine) and field metrics (CrUX, RUM). Also NOT VERIFIED: real HTTPS (the `Secure` cookie flag and the browser use of HSTS), a real media upload, and the CI workflow and Dependabot file, which were written but never run on GitHub.
* The manager-mobile step lists 480 checks (15 pages). The gate run of the same build, before the 15th page (`/admin/security`) was added, had 448 of 448; the 480 runs were made by hand with the same command.
* The sign-in limits are kept in process memory, so on a host that runs several instances they are per instance. Every admin signs in again once after the upgrade (older sessions carry no device id). Changing `AUTH_SECRET` signs every admin out and makes authenticator codes unreadable; recovery codes still work (`DEPLOYMENT.md`, "Keamanan akun admin").
* The security findings are in `SECURITY-AUDIT.md`. S-02 (account security) is largely closed: forgot-password by e-mail and a QR code for the authenticator are not built. S-03 (strict script policy), S-05, S-06 (real upload), S-07 (create and edit open to every admin) and S-09 stay open. The self-audit is not an independent penetration test.
* Open before launch (owner actions, not gate): set the production environment (`AUTH_SECRET` of 32 or more characters, an https `AUTH_URL`, the database, the media account); use an admin e-mail that differs from the public contact e-mail; add real projects (a fresh seed has none); sign in once, then change the password and turn on two-step sign-in at `/admin/security` and keep the recovery codes.

## Added after the gate

`vercel.json` (a daily call to `/api/site-version`, so a free Supabase project is not paused after 7 days without visits) and the deployment notes in `DEPLOYMENT.md` and `docs/SECURITY.md` were added after the gate runs. Nothing under `src`, no test and no dependency changed. The cron job has not run yet (NOT VERIFIED until its first scheduled run in production).

## What is not in this folder

The archive cannot contain the result of checking itself. The archive check, the secret scan of the archive, the extraction into an empty
folder, `npm ci`, the clean production build, the production smoke test and the SHA-256 of the archive file are given with the delivery.
Each can be repeated: see "Verifikasi rilis di komputer sendiri" in `DEPLOYMENT.md`.

## Earlier releases

The release of 2026-12-09 (SHA-256 `c9e50cf42779d86dc4a15c79866712b53d0b9b628afd626543eea73fddc6f96b`) was PRODUCTION READY for Chromium on Linux. It refitted
five font fallback figures and had no password change, two-step sign-in, session revocation or reset command; this release replaces it. Its
evidence is kept in `docs/evidence/final-validation/residual-refit-build/` and `role-fallbacks-build/`.

The release of 2026-12-07 (SHA-256 `e23c3d77d87c2e4ead3ddc24d046944d9cff666dbb541020b0ed5f73fd4b1c82`) was also PRODUCTION READY, with five fallback elements
that still differed on the fitting harness's held-out grid.

The release of 2026-12-03 was NOT PRODUCTION READY (font-parity and font-windows failed). Its evidence is kept in
`docs/evidence/final-validation/fixed-final-build/` and `docs/evidence/font-parity/`.
