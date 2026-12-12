"""
Admin account security, end to end through the real admin forms against a local production build.
Phase A (two-step off): devices that can be signed out from the Security page, a copied cookie that stops working the moment its
device is signed out, signing out removing the device row, and a password change that signs the other devices out.
Phase B (two-step on): setup with a code from an authenticator app, what is stored in the database, the code asked for at sign-in,
a replayed code refused, a recovery code accepted once, the limit on code attempts, the brute-force limits on the Auth.js route
itself, and turning two-step off again.
The authenticator codes are computed here with Python's own HMAC code (RFC 6238), independent of the site's implementation.
Local only: it creates one temporary admin account for itself and deletes it (with its sessions and log) at the end. It never
touches the account the site was seeded with, and no password is written to any file or to the output.
Every limit it checks is keyed by the temporary account or by addresses picked at random for each run, so limits that an earlier run
left in the server's memory do not affect it.
"""
import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import struct
import subprocess
import sys
import time

sys.argv = ["x", "all"]
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "regression"))
from suite import AXE, BASE, ROOT, q, sql  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

RESULT_DIR = os.path.join(ROOT, "quality-report", "admin-flow")
os.makedirs(RESULT_DIR, exist_ok=True)

results = []
GENERIC_CODE_ERROR = "Invalid email, password or code."
GENERIC_ERROR = "Invalid email or password."
BLOCKED_ERROR = "Too many sign-in attempts. Please wait 15 minutes and try again."
AXE_RUN = "async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] })).violations.map(v => v.id + ': ' + v.nodes.length)"


def check(name, ok, detail=""):
    results.append((name, ok, detail))
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))


def totp_at(secret_b32, step):
    cleaned = secret_b32.replace(" ", "").upper()
    key = base64.b32decode(cleaned + "=" * ((8 - len(cleaned) % 8) % 8))
    digest = hmac.new(key, struct.pack(">Q", step), hashlib.sha1).digest()
    start = digest[-1] & 15
    return f"{(struct.unpack('>I', digest[start:start + 4])[0] & 0x7FFFFFFF) % 1_000_000:06d}"


_last_step = [0]


def fresh_totp(secret_b32):
    """A code for a time step the site has not accepted yet. The site accepts the current step and one either side, so this
    waits when the next unused step is more than one ahead of the clock."""
    while True:
        now_step = int(time.time() // 30)
        step = max(now_step, _last_step[0] + 1)
        if step - now_step <= 1:
            _last_step[0] = step
            return totp_at(secret_b32, step)
        time.sleep(1)


RUN = secrets.token_hex(4)
EMAIL = f"security-test-{RUN}@example.test"
PASSWORD = secrets.token_urlsafe(18)
NEW_PASSWORD = secrets.token_urlsafe(18)
_ip_counter = [10 + secrets.randbelow(150)]


def next_ip():
    _ip_counter[0] += 1
    return f"198.51.100.{_ip_counter[0]}"


def bcrypt_hash(password):
    return subprocess.run(
        ["node", "-e", "process.stdout.write(require('bcryptjs').hashSync(process.argv[1], 12))", password],
        cwd=ROOT, check=True, capture_output=True, text=True,
    ).stdout


def user_id():
    return sql(f"select id from users where email={q(EMAIL)}")


def session_count():
    return int(sql(f"select count(*) from admin_sessions where user_id='{user_id()}'"))


def recovery_left():
    return int(sql(f"select cardinality(recovery_code_hashes) from users where id='{user_id()}'"))


def event_types():
    return set(sql(f"select type from security_events where user_id='{user_id()}'").split())


def attempt_login(page, email, password, code=None, timeout=10000):
    """Fills the sign-in form. Returns "in" when it lands inside the admin, "code" when it asks for a code, else the error text."""
    page.goto(f"{BASE}/admin/login", wait_until="networkidle")
    page.fill("input[name=email]", email)
    page.fill("input[name=password]", password)
    page.click("button[type=submit]")
    if code is not None:
        page.wait_for_selector("input[name=code]", timeout=timeout)
        page.fill("input[name=code]", code)
        page.click("button[type=submit]")
    try:
        page.wait_for_url(lambda u: "/login" not in u, timeout=timeout)
        return "in"
    except Exception:
        pass
    alert = page.locator("form [role=alert]")
    if alert.count():
        return alert.first.inner_text()
    return "code" if page.locator("input[name=code]").count() and code is None else "no message"


with sync_playwright() as p:
    b = p.chromium.launch()
    contexts = []
    errors = []

    def new_page(width=1440, height=900):
        ctx = b.new_context(viewport={"width": width, "height": height}, extra_http_headers={"x-forwarded-for": next_ip()})
        contexts.append(ctx)
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        return page

    try:
        sql(
            "insert into users (name, email, password_hash, role) values "
            f"('Security Test', {q(EMAIL)}, {q(bcrypt_hash(PASSWORD))}, 'ADMIN')"
        )

        # ---------- gates for a visitor ----------
        anon = new_page()
        anon.goto(f"{BASE}/admin/security", wait_until="networkidle")
        check("anonymous /admin/security goes to the login", "/login" in anon.url, anon.url)
        wrong = new_page()
        check("a wrong password is refused with the generic message", attempt_login(wrong, EMAIL, "not-the-password") == GENERIC_ERROR)
        check("an unknown email gets the same message", attempt_login(wrong, f"nobody-{RUN}@example.test", "not-the-password") == GENERIC_ERROR)

        # ================= PHASE A: two-step off =================
        main = new_page()
        check("sign in with the password works", attempt_login(main, EMAIL, PASSWORD) == "in")
        check("the device was recorded", session_count() == 1, str(session_count()))

        main.goto(f"{BASE}/admin/security", wait_until="networkidle")
        check("the Security page has one h1", main.locator("h1").count() == 1 and main.locator("h1").inner_text() == "Security")
        check("the sidebar links to Security", main.locator("nav a[href='/admin/security']").count() >= 1)
        check("this device is marked", main.get_by_text("This device").count() == 1)
        check("the checklist names the missing two-step sign-in", main.get_by_text("Two-step sign-in: needs attention").count() == 1)
        check("the checklist flags the never-changed password", main.get_by_text("Password: needs attention").count() == 1)
        listed = main.locator("[aria-labelledby=devices-title] li").count()
        check("the Security page lists every signed-in device", listed == session_count(), f"{listed} listed, {session_count()} in the database")

        # --- a second browser, and a copy of its cookie ---
        victim = new_page()
        check("a second browser signs in", attempt_login(victim, EMAIL, PASSWORD) == "in")
        victim.goto(f"{BASE}/admin/security", wait_until="networkidle")
        check("the second browser reaches the admin", "/login" not in victim.url)
        thief = b.new_context(extra_http_headers={"x-forwarded-for": next_ip()})
        contexts.append(thief)
        thief.add_cookies(victim.context.cookies())
        stolen = thief.new_page()
        stolen.goto(f"{BASE}/admin", wait_until="networkidle")
        check("a copied cookie works while its device is signed in (control)", "/login" not in stolen.url, stolen.url)
        bystander = new_page()
        attempt_login(bystander, EMAIL, PASSWORD)

        # The newest other device is the one signed in last, so it is the first row with a Sign out button.
        main.goto(f"{BASE}/admin/security", wait_until="networkidle")
        before = session_count()
        main.locator("[aria-labelledby=devices-title]").get_by_role("button", name="Sign out", exact=True).first.click()
        main.wait_for_selector("text=was signed out")
        check("signing a device out removes its row", session_count() == before - 1, f"{before} -> {session_count()}")
        pages_after = {name: pg for name, pg in (("victim", victim), ("bystander", bystander))}
        gone = [name for name, pg in pages_after.items() if "/login" in pg.goto(f"{BASE}/admin", wait_until="networkidle").url]
        check("exactly one of the two other browsers was signed out", len(gone) == 1, str(gone))
        signed_out = pages_after[gone[0]] if gone else victim
        check("the signed-out browser gets no session from /api/auth/session", signed_out.context.request.get(f"{BASE}/api/auth/session").text().strip() == "null")
        if gone == ["victim"]:
            stolen.goto(f"{BASE}/admin", wait_until="networkidle")
            check("the copied cookie is refused as well", "/login" in stolen.url, stolen.url)
        else:
            # The copy belongs to the device that is still signed in, so it still works; sign that one out and test again.
            main.goto(f"{BASE}/admin/security", wait_until="networkidle")
            main.locator("[aria-labelledby=devices-title]").get_by_role("button", name="Sign out", exact=True).first.click()
            main.wait_for_selector("text=was signed out")
            stolen.goto(f"{BASE}/admin", wait_until="networkidle")
            check("the copied cookie is refused as well", "/login" in stolen.url, stolen.url)

        # --- sign out all other devices ---
        extra_one = new_page()
        attempt_login(extra_one, EMAIL, PASSWORD)
        extra_two = new_page()
        attempt_login(extra_two, EMAIL, PASSWORD)
        main.goto(f"{BASE}/admin/security", wait_until="networkidle")
        check("more devices are listed now", session_count() >= 3, str(session_count()))
        main.get_by_role("button", name="Sign out all other devices").click()
        main.wait_for_selector("text=other devices were signed out")
        check("only this device is left", session_count() == 1, str(session_count()))
        check("the others are sent to the login", all("/login" in pg.goto(f"{BASE}/admin", wait_until="networkidle").url for pg in (extra_one, extra_two)))
        main.goto(f"{BASE}/admin", wait_until="networkidle")
        check("this device stays signed in", "/login" not in main.url, main.url)

        # --- signing out removes the row and kills the cookie ---
        leaving = new_page()
        attempt_login(leaving, EMAIL, PASSWORD)
        leaving_cookies = leaving.context.cookies()
        rows_before_logout = session_count()
        leaving.goto(f"{BASE}/admin", wait_until="networkidle")
        leaving.get_by_role("button", name="Sign out", exact=True).first.click()
        leaving.wait_for_url(lambda u: "/login" in u, timeout=10000)
        check("signing out removes the device row", session_count() == rows_before_logout - 1, f"{rows_before_logout} -> {session_count()}")
        replayed = b.new_context(extra_http_headers={"x-forwarded-for": next_ip()})
        contexts.append(replayed)
        replayed.add_cookies(leaving_cookies)
        replay_page = replayed.new_page()
        replay_page.goto(f"{BASE}/admin", wait_until="networkidle")
        check("the cookie from before sign-out is refused", "/login" in replay_page.url, replay_page.url)

        # --- password change ---
        main.goto(f"{BASE}/admin/security", wait_until="networkidle")

        def change_password(current, new, repeat):
            main.fill("#change-current-password", current)
            main.fill("#newPassword", new)
            main.fill("#confirmPassword", repeat)
            main.get_by_role("button", name="Change password").click()
            main.wait_for_timeout(1800)

        change_password("not-my-password", NEW_PASSWORD, NEW_PASSWORD)
        check("a wrong current password is refused", main.get_by_text("That password is not correct.").count() == 1)
        change_password(PASSWORD, NEW_PASSWORD, NEW_PASSWORD + "x")
        check("two different new passwords are refused", main.get_by_text("The two new passwords do not match.").count() == 1)
        change_password(PASSWORD, "password1234", "password1234")
        check("a common password is refused", main.locator("#newPassword-error").count() == 1)
        change_password(PASSWORD, "short", "short")
        check("a short password is refused", main.locator("#newPassword-error").count() == 1)
        check("none of those changed the password", sql(f"select password_changed_at is null from users where id='{user_id()}'") == "t")

        other_device = new_page()
        attempt_login(other_device, EMAIL, PASSWORD)
        check("another device is signed in before the change", session_count() == 2, str(session_count()))
        change_password(PASSWORD, NEW_PASSWORD, NEW_PASSWORD)
        check("a good new password is accepted", main.get_by_text("Password changed. Every other device was signed out.").count() == 1)
        check("every other device was signed out, this one kept", session_count() == 1, str(session_count()))
        main.goto(f"{BASE}/admin/security", wait_until="networkidle")
        check("this device is still signed in", "/login" not in main.url)
        other_device.goto(f"{BASE}/admin", wait_until="networkidle")
        check("the other device was sent to the login by the change", "/login" in other_device.url, other_device.url)
        check("the old password no longer works", attempt_login(new_page(), EMAIL, PASSWORD) == GENERIC_ERROR)
        phone = new_page(375, 812)
        check("the new password works (phone browser)", attempt_login(phone, EMAIL, NEW_PASSWORD) == "in")
        phone.goto(f"{BASE}/admin/security", wait_until="networkidle")
        phone.add_script_tag(content=AXE)
        axe_phone = phone.evaluate(AXE_RUN)
        check("axe finds no violations on the Security page at 375 wide", not axe_phone, str(axe_phone))
        overflow = phone.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        check("no horizontal scroll at 375 wide", overflow <= 0, f"{overflow}px")
        phone.screenshot(path=os.path.join(RESULT_DIR, "security-375.png"), full_page=True)

        # ================= PHASE B: two-step on =================
        main.goto(f"{BASE}/admin/security", wait_until="networkidle")
        main.get_by_role("button", name="Set up two-step sign-in").click()
        main.wait_for_selector("code")
        secret = main.locator("code").first.inner_text().replace(" ", "")
        check("the secret is a 32 character base32 key", re.fullmatch(r"[A-Z2-7]{32}", secret) is not None, f"{len(secret)} chars")
        main.add_script_tag(content=AXE)
        axe_setup = main.evaluate(AXE_RUN)
        check("axe finds no violations while the secret is shown", not axe_setup, str(axe_setup))
        main.fill("#setup-code", "000000")
        main.get_by_role("button", name="Turn on two-step sign-in").click()
        main.wait_for_selector("#setup-code-error")
        check("a wrong code does not turn it on", sql(f"select totp_enabled from users where id='{user_id()}'") == "f")
        main.fill("#setup-code", fresh_totp(secret))
        main.get_by_role("button", name="Turn on two-step sign-in").click()
        main.wait_for_selector("#recovery-codes-title")
        codes = [li.inner_text().strip() for li in main.locator("section[aria-labelledby=recovery-codes-title] li").all()]
        check("eight recovery codes are shown once", len(codes) == 8 and all(re.fullmatch(r"[A-Z2-9]{5}-[A-Z2-9]{5}", c) for c in codes), str(len(codes)))
        main.get_by_role("button", name="I have saved these codes").click()
        main.wait_for_selector("text=Two-step sign-in is on.")
        check("the panel now reports two-step as on", main.get_by_text("8 unused recovery codes left.").count() == 1)
        axe_on = main.evaluate(AXE_RUN)
        check("axe finds no violations once two-step is on", not axe_on, str(axe_on))

        stored = sql(f"select totp_secret_enc from users where id='{user_id()}'")
        hashes = sql(f"select unnest(recovery_code_hashes) from users where id='{user_id()}'").split()
        check("the stored secret is sealed, not the plain key", stored.startswith("v1.") and secret not in stored)
        check("only hashes of the recovery codes are stored", len(hashes) == 8 and all(re.fullmatch(r"[0-9a-f]{64}", h) for h in hashes) and not any(c.replace("-", "") in "".join(hashes) for c in codes))

        # The site allows five code attempts per account in 15 minutes. These are attempts one to five, then the sixth is blocked.
        step_two = new_page()
        step_two.goto(f"{BASE}/admin/login", wait_until="networkidle")
        step_two.fill("input[name=email]", EMAIL)
        step_two.fill("input[name=password]", NEW_PASSWORD)
        step_two.click("button[type=submit]")
        step_two.wait_for_selector("input[name=code]")
        check("the password alone asks for a code", step_two.locator("input[name=code]").count() == 1)
        check("the email and password survive the code step", step_two.input_value("input[name=email]") == EMAIL and step_two.input_value("input[name=password]") == NEW_PASSWORD)
        step_two.fill("input[name=code]", "000000")
        step_two.click("button[type=submit]")
        step_two.wait_for_selector("form [role=alert]")
        check("attempt 1: a wrong code is refused with the generic message", step_two.locator("form [role=alert]").inner_text() == GENERIC_CODE_ERROR)
        right_code = fresh_totp(secret)
        step_two.fill("input[name=code]", right_code)
        step_two.click("button[type=submit]")
        step_two.wait_for_url(lambda u: "/login" not in u, timeout=10000)
        check("attempt 2: the right code signs in", "/login" not in step_two.url)
        check("attempt 3: the same code cannot be used twice", attempt_login(new_page(), EMAIL, NEW_PASSWORD, code=right_code) == GENERIC_CODE_ERROR)
        spent = codes[0]
        check("attempt 4: a recovery code signs in", attempt_login(new_page(), EMAIL, NEW_PASSWORD, code=spent) == "in")
        check("attempt 5: the same recovery code does not work again", attempt_login(new_page(), EMAIL, NEW_PASSWORD, code=spent) == GENERIC_CODE_ERROR)
        check("exactly one recovery code was used up", recovery_left() == 7, str(recovery_left()))
        check("attempt 6: a sixth code attempt is blocked, even with a valid recovery code", attempt_login(new_page(), EMAIL, NEW_PASSWORD, code=codes[1]) == BLOCKED_ERROR)
        check("the blocked attempt did not use the recovery code", recovery_left() == 7, str(recovery_left()))

        # ---------- brute force on the Auth.js route itself ----------
        flood = b.new_context(extra_http_headers={"x-forwarded-for": f"203.0.113.{1 + secrets.randbelow(250)}"})
        contexts.append(flood)
        csrf = flood.request.get(f"{BASE}/api/auth/csrf").json()["csrfToken"]

        def direct(password, code=""):
            response = flood.request.post(
                f"{BASE}/api/auth/callback/credentials",
                form={"csrfToken": csrf, "email": EMAIL, "password": password, "code": code, "callbackUrl": f"{BASE}/admin"},
                max_redirects=0,
            )
            return response.headers.get("location", "")

        locations = [direct("wrong-password-attempt") for _ in range(14)]
        check("direct attempts are answered with the generic error first", "code=credentials" in locations[0], locations[0])
        check("direct attempts are then blocked", all("too_many_attempts" in loc for loc in locations[10:]), str(locations[10:]))
        check("a blocked address is refused even with the right password", "too_many_attempts" in direct(NEW_PASSWORD))
        other_address = new_page()
        check("the owner is not locked out from another address (password only, no code asked yet)", attempt_login(other_address, EMAIL, NEW_PASSWORD) == "code")

        # ---------- turn two-step off ----------
        main.goto(f"{BASE}/admin/security", wait_until="networkidle")
        main.get_by_role("button", name="Turn off two-step sign-in").first.click()
        main.fill("#off-current-password", "not-my-password")
        main.get_by_role("button", name="Turn off two-step sign-in").last.click()
        main.wait_for_selector("#off-current-password-error")
        check("turning it off needs the right password", sql(f"select totp_enabled from users where id='{user_id()}'") == "t")
        main.fill("#off-current-password", NEW_PASSWORD)
        main.get_by_role("button", name="Turn off two-step sign-in").last.click()
        main.wait_for_selector("text=Set up two-step sign-in")
        check("two-step is off and nothing secret is kept", sql(f"select totp_enabled, totp_secret_enc is null, totp_last_step is null, cardinality(recovery_code_hashes) from users where id='{user_id()}'") == "f|t|t|0")
        check("with two-step off the password alone signs in", attempt_login(new_page(), EMAIL, NEW_PASSWORD) == "in")

        kinds = event_types()
        expected = {"login", "login_failed", "totp_enabled", "recovery_code_used", "session_revoked", "other_sessions_revoked", "logout", "password_changed", "totp_disabled"}
        check("the security log recorded every kind of event", expected <= kinds, f"missing: {sorted(expected - kinds)}")
        main.goto(f"{BASE}/admin/security", wait_until="networkidle")
        check("the log is shown on the page, newest first", main.locator("[aria-labelledby=activity-title] li").count() == 15 and main.locator("[aria-labelledby=activity-title] li").first.inner_text().startswith("Signed in"))
        check("the log names the two-step change", main.get_by_text("Two-step sign-in turned off").count() >= 1)
        main.goto(f"{BASE}/admin", wait_until="networkidle")
        check("the overview still opens", "/login" not in main.url and main.locator("h1").count() >= 1)
        check("no uncaught page errors", not errors, " | ".join(errors[:2]))
    finally:
        sql(f"delete from users where email={q(EMAIL)}")
        for ctx in contexts:
            ctx.close()
        b.close()

failed = [r for r in results if not r[1]]
print(f"\n{len(results) - len(failed)} passed, {len(failed)} failed")
json.dump(
    {"passed": len(results) - len(failed), "failed": len(failed), "failures": [f"{n}: {d}" for n, ok, d in failed]},
    open(os.path.join(RESULT_DIR, "account-security.json"), "w"),
    indent=1,
)
sys.exit(1 if failed else 0)
