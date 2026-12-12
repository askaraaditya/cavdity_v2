import type { z } from "zod";
import { auth } from "@/auth";

/**
 * Throws if there is no authenticated session. Used by every mutating
 * server action (projects, skills, etc.) as the first line of defense.
 */
export async function requireAdmin() {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Unauthorized: you must be signed in as an admin to do this.");
  }
  return session;
}

/**
 * Throws unless the session belongs to a SUPER_ADMIN. Used specifically
 * for destructive operations (delete) — an ADMIN can create and edit
 * content, but deleting is reserved for SUPER_ADMIN. This is the actual
 * behavioral difference between the two roles; before this, both roles
 * existed in the schema but behaved identically everywhere.
 */
export async function requireSuperAdmin() {
  const session = await requireAdmin();
  if (session.user.role !== "SUPER_ADMIN") {
    throw new Error("Forbidden: only a Super Admin can do this.");
  }
  return session;
}

/** Postgres error code for a unique-constraint violation. */
export const POSTGRES_UNIQUE_VIOLATION = "23505";

export function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const cause = (error as { cause?: { code?: string } }).cause;
  return cause?.code === POSTGRES_UNIQUE_VIOLATION;
}

/**
 * Flattens a Zod error into a `{ fieldName: message }` map for forms.
 * The first issue per field wins, so the user sees one clear message per
 * input instead of a stack of them.
 */
export function fieldErrorsFromZod(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0]);
    if (!(key in fieldErrors)) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}
