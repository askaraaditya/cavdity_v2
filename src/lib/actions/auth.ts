"use server";

import { headers } from "next/headers";
import { AuthError, CredentialsSignin } from "next-auth";
import { signIn } from "@/auth";
import { createRateLimiter } from "@/lib/rate-limit";
import { readClientInfo } from "@/lib/security/client-info";
import { SECOND_FACTOR_REQUIRED_CODE, TOO_MANY_ATTEMPTS_CODE } from "@/lib/security/second-factor-error";

// Same shared, bounded rate limiter used by /api/contact. Prevents
// unlimited password guessing against a single account from one address.
// The longer windows in src/lib/security/login-guard.ts apply on top of this,
// inside Auth.js itself, so calling the Auth.js route directly is limited too.
const loginRateLimiter = createRateLimiter({ windowMs: 60_000, max: 5 });

export type AuthenticateResult = { error: string } | { needsCode: true } | undefined;

export async function authenticate(formData: FormData, callbackUrl: string): Promise<AuthenticateResult> {
  const { ip } = readClientInfo(await headers());

  if (loginRateLimiter.check(ip)) {
    return { error: "Too many login attempts. Please try again in a minute." };
  }

  const code = formData.get("code");
  const codeGiven = typeof code === "string" && code.trim().length > 0;

  try {
    await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      code: codeGiven ? code : "",
      redirectTo: callbackUrl,
    });
  } catch (error) {
    if (error instanceof CredentialsSignin) {
      if (error.code === SECOND_FACTOR_REQUIRED_CODE) return { needsCode: true };
      if (error.code === TOO_MANY_ATTEMPTS_CODE) {
        return { error: "Too many sign-in attempts. Please wait 15 minutes and try again." };
      }
    }
    if (error instanceof AuthError) {
      // Deliberately generic: never reveal whether the email exists.
      return { error: codeGiven ? "Invalid email, password or code." : "Invalid email or password." };
    }
    // NextAuth throws a redirect internally on success: rethrow anything
    // that isn't an AuthError so that redirect can actually happen.
    throw error;
  }
}
