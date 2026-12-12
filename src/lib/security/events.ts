/**
 * The kinds of security events an admin account records, and the sentence the
 * Security page shows for each. Pure, so the list and the wording live in one
 * place and a new kind cannot be stored without a label.
 */

export const SECURITY_EVENT_LABELS = {
  login: "Signed in",
  login_failed: "Wrong password or code",
  logout: "Signed out",
  password_changed: "Password changed",
  totp_enabled: "Two-step sign-in turned on",
  totp_disabled: "Two-step sign-in turned off",
  recovery_codes_regenerated: "New recovery codes created",
  recovery_code_used: "Recovery code used to sign in",
  session_revoked: "A device was signed out",
  other_sessions_revoked: "All other devices were signed out",
} as const;

export type SecurityEventType = keyof typeof SECURITY_EVENT_LABELS;

export function describeSecurityEvent(type: string): string {
  // Own keys only: `in` would also match inherited names such as "constructor".
  return Object.hasOwn(SECURITY_EVENT_LABELS, type) ? SECURITY_EVENT_LABELS[type as SecurityEventType] : "Security event";
}
