import test from "node:test";
import assert from "node:assert/strict";
import { evaluateSecurityConfig, MIN_AUTH_SECRET_LENGTH } from "../../src/lib/security/config-check.ts";
import { describeSecurityEvent, SECURITY_EVENT_LABELS } from "../../src/lib/security/events.ts";
import { readClientInfo } from "../../src/lib/security/client-info.ts";

const GOOD = {
  authSecret: "x".repeat(MIN_AUTH_SECRET_LENGTH),
  authUrl: "https://example.com",
  adminEmail: "owner-login@example.com",
  contactEmail: "hello@example.com",
  totpEnabled: true,
  passwordChanged: true,
};

function statuses(input) {
  return Object.fromEntries(evaluateSecurityConfig(input).map((check) => [check.id, check.status]));
}

test("a fully configured account passes every check", () => {
  assert.deepEqual(statuses(GOOD), { secret: "ok", https: "ok", "admin-email": "ok", "two-step": "ok", password: "ok" });
});

test("a missing or short signing secret needs attention, and the secret itself is never repeated", () => {
  assert.equal(statuses({ ...GOOD, authSecret: null }).secret, "attention");
  assert.equal(statuses({ ...GOOD, authSecret: "short" }).secret, "attention");
  assert.equal(statuses({ ...GOOD, authSecret: "y".repeat(31) }).secret, "attention");
  assert.equal(statuses({ ...GOOD, authSecret: "y".repeat(32) }).secret, "ok");
  const shortValue = "very-secret-value-that-is-too-short";
  const text = JSON.stringify(evaluateSecurityConfig({ ...GOOD, authSecret: shortValue }));
  assert.equal(text.includes("very-secret-value"), false);
});

test("only an https address passes, and a local address is explained", () => {
  assert.equal(statuses({ ...GOOD, authUrl: null }).https, "attention");
  assert.equal(statuses({ ...GOOD, authUrl: "http://example.com" }).https, "attention");
  assert.equal(statuses({ ...GOOD, authUrl: "HTTPS://example.com" }).https, "ok");
  const local = evaluateSecurityConfig({ ...GOOD, authUrl: "http://localhost:3000" }).find((check) => check.id === "https");
  assert.equal(local.status, "attention");
  assert.match(local.detail, /local address/);
});

test("signing in with the public contact email is flagged, whatever the letter case", () => {
  assert.equal(statuses({ ...GOOD, adminEmail: "hello@example.com" })["admin-email"], "attention");
  assert.equal(statuses({ ...GOOD, adminEmail: " Hello@Example.com " })["admin-email"], "attention");
  assert.equal(statuses({ ...GOOD, adminEmail: null })["admin-email"], "ok");
});

test("two-step off and an unchanged password are flagged", () => {
  assert.equal(statuses({ ...GOOD, totpEnabled: false })["two-step"], "attention");
  assert.equal(statuses({ ...GOOD, passwordChanged: false }).password, "attention");
});

test("every event kind has its own sentence and an unknown kind falls back", () => {
  for (const [type, label] of Object.entries(SECURITY_EVENT_LABELS)) {
    assert.equal(describeSecurityEvent(type), label);
    assert.ok(label.length > 0 && !label.includes("—"));
  }
  assert.equal(new Set(Object.values(SECURITY_EVENT_LABELS)).size, Object.keys(SECURITY_EVENT_LABELS).length);
  assert.equal(describeSecurityEvent("something_else"), "Security event");
  assert.equal(describeSecurityEvent("constructor"), "Security event");
});

test("the client address is the first forwarded address, bounded, with a fallback", () => {
  const headers = (values) => ({ get: (name) => values[name] ?? null });
  assert.deepEqual(readClientInfo(headers({ "x-forwarded-for": "203.0.113.5, 10.0.0.1", "user-agent": "UA" })), { ip: "203.0.113.5", userAgent: "UA" });
  assert.equal(readClientInfo(headers({})).ip, "unknown");
  assert.equal(readClientInfo(headers({ "x-forwarded-for": "   " })).ip, "unknown");
  assert.equal(readClientInfo(headers({ "x-forwarded-for": "a".repeat(500) })).ip.length, 64);
});
