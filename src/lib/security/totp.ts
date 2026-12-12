import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Time-based one-time passwords (RFC 6238) on top of HOTP (RFC 4226), written
 * against node:crypto so the admin needs no extra dependency. The defaults are
 * the ones every authenticator app assumes: HMAC-SHA1, 30 second steps, six
 * digits. This module is pure (no database, no environment) so it can be tested
 * against the RFC vectors.
 */

export const TOTP_STEP_SECONDS = 30;
export const TOTP_DIGITS = 6;

/** Steps accepted on either side of the current one, to absorb clock drift between phone and server. */
const ACCEPTED_DRIFT_STEPS = 1;
const SECRET_BYTES = 20;
const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const CODE_PATTERN = /^\d{6}$/;

export function base32Encode(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  return output;
}

/** Decodes unpadded or padded base32, ignoring spaces and case. Returns null for any other character. */
export function base32Decode(text: string): Buffer | null {
  const cleaned = text.replace(/[\s=]/g, "").toUpperCase();
  if (cleaned.length === 0) return null;
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const char of cleaned) {
    const index = BASE32_ALPHABET.indexOf(char);
    if (index === -1) return null;
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function generateTotpSecret(): string {
  return base32Encode(randomBytes(SECRET_BYTES));
}

/** HOTP value for one counter, as a zero-padded string of `digits` digits. */
export function hotp(secret: Uint8Array, counter: number, digits: number = TOTP_DIGITS): string {
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(counter));
  const hmac = createHmac("sha1", secret).update(message).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) | (hmac[offset + 1] << 16) | (hmac[offset + 2] << 8) | hmac[offset + 3];
  return String(binary % 10 ** digits).padStart(digits, "0");
}

export function stepAt(nowMs: number): number {
  return Math.floor(nowMs / 1000 / TOTP_STEP_SECONDS);
}

export type TotpVerification = { ok: true; step: number } | { ok: false };

/**
 * Checks a six digit code against the secret around `nowMs`. A code is accepted
 * only for a step newer than `lastUsedStep`, so the same code cannot be used
 * twice (a code that was shoulder-surfed or intercepted after login is useless).
 * Every candidate step is compared, with no early exit, in constant time.
 */
export function verifyTotp(
  secretBase32: string,
  code: string,
  nowMs: number,
  lastUsedStep: number | null = null,
): TotpVerification {
  const normalized = code.replace(/\s/g, "");
  if (!CODE_PATTERN.test(normalized)) return { ok: false };
  const secret = base32Decode(secretBase32);
  if (!secret) return { ok: false };

  const given = Buffer.from(normalized);
  const current = stepAt(nowMs);
  let matchedStep: number | null = null;
  for (let step = current - ACCEPTED_DRIFT_STEPS; step <= current + ACCEPTED_DRIFT_STEPS; step += 1) {
    if (step < 0) continue;
    const expected = Buffer.from(hotp(secret, step));
    if (timingSafeEqual(expected, given) && (lastUsedStep === null || step > lastUsedStep)) {
      matchedStep = matchedStep === null ? step : Math.max(matchedStep, step);
    }
  }
  return matchedStep === null ? { ok: false } : { ok: true, step: matchedStep };
}

/** Secret shown to the person in groups of four, for typing into an authenticator app by hand. */
export function formatSecretForDisplay(secretBase32: string): string {
  return secretBase32.replace(/(.{4})/g, "$1 ").trim();
}

/** `otpauth://` address that authenticator apps accept as a link or inside a QR code. */
export function buildOtpauthUri(params: { secret: string; account: string; issuer: string }): string {
  const label = `${encodeURIComponent(params.issuer)}:${encodeURIComponent(params.account)}`;
  const query = new URLSearchParams({
    secret: params.secret,
    issuer: params.issuer,
    algorithm: "SHA1",
    digits: String(TOTP_DIGITS),
    period: String(TOTP_STEP_SECONDS),
  });
  return `otpauth://totp/${label}?${query.toString()}`;
}
