# Final validation runs, 2026-12-02: raw logs

Raw logs of the validation of the two final builds described in `docs/QUALITY-GATE.md`, section "Font parity remediation, fallback
calibration and the final runs". Nothing here was edited; failing runs are kept.

Status words: TESTED (Chromium, lab only), NOT TESTED, FAILED. No file here claims PRODUCTION READY.

| Folder | Build | Contents |
| --- | --- | --- |
| `first-final-build/` | the fallback calibrations of the pass, before the admin contrast fix | `f_<spec>.log.txt` and `.json` (Playwright output of `font-windows`, `font-preload`, `font-exceptions`, `fonts-delayed`, `font-parity`, `sweep`, `cta-typing`, `reveal`, `links`, `visual`), `su_<template>.log.txt` (regression suite), `ss_<template>.log.txt` (stress), `af_*.log.txt` (admin flows, including the `manager-mobile` run with 32 contrast failures), `static_gate.log.txt` |
| `fixed-final-build/` | the build in the release archive | the same files, plus `afdark_*.log.txt` (admin flows with the site saved as `atelier` in dark mode), `af_admin-sections.interrupted.log.txt` (a run cut short when the sandbox stopped; the run that counts is `af_admin-sections.log.txt`), `parity.jsonl` (the parity run), and the third `font-windows` run (`f_font-windows-run3.*`, `font-windows-run3-cls.jsonl`: every scan with its layout shift, `ember` at 1080 and 1180 px over the 0.1 limit) |

The per-scan layout-shift records of the first two `font-windows` runs of the final builds were overwritten when the static gate was run
(`scripts/quality-gate.mjs` removes `metrics.jsonl` by design). Their pass or fail and the `ember` numbers are in the section of
`docs/QUALITY-GATE.md`; only the third run is kept scan by scan.

Counts: regression suite 4762 passed, 0 failed (19 templates); stress 760 passed, 0 failed; admin flows 85, 35 and 448 passed on the fixed
build (416 passed and 32 failed on the first); static gate 11 of 11.

## Update 2026-12-07

`role-fallbacks-build/` holds the raw logs of the build with per-element fallback faces (`docs/QUALITY-GATE.md`, section "Per-element fallback
faces: the strict font parity gate passes"): `font-parity` 19 of 19 with 0 widths differing, `font-windows` 19 of 19 in four runs, the regression,
stress and admin runs and the static gate. The folders above are kept unchanged as the record of the previous builds.

## Update 2026-12-11

`account-security-build/` holds the raw logs of the build with admin account security, the upload content check, the two response headers, the
empty first-run state and the sidebar fix (`docs/QUALITY-GATE.md`, section "Admin account security, upload check and empty first run"). The folders
above are kept unchanged as the record of the previous builds.
