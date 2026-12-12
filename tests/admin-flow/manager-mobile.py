"""Template Manager pages at phone and tablet width: no horizontal overflow, axe WCAG A and AA, no console errors, light and dark."""
import json
import os
import sys

sys.argv = ["x", "all"]
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "regression"))
from suite import BASE, AXE, ROOT  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

# The admin account is the one the site was seeded with; nothing about it is written down here.
ADMIN_EMAIL = os.environ.get("ADMIN_SEED_EMAIL", "")
ADMIN_PASSWORD = os.environ.get("ADMIN_SEED_PASSWORD", "")
if not ADMIN_EMAIL or not ADMIN_PASSWORD:
    raise SystemExit("ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD must be set: load .env.local first (set -a; . ./.env.local; set +a)")
RESULT_DIR = os.path.join(ROOT, "quality-report", "admin-flow")
os.makedirs(RESULT_DIR, exist_ok=True)

PAGES = [
    "/admin/templates",
    "/admin/templates/manager",
    "/admin/templates/manager?show=built",
    "/admin/templates/manager?show=not-started",
    "/admin/templates/arcade",
    "/admin/templates/meadow",
    "/admin/templates/classic",
    "/admin/templates/compare",
    "/admin/templates/compare?a=arcade&b=voyage",
    "/admin/services",
    "/admin/pricing",
    "/admin/process",
    "/admin/faq",
    "/admin/services/new",
    "/admin/security",
]
VIEWPORTS = {"1440x900": (1440, 900), "768x1024": (768, 1024), "390x844": (390, 844), "360x800": (360, 800)}
results = []


def check(name, ok, detail=""):
    results.append((name, ok, detail))
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))


with sync_playwright() as p:
    b = p.chromium.launch()
    for mode in ("light", "dark"):
        for vp, (w, h) in VIEWPORTS.items():
            ctx = b.new_context(viewport={"width": w, "height": h}, color_scheme=mode)
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.goto(f"{BASE}/admin/login", wait_until="networkidle")
            page.fill("input[name=email]", ADMIN_EMAIL)
            page.fill("input[name=password]", ADMIN_PASSWORD)
            page.click("button[type=submit]")
            page.wait_for_url(lambda u: "/login" not in u, timeout=30000)
            for path in PAGES:
                tag = f"{mode}/{vp} {path}"
                errors.clear()
                r = page.goto(BASE + path, wait_until="networkidle")
                page.wait_for_timeout(300)
                check(f"{tag} loads", r is not None and r.status < 400, str(r.status if r else None))
                ov = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
                check(f"{tag} no horizontal overflow", ov <= 1, f"{ov}px")
                page.evaluate(f"() => {{ {AXE} }}")
                res = page.evaluate("async () => await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } })")
                viol = [f"{v['id']}({len(v['nodes'])}): {v['nodes'][0]['target']}" for v in res["violations"]]
                check(f"{tag} axe A and AA", not viol, "; ".join(viol[:3]))
                check(f"{tag} no console errors", not errors, " | ".join(errors[:2]))
            ctx.close()
    b.close()

failed = [r for r in results if not r[1]]
print(f"\n{len(results) - len(failed)} passed, {len(failed)} failed")
json.dump({"passed": len(results) - len(failed), "failed": len(failed), "failures": [f"{n}: {d}" for n, ok, d in failed]},
          open(os.path.join(RESULT_DIR, "manager-mobile.json"), "w"), indent=1)
