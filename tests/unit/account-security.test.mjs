import test from "node:test";
import assert from "node:assert/strict";
import {
  base32Decode,
  base32Encode,
  buildOtpauthUri,
  formatSecretForDisplay,
  generateTotpSecret,
  hotp,
  stepAt,
  verifyTotp,
} from "../../src/lib/security/totp.ts";
import { openSecret, sealSecret } from "../../src/lib/security/secret-box.ts";
import { checkPassword } from "../../src/lib/security/password-policy.ts";
import {
  consumeRecoveryCode,
  generateRecoveryCodes,
  hashRecoveryCode,
  looksLikeRecoveryCode,
} from "../../src/lib/security/recovery-codes.ts";
import { describeUserAgent } from "../../src/lib/security/user-agent.ts";

/** The shared secret of RFC 4226 and RFC 6238: the ASCII string "12345678901234567890". */
const RFC_SECRET = Buffer.from("12345678901234567890");

test("HOTP matches the RFC 4226 test values", () => {
  const expected = ["755224", "287082", "359152", "969429", "338314", "254676", "287922", "162583", "399871", "520489"];
  expected.forEach((value, counter) => assert.equal(hotp(RFC_SECRET, counter), value));
});

test("TOTP matches the RFC 6238 SHA-1 test values (eight digits)", () => {
  const vectors = [
    [59, "94287082"],
    [1111111109, "07081804"],
    [1111111111, "14050471"],
    [1234567890, "89005924"],
    [2000000000, "69279037"],
    [20000000000, "65353130"],
  ];
  for (const [seconds, value] of vectors) {
    assert.equal(hotp(RFC_SECRET, stepAt(seconds * 1000), 8), value);
  }
});

test("base32 round-trips and rejects characters outside the alphabet", () => {
  const bytes = Buffer.from("hello world, this is a secret");
  assert.deepEqual(base32Decode(base32Encode(bytes)), bytes);
  assert.equal(base32Encode(Buffer.from("foobar")), "MZXW6YTBOI");
  assert.deepEqual(base32Decode("mzxw 6ytb oi=="), Buffer.from("foobar"));
  assert.equal(base32Decode("MZXW1"), null);
  assert.equal(base32Decode(""), null);
});

test("generated secrets are 32 characters of base32 and differ every time", () => {
  const first = generateTotpSecret();
  const second = generateTotpSecret();
  assert.match(first, /^[A-Z2-7]{32}$/);
  assert.notEqual(first, second);
  assert.equal(formatSecretForDisplay("ABCDEFGHIJKLMNOP"), "ABCD EFGH IJKL MNOP");
});

test("verifyTotp accepts the current step and one step of drift, nothing else", () => {
  const secret = base32Encode(RFC_SECRET);
  const nowMs = 1111111111 * 1000;
  const step = stepAt(nowMs);
  const code = (offset) => hotp(RFC_SECRET, step + offset);
  assert.deepEqual(verifyTotp(secret, code(0), nowMs), { ok: true, step });
  assert.deepEqual(verifyTotp(secret, code(-1), nowMs), { ok: true, step: step - 1 });
  assert.deepEqual(verifyTotp(secret, code(1), nowMs), { ok: true, step: step + 1 });
  assert.deepEqual(verifyTotp(secret, code(-2), nowMs), { ok: false });
  assert.deepEqual(verifyTotp(secret, code(2), nowMs), { ok: false });
  assert.deepEqual(verifyTotp(secret, ` ${code(0).slice(0, 3)} ${code(0).slice(3)} `, nowMs), { ok: true, step });
});

test("verifyTotp refuses a code that was already used", () => {
  const secret = base32Encode(RFC_SECRET);
  const nowMs = 1234567890 * 1000;
  const step = stepAt(nowMs);
  const code = hotp(RFC_SECRET, step);
  assert.equal(verifyTotp(secret, code, nowMs, step).ok, false);
  assert.equal(verifyTotp(secret, code, nowMs, step - 1).ok, true);
  assert.equal(verifyTotp(secret, code, nowMs, null).ok, true);
});

test("verifyTotp refuses malformed input", () => {
  const secret = base32Encode(RFC_SECRET);
  for (const bad of ["", "12345", "1234567", "abcdef", "12 34 5x"]) {
    assert.equal(verifyTotp(secret, bad, 1111111111 * 1000).ok, false, `"${bad}" must be refused`);
  }
  assert.equal(verifyTotp("not base32 !!", "123456", 0).ok, false);
});

test("the otpauth address carries issuer, account and the standard parameters", () => {
  const base32Key = "ABCDEFGHIJKLMNOP";
  const uri = buildOtpauthUri({ secret: base32Key, account: "me@example.com", issuer: "Cavdity Admin" });
  const parsed = new URL(uri);
  assert.equal(parsed.protocol, "otpauth:");
  assert.equal(parsed.host, "totp");
  assert.equal(decodeURIComponent(parsed.pathname), "/Cavdity Admin:me@example.com");
  assert.equal(parsed.searchParams.get("secret"), base32Key);
  assert.equal(parsed.searchParams.get("issuer"), "Cavdity Admin");
  assert.equal(parsed.searchParams.get("digits"), "6");
  assert.equal(parsed.searchParams.get("period"), "30");
  assert.equal(parsed.searchParams.get("algorithm"), "SHA1");
});

test("a sealed secret opens only with the same secret and purpose", () => {
  const signingKey = "a-long-enough-signing-key-for-tests";
  const sealed = sealSecret("JBSWY3DPEHPK3PXP", signingKey, "totp");
  assert.match(sealed, /^v1\.[\w-]+\.[\w-]+\.[\w-]+$/);
  assert.equal(openSecret(sealed, signingKey, "totp"), "JBSWY3DPEHPK3PXP");
  assert.equal(openSecret(sealed, `${signingKey}x`, "totp"), null);
  assert.equal(openSecret(sealed, signingKey, "other"), null);
  assert.equal(openSecret(`${sealed.slice(0, -2)}AA`, signingKey, "totp"), null);
  assert.equal(openSecret("v1.a.b", signingKey, "totp"), null);
  assert.notEqual(sealSecret("JBSWY3DPEHPK3PXP", signingKey, "totp"), sealed, "a fresh IV is used every time");
  assert.throws(() => sealSecret("x", "short", "totp"));
});

test("the password policy asks for length and rejects the usual suspects", () => {
  const context = { email: "adity.subagja@example.com", name: "Mohamad Aditya Subagja" };
  assert.match(checkPassword("", context), /Enter a password/);
  assert.match(checkPassword("short1!", context), /at least 12/);
  assert.match(checkPassword("a".repeat(13), context), /different characters/);
  assert.match(checkPassword("Password12345!", context), /most common/);
  assert.match(checkPassword("my-adity.subagja-pass", context), /email/);
  assert.match(checkPassword("subagja is my family", { name: "Mohamad Aditya Subagja" }), /name/);
  assert.match(checkPassword("abcdefghij".repeat(8), context), /at most 72 bytes/);
  assert.match(checkPassword("éàüöäå".repeat(13), context), /at most 72 bytes/, "the limit counts bytes, not characters");
  assert.equal(checkPassword("abcdefghij".repeat(7).slice(0, 72), context), null, "exactly 72 bytes is allowed");
  assert.equal(checkPassword("correct horse battery staple", context), null);
  assert.equal(checkPassword("two words and a number 41", context), null);
});

test("recovery codes are random, hashed, and work once", () => {
  const { codes, hashes } = generateRecoveryCodes();
  assert.equal(codes.length, 8);
  assert.equal(new Set(codes).size, 8);
  for (const code of codes) assert.match(code, /^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/);
  assert.deepEqual(hashes, codes.map(hashRecoveryCode));
  assert.ok(hashes.every((hash) => /^[0-9a-f]{64}$/.test(hash)));

  const first = consumeRecoveryCode(hashes, codes[3].toLowerCase().replace("-", " "));
  assert.equal(first.ok, true);
  assert.equal(first.remaining.length, 7);
  assert.equal(consumeRecoveryCode(first.remaining, codes[3]).ok, false, "a used code is gone");
  assert.equal(consumeRecoveryCode(hashes, "AAAAA-AAAAA").ok, false);
  assert.equal(consumeRecoveryCode(hashes, "123456").ok, false);
  assert.equal(looksLikeRecoveryCode("ABCDE-FGHJK"), true);
  assert.equal(looksLikeRecoveryCode("123456"), false);
});

test("the device label names browser and system and never echoes the raw header", () => {
  const cases = [
    ["Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36", "Chrome on Linux"],
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0", "Edge on Windows"],
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1", "Safari on iOS"],
    ["Mozilla/5.0 (Android 14; Mobile; rv:127.0) Gecko/127.0 Firefox/127.0", "Firefox on Android"],
    ["", "Unknown device"],
    [null, "Unknown device"],
  ];
  for (const [agent, label] of cases) assert.equal(describeUserAgent(agent), label);
  assert.ok(describeUserAgent("x".repeat(500)).length <= 60);
});
