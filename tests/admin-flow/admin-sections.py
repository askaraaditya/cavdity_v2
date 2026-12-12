"""
Admin section management, end to end through the real admin forms: create, edit, draft, publish, validate and delete
Services, Pricing, Process and FAQ items, and check each change on the public page of all five new templates.
Local only (switches the live template in the local database and restores it).
"""
import json
import os
import subprocess
import sys

sys.argv = ["x", "all"]
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "regression"))
from suite import BASE, set_site, sql, q, ROOT  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

# The admin account is the one the site was seeded with; nothing about it is written down here.
ADMIN_EMAIL = os.environ.get("ADMIN_SEED_EMAIL", "")
ADMIN_PASSWORD = os.environ.get("ADMIN_SEED_PASSWORD", "")
if not ADMIN_EMAIL or not ADMIN_PASSWORD:
    raise SystemExit("ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD must be set: load .env.local first (set -a; . ./.env.local; set +a)")
RESULT_DIR = os.path.join(ROOT, "quality-report", "admin-flow")
os.makedirs(RESULT_DIR, exist_ok=True)

NEW_TEMPLATES = ["arcade", "lineup", "glacier", "meadow", "voyage"]
KINDS = [
    # kind, admin path, section id on the public page, kind name in the database
    ("services", "services", "services", "SERVICE"),
    ("pricing", "pricing", "pricing", "PRICING"),
    ("process", "process", "process", "PROCESS"),
    ("faq", "faq", "faq", "FAQ"),
]
TAG = "ZQ"
results = []


def check(name, ok, detail=""):
    results.append((name, ok, detail))
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))


def fill_form(page, title, body, meta=None, points=None, status="PUBLISHED", cta_url=None):
    page.fill("[name=title]", title)
    page.fill("[name=body]", body)
    if meta is not None and page.locator("[name=meta]").count():
        page.fill("[name=meta]", meta)
    if points is not None and page.locator("[name=points]").count():
        page.fill("[name=points]", points)
    if cta_url is not None and page.locator("[name=ctaUrl]").count():
        page.fill("[name=ctaUrl]", cta_url)
    page.select_option("[name=status]", status)


def public_text(page, template, section_id):
    page.goto(BASE + "/", wait_until="networkidle")
    page.wait_for_timeout(300)
    loc = page.locator(f"#{section_id}")
    if loc.count() == 0:
        return None
    return loc.first.evaluate("e => e.textContent")


with sync_playwright() as p:
    b = p.chromium.launch()
    original = sql("select row_to_json(s) from site_settings s where id=1")
    try:
        sql(f"delete from section_items where title like '{TAG}-%'")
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
        before = {t: sql(f"select count(*) from {t}") for t in ("projects", "skills", "testimonials", "timeline_entries")}

        # ---------- create (published) through the form ----------
        created = {}
        for kind, path, sid, db_kind in KINDS:
            title = f"{TAG}-{kind} first"
            page.goto(f"{BASE}/admin/{path}/new", wait_until="networkidle")
            check(f"{kind}: new form opens", page.locator("[name=title]").count() == 1)
            fill_form(page, title, f"Body for {kind} item one.", meta="Rp 1.500.000" if kind == "pricing" else None,
                      points="First point\nSecond point" if kind in ("pricing", "services", "process") else None)
            page.click("button[type=submit]")
            page.wait_for_url(f"**/admin/{path}", timeout=20000)
            row = sql(f"select id||'|'||status||'|'||coalesce(meta,'') from section_items where title={q(title)}")
            check(f"{kind}: created and stored as published", row.endswith("|PUBLISHED|Rp 1.500.000") or "|PUBLISHED|" in row, row)
            created[kind] = row.split("|")[0]
            page.wait_for_timeout(200)
            check(f"{kind}: appears in the admin list", page.get_by_text(title).count() >= 1)

        # ---------- public page of every new template ----------
        for template in NEW_TEMPLATES:
            set_site(template, "light")
            for kind, path, sid, db_kind in KINDS:
                text = public_text(vpage, template, sid)
                title = f"{TAG}-{kind} first"
                check(f"{template}/{kind}: published item shows on the public page", text is not None and title in text, "section missing" if text is None else "")
                if kind == "pricing":
                    check(f"{template}/pricing: price shows", text is not None and "1.500.000" in text)
                if kind in ("pricing", "services", "process"):
                    check(f"{template}/{kind}: points show", text is not None and "Second point" in text)

        # ---------- edit ----------
        for kind, path, sid, db_kind in KINDS:
            page.goto(f"{BASE}/admin/{path}/{created[kind]}", wait_until="networkidle")
            check(f"{kind}: edit form is filled", page.input_value("[name=title]") == f"{TAG}-{kind} first")
            new_title = f"{TAG}-{kind} edited"
            fill_form(page, new_title, "Edited body.", meta="Rp 2.000.000" if kind == "pricing" else None,
                      points="Only point" if kind in ("pricing", "services", "process") else None)
            page.click("button[type=submit]")
            page.wait_for_url(f"**/admin/{path}", timeout=20000)
            stored = sql(f"select title from section_items where id='{created[kind]}'")
            check(f"{kind}: edit saved", stored == new_title, stored)
        for template in ("arcade", "voyage"):
            set_site(template, "dark")
            for kind, path, sid, db_kind in KINDS:
                text = public_text(vpage, template, sid)
                check(f"{template}/{kind}: edited title replaces the old one", text is not None and f"{TAG}-{kind} edited" in text and f"{TAG}-{kind} first" not in text)

        # ---------- draft hides, publish brings back ----------
        for kind, path, sid, db_kind in KINDS:
            page.goto(f"{BASE}/admin/{path}/{created[kind]}", wait_until="networkidle")
            page.select_option("[name=status]", "DRAFT")
            page.click("button[type=submit]")
            page.wait_for_url(f"**/admin/{path}", timeout=20000)
        set_site("glacier", "light")
        for kind, path, sid, db_kind in KINDS:
            others = int(sql(f"select count(*) from section_items where kind='{db_kind}' and status='PUBLISHED'"))
            text = public_text(vpage, "glacier", sid)
            hidden = (text is None) if others == 0 else (f"{TAG}-{kind} edited" not in (text or ""))
            check(f"{kind}: a draft is hidden from visitors", hidden)
        for kind, path, sid, db_kind in KINDS:
            page.goto(f"{BASE}/admin/{path}/{created[kind]}", wait_until="networkidle")
            page.select_option("[name=status]", "PUBLISHED")
            page.click("button[type=submit]")
            page.wait_for_url(f"**/admin/{path}", timeout=20000)
        for kind, path, sid, db_kind in KINDS:
            text = public_text(vpage, "glacier", sid)
            check(f"{kind}: publishing again brings it back", text is not None and f"{TAG}-{kind} edited" in text)

        # ---------- validation and safety ----------
        page.goto(f"{BASE}/admin/pricing/new", wait_until="networkidle")
        page.fill("[name=title]", "")
        page.select_option("[name=status]", "PUBLISHED")
        page.click("button[type=submit]")
        page.wait_for_timeout(800)
        check("a missing title is not saved", sql(f"select count(*) from section_items where title=''") == "0" and "/new" in page.url)

        page.goto(f"{BASE}/admin/pricing/new", wait_until="networkidle")
        fill_form(page, f"{TAG}-bad-link", "x", meta="Rp 1", points="a", cta_url="javascript:alert(1)")
        page.click("button[type=submit]")
        page.wait_for_timeout(1000)
        check("a javascript: button link is refused", sql(f"select count(*) from section_items where title='{TAG}-bad-link'") == "0" and page.get_by_text("https://", exact=False).count() >= 1)

        xss = f"{TAG}-xss <img src=x onerror=window.__pwned=1> <script>window.__pwned=1</script>"
        page.goto(f"{BASE}/admin/faq/new", wait_until="networkidle")
        fill_form(page, xss, "<b>bold</b> answer")
        page.click("button[type=submit]")
        page.wait_for_url("**/admin/faq", timeout=20000)
        set_site("arcade", "light")
        vpage.goto(BASE + "/", wait_until="networkidle")
        vpage.wait_for_timeout(500)
        pwned = vpage.evaluate("window.__pwned === 1")
        # The section carries one legitimate script, its FAQPage JSON-LD; anything else, or any image, would be injected markup.
        injected = vpage.locator("#faq img[src='x'], #faq script:not([type='application/ld+json'])").count()
        text = vpage.locator("#faq").first.evaluate("e => e.textContent")
        visible = vpage.locator("#faq").first.evaluate("e => e.innerText")
        ld = vpage.locator("#faq script[type='application/ld+json']").first.evaluate("e => e.textContent")
        check("markup in a title is shown as text, never run", not pwned and injected == 0 and "<img src=x" in visible, f"pwned={pwned} injected={injected}")
        check("the FAQ structured data escapes markup (no raw angle brackets) and still parses", "<" not in ld and json.loads(ld)["@type"] == "FAQPage")
        page.goto(f"{BASE}/admin/faq", wait_until="networkidle")
        check("markup in a title is escaped in the admin list too", page.locator("main img[src='x']").count() == 0)

        # ---------- delete through the admin ----------
        page.goto(f"{BASE}/admin/faq", wait_until="networkidle")
        btn = page.locator("button[aria-label^='Delete ZQ-faq']").first
        before_count = int(sql("select count(*) from section_items where kind='FAQ'"))
        check("the delete control is on the row", btn.count() == 1)
        if btn.count():
            btn.click()
            page.get_by_role("button", name="Confirm").first.click()
            page.wait_for_timeout(1500)
        after_count = int(sql("select count(*) from section_items where kind='FAQ'"))
        check("an item can be deleted from the admin list", after_count == before_count - 1, f"{before_count} -> {after_count}")

        # ---------- the rest of the site is untouched ----------
        after = {t: sql(f"select count(*) from {t}") for t in ("projects", "skills", "testimonials", "timeline_entries")}
        check("projects, skills, testimonials and timeline were not touched", before == after, f"{before} vs {after}")
        check("no uncaught page errors in the admin", not errors, " | ".join(errors[:2]))
    finally:
        sql(f"delete from section_items where title like '{TAG}-%'")
        o = json.loads(original)
        sql(f"update site_settings set template={q(o['template'])}, color_mode={q(o['color_mode'])}, nav_style={q(o['nav_style'])}, projects_layout={q(o['projects_layout'])}, skills_layout={q(o['skills_layout'])}, testimonials_layout={q(o['testimonials_layout'])}, show_marquee={str(o['show_marquee']).lower()}, show_stats={str(o['show_stats']).lower()}, show_cta={str(o['show_cta']).lower()}, section_config={q(json.dumps(o['section_config']))}::jsonb where id=1")
        b.close()

failed = [r for r in results if not r[1]]
print(f"\n{len(results) - len(failed)} passed, {len(failed)} failed")
json.dump({"passed": len(results) - len(failed), "failed": len(failed), "failures": [f"{n}: {d}" for n, ok, d in failed]},
          open(os.path.join(RESULT_DIR, "admin-sections.json"), "w"), indent=1)
