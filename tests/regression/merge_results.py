"""Merge suite output into src/lib/generated/template-test-results.json and print the metrics tables for the docs."""
import datetime
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
OUT = f"{REPO}/quality-report/regression"
TEMPLATES = ["classic", "canopy", "sendapp", "pipe", "sketch", "cape", "voltage", "atelier", "cobalt", "crimson",
             "folio", "ember", "float", "showcase", "arcade", "lineup", "glacier", "meadow", "voyage"]
NEW = ["arcade", "lineup", "glacier", "meadow", "voyage"]
VPS = ["1440x900", "1280x800", "768x1024", "390x844", "360x800"]

results = {}
for t in TEMPLATES:
    path = f"{OUT}/results-{t}.json"
    if not os.path.exists(path):
        print("MISSING", t)
        continue
    r = json.load(open(path))
    results[t] = {"passed": r["passed"], "failed": r["failed"], "failures": r["failures"], "covered": r["covered"]}

if "--write" in sys.argv:
    payload = {
        "generatedAt": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "runner": "Playwright (Chromium) harness run against a local production build",
        "environment": "Chromium only. Local production build and local Postgres. Test machine fonts for Arial and Times New Roman are metric-compatible stand-ins (Arimo, Tinos). No Firefox, no WebKit, no physical phones or tablets, no screen reader. Contrast that axe reports as needs review (text over gradients or images) is covered by the static contrast gate, not by axe.",
        "templates": results,
    }
    json.dump(payload, open(f"{REPO}/src/lib/generated/template-test-results.json", "w"), indent=2)
    print("written")

tp = tf = 0
for t, r in results.items():
    tp += r["passed"]; tf += r["failed"]
    print(f"{t:9s} passed {r['passed']:4d} failed {r['failed']:3d}")
print("TOTAL", tp, tf)

for t in NEW:
    m = json.load(open(f"{OUT}/metrics-{t}.json"))
    print(f"\n### {t}")
    print("| Viewport | Mode | H1 px | H1 lines | Header px | Body px | Section top padding px | Page height px | Worst CLS |")
    print("| --- | --- | --- | --- | --- | --- | --- | --- | --- |")
    for vp in VPS:
        for mode in ("light", "dark"):
            x = m[mode].get(vp)
            if not x:
                continue
            print(f"| {vp} | {mode} | {x['h1FontPx']} | {x['h1Lines']} | {x['headerHeightPx']} | {x['bodyFontPx']} | {x['sectionPaddingTopPx']} | {x['docHeightPx']} | {x['cls']} |")
