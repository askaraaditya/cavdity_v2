"""
Full template test run against the local production build (http://localhost:3100).

Usage (from the project root, with .env.local loaded): python3 tests/regression/suite.py <comma separated templates|all> [--stress] [--stress-only]
Writes quality-report/regression/results-<template>.json and metrics-<template>.json for every template it finishes.
Chromium only (Playwright for Python). The run switches the live template in the database named by DATABASE_URL and puts it back at the end,
so point it at a local or test database, never at production. It needs psql on the PATH and a database with the site's content in it.
"""
import json, os, re, subprocess, sys, time
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
BASE = os.environ.get("QUALITY_BASE_URL", os.environ.get("BASE_URL", "http://localhost:3100"))
OUT = os.path.join(ROOT, "quality-report", "regression")
os.makedirs(OUT, exist_ok=True)
# The database comes from DATABASE_URL (the same variable the site reads); nothing about it is written down in this file.
DATABASE_URL = os.environ.get("DATABASE_URL", "")
AXE = open(os.path.join(ROOT, "node_modules", "axe-core", "axe.min.js")).read()
RECOMMENDED = json.loads(subprocess.run(["npx", "tsx", os.path.join(HERE, "dump-recommended.ts")], cwd=ROOT, check=True, capture_output=True, text=True).stdout)

ALL = ["classic","canopy","sendapp","pipe","sketch","cape","voltage","atelier","cobalt","crimson","folio","ember","float","showcase","arcade","lineup","glacier","meadow","voyage"]
EXTRA = {"arcade", "lineup", "glacier", "meadow", "voyage"}
VIEWPORTS = {"1440x900": (1440, 900), "1280x800": (1280, 800), "768x1024": (768, 1024), "390x844": (390, 844), "360x800": (360, 800)}
AXE_VIEWPORTS = {"1440x900", "390x844"}
NAV_VIEWPORTS = {"1440x900", "390x844"}

def sql(q):
    if not DATABASE_URL:
        raise SystemExit("DATABASE_URL is not set: load .env.local first (set -a; . ./.env.local; set +a)")
    return subprocess.run(["psql", DATABASE_URL, "-qtAc", q], check=True, capture_output=True, text=True).stdout.strip()

def q(s):
    return "'" + s.replace("'", "''") + "'"

def set_site(template, mode):
    rec = RECOMMENDED[template]
    sql(
        "insert into site_settings (id) values (1) on conflict do nothing; update site_settings set "
        f"template={q(template)}, color_mode={q(mode)}, show_mode_toggle=true, nav_style={q(rec['navStyle'])}, projects_layout={q(rec['projectsLayout'])}, "
        f"skills_layout={q(rec['skillsLayout'])}, testimonials_layout={q(rec['testimonialsLayout'])}, show_marquee={str(rec['showMarquee']).lower()}, "
        f"show_stats={str(rec['showStats']).lower()}, show_cta={str(rec['showCta']).lower()}, section_config='{{}}'::jsonb where id=1"
    )

class Recorder:
    def __init__(self, template):
        self.template = template
        self.passed = 0
        self.failed = 0
        self.failures = []
    def check(self, ok, label, detail=""):
        if ok:
            self.passed += 1
        else:
            self.failed += 1
            self.failures.append(f"{label}" + (f": {detail}" if detail else ""))
            print("  FAIL", self.template, label, detail[:300])

def expected_sections(template):
    ids = ["about", "skills", "experience", "projects"]
    if int(sql("select count(*) from testimonials where status='PUBLISHED'")) > 0:
        ids.append("testimonials")
    if template in EXTRA:
        kinds = {"services": "SERVICE", "process": "PROCESS", "pricing": "PRICING", "faq": "FAQ"}
        for sid, kind in kinds.items():
            if int(sql(f"select count(*) from section_items where kind='{kind}' and status='PUBLISHED'")) > 0:
                ids.append(sid)
    return ids

def page_texts():
    return {
        "projects": [r for r in sql("select title from projects where status='PUBLISHED'").split("\n") if r],
        "timeline": [r for r in sql("select title from timeline_entries where status='PUBLISHED'").split("\n") if r],
        "items": [r for r in sql("select title from section_items where status='PUBLISHED'").split("\n") if r],
    }

# The suite's own scroll-through. Every step waits for two painted frames and uses an instant scroll, so the page's observers see each stop and no
# node can be jumped over. (The earlier timer-based routine relied on the page's smooth scrolling: when a frame was slow in the headless browser the
# scroll caught up by more than a screen in one frame, an IntersectionObserver never saw the nodes in between, and about one load in six ended with
# a node or two still "pending". That was the routine, not the page: see docs/QUALITY-GATE.md, open finding 2. The old routine is kept as SCROLL_JS_TIMER
# for the investigation script reveal_trace.py.)
SCROLL_JS = """async () => {
  const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const step = Math.max(300, Math.floor(window.innerHeight * 0.6));
  const total = () => document.documentElement.scrollHeight;
  for (let y = 0; y < total(); y += step) { window.scrollTo({ top: y, behavior: 'instant' }); await frames(); await new Promise(r => setTimeout(r, 60)); }
  for (let i = 0; i < 20; i++) {
    window.scrollTo({ top: total(), behavior: 'instant' }); await frames(); await new Promise(r => setTimeout(r, 80));
    if (Math.abs(window.scrollY + window.innerHeight - total()) <= 2) break;
  }
  await new Promise(r => setTimeout(r, 900));
  return total();
}"""

SCROLL_JS_TIMER = """async () => {
  const step = Math.max(300, Math.floor(window.innerHeight * 0.6));
  const total = () => document.documentElement.scrollHeight;
  for (let y = 0; y < total(); y += step) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 140)); }
  // The page scrolls smoothly, so one scroll may not have arrived yet: keep scrolling (never jumping, so every node on the way is seen) until the bottom is really reached, as a visitor would.
  for (let i = 0; i < 40; i++) {
    window.scrollTo(0, total());
    await new Promise(r => setTimeout(r, 100));
    if (Math.abs(window.scrollY + window.innerHeight - total()) <= 2) break;
  }
  await new Promise(r => setTimeout(r, 900));
  return total();
}"""

# What a visitor does with the End key or a link to the last section: one instant jump to the bottom, then a stepwise pass back up. Nodes the jump skipped
# stay hidden only until they are reached; nothing may ever stay hidden while it is on screen.
JUMP_VIEWPORTS = {"1440x900", "390x844"}
JUMP_JS = """async () => {
  const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }); await frames(); await new Promise(r => setTimeout(r, 1000));
}"""
BACK_UP_JS = """async () => {
  const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const step = Math.max(300, Math.floor(window.innerHeight * 0.6));
  for (let y = document.documentElement.scrollHeight; y > 0; y -= step) { window.scrollTo({ top: y, behavior: 'instant' }); await frames(); await new Promise(r => setTimeout(r, 60)); }
  window.scrollTo({ top: 0, behavior: 'instant' }); await frames(); await new Promise(r => setTimeout(r, 900));
}"""
PENDING_IN_VIEW_JS = """() => [...document.querySelectorAll('[data-reveal="pending"]')].filter(n => { const r = n.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight; }).length"""

CLS_INIT = """() => {
  window.__cls = 0;
  new PerformanceObserver((list) => { for (const e of list.getEntries()) { if (!e.hadRecentInput) window.__cls += e.value; } }).observe({ type: 'layout-shift', buffered: true });
}"""

METRICS_JS = """() => {
  const px = (el, p) => el ? parseFloat(getComputedStyle(el)[p]) : null;
  const h1 = document.querySelector('h1');
  const header = document.querySelector('header');
  const sec = document.querySelector('main section[id]:not(#top)') || document.querySelector('section[id]');
  const body = document.body;
  return {
    h1FontPx: px(h1, 'fontSize'), h1Lines: h1 ? Math.round(h1.getBoundingClientRect().height / (parseFloat(getComputedStyle(h1).lineHeight) || px(h1, 'fontSize') * 1.1)) : null,
    headerHeightPx: header ? Math.round(header.getBoundingClientRect().height) : null,
    bodyFontPx: px(body, 'fontSize'), sectionPaddingTopPx: sec ? px(sec, 'paddingTop') : null,
    docHeightPx: document.documentElement.scrollHeight, docWidthPx: document.documentElement.scrollWidth, viewWidthPx: document.documentElement.clientWidth,
  };
}"""

def load(ctx, url, errors):
    page = ctx.new_page()
    page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    page.on("response", lambda r: errors.append(f"http {r.status}: {r.url}") if r.status >= 400 and "favicon" not in r.url else None)
    page.add_init_script(script="(" + CLS_INIT + ")()")
    resp = page.goto(url, wait_until="networkidle")
    return page, resp

def nav_check(page, rec, tag, vp):
    sel = "header a[href^='#'], nav a[href^='#']"
    def visible_links():
        return page.evaluate("""(sel) => [...document.querySelectorAll(sel)].filter(a => { const r = a.getBoundingClientRect(); const s = getComputedStyle(a); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; }).map(a => a.getAttribute('href'))""", sel)
    links = visible_links()
    if not links:
        btn = page.locator("header button[aria-expanded], nav button[aria-expanded]").first
        if btn.count():
            btn.click()
            page.wait_for_timeout(500)
            links = visible_links()
    links = [l for l in links if l not in ("#", "#top", "#main")]
    if not links:
        rec.check(False, f"{tag} nav", "no visible in-page menu link, even after opening the menu")
        return
    target = next((l for l in links if l == "#projects"), links[0])
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(300)
    try:
        page.locator(f"header a[href='{target}'], nav a[href='{target}']").locator("visible=true").first.click(timeout=8000)
    except Exception as error:  # a link that cannot be clicked is a failed check, not a crashed run
        rec.check(False, f"{tag} nav link {target} can be clicked", str(error).splitlines()[0])
        return
    page.wait_for_timeout(1400)
    top = page.evaluate("(id) => { const el = document.getElementById(id); return el ? el.getBoundingClientRect().top : null }", target[1:])
    rec.check(top is not None and -60 <= top <= 420, f"{tag} nav link {target} scrolls its section into place", f"top={top}")

def run_page(ctx, template, mode, vp_name, rec, texts, metrics, sections, probe=None):
    tag = f"{template}/{mode}/{vp_name}"
    errors = []
    page, resp = load(ctx, BASE + "/", errors)
    rec.check(resp is not None and resp.status == 200, f"{tag} loads", str(resp.status if resp else None))
    h1 = page.locator("h1").first.inner_text().strip() if page.locator("h1").count() else ""
    rec.check(len(h1) > 0, f"{tag} has a heading", "no h1")
    page.wait_for_timeout(500)
    metrics[vp_name] = page.evaluate(METRICS_JS)
    # overflow
    ov = page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 1")
    rec.check(not ov, f"{tag} no horizontal overflow", str(metrics[vp_name]))
    # scroll through
    page.evaluate(SCROLL_JS)
    pending = page.evaluate("document.querySelectorAll('[data-reveal=\"pending\"]').length")
    rec.check(pending == 0, f"{tag} every reveal ran after scrolling", f"{pending} still pending")
    if vp_name in JUMP_VIEWPORTS:
        jump_page, _ = load(ctx, BASE + "/", [])
        jump_page.wait_for_timeout(500)
        jump_page.evaluate(JUMP_JS)
        hidden_in_view = jump_page.evaluate(PENDING_IN_VIEW_JS)
        rec.check(hidden_in_view == 0, f"{tag} nothing stays hidden on screen after a jump to the bottom", f"{hidden_in_view} hidden while in view")
        jump_page.evaluate(BACK_UP_JS)
        left = jump_page.evaluate("document.querySelectorAll('[data-reveal=\"pending\"]').length")
        rec.check(left == 0, f"{tag} everything a jump skipped is revealed when scrolled back to", f"{left} still pending")
        jump_page.close()
    # sections
    for sid in sections:
        info = page.evaluate("""(id) => { const el = document.getElementById(id); if (!el) return null; const r = el.getBoundingClientRect(); return { h: r.height, t: (el.innerText || '').trim().length }; }""", sid)
        rec.check(info is not None and info["h"] >= 60 and info["t"] >= 8, f"{tag} section #{sid} renders", str(info))
    rec.check(page.evaluate("!!document.getElementById('contact')"), f"{tag} contact renders")
    rec.check(page.locator("footer").count() >= 1, f"{tag} footer renders")
    # content parity
    body = page.evaluate("document.body.innerText").lower()
    missing = [t for t in texts["projects"] if t.lower() not in body]
    rec.check(not missing, f"{tag} every published project title appears", ", ".join(missing[:3]))
    miss_tl = [t for t in texts["timeline"] if t.lower() not in body]
    rec.check(not miss_tl, f"{tag} every timeline entry appears", ", ".join(miss_tl[:3]))
    if template in EXTRA:
        miss_it = [t for t in texts["items"] if t.lower() not in body]
        rec.check(not miss_it, f"{tag} every services/process/pricing/FAQ item appears", ", ".join(miss_it[:3]))
    # copy probe
    if probe:
        rec.check(probe.lower() in page.evaluate("document.documentElement.innerText + ' ' + [...document.querySelectorAll('a')].map(a => a.textContent).join(' ')").lower(), f"{tag} edited copy shows up", probe)
    # anchors and links
    bad_anchor = page.evaluate("""() => [...document.querySelectorAll("a[href^='#']")].map(a => a.getAttribute('href')).filter(h => h.length > 1 && !document.getElementById(h.slice(1)))""")
    rec.check(not bad_anchor, f"{tag} every in-page link has a target", ",".join(sorted(set(bad_anchor))[:4]))
    dead = page.evaluate("""() => [...document.querySelectorAll('a')].filter(a => a.getAttribute('href') === '#' || /^javascript:/i.test(a.getAttribute('href') || '') || !a.getAttribute('href')).length""")
    rec.check(dead == 0, f"{tag} no dead links", str(dead))
    unsafe = page.evaluate("""() => [...document.querySelectorAll("a[href^='http']")].filter(a => a.target !== '_blank' || !/noopener/.test(a.rel)).map(a => a.href)""")
    rec.check(not unsafe, f"{tag} outside links open safely", ",".join(unsafe[:3]))
    hrefs = page.evaluate("[...document.querySelectorAll('a[href]')].map(a => a.href)")
    rec.check(any("linkedin.com/in/mohamad-aditya-subagja" in h for h in hrefs), f"{tag} LinkedIn link present")
    rec.check(any("instagram.com/mhmdadityyy" in h.lower() for h in hrefs), f"{tag} Instagram link present")
    rec.check(any(h.startswith("mailto:") for h in hrefs), f"{tag} e-mail link present")
    rec.check(not any(re.fullmatch(r"https://(www\.)?github\.com/?", h) for h in hrefs), f"{tag} no empty GitHub link")
    # images
    noalt = page.evaluate("[...document.images].filter(i => !i.hasAttribute('alt')).length")
    rec.check(noalt == 0, f"{tag} every image has alt", str(noalt))
    # layout shift
    cls = page.evaluate("window.__cls || 0")
    rec.check(cls < 0.1, f"{tag} layout shift under 0.1", f"{cls:.4f}")
    metrics[vp_name]["cls"] = round(cls, 4)
    # navigation
    if vp_name in NAV_VIEWPORTS:
        nav_check(page, rec, tag, vp_name)
    # axe
    if vp_name in AXE_VIEWPORTS:
        page.evaluate("window.scrollTo(0,0)")
        page.evaluate(AXE)
        res = page.evaluate("""async () => { const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa'] } }); return { v: r.violations.map(v => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0,2).map(n => n.target.join(' ')) })), inc: r.incomplete.map(v => v.id) }; }""")
        rec.check(not res["v"], f"{tag} axe WCAG 2.0/2.1 A and AA", json.dumps(res["v"])[:400])
        metrics[vp_name]["axeNeedsReview"] = sorted(set(res["inc"]))
    # errors last (collected through the whole load and scroll)
    rec.check(not errors, f"{tag} no console errors or failed requests", " | ".join(errors[:3]))
    page.close()

def run_reduced_motion(browser, template, mode, rec, sections):
    for vp_name in ("1440x900", "390x844"):
        w, h = VIEWPORTS[vp_name]
        ctx = browser.new_context(viewport={"width": w, "height": h}, color_scheme=mode, reduced_motion="reduce")
        errors = []
        page, _ = load(ctx, BASE + "/", errors)
        page.wait_for_timeout(600)
        tag = f"{template}/{mode}/{vp_name} reduced-motion"
        pending = page.evaluate("document.querySelectorAll('[data-reveal=\"pending\"]').length")
        rec.check(pending == 0, f"{tag} nothing waits to be revealed", str(pending))
        hidden = page.evaluate("""() => [...document.querySelectorAll('main h2, main h3')].filter(e => parseFloat(getComputedStyle(e).opacity) < 0.95).length""")
        rec.check(hidden == 0, f"{tag} every heading is visible without scrolling", str(hidden))
        running = page.evaluate("""() => document.getAnimations().filter(a => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations === Infinity).length""")
        metrics_note = running
        rec.check(running == 0, f"{tag} no endless animation runs", str(metrics_note))
        page.close(); ctx.close()

def run_template(browser, template, args, texts):
    rec = Recorder(template)
    metrics = {}
    sections = expected_sections(template)
    t0 = time.time()
    for mode in ("light", "dark"):
        set_site(template, mode)
        metrics[mode] = {}
        for vp_name, (w, h) in VIEWPORTS.items():
            ctx = browser.new_context(viewport={"width": w, "height": h}, color_scheme=mode)
            try:
                run_page(ctx, template, mode, vp_name, rec, texts, metrics[mode], sections)
            except Exception as error:  # a crash inside one page is recorded as a failure of that page
                rec.check(False, f"{template}/{mode}/{vp_name} run completed", str(error).splitlines()[0][:200])
            ctx.close()
        run_reduced_motion(browser, template, mode, rec, sections)
    covered = [
        "Public home page with this template live, light and dark, at 1440x900, 1280x800, 768x1024, 390x844 and 360x800",
        "Section rendering: " + ", ".join(sections) + ", contact, footer",
        "Content parity: every published project, timeline entry" + (" and services/process/pricing/FAQ item" if template in EXTRA else "") + " appears",
        "No horizontal overflow, no console error or failed request, layout shift under 0.1",
        "Scroll reveal completes; reduced motion shows everything with no endless animation",
        "Scroll reveal after a jump straight to the bottom at 1440x900 and 390x844: nothing stays hidden on screen, everything a jump skipped is revealed when scrolled back to",
        "In-page links resolve, outside links open safely, LinkedIn, Instagram and e-mail links present",
        "Menu navigation at 1440x900 and 390x844",
        "axe-core WCAG 2.0/2.1 A and AA at 1440x900 and 390x844",
    ]
    result = {"passed": rec.passed, "failed": rec.failed, "failures": rec.failures, "covered": covered, "seconds": round(time.time() - t0)}
    json.dump(result, open(f"{OUT}/results-{template}.json", "w"), indent=1)
    json.dump(metrics, open(f"{OUT}/metrics-{template}.json", "w"), indent=1)
    print(f"{template}: {rec.passed} passed, {rec.failed} failed ({result['seconds']}s)")
    return rec

def stress_and_copy(browser, templates):
    """Edited copy reaches every template, and the longest text an admin can enter does not break any of them."""
    results = {t: Recorder(t) for t in templates}
    snap = {
        "projects": sql("select json_agg(json_build_object('id', id, 'title', title, 'description', description)) from projects"),
        "timeline": sql("select json_agg(json_build_object('id', id, 'title', title)) from timeline_entries"),
        "items": sql("select json_agg(json_build_object('id', id, 'title', title)) from section_items"),
    }
    long_word = "Supercalifragilisticexpialidocious" * 3
    long_text = ("Reliable systems that keep working under load, with words that go on and on " * 6)[:600]
    try:
        sql("insert into profile (id, display_name, role, tagline) values (1, %s, %s, %s) on conflict (id) do update set display_name=excluded.display_name, role=excluded.role, tagline=excluded.tagline" % (q((long_word)[:80]), q(("Senior Principal Staff Engineer and Visual Designer for Very Long Titles " * 3)[:120]), q(long_text[:240])))
        sql("update projects set title=%s, description=%s where id=(select id from projects order by created_at limit 1)" % (q(long_word[:100]), q(long_text)))
        sql("update timeline_entries set title=%s where id=(select id from timeline_entries limit 1)" % q(long_word[:100]))
        sql("update section_items set title=%s where id=(select id from section_items limit 1)" % q(long_word[:100]))
        sql("insert into site_copy (key, value) values ('a11y.skip', 'CopyProbe skip link'), ('footer.rights', 'CopyProbe footer {year}') on conflict (key) do update set value=excluded.value")
        for template in templates:
            rec = results[template]
            for mode in ("light", "dark"):
                set_site(template, mode)
                for vp_name in ("1440x900", "768x1024", "390x844", "360x800"):
                    w, h = VIEWPORTS[vp_name]
                    ctx = browser.new_context(viewport={"width": w, "height": h}, color_scheme=mode)
                    errors = []
                    page, _ = load(ctx, BASE + "/", errors)
                    page.wait_for_timeout(500)
                    page.evaluate(SCROLL_JS)
                    tag = f"{template}/{mode}/{vp_name} stress"
                    ov = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
                    rec.check(ov <= 1, f"{tag} longest text causes no horizontal overflow", f"{ov}px wider")
                    clipped = page.evaluate("""() => {
                        // A heading inside a sideways-scrolling strip may lie past the screen edge by design; it must still fit inside its own card.
                        const scroller = (e) => { for (let n = e.parentElement; n && n !== document.body; n = n.parentElement) { const o = getComputedStyle(n).overflowX; if (o === 'auto' || o === 'scroll') return n; } return null; };
                        const limit = (e) => { const s = scroller(e); return s ? (e.closest('li') || s).getBoundingClientRect().right : document.documentElement.clientWidth; };
                        return [...document.querySelectorAll('h1, h2, h3')].filter(e => e.getBoundingClientRect().right > limit(e) + 1 && getComputedStyle(e).position !== 'fixed' && !e.closest('[aria-hidden="true"]')).map(e => e.textContent.slice(0, 30));
                    }""")
                    rec.check(not clipped, f"{tag} no heading runs off the screen", ",".join(clipped[:2]))
                    text = page.evaluate("document.documentElement.innerText + ' ' + document.documentElement.textContent").lower()
                    rec.check("copyprobe skip link" in text, f"{tag} edited skip-link copy shows up")
                    rec.check("copyprobe footer" in text, f"{tag} edited footer copy shows up")
                    rec.check(not errors, f"{tag} no console errors", " | ".join(errors[:2]))
                    page.close(); ctx.close()
    finally:
        sql("delete from site_copy where key in ('a11y.skip','footer.rights')")
        sql("delete from profile where id=1")
        for table, key in (("projects", "projects"), ("timeline_entries", "timeline"), ("section_items", "items")):
            rows = json.loads(snap[key]) if snap[key] else []
            for r in rows:
                if "description" in r:
                    sql(f"update {table} set title={q(r['title'])}, description={q(r['description'] or '')} where id={q(r['id'])}")
                else:
                    sql(f"update {table} set title={q(r['title'])} where id={q(r['id'])}")
    for template, rec in results.items():
        path = f"{OUT}/results-{template}.json"
        existing = json.load(open(path)) if os.path.exists(path) else {"passed": 0, "failed": 0, "failures": [], "covered": []}
        existing["passed"] += rec.passed
        existing["failed"] += rec.failed
        existing["failures"] += rec.failures
        for line in ("Stress: the longest name, role, tagline, project, timeline and item titles at 1440, 768, 390 and 360 wide, no overflow",
                     "Edited copy (skip link, footer line) reaches the page"):
            if line not in existing["covered"]:
                existing["covered"].append(line)
        json.dump(existing, open(path, "w"), indent=1)
        print(f"{template} stress/copy: {rec.passed} passed, {rec.failed} failed")

if __name__ == "__main__":
    which = sys.argv[1]
    templates = ALL if which == "all" else which.split(",")
    original = sql("select row_to_json(s) from site_settings s where id=1")
    texts = page_texts()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            for t in templates:
                if "--stress-only" not in sys.argv:
                    run_template(browser, t, sys.argv, texts)
            if "--stress" in sys.argv or "--stress-only" in sys.argv:
                stress_and_copy(browser, templates)
        finally:
            browser.close()
            o = json.loads(original)
            sql(f"update site_settings set template={q(o['template'])}, color_mode={q(o['color_mode'])}, nav_style={q(o['nav_style'])}, projects_layout={q(o['projects_layout'])}, skills_layout={q(o['skills_layout'])}, testimonials_layout={q(o['testimonials_layout'])}, show_marquee={str(o['show_marquee']).lower()}, show_stats={str(o['show_stats']).lower()}, show_cta={str(o['show_cta']).lower()}, section_config={q(json.dumps(o['section_config']))}::jsonb where id=1")
