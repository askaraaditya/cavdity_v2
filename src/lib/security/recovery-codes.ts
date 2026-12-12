import { createHash, randomInt, timingSafeEqual } from "node:crypto";

/**
 * One-time recovery codes for when the authenticator is lost. A code is ten
 * characters from a 32 character alphabet (50 bits), shown once, and stored only
 * as a SHA-256 hash: the codes are random and long, so a fast hash is enough and
 * a stolen database cannot be turned back into usable codes.
 */

export const RECOVERY_CODE_COUNT = 8;
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 10;

function normalize(code: string): string {
  return code.replace(/[\s-]/g, "").toUpperCase();
}

export function hashRecoveryCode(code: string): string {
  return createHash("sha256").update(normalize(code)).digest("hex");
}

/** Codes in the form `ABCDE-FGHJK`, with the hashes to store. */
export function generateRecoveryCodes(count: number = RECOVERY_CODE_COUNT): { codes: string[]; hashes: string[] } {
  const codes: string[] = [];
  for (let index = 0; index < count; index += 1) {
    let raw = "";
    for (let position = 0; position < CODE_LENGTH; position += 1) raw += ALPHABET[randomInt(ALPHABET.length)];
    codes.push(`${raw.slice(0, 5)}-${raw.slice(5)}`);
  }
  return { codes, hashes: codes.map(hashRecoveryCode) };
}

/**
 * Looks `input` up among the stored hashes. On a match the matching hash is removed
 * from the returned list, so a code works once. Every hash is compared, in constant time.
 */
export function consumeRecoveryCode(
  storedHashes: readonly string[],
  input: string,
): { ok: true; remaining: string[] } | { ok: false } {
  const candidate = normalize(input);
  if (candidate.length !== CODE_LENGTH) return { ok: false };
  const given = Buffer.from(hashRecoveryCode(candidate));
  let matchIndex = -1;
  storedHashes.forEach((stored, index) => {
    const storedBuffer = Buffer.from(stored);
    if (storedBuffer.length === given.length && timingSafeEqual(storedBuffer, given) && matchIndex === -1) {
      matchIndex = index;
    }
  });
  if (matchIndex === -1) return { ok: false };
  return { ok: true, remaining: storedHashes.filter((_, index) => index !== matchIndex) };
}

/** True when the text looks like a recovery code rather than a six digit authenticator code. */
export function looksLikeRecoveryCode(input: string): boolean {
  return normalize(input).length === CODE_LENGTH;
}
