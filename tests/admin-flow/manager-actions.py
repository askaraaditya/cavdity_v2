"""
Template Manager write actions, end to end through the real admin forms: apply a template, apply with the recommended
layouts, duplicate a setup (a preset), rename, apply and delete it, save and reset a template's section order, plus hostile
input (a forged template value, markup in a preset name) and the unauthenticated gates.
Local only: it changes the live settings of the local database and restores them.
"""
import json
import os
import sys

sys.argv = ["x", "all"]
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "regression"))
from suite import BASE, sql, q, ROOT  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

# The admin account is the one the site was seeded with; nothing about it is written down here.
ADMIN_EMAIL = os.environ.get("ADMIN_SEED_EMAIL", "")
ADMIN_PASSWORD = os.environ.get("ADMIN_SEED_PASSWORD", "")
if not ADMIN_EMAIL or not ADMIN_PASSWORD:
    raise SystemExit("ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD must be set: load .env.local first (set -a; . ./.env.local; set +a)")
RESULT_DIR = os.path.join(ROOT, "quality-report", "admin-flow")
os.makedirs(RESULT_DIR, exist_ok=True)

results = []
TAG = "ZQ"


def check(name, ok, detail=""):
    results.append((name, ok, detail))
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))


def setting(col):
    return sql(f"select {col} from site_settings where id=1")


def section_ids(page):
    page.goto(BASE + "/", wait_until="networkidle")
    page.wait_for_timeout(300)
    return page.evaluate("() => Array.from(document.querySelectorAll('main section[id]')).map(s => s.id)")


with sync_playwright() as p:
    b = p.chromium.launch()
    original = sql("select row_to_json(s) from site_settings s where id=1")
    o = json.loads(original)
    try:
        sql(f"delete from template_presets where name like '{TAG}%'")
        sql(f"delete from section_items where title like '{TAG}%'")
        before = {t: sql(f"select count(*) from {t}") for t in ("projects", "skills", "testimonials", "timeline_entries", "section_items")}
        # The site's own content decides which sections a visitor sees: a section with no published item is not drawn at all. The
        # checks on the public page below need a Pricing and an FAQ section to be visible, so the test creates one item of each
        # for itself, marks them with the test tag and removes them again before it counts the content tables.
        sql(f"insert into section_items (kind, title, body, status, sort_order) values ('PRICING', '{TAG} plan', 'Created by the admin flow test.', 'PUBLISHED', 0), ('FAQ', '{TAG} question', 'Created by the admin flow test.', 'PUBLISHED', 0)")

        # ---------- gates for a visitor ----------
        anon = b.new_context(viewport={"width": 1440, "height": 900})
        ap = anon.new_page()
        for path in ("/admin/templates/manager", "/admin/templates/meadow", "/admin/templates/compare"):
            ap.goto(BASE + path, wait_until="networkidle")
            check(f"anonymous {path} goes to the login", "/login" in ap.url, ap.url)
        resp = ap.goto(BASE + "/preview/meadow", wait_until="networkidle")
        body = ap.content()
        check("anonymous /preview/meadow does not draw the preview", resp is not None and ("data-template=\"meadow\"" not in body) and (resp.status in (401, 403, 404) or "/login" in ap.url), f"{resp.status if resp else None} {ap.url}")

        admin = b.new_context(viewport={"width": 1440, "height": 900})
        page = admin.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(f"{BASE}/admin/login", wait_until="networkidle")
        page.fill("input[name=email]", ADMIN_EMAIL)
        page.fill("input[name=password]", ADMIN_PASSWORD)
        page.click("button[type=submit]")
        page.wait_for_url(lambda u: "/login" not in u, timeout=30000)

        visitor = b.new_context(viewport={"width": 1440, "height": 900})
        vpage = visitor.new_page()

        # ---------- apply a template ----------
        sql("update site_settings set template='classic', nav_style='bar', projects_layout='grid', skills_layout='bars', testimonials_layout='grid', show_marquee=false, show_stats=false, show_cta=false, section_config='{}'::jsonb where id=1")
        page.goto(f"{BASE}/admin/templates/meadow", wait_until="networkidle")
        page.get_by_role("button", name="Apply Meadow to the live site").click()
        page.wait_for_selector("text=The template is now on the live site.", timeout=15000)
        check("apply: the template is stored", setting("template") == "meadow", setting("template"))
        check("apply without the box leaves the layouts alone", setting("nav_style") == "bar" and setting("projects_layout") == "grid" and setting("show_cta") == "f", f"{setting('nav_style')} {setting('projects_layout')} {setting('show_cta')}")
        vpage.goto(BASE + "/", wait_until="networkidle")
        check("apply: a visitor sees the template", vpage.evaluate("document.documentElement.dataset.template") == "meadow")

        # ---------- apply with the recommended layouts ----------
        page.goto(f"{BASE}/admin/templates/arcade", wait_until="networkidle")
        page.get_by_label("Also use the navigation").check()
        page.get_by_role("button", name="Apply Arcade to the live site").click()
        page.wait_for_selector("text=The template is now on the live site.", timeout=15000)
        check("apply with the box: template stored", setting("template") == "arcade")
        check("apply with the box: recommended layouts stored (bar, depth, chips, wall)", (setting("nav_style"), setting("projects_layout"), setting("skills_layout"), setting("testimonials_layout")) == ("bar", "depth", "chips", "wall"), f"{setting('nav_style')} {setting('projects_layout')} {setting('skills_layout')} {setting('testimonials_layout')}")

        # ---------- a forged template value ----------
        page.goto(f"{BASE}/admin/templates/lineup", wait_until="networkidle")
        page.evaluate("document.querySelector('form input[name=template]').value = \"x'; DROP TABLE site_settings;--\"")
        page.get_by_role("button", name="Apply Lineup to the live site").click()
        page.wait_for_selector("text=That request is not valid", timeout=15000)
        check("forged template value is refused and nothing changes", setting("template") == "arcade", setting("template"))
        check("the settings table still exists", sql("select count(*) from site_settings") == "1")

        # ---------- section order: save ----------
        sql("update site_settings set template='meadow', section_config='{}'::jsonb where id=1")
        default_ids = section_ids(vpage)
        page.goto(f"{BASE}/admin/templates/meadow", wait_until="networkidle")
        page.get_by_role("button", name="Move FAQ up").click()
        page.get_by_role("button", name="Move FAQ up").click()
        page.get_by_role("button", name="Hide Pricing").click()
        page.get_by_role("button", name="Save arrangement").click()
        page.wait_for_selector("text=Saved. The live page", timeout=15000)
        stored = json.loads(setting("section_config") or "{}")
        meadow = stored.get("meadow", {})
        check("order saved under the template's own key", "meadow" in stored and set(stored.keys()) == {"meadow"}, json.dumps(stored)[:160])
        check("pricing is stored as hidden", meadow.get("hidden") == ["pricing"], json.dumps(meadow.get("hidden")))
        new_ids = section_ids(vpage)
        check("pricing is gone from the public page", "pricing" not in new_ids and "pricing" in default_ids, f"{default_ids} -> {new_ids}")
        stored_order = meadow.get("order", [])
        check("the stored order has FAQ two places higher", stored_order.index("faq") == 7 and stored_order.index("faq") < stored_order.index("pricing"), json.dumps(stored_order))
        shown = [i for i in new_ids if i not in ("top", "contact")]
        expected = [i for i in stored_order if i in shown]
        check("the public page follows the stored order", shown == expected, f"{shown} vs {expected}")
        check("no other template's order was touched", "arcade" not in stored and "lineup" not in stored)
        # the saved order carries over when the template is switched away and back
        sql("update site_settings set template='arcade' where id=1")
        arcade_ids = section_ids(vpage)
        sql("update site_settings set template='meadow' where id=1")
        back_ids = section_ids(vpage)
        check("switching away and back keeps the order", back_ids == new_ids, f"{new_ids} vs {back_ids}")
        check("another template shows its own default order", "pricing" in arcade_ids, str(arcade_ids))

        # ---------- section order: reset ----------
        page.goto(f"{BASE}/admin/templates/meadow", wait_until="networkidle")
        page.get_by_role("button", name="Back to the template's own order").click()
        page.wait_for_selector("text=Default order restored", timeout=15000)
        check("reset removes the template's entry", "meadow" not in json.loads(setting("section_config") or "{}"), setting("section_config"))
        check("after reset the public order is the default again", section_ids(vpage) == default_ids)

        # ---------- a forged arrangement ----------
        page.goto(f"{BASE}/admin/templates/classic", wait_until="networkidle")
        page.evaluate("""() => {
            const f = document.querySelector('form input[name=template]').form;
            for (const id of ['services', 'pricing', 'faq', 'process']) { const i = document.createElement('input'); i.type = 'hidden'; i.name = 'order'; i.value = id; f.appendChild(i); }
        }""")
        page.get_by_role("button", name="Save arrangement").click()
        page.wait_for_timeout(1500)
        classic = json.loads(setting("section_config") or "{}").get("classic", {})
        check("a forged order cannot add sections a template has no design for", not set(classic.get("order", [])) & {"services", "pricing", "faq", "process"}, json.dumps(classic))
        sql("update site_settings set section_config='{}'::jsonb where id=1")

        # ---------- duplicate, rename, apply, delete a preset ----------
        sql("update site_settings set template='classic', nav_style='bar', section_config='{}'::jsonb where id=1")
        page.goto(f"{BASE}/admin/templates/voyage", wait_until="networkidle")
        page.get_by_role("button", name="Move Process up").click()
        page.get_by_role("button", name="Save arrangement").click()
        page.wait_for_selector("text=Saved. The live page", timeout=15000)
        page.fill("input[name=name]", f"{TAG} setup one")
        page.get_by_role("button", name="Duplicate setup").click()
        page.wait_for_timeout(1500)
        count = sql(f"select count(*) from template_presets where name='{TAG} setup one'")
        check("duplicate stores a preset", count == "1", count)
        row = sql(f"select base_template from template_presets where name='{TAG} setup one'")
        check("the preset is based on the template it was made from", row == "voyage", row)
        settings_json = sql(f"select arrangement::text from template_presets where name='{TAG} setup one'")
        check("the preset carries the saved section order", '"process"' in settings_json, settings_json[:200])

        page.goto(f"{BASE}/admin/templates/manager", wait_until="networkidle")
        check("the preset is listed in the manager", page.get_by_text(f"{TAG} setup one").count() >= 1)

        # markup in a name stays text
        page.goto(f"{BASE}/admin/templates/voyage", wait_until="networkidle")
        page.fill("input[name=name]", f"{TAG} <img src=x onerror=window.__pwned=1>")
        page.get_by_role("button", name="Duplicate setup").click()
        page.wait_for_timeout(1500)
        page.goto(f"{BASE}/admin/templates/manager", wait_until="networkidle")
        pwned = page.evaluate("window.__pwned === 1")
        injected = page.locator("main img[src='x']").count()
        check("markup in a preset name is shown as text and never run", not pwned and injected == 0 and page.get_by_text("<img src=x", exact=False).count() >= 1, f"pwned={pwned} injected={injected}")

        # rename
        row_li = page.locator("li", has_text=f"{TAG} setup one").first
        row_li.get_by_role("button", name="Rename").click()
        page.locator("input[name=name]").first.fill(f"{TAG} setup renamed")
        page.get_by_role("button", name="Save name").click()
        page.wait_for_timeout(1500)
        check("rename is stored", sql(f"select count(*) from template_presets where name='{TAG} setup renamed'") == "1")
        check("the old name is gone", sql(f"select count(*) from template_presets where name='{TAG} setup one'") == "0")

        # apply the preset
        sql("update site_settings set template='classic', section_config='{}'::jsonb where id=1")
        page.goto(f"{BASE}/admin/templates/manager", wait_until="networkidle")
        page.locator("li", has_text=f"{TAG} setup renamed").first.get_by_role("button", name="Apply").click()
        page.wait_for_timeout(2000)
        check("apply preset sets the base template", setting("template") == "voyage", setting("template"))
        check("apply preset restores the section order", "voyage" in json.loads(setting("section_config") or "{}"), setting("section_config"))

        # too long a name and an empty name
        page.goto(f"{BASE}/admin/templates/voyage", wait_until="networkidle")
        page.evaluate("document.querySelector('input[name=name]').removeAttribute('maxlength')")
        page.fill("input[name=name]", "Z" * 200)
        page.get_by_role("button", name="Duplicate setup").click()
        page.wait_for_timeout(1500)
        check("a 200 character name is refused", sql("select count(*) from template_presets where length(name) > 60") == "0")

        # delete
        page.goto(f"{BASE}/admin/templates/manager", wait_until="networkidle")
        for name in (f"{TAG} setup renamed",):
            li = page.locator("li", has_text=name).first
            li.get_by_role("button", name="Delete").click()
            page.get_by_role("button", name="Confirm").click()
            page.wait_for_timeout(1500)
        check("delete removes the preset", sql(f"select count(*) from template_presets where name='{TAG} setup renamed'") == "0")
        sql(f"delete from template_presets where name like '{TAG}%'")
        sql(f"delete from section_items where title like '{TAG}%'")

        after = {t: sql(f"select count(*) from {t}") for t in before}
        check("projects, skills, testimonials, timeline and section items were not touched", before == after, f"{before} vs {after}")
        check("no uncaught page errors in the admin", not errors, " | ".join(errors[:2]))
    finally:
        sql(f"delete from template_presets where name like '{TAG}%' or length(name) > 60")
        sql(f"delete from section_items where title like '{TAG}%'")
        sql(f"update site_settings set template={q(o['template'])}, color_mode={q(o['color_mode'])}, nav_style={q(o['nav_style'])}, projects_layout={q(o['projects_layout'])}, skills_layout={q(o['skills_layout'])}, testimonials_layout={q(o['testimonials_layout'])}, show_marquee={str(o['show_marquee']).lower()}, show_stats={str(o['show_stats']).lower()}, show_cta={str(o['show_cta']).lower()}, section_config={q(json.dumps(o['section_config']))}::jsonb where id=1")
        b.close()

failed = [r for r in results if not r[1]]
print(f"\n{len(results) - len(failed)} passed, {len(failed)} failed")
json.dump({"passed": len(results) - len(failed), "failed": len(failed), "failures": [f"{n}: {d}" for n, ok, d in failed]},
          open(os.path.join(RESULT_DIR, "manager-actions.json"), "w"), indent=1)
