"use client";

import { SessionProvider } from "next-auth/react";

/**
 * The Auth.js client session is only needed inside the admin (sign out, and
 * any future session-aware control). Keeping it out of the root layout means
 * public pages do not make an extra /api/auth/session request on every visit.
 */
export function AdminSessionProvider({ children }: { children: React.ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>;
}
