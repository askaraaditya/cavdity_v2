"""
The first-run state of the public site: a fresh install has no projects (the seed command adds example projects only when SEED_EXAMPLE_PROJECTS=true).
For each of the 19 templates, at 1440 and 390 px, the page with no published project must show its empty message instead of cards, keep one h1,
have no horizontal overflow, no console error, no failed request, and pass axe WCAG 2.0/2.1 A and AA.

Usage (from the project root, with .env.local loaded): python3 tests/regression/empty-projects.py [template,template|all]
The run sets every published project to draft in the database named by DATABASE_URL and puts the same ones back at the end, and it switches the live
template and puts the settings back, like the regression suite does. Point it at a local or test database, never at production.
"""
import json
import os
import sys

argv = sys.argv[1:]
sys.argv = ["x", "all"]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from suite import ALL, AXE, BASE, ROOT, load, q, set_site, sql  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

VIEWPORTS = {"1440x900": (1440, 900), "390x844": (390, 844)}
templates = ALL if not argv or argv[0] == "all" else argv[0].split(",")
RESULT_DIR = os.path.join(ROOT, "quality-report", "regression")
os.makedirs(RESULT_DIR, exist_ok=True)
passed = 0
failures = []


def check(ok, label, detail=""):
    global passed
    if ok:
        passed += 1
    else:
        failures.append(label + (f": {detail}" if detail else ""))
        print("  FAIL", label, detail[:300])


original_settings = json.loads(sql("select row_to_json(s) from site_settings s where id=1"))
published = [row for row in sql("select id from projects where status='PUBLISHED'").split("\n") if row]
try:
    sql("update projects set status='DRAFT' where status='PUBLISHED'")
    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            for template in templates:
                set_site(template, "light")
                for vp_name, (width, height) in VIEWPORTS.items():
                    tag = f"{template} {vp_name}"
                    ctx = browser.new_context(viewport={"width": width, "height": height})
                    errors = []
                    page, response = load(ctx, BASE + "/", errors)
                    # The hero's own entrance animations (the scroll hint fades in last) must have finished, or axe measures a half-transparent colour.
                    page.wait_for_timeout(3000)
                    check(response is not None and response.status == 200, f"{tag} loads", str(response.status if response else None))
                    check(page.locator("h1").count() == 1, f"{tag} exactly one h1", str(page.locator("h1").count()))
                    check(page.locator("#projects article").count() == 0, f"{tag} no project cards", str(page.locator("#projects article").count()))
                    section_text = page.locator("#projects").inner_text() if page.locator("#projects").count() else ""
                    check(len(section_text.strip()) > 0 and "undefined" not in section_text and "null" not in section_text, f"{tag} the projects section says something readable", section_text[:120])
                    overflow = page.evaluate("document.documentElement.scrollWidth - innerWidth")
                    check(overflow <= 0, f"{tag} no horizontal overflow", f"{overflow}px")
                    page.evaluate(AXE)
                    result = page.evaluate(
                        """async () => { const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa'] } }); return r.violations.map(v => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0,2).map(n => n.target.join(' ')) })); }"""
                    )
                    check(not result, f"{tag} axe WCAG 2.0/2.1 A and AA", json.dumps(result)[:300])
                    check(not errors, f"{tag} no console error or failed request", "; ".join(errors[:2]))
                    ctx.close()
        finally:
            browser.close()
finally:
    if published:
        ids = ", ".join(q(row) for row in published)
        sql(f"update projects set status='PUBLISHED' where id in ({ids})")
    o = original_settings
    sql(
        f"update site_settings set template={q(o['template'])}, color_mode={q(o['color_mode'])}, nav_style={q(o['nav_style'])}, projects_layout={q(o['projects_layout'])}, "
        f"skills_layout={q(o['skills_layout'])}, testimonials_layout={q(o['testimonials_layout'])}, show_marquee={str(o['show_marquee']).lower()}, "
        f"show_stats={str(o['show_stats']).lower()}, show_cta={str(o['show_cta']).lower()}, section_config={q(json.dumps(o['section_config']))}::jsonb where id=1"
    )

print(f"\nempty-projects: {passed} passed, {len(failures)} failed")
json.dump(
    {"passed": passed, "failed": len(failures), "failures": failures},
    open(os.path.join(RESULT_DIR, "empty-projects.json"), "w"),
    indent=1,
)
sys.exit(1 if failures else 0)
