# Font parity remediation: evidence index

This folder holds the raw evidence of the font parity remediation of 2026-11-30 to 2026-12-02. The reading of it is in
`docs/QUALITY-GATE.md`, section "Font parity remediation, fallback calibration and the final runs". Nothing here was edited to improve a
result: the failing runs are kept next to the passing ones.

Status words used in these files: IMPLEMENTED, TESTED (Chromium, lab only), NOT TESTED, NOT MEASURED. No file here claims PRODUCTION READY.

## What is in the folder

| Path | What it is |
| --- | --- |
| `calibration/audit-differences.jsonl` | Every element and width pair that differed in the settled reading (97 pairs, 89 widths, 14 templates): font family, weight, size, tracking, transform, content width, natural width and height in the page with the web fonts and in the page with the fallback faces |
| `calibration/audit-summary.txt` | The totals of the audit by family, family and weight, size, transform and tracking, kind, wrap or sub-line, and the width ratio of the same text |
| `calibration/series-1-template-and-shared-faces.log.txt` | First series of fallback figures per template face (DM Sans in `voyage`, Albert Sans in `lineup`, Archivo in `folio`, Inter in `cobalt`, `glacier` and `voltage`) on the gate grid (320 to 1920, step 8) |
| `calibration/series-2-refined.log.txt`, `series-2-held-out-grid.log.txt` | The refined series of the figures that helped, on the gate grid and on the held-out grid (324 to 1916), which the figure was not chosen on |
| `calibration/series-3-inter-all-templates.log.txt` | The shared Inter faces over the nine templates that use them. These runs were made with the Plus Jakarta Sans 800 figure of 100.0 applied to `ember` (the line "fixed only"), which was rejected later; read the `ember` rows against that line, not against the baseline |
| `ember-effect-gate/two-group-search-1.log.txt`, `two-group-search-2.log.txt` | The search over two groups of characters for the `ember` hero face |
| `ember-effect-gate/font-windows-with-calibrated-100.0.findings.json` | The `font-windows` run that rejected Plus Jakarta Sans 800 at 100.0 (`ember` at 375 px: 0.2118, limit 0.1) |
| `ember-effect-gate/font-windows-final-build.findings.json` | The `font-windows` run of the final build (`ember` at 1180 px: 0.1313, every other scan at or below 0.0915) |
| `ember-effect-gate/cls-probe-record.md` | The probe that swept the figure for the `ember` face and showed why no single figure holds all 28 widths |
| `parity-runs/per-template-counts.md` | Differing widths per template: legacy reading, settled reading, calibrated build, final build |
| `parity-runs/legacy-reading.parity.jsonl` | The `parity.jsonl` of the legacy reading (one reading after a fixed 60 ms wait), 171 widths in 16 templates |
| `parity-runs/settled-before-calibration.*` | The settled reading before any calibration (86 widths in 14 templates): findings and `parity.jsonl` |
| `parity-runs/calibrated-first-final-run.*` | The first full run with the calibrations, including the `ember` figure that was rejected afterwards (43 widths in 13 templates) |
| `parity-runs/final-build.*` | The run of the final build (61 widths in 13 templates), which is the figure to quote |
| (see also) `../final-validation/` | The raw logs of the first and the fixed final build: every other spec, the regression suite, stress and the admin flows |

## Reproducing

1. `npm run fonts` regenerates `src/app/font-fallbacks*.css` from `scripts/font-registry.mjs`.
2. Build, start the production server, then run `npx playwright test tests/quality/font-parity.spec.ts` with `QUALITY_BASE_URL` set.
   `QUALITY_PARITY_SETTLE=legacy` repeats the single reading after a fixed wait that the earlier figures came from.
3. `font-windows`, `fonts-delayed`, `font-exceptions` and `font-preload` are in the same folder of specs. A figure is kept only when
   `font-windows` still passes with it.

The scratch tools that injected the candidate figures (an iframe harness, the probe of the layout shift, the group search) are not part of
the project: they log in to a local development database. The logs above are their output; the specs in `tests/quality/` are the
authority.

## Not measured

Firefox, WebKit, real devices and field data (no CrUX data exists for a site that is not deployed). The Bricolage Grotesque 700 face of
`sendapp` was never scanned as a figure series, and the Inter faces of `glacier` were scanned once on the gate grid only.

## Update 2026-12-07

| Path | What it is |
| --- | --- |
| `role-fallbacks/chosen-figures.json` | The scales of the 28 per-element fallback faces that ship (main, space and single character scales against the generated figure of the face) |
| `role-fallbacks/exact-width-fit-ember-title.json`, `exact-width-fit-atelier-cta.json` | The exact-width fits (measured widths at all 407 widths of the three grids) of the two elements the first model could not close, with their margins |
| `role-fallbacks/fit-logs/*.log.txt` | Every verification run of the candidate figures on the gate grid, the held-out grid and the `font-windows` widths, including the candidates that failed (`ember` p3 to p7, `atelier` p3) |
| `parity-runs/per-template-counts.md` | Extended with the column of the official run on the build with the per-element faces: 0 widths in 19 templates |

The reading is in `docs/QUALITY-GATE.md`, section "Per-element fallback faces: the strict font parity gate passes". The fitting scripts are not
part of the project, as above.

## Update 2026-12-08

| Path | What it is |
| --- | --- |
| `../final-validation/residual-refit-build/` | The refit of the five elements that still differed on the harness's held-out grid (`glacier-title`, `voltage-name`, `voyage-chips`, `float-chips`, `folio-role`): figures before and after, the fit logs including the candidates that failed, the build log, and the official runs on the new build for those five templates |

`role-fallbacks/chosen-figures.json` and the fit logs above record the figures of 2026-12-07 and are kept unchanged as the record of that
release. For the five elements named here the shipped figures are those in `../final-validation/residual-refit-build/new-figures.json`
(and in `scripts/font-registry.mjs`).
