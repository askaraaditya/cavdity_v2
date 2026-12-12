"""
The media upload endpoint, end to end against a local production build: who may call it, and that a file whose first bytes do not match its
declared type is refused before it goes anywhere. A file that passes is stopped afterwards by "not configured" (this test refuses to run when
Cloudinary is configured, so that it can never upload anything to a real media account).
Local only: it creates one temporary admin account for itself and deletes it at the end; no password is written to any file or to the output.
"""
import json
import os
import secrets
import struct
import subprocess
import sys
import zlib

sys.argv = ["x", "all"]
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "regression"))
from suite import BASE, ROOT, q, sql  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

if any(os.environ.get(name) for name in ("CLOUDINARY_URL", "CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET")):
    raise SystemExit("Cloudinary is configured in this environment. This test would upload a real file, so it does not run here.")

RESULT_DIR = os.path.join(ROOT, "quality-report", "admin-flow")
os.makedirs(RESULT_DIR, exist_ok=True)
results = []


def check(name, ok, detail=""):
    results.append((name, ok, detail))
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))


def png_1x1():
    def chunk(kind, data):
        body = kind + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)

    raw = zlib.compress(b"\x00\xff\x00\x00")
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", 1, 1, 8, 2, 0, 0, 0)) + chunk(b"IDAT", raw) + chunk(b"IEND", b"")


RUN = secrets.token_hex(4)
EMAIL = f"upload-test-{RUN}@example.test"
PASSWORD = secrets.token_urlsafe(18)
IP = f"198.51.100.{10 + secrets.randbelow(200)}"
HASH = subprocess.run(
    ["node", "-e", "process.stdout.write(require('bcryptjs').hashSync(process.argv[1], 12))", PASSWORD],
    cwd=ROOT, check=True, capture_output=True, text=True,
).stdout

with sync_playwright() as p:
    b = p.chromium.launch()
    try:
        sql(f"insert into users (name, email, password_hash, role) values ('Upload Test', {q(EMAIL)}, {q(HASH)}, 'ADMIN')")

        anonymous = b.new_context(extra_http_headers={"x-forwarded-for": IP})
        response = anonymous.request.post(f"{BASE}/api/upload", multipart={"file": {"name": "a.png", "mimeType": "image/png", "buffer": png_1x1()}})
        check("anonymous upload is refused", response.status == 401, str(response.status))

        ctx = b.new_context(extra_http_headers={"x-forwarded-for": IP})
        page = ctx.new_page()
        page.goto(f"{BASE}/admin/login", wait_until="networkidle")
        page.fill("input[name=email]", EMAIL)
        page.fill("input[name=password]", PASSWORD)
        page.click("button[type=submit]")
        page.wait_for_url(lambda u: "/login" not in u, timeout=30000)

        def upload(name, mime, data, context="profile-photo"):
            return ctx.request.post(f"{BASE}/api/upload", multipart={"file": {"name": name, "mimeType": mime, "buffer": data}, "context": context})

        mismatch = "The file's contents do not match its type."
        cases = [
            ("an HTML page labelled image/png", "page.png", "image/png", b"<!doctype html><script>alert(1)</script>"),
            ("a script labelled video/mp4", "clip.mp4", "video/mp4", b"#!/bin/sh\nrm -rf /\n"),
            ("an SVG labelled image/png", "logo.png", "image/png", b"<svg xmlns='http://www.w3.org/2000/svg' onload='alert(1)'/>"),
            ("a PHP file labelled image/jpeg", "shell.jpg", "image/jpeg", b"<?php system($_GET['c']); ?>"),
            ("a real PNG labelled image/jpeg", "photo.jpg", "image/jpeg", png_1x1()),
            ("an empty file labelled image/png", "empty.png", "image/png", b""),
        ]
        for label, name, mime, data in cases:
            result = upload(name, mime, data, "project-video" if mime.startswith("video") else "profile-photo")
            body = result.json() if result.headers.get("content-type", "").startswith("application/json") else {}
            check(f"{label} is refused", result.status == 422 and body.get("error") == mismatch, f"{result.status} {body.get('error', '')[:80]}")

        wrong_type = upload("page.html", "text/html", b"<html></html>")
        check("a type that is not an image or video is refused", wrong_type.status == 422 and "Unsupported file type" in wrong_type.json()["error"], str(wrong_type.status))

        genuine = upload("photo.png", "image/png", png_1x1())
        check("a genuine PNG gets past the content check and stops at 'not configured'", genuine.status == 503 and "not configured" in genuine.json()["error"], f"{genuine.status} {genuine.text()[:80]}")
        check("an unknown context falls back to the default and still checks the bytes", upload("x.png", "image/png", b"not a png", "constructor").status == 422)
    finally:
        sql(f"delete from users where email={q(EMAIL)}")
        b.close()

failed = [r for r in results if not r[1]]
print(f"\n{len(results) - len(failed)} passed, {len(failed)} failed")
json.dump(
    {"passed": len(results) - len(failed), "failed": len(failed), "failures": [f"{n}: {d}" for n, ok, d in failed]},
    open(os.path.join(RESULT_DIR, "upload-guard.json"), "w"),
    indent=1,
)
sys.exit(1 if failed else 0)
