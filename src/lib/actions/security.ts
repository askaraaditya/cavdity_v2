"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  changeAccountPassword,
  confirmTotpSetup,
  disableTotp,
  recordSecurityEvent,
  regenerateRecoveryCodes,
  revokeAdminSession,
  revokeOtherAdminSessions,
  startTotpSetup,
  verifyAccountPassword,
  type TotpSetup,
} from "@/lib/security/accounts";
import { loginGuard } from "@/lib/security/login-guard";
import { checkPassword } from "@/lib/security/password-policy";
import { fieldErrorsFromZod, requireAdmin } from "./shared";

/**
 * Server actions behind the Security page. Each one re-checks the session
 * itself (a revoked device is refused here too), and every change that weakens
 * or replaces a credential asks for the current password again.
 */

export interface SecurityFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
  success?: string;
  /** Recovery codes, returned once by the actions that create them. */
  recoveryCodes?: string[];
}

const PASSWORD_BLOCKED_MESSAGE = "Too many password attempts. Please wait 15 minutes and try again.";
const WRONG_PASSWORD_MESSAGE = "That password is not correct.";

/** Re-checks the current password with its own rate limit. Returns an error message, or null when it matches. */
async function confirmCurrentPassword(userId: string, password: string): Promise<string | null> {
  if (loginGuard.isPasswordCheckBlocked(userId)) return PASSWORD_BLOCKED_MESSAGE;
  return (await verifyAccountPassword(userId, password)) ? null : WRONG_PASSWORD_MESSAGE;
}

const passwordOnlySchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password.").max(1024),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password.").max(1024),
  newPassword: z.string().min(1, "Enter a new password.").max(1024),
  confirmPassword: z.string().max(1024),
});

export async function changePassword(_previous: SecurityFormState, formData: FormData): Promise<SecurityFormState> {
  const session = await requireAdmin();
  const parsed = changePasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrorsFromZod(parsed.error) };
  const { currentPassword, newPassword, confirmPassword } = parsed.data;

  if (newPassword !== confirmPassword) {
    return { fieldErrors: { confirmPassword: "The two new passwords do not match." } };
  }
  const policyProblem = checkPassword(newPassword, { email: session.user.email ?? undefined, name: session.user.name ?? undefined });
  if (policyProblem) return { fieldErrors: { newPassword: policyProblem } };

  const passwordProblem = await confirmCurrentPassword(session.user.id, currentPassword);
  if (passwordProblem) return { fieldErrors: { currentPassword: passwordProblem } };

  await changeAccountPassword(session.user.id, newPassword, session.user.sessionId);
  revalidatePath("/admin/security");
  return { success: "Password changed. Every other device was signed out." };
}

export async function beginTwoStepSetup(): Promise<{ error: string } | TotpSetup> {
  const session = await requireAdmin();
  const setup = await startTotpSetup(session.user.id, session.user.email ?? session.user.name ?? "admin");
  if (!setup) return { error: "Two-step sign-in is already turned on." };
  return setup;
}

const codeSchema = z.object({
  code: z.string().trim().min(1, "Enter the code from your authenticator app.").max(16),
});

export async function confirmTwoStepSetup(_previous: SecurityFormState, formData: FormData): Promise<SecurityFormState> {
  const session = await requireAdmin();
  const parsed = codeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrorsFromZod(parsed.error) };

  const result = await confirmTotpSetup(session.user.id, parsed.data.code);
  if (!result.ok) {
    return result.reason === "no_setup"
      ? { error: "The setup expired. Start again to get a new secret." }
      : { fieldErrors: { code: "That code is not right. Check the time on your phone and try the next code." } };
  }
  await recordSecurityEvent(session.user.id, "totp_enabled");
  revalidatePath("/admin/security");
  return { success: "Two-step sign-in is on.", recoveryCodes: result.recoveryCodes };
}

export async function turnOffTwoStep(_previous: SecurityFormState, formData: FormData): Promise<SecurityFormState> {
  const session = await requireAdmin();
  const parsed = passwordOnlySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrorsFromZod(parsed.error) };

  const passwordProblem = await confirmCurrentPassword(session.user.id, parsed.data.currentPassword);
  if (passwordProblem) return { fieldErrors: { currentPassword: passwordProblem } };

  await disableTotp(session.user.id);
  await recordSecurityEvent(session.user.id, "totp_disabled");
  revalidatePath("/admin/security");
  return { success: "Two-step sign-in is off." };
}

export async function createNewRecoveryCodes(_previous: SecurityFormState, formData: FormData): Promise<SecurityFormState> {
  const session = await requireAdmin();
  const parsed = passwordOnlySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrorsFromZod(parsed.error) };

  const passwordProblem = await confirmCurrentPassword(session.user.id, parsed.data.currentPassword);
  if (passwordProblem) return { fieldErrors: { currentPassword: passwordProblem } };

  const codes = await regenerateRecoveryCodes(session.user.id);
  if (!codes) return { error: "Turn on two-step sign-in first." };
  await recordSecurityEvent(session.user.id, "recovery_codes_regenerated");
  revalidatePath("/admin/security");
  return { success: "New recovery codes created. The old ones no longer work.", recoveryCodes: codes };
}

export async function signOutDevice(sessionId: string): Promise<{ error?: string }> {
  const session = await requireAdmin();
  if (sessionId === session.user.sessionId) return { error: "That is this device. Use Sign out in the menu instead." };
  const removed = await revokeAdminSession(session.user.id, sessionId);
  if (removed) await recordSecurityEvent(session.user.id, "session_revoked");
  revalidatePath("/admin/security");
  return {};
}

export async function signOutOtherDevices(): Promise<{ error?: string; count: number }> {
  const session = await requireAdmin();
  const count = await revokeOtherAdminSessions(session.user.id, session.user.sessionId);
  if (count > 0) await recordSecurityEvent(session.user.id, "other_sessions_revoked", `${count}`);
  revalidatePath("/admin/security");
  return { count };
}
