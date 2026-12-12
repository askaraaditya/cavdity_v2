# Account security build (2026-12-11)

Raw logs of the final build of the release of 2026-12-11. Nothing here was edited. No file here claims PRODUCTION READY; the verdict is computed
in `docs/release/gate-report.json` and written in `docs/release/QUALITY-REPORT.md`.

Status words: TESTED (Chromium, lab only), NOT TESTED, FAILED.

| File | What it is |
| --- | --- |
| `build.log` | `next build` of the final tree: compiled in 25 s, no warning |
| `static-gate.log` | The static gate on the final tree, run last: 11 of 11 (typecheck, lint, design, contrast, svg, assets, fonts, font registry, font display, 58 unit tests, `npm audit --omit=dev` with 0 vulnerabilities) |
| `static-gate.before-fixture-rename.log` | The static gate before three files were changed so that the archive scan no longer reads them as credentials (the CI workflow no longer sets a database password, and three test values were moved into named constants). Also 11 of 11; kept for the record |
| `gate-admin-flow-and-empty-projects.log`, `gate-suites.json` | The gate run of `empty-projects` and the admin flows (`admin-sections`, `manager-actions`, `manager-mobile`, `account-security`, `sidebar-reach`, `reset-password-cli`, `upload-guard`) on the final build. `manager-mobile` in this run had 14 pages (448 checks); the 15th page was added afterwards |
| `account-security.json`, `upload-guard.json`, `sidebar-reach.json`, `reset-password-cli.json`, `empty-projects.json` | The per-check results of the new suites |
| `manager-mobile-voyage-light.log` | `manager-mobile` with 15 pages, site saved as `voyage`, light: 480 of 480, run by hand with the gate's command |
| `manager-mobile-atelier-dark.log` | The same with the site saved as `atelier`, dark: 480 of 480. A first attempt stopped at sign-in because the login limit refused after many sign-ins from one address; the server was restarted and the run repeated, and only the repeated run is kept |
| `admin-sections-atelier-dark.log` | `admin-sections` with the site saved as `atelier`, dark: 85 of 85 |

A scan of this folder for the admin password, `AUTH_SECRET`, the database URL and the admin e-mail found none of them. The seconds of the by-hand runs
were not recorded. Interrupted runs (the sandbox was paused several times) are not kept and not counted.
