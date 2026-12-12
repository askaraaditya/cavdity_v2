"""
The admin sidebar on short desktop screens: the account footer (theme toggle, Sign out) must stay inside the viewport while the section list
scrolls on its own, and the last section must be reachable by keyboard. This guards a real defect found when the Security section was added:
the list grew taller than a 900 px screen and pushed Sign out out of reach.
Local only: it creates one temporary admin account for itself and deletes it at the end; no password is written to any file or to the output.
"""
import json
import os
import secrets
import subprocess
import sys

sys.argv = ["x", "all"]
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "regression"))
from suite import BASE, ROOT, q, sql  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

RESULT_DIR = os.path.join(ROOT, "quality-report", "admin-flow")
os.makedirs(RESULT_DIR, exist_ok=True)
results = []
VIEWPORTS = ((1440, 900), (1280, 720), (1024, 600))
NAV = "nav[aria-label='Admin sections']"


def check(name, ok, detail=""):
    results.append((name, ok, detail))
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))


SUFFIX = secrets.token_hex(4)
EMAIL = f"sidebar-test-{SUFFIX}@example.test"
PASSWORD = secrets.token_urlsafe(24)
HASH = subprocess.run(
    ["node", "-e", "process.stdout.write(require('bcryptjs').hashSync(process.env.P, 10))"],
    capture_output=True, text=True, check=True, env={**os.environ, "P": PASSWORD}, cwd=ROOT,
).stdout
sql(f"insert into users (name, email, password_hash, role) values ('Sidebar Test', {q(EMAIL)}, {q(HASH)}, 'ADMIN')")

MEASURE = (
    "() => {"
    " const aside = document.querySelector('aside');"
    " const nav = aside.querySelector('nav');"
    " const out = [...aside.querySelectorAll('button')].find(b => /sign out/i.test(b.textContent));"
    " return { signOutBottom: out.getBoundingClientRect().bottom, vh: innerHeight,"
    " asideOverflow: aside.scrollHeight > aside.clientHeight, label: nav.getAttribute('aria-label') };"
    "}"
)
LAST_LINK_VISIBLE = (
    "(sel) => { const a = document.querySelector(sel + ' a:last-of-type'); const r = a.getBoundingClientRect();"
    " const n = a.closest('nav').getBoundingClientRect(); return r.top >= n.top - 1 && r.bottom <= n.bottom + 1; }"
)

with sync_playwright() as p:
    b = p.chromium.launch()
    try:
        for index, (width, height) in enumerate(VIEWPORTS):
            tag = f"{width}x{height}"
            ctx = b.new_context(viewport={"width": width, "height": height}, extra_http_headers={"x-forwarded-for": f"198.51.100.{secrets.randbelow(200) + 20}"})
            page = ctx.new_page()
            page.goto(BASE + "/admin/login", wait_until="networkidle")
            page.fill("input[name=email]", EMAIL)
            page.fill("input[name=password]", PASSWORD)
            page.click("button[type=submit]")
            page.wait_for_url(lambda url: "/login" not in url, timeout=30000)
            page.goto(BASE + "/admin/security", wait_until="networkidle")
            m = page.evaluate(MEASURE)
            check(f"{tag}: Sign out is inside the viewport", m["signOutBottom"] <= m["vh"], f"bottom={m['signOutBottom']:.0f} of {m['vh']}")
            check(f"{tag}: the sidebar itself does not overflow", not m["asideOverflow"])
            check(f"{tag}: the section list is a labelled navigation landmark", m["label"] == "Admin sections")
            page.focus(f"{NAV} a:last-of-type")
            check(f"{tag}: the last section scrolls into view when focused", page.evaluate(LAST_LINK_VISIBLE, NAV))
            ctx.close()
    finally:
        sql(f"delete from users where email={q(EMAIL)}")
        b.close()

failed = [r for r in results if not r[1]]
print(f"\n{len(results) - len(failed)} passed, {len(failed)} failed")
json.dump(
    {"passed": len(results) - len(failed), "failed": len(failed), "failures": [f"{n}: {d}" for n, ok, d in failed]},
    open(os.path.join(RESULT_DIR, "sidebar-reach.json"), "w"),
    indent=1,
)
sys.exit(1 if failed else 0)
