# Ember, Plus Jakarta Sans 800: layout shift when the web fonts arrive late

Status: MEASURED with a scratch probe (not part of the shipped suite). The official numbers are the `font-windows` runs next to this file.

The probe repeats the `font-windows` scenario (light mode, 900 px high, mobile emulation up to 768 px wide, `*.woff2` held back 2.5 s)
and injects a candidate `size-adjust` for the heavy Plus Jakarta Sans fallback face into the document. "4 pages" means four pages at a
time as in the spec, "1 page" means one page at a time. The 4 page figures move by up to about 0.04 between runs of the same figure
(timing of the entrance animations); the 1 page figures repeated exactly three times.

| Figure for 600 to 900 | Widths above 0.1 (4 pages) | Widths above 0.1 (1 page, 3 repeats) |
| --- | --- | --- |
| 100.0 (calibrated, as built for the first final run) | 320 (0.1255 to 0.1755), 375 (0.1683 to 0.2118) | 320 0.1755, 375 0.2118 |
| 100.5 | 320 0.1756, 375 0.2120 | |
| 101.0 | 320 0.1756, 1080 0.1332 | |
| 101.5 | 320 0.1272, 1080 0.1333 | 320 0.1756, 1080 0.1339 to 0.1351 |
| 102.14 (fitted, the figure of the release) | 1080 0.1111 to 0.1370, 1180 0.1111 to 0.1304 | 1080 0.1372, 1180 0.1324 |

Official `font-windows` result with 102.14 on the final build: ember 1180 px 0.1313 (limit 0.1); every other one of the 531 other
scans is at or below 0.0915. The release before this work recorded 0.0946 at 1080 px for the same figure, so the result of this one
width moves across the limit from run to run.

## Why no single figure works

The hero of Ember sets the name ("Mohamad Aditya Subagja") and the highlighted title ("Software Engineer & Visual Designer") in the same
face, weight 800, at the same size (73.16 px at 1180). The name needs a figure of about 101.9 or more at 320 and 375 px so that it wraps as
the web font does. The title needs about 100.5 or less at 1080 and 1180 px, where the web font is 2.18 percent narrower than the fitted
face and the whole title fits on one line only in the web font. A sweep of the figure from 98.0 to 104.0 (step 0.25, then 0.05 between
101.5 and 103.0) on the 28 widths of `font-windows` left at least two widths broken for every figure.

Splitting the face by characters (`unicode-range`) was tried twice:

1. Fit of the advance of every character, measured in the browser, grouped into 1 to 12 groups: 12 to 31 differing widths on the parity
   grid against 8 for the single calibrated figure (the single figure reached 8 with 100.0). Not an improvement.
2. A search over two groups (characters found only in the name against characters found only in the title), 4 x 4 and then 6 x 10 figures
   (`two-group-search-1.log.txt`, `two-group-search-2.log.txt`): the best candidates left one width broken on the 28 widths (375 px with the title
   group at 98.5 to 99.25, 1080 px with it at 100.25 and above) and measured 0.1721 to 0.2118 at 375 px, 0.1335 to 0.1340 at 1080 px.
   Not a gain in passing widths, so it was not built.

Decision: Plus Jakarta Sans 800 stays at the fitted 102.14 (the `font-windows` result is a documented FAIL at one width of one template),
and the calibration at 100.0 is not applied. A fit of the words, not the characters, with the line breaks of the web font as constraints
is the next step (see the recommendations in docs/QUALITY-GATE.md).
