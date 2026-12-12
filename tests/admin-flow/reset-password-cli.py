"""
The command-line password reset (`npm run admin:reset-password`), the way back in for an owner who lost the password or the phone.
Checks against a temporary admin account with two-step sign-in on and a signed-in device: an unknown account and a weak password are refused and
change nothing; a good password replaces the old one, signs every device out, keeps two-step sign-in on and is logged; `--disable-two-step`
also clears the authenticator and the recovery codes; the new password then signs in through the real login form and the old ones do not.
Local only: the account is created for this test and deleted at the end; the passwords are random, are passed through the environment, and are
never written to a file or to the output (the test also fails if a password shows up in the command's own output).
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


def check(name, ok, detail=""):
    results.append((name, ok, detail))
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))


EMAIL = f"reset-test-{secrets.token_hex(4)}@example.test"
OLD, FIRST, SECOND = (secrets.token_urlsafe(24) for _ in range(3))
SECRETS = (OLD, FIRST, SECOND)


def bcrypt_hash(password):
    return subprocess.run(
        ["node", "-e", "process.stdout.write(require('bcryptjs').hashSync(process.env.P, 10))"],
        capture_output=True, text=True, check=True, env={**os.environ, "P": password}, cwd=ROOT,
    ).stdout


def matches(password, stored):
    out = subprocess.run(
        ["node", "-e", "process.stdout.write(String(require('bcryptjs').compareSync(process.env.P, process.env.H)))"],
        capture_output=True, text=True, check=True, env={**os.environ, "P": password, "H": stored}, cwd=ROOT,
    ).stdout
    return out == "true"


def run_cli(email, password, *flags):
    env = {**os.environ, "ADMIN_NEW_PASSWORD": password}
    done = subprocess.run(
        ["npx", "tsx", "scripts/admin-reset-password.ts", "--email", email, *flags],
        cwd=ROOT, env=env, capture_output=True, text=True, stdin=subprocess.DEVNULL, timeout=120,
    )
    return done.returncode, done.stdout + done.stderr


one = sql


def add_device():
    sql(f"insert into admin_sessions (user_id, device, expires_at) select id, 'Test device', now() + interval '1 day' from users where email={q(EMAIL)}")


sql(
    "insert into users (name, email, password_hash, role, totp_enabled, totp_secret_enc, recovery_code_hashes) "
    f"values ('Reset Test', {q(EMAIL)}, {q(bcrypt_hash(OLD))}, 'ADMIN', true, 'v1.placeholder.placeholder.placeholder', array['h1','h2'])"
)
try:
    add_device()
    hash_before = one(f"select password_hash from users where email={q(EMAIL)}")

    code, output = run_cli("nobody-" + EMAIL, FIRST)
    check("an unknown account is refused", code == 1 and "No admin account uses" in output, f"exit {code}")

    code, output = run_cli(EMAIL, "short")
    check("a weak password is refused with the reason", code == 1 and "was not accepted" in output, f"exit {code}")
    check("a refused reset changes nothing", one(f"select password_hash from users where email={q(EMAIL)}") == hash_before
          and one(f"select count(*) from admin_sessions s join users u on u.id=s.user_id where u.email={q(EMAIL)}") == "1")

    code, output = run_cli(EMAIL, FIRST)
    stored = one(f"select password_hash from users where email={q(EMAIL)}")
    check("a good password is accepted", code == 0 and "Password changed" in output, f"exit {code}")
    check("the new password is stored as a bcrypt hash and the old one no longer matches",
          stored.startswith("$2") and matches(FIRST, stored) and not matches(OLD, stored))
    check("every signed-in device was signed out", one(f"select count(*) from admin_sessions s join users u on u.id=s.user_id where u.email={q(EMAIL)}") == "0")
    check("two-step sign-in stays on without the flag",
          one(f"select totp_enabled::int || ':' || cardinality(recovery_code_hashes) from users where email={q(EMAIL)}") == "1:2")
    check("the reset is written to the activity log",
          one(f"select count(*) from security_events e join users u on u.id=e.user_id where u.email={q(EMAIL)} and e.type='password_changed' and e.detail='reset from the command line'") == "1")

    add_device()
    code, output = run_cli(EMAIL, SECOND, "--disable-two-step")
    check("the reset with --disable-two-step succeeds", code == 0 and "Two-step sign-in was turned off" in output, f"exit {code}")
    check("two-step sign-in, the authenticator and the recovery codes are cleared",
          one(f"select totp_enabled::int || ':' || coalesce(totp_secret_enc,'null') || ':' || cardinality(recovery_code_hashes) from users where email={q(EMAIL)}") == "0:null:0")
    check("turning two-step off is logged",
          one(f"select count(*) from security_events e join users u on u.id=e.user_id where u.email={q(EMAIL)} and e.type='totp_disabled'") == "1")
    check("the command never prints a password", not any(secret in output for secret in SECRETS))

    with sync_playwright() as p:
        b = p.chromium.launch()
        try:
            def sign_in(password):
                ctx = b.new_context(extra_http_headers={"x-forwarded-for": f"198.51.100.{secrets.randbelow(200) + 20}"})
                page = ctx.new_page()
                page.goto(BASE + "/admin/login", wait_until="networkidle")
                page.fill("input[name=email]", EMAIL)
                page.fill("input[name=password]", password)
                page.click("button[type=submit]")
                try:
                    page.wait_for_url(lambda url: "/login" not in url, timeout=15000)
                    signed_in = True
                except Exception:
                    signed_in = False
                ctx.close()
                return signed_in

            check("the new password signs in through the login form", sign_in(SECOND))
            check("the original password is refused", not sign_in(OLD))
            check("the password set by the first reset is refused", not sign_in(FIRST))
        finally:
            b.close()
finally:
    sql(f"delete from users where email={q(EMAIL)}")

failed = [r for r in results if not r[1]]
print(f"\n{len(results) - len(failed)} passed, {len(failed)} failed")
json.dump(
    {"passed": len(results) - len(failed), "failed": len(failed), "failures": [f"{n}: {d}" for n, ok, d in failed]},
    open(os.path.join(RESULT_DIR, "reset-password-cli.json"), "w"),
    indent=1,
)
sys.exit(1 if failed else 0)
