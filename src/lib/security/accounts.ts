import { and, desc, eq, gt, lt, ne } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db } from "@/db/client";
import { adminSessions, securityEvents, users, type AdminSession, type SecurityEvent } from "@/db/schema";
import { getAuthSecret } from "@/lib/env";
import type { SecurityEventType } from "./events";
import { consumeRecoveryCode, generateRecoveryCodes, looksLikeRecoveryCode } from "./recovery-codes";
import { openSecret, sealSecret } from "./secret-box";
import { buildOtpauthUri, formatSecretForDisplay, generateTotpSecret, verifyTotp } from "./totp";

/**
 * Everything the admin account security needs from the database: signed-in
 * devices (one row each, revocable), the security log, two-step sign-in and
 * recovery codes, and the password. The pure parts (codes, hashing of codes,
 * sealing) live in the sibling modules; this file only stores and checks.
 */

/** A signed-in device stays valid this long, whatever happens in between. */
export const ADMIN_SESSION_LIFETIME_SECONDS = 60 * 60 * 24 * 7;
/** How often "last seen" is written, so a busy session does not write on every request. */
const LAST_SEEN_REFRESH_MS = 5 * 60_000;
const BCRYPT_COST = 12;
const TOTP_PURPOSE = "totp-secret";
export const TOTP_ISSUER = "Cavdity Admin";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/* ----------------------------------------------------------------- sessions */

/** Records a signed-in device and returns the id the cookie will carry. Also clears this account's expired rows. */
export async function createAdminSession(userId: string, device: string): Promise<string> {
  const now = new Date();
  await db.delete(adminSessions).where(and(eq(adminSessions.userId, userId), lt(adminSessions.expiresAt, now)));
  const [row] = await db
    .insert(adminSessions)
    .values({ userId, device, expiresAt: new Date(now.getTime() + ADMIN_SESSION_LIFETIME_SECONDS * 1000) })
    .returning({ id: adminSessions.id });
  return row.id;
}

/** True while the device's row exists, belongs to the account and has not expired. Refreshes "last seen". */
export async function validateAdminSession(sessionId: string, userId: string): Promise<boolean> {
  if (!UUID_PATTERN.test(sessionId)) return false;
  const now = new Date();
  const [row] = await db
    .select({ lastSeenAt: adminSessions.lastSeenAt })
    .from(adminSessions)
    .where(and(eq(adminSessions.id, sessionId), eq(adminSessions.userId, userId), gt(adminSessions.expiresAt, now)))
    .limit(1);
  if (!row) return false;
  if (now.getTime() - row.lastSeenAt.getTime() > LAST_SEEN_REFRESH_MS) {
    await db.update(adminSessions).set({ lastSeenAt: now }).where(eq(adminSessions.id, sessionId));
  }
  return true;
}

export async function listAdminSessions(userId: string): Promise<AdminSession[]> {
  return db
    .select()
    .from(adminSessions)
    .where(and(eq(adminSessions.userId, userId), gt(adminSessions.expiresAt, new Date())))
    .orderBy(desc(adminSessions.lastSeenAt));
}

/** Signs one of the account's devices out. False when it was already gone. */
export async function revokeAdminSession(userId: string, sessionId: string): Promise<boolean> {
  if (!UUID_PATTERN.test(sessionId)) return false;
  const removed = await db
    .delete(adminSessions)
    .where(and(eq(adminSessions.id, sessionId), eq(adminSessions.userId, userId)))
    .returning({ id: adminSessions.id });
  return removed.length > 0;
}

/** Used by the sign-out event, which only has the id carried in the cookie. */
export async function endAdminSession(sessionId: string): Promise<void> {
  if (!UUID_PATTERN.test(sessionId)) return;
  await db.delete(adminSessions).where(eq(adminSessions.id, sessionId));
}

/** Signs every device out except `keepSessionId`. Returns how many were signed out. */
export async function revokeOtherAdminSessions(userId: string, keepSessionId: string): Promise<number> {
  const removed = await db
    .delete(adminSessions)
    .where(and(eq(adminSessions.userId, userId), ne(adminSessions.id, keepSessionId)))
    .returning({ id: adminSessions.id });
  return removed.length;
}

/* ------------------------------------------------------------ security log */

/** Appends to the account's security log. A failure to log must not break the action that was logged, so it is reported and swallowed. */
export async function recordSecurityEvent(userId: string, type: SecurityEventType, detail?: string): Promise<void> {
  try {
    await db.insert(securityEvents).values({ userId, type, detail: detail ?? null });
  } catch (error) {
    console.error("[security] could not record event:", type, error);
  }
}

export async function listSecurityEvents(userId: string, limit = 20): Promise<SecurityEvent[]> {
  return db
    .select()
    .from(securityEvents)
    .where(eq(securityEvents.userId, userId))
    .orderBy(desc(securityEvents.createdAt))
    .limit(limit);
}

/* ---------------------------------------------------------------- account */

export interface SecurityOverview {
  totpEnabled: boolean;
  recoveryCodesRemaining: number;
  passwordChangedAt: Date | null;
}

export async function getSecurityOverview(userId: string): Promise<SecurityOverview | null> {
  const [row] = await db
    .select({
      totpEnabled: users.totpEnabled,
      recoveryCodeHashes: users.recoveryCodeHashes,
      passwordChangedAt: users.passwordChangedAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!row) return null;
  return {
    totpEnabled: row.totpEnabled,
    recoveryCodesRemaining: row.recoveryCodeHashes.length,
    passwordChangedAt: row.passwordChangedAt,
  };
}

/** Checks the account's current password, used before the changes that need it re-entered. */
export async function verifyAccountPassword(userId: string, password: string): Promise<boolean> {
  const [row] = await db.select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, userId)).limit(1);
  if (!row) return false;
  return bcrypt.compare(password, row.passwordHash);
}

/** Replaces the password and signs every other device out, so a stolen session does not outlive it. */
export async function changeAccountPassword(userId: string, newPassword: string, keepSessionId: string): Promise<void> {
  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_COST);
  const now = new Date();
  await db.update(users).set({ passwordHash, passwordChangedAt: now, updatedAt: now }).where(eq(users.id, userId));
  await revokeOtherAdminSessions(userId, keepSessionId);
  await recordSecurityEvent(userId, "password_changed");
}

/* ------------------------------------------------------------- two-step */

function requireAuthSecret(): string {
  const secret = getAuthSecret();
  if (!secret) throw new Error("AUTH_SECRET is not set, so two-step secrets cannot be stored safely.");
  return secret;
}

export interface TotpSetup {
  /** The secret as the authenticator app needs it, in groups of four. */
  display: string;
  /** An `otpauth://` link that authenticator apps open directly. */
  uri: string;
}

/**
 * Creates a new secret for the account and stores it sealed but not yet active:
 * sign-in does not ask for a code until the person proves their app works with
 * `confirmTotpSetup`. Starting again replaces an unfinished secret.
 */
export async function startTotpSetup(userId: string, accountLabel: string): Promise<TotpSetup | null> {
  const authSecret = requireAuthSecret();
  const secret = generateTotpSecret();
  const updated = await db
    .update(users)
    .set({ totpSecretEnc: sealSecret(secret, authSecret, TOTP_PURPOSE), updatedAt: new Date() })
    .where(and(eq(users.id, userId), eq(users.totpEnabled, false)))
    .returning({ id: users.id });
  if (updated.length === 0) return null;
  return {
    display: formatSecretForDisplay(secret),
    uri: buildOtpauthUri({ secret, account: accountLabel, issuer: TOTP_ISSUER }),
  };
}

export type ConfirmTotpResult = { ok: true; recoveryCodes: string[] } | { ok: false; reason: "no_setup" | "invalid_code" };

/** Turns two-step sign-in on once a code from the person's app matches, and returns the recovery codes (shown once). */
export async function confirmTotpSetup(userId: string, code: string, nowMs: number = Date.now()): Promise<ConfirmTotpResult> {
  const authSecret = requireAuthSecret();
  return db.transaction(async (tx): Promise<ConfirmTotpResult> => {
    const [row] = await tx.select().from(users).where(eq(users.id, userId)).for("update");
    if (!row || row.totpEnabled || !row.totpSecretEnc) return { ok: false, reason: "no_setup" };
    const secret = openSecret(row.totpSecretEnc, authSecret, TOTP_PURPOSE);
    if (!secret) return { ok: false, reason: "no_setup" };
    const verdict = verifyTotp(secret, code, nowMs, null);
    if (!verdict.ok) return { ok: false, reason: "invalid_code" };
    const { codes, hashes } = generateRecoveryCodes();
    await tx
      .update(users)
      .set({ totpEnabled: true, totpLastStep: verdict.step, recoveryCodeHashes: hashes, updatedAt: new Date() })
      .where(eq(users.id, userId));
    return { ok: true, recoveryCodes: codes };
  });
}

export async function disableTotp(userId: string): Promise<void> {
  await db
    .update(users)
    .set({ totpEnabled: false, totpSecretEnc: null, totpLastStep: null, recoveryCodeHashes: [], updatedAt: new Date() })
    .where(eq(users.id, userId));
}

/** Replaces the recovery codes with a fresh set. Null when two-step sign-in is not on. */
export async function regenerateRecoveryCodes(userId: string): Promise<string[] | null> {
  const { codes, hashes } = generateRecoveryCodes();
  const updated = await db
    .update(users)
    .set({ recoveryCodeHashes: hashes, updatedAt: new Date() })
    .where(and(eq(users.id, userId), eq(users.totpEnabled, true)))
    .returning({ id: users.id });
  return updated.length > 0 ? codes : null;
}

export type SecondFactorResult = { ok: true; usedRecoveryCode: boolean } | { ok: false };

/**
 * Checks the code typed at sign-in: an authenticator code (accepted once per time
 * step) or one of the recovery codes (accepted once). The account row is locked
 * for the check, so two requests racing with the same code cannot both succeed.
 */
export async function verifySecondFactor(userId: string, input: string, nowMs: number = Date.now()): Promise<SecondFactorResult> {
  const authSecret = getAuthSecret();
  if (!authSecret) return { ok: false };
  return db.transaction(async (tx): Promise<SecondFactorResult> => {
    const [row] = await tx.select().from(users).where(eq(users.id, userId)).for("update");
    if (!row || !row.totpEnabled || !row.totpSecretEnc) return { ok: false };

    if (looksLikeRecoveryCode(input)) {
      const consumed = consumeRecoveryCode(row.recoveryCodeHashes, input);
      if (!consumed.ok) return { ok: false };
      await tx.update(users).set({ recoveryCodeHashes: consumed.remaining, updatedAt: new Date() }).where(eq(users.id, userId));
      return { ok: true, usedRecoveryCode: true };
    }

    const secret = openSecret(row.totpSecretEnc, authSecret, TOTP_PURPOSE);
    if (!secret) return { ok: false };
    const verdict = verifyTotp(secret, input, nowMs, row.totpLastStep);
    if (!verdict.ok) return { ok: false };
    await tx.update(users).set({ totpLastStep: verdict.step }).where(eq(users.id, userId));
    return { ok: true, usedRecoveryCode: false };
  });
}
