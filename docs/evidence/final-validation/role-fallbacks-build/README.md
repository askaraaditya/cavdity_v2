# Validation of the build with per-element fallback faces, 2026-12-07: raw logs

Raw results of the validation described in `docs/QUALITY-GATE.md`, section "Per-element fallback faces: the strict font parity gate passes".
Nothing here was edited. Every run is Chromium, lab, one machine, software rendering. Status words: TESTED (Chromium, lab only), NOT TESTED.
No file here claims PRODUCTION READY.

| File | Contents |
| --- | --- |
| `f_<spec>.log.txt`, `f_<spec>.json` | Playwright output (line reporter and JSON) of `font-parity`, `fonts-delayed`, `font-exceptions`, `font-preload`, `sweep`, `cta-typing`, `reveal`, `links`, `visual` |
| `f_font-windows-run1..4` | four runs of `font-windows`, all 19 of 19 passed; `font-windows-run4-cls.jsonl` has the layout shift of each of the 532 scans (worst 0.0549, limit 0.1) |
| `parity.jsonl` | the strict parity record of each of the 19 templates: 201 widths scanned (3794 compared in all), 0 broken |
| `su_<template>.log.txt` | regression suite, 248 passed, 0 failed per template (4762 in all) |
| `ss_<template>.log.txt` | stress and copy suite, 40 passed per template (760 in all) |
| `af_*.log.txt`, `afdark_*.log.txt` | admin flows with the site saved as `showcase` light and as `atelier` dark |
| `static_gate.log.txt`, `build_role_fallbacks.log.txt` | the static gate (11 of 11) and the production build (no warning, no error) |

The build under test is the working tree with `src/app/font-fallbacks-roles.css` generated from `ROLE_FALLBACKS`. The database was restored
to its baseline after the admin flows (site `showcase` light, 0 section items, 0 template presets, 4 projects). The per scan layout shift of
runs 1 to 3 was overwritten when the static gate ran (`scripts/quality-gate.mjs` removes `metrics.jsonl` by design), so run 4 was made to
keep it. The fit logs that led to the figures are in `docs/evidence/font-parity/role-fallbacks/`.
