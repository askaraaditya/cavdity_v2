import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

/**
 * Authenticated encryption (AES-256-GCM) for the few values that must be stored
 * but must not be readable from a copy of the database, such as a person's TOTP
 * secret. The key is derived with HKDF from the deployment's AUTH_SECRET, so the
 * database alone is not enough to read them. Pure: the secret is a parameter.
 *
 * Sealed format: `v1.<iv>.<tag>.<ciphertext>`, each part base64url.
 */

const VERSION = "v1";
const IV_BYTES = 12;
const KEY_BYTES = 32;
const SALT = "cavdity-admin-secret-box";
const MIN_SECRET_LENGTH = 16;

function deriveKey(authSecret: string, purpose: string): Buffer {
  return Buffer.from(hkdfSync("sha256", authSecret, SALT, purpose, KEY_BYTES));
}

export function sealSecret(plaintext: string, authSecret: string, purpose: string): string {
  if (authSecret.length < MIN_SECRET_LENGTH) {
    throw new Error("The signing secret is too short to protect stored secrets.");
  }
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", deriveKey(authSecret, purpose), iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return [VERSION, iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), ciphertext.toString("base64url")].join(".");
}

/** Returns the plaintext, or null when the value is malformed, was sealed for another purpose, or the secret has changed. */
export function openSecret(sealed: string, authSecret: string, purpose: string): string | null {
  const parts = sealed.split(".");
  if (parts.length !== 4 || parts[0] !== VERSION) return null;
  try {
    const [, iv, tag, ciphertext] = parts;
    const decipher = createDecipheriv("aes-256-gcm", deriveKey(authSecret, purpose), Buffer.from(iv, "base64url"));
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([decipher.update(Buffer.from(ciphertext, "base64url")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
