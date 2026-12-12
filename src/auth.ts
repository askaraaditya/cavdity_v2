import NextAuth, { AuthError } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { authConfig } from "@/auth.config";
import { getUserByEmail } from "@/lib/users";
import {
  ADMIN_SESSION_LIFETIME_SECONDS,
  createAdminSession,
  endAdminSession,
  recordSecurityEvent,
  validateAdminSession,
  verifySecondFactor,
} from "@/lib/security/accounts";
import { readClientInfo } from "@/lib/security/client-info";
import { loginGuard } from "@/lib/security/login-guard";
import { SecondFactorRequired, TooManyAttempts } from "@/lib/security/second-factor-error";
import { describeUserAgent } from "@/lib/security/user-agent";

const credentialsSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(1024),
  code: z.string().trim().max(32).optional(),
});

/**
 * A real bcrypt hash of a random value, compared against when the email is
 * unknown, so a request for an unknown account takes as long as one for a real
 * account and the response time does not reveal which emails exist.
 */
let decoyHash: string | null = null;
async function getDecoyHash(): Promise<string> {
  decoyHash ??= await bcrypt.hash(crypto.randomUUID(), 12);
  return decoyHash;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  // The cookie holds a signed token only. Whether a request is still allowed is
  // decided by the device's row in `admin_sessions` (see the jwt callback), so a
  // device can be signed out from the Security page and takes effect at once.
  session: { strategy: "jwt", maxAge: ADMIN_SESSION_LIFETIME_SECONDS },
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        code: { label: "Code", type: "text" },
      },
      async authorize(rawCredentials, request) {
        const parsed = credentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;
        const { email, password, code } = parsed.data;
        const client = readClientInfo(request.headers);

        if (loginGuard.isBlocked(email, client.ip)) throw new TooManyAttempts();

        const user = await getUserByEmail(email);
        const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? (await getDecoyHash()));
        if (!user || !passwordMatches) {
          if (user) await recordSecurityEvent(user.id, "login_failed", describeUserAgent(client.userAgent));
          return null;
        }

        let usedRecoveryCode = false;
        if (user.totpEnabled) {
          if (!code) throw new SecondFactorRequired();
          if (loginGuard.isSecondFactorBlocked(user.id)) throw new TooManyAttempts();
          const verdict = await verifySecondFactor(user.id, code);
          if (!verdict.ok) {
            await recordSecurityEvent(user.id, "login_failed", describeUserAgent(client.userAgent));
            return null;
          }
          usedRecoveryCode = verdict.usedRecoveryCode;
        }

        const device = describeUserAgent(client.userAgent);
        const sid = await createAdminSession(user.id, device);
        await recordSecurityEvent(user.id, usedRecoveryCode ? "recovery_code_used" : "login", device);

        return { id: user.id, name: user.name, email: user.email, role: user.role, sid };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.sid = user.sid;
        return token;
      }
      // Returning null ends the session and clears the cookie. A token without a
      // device row (signed out elsewhere, expired, or issued before device
      // sessions existed) is not accepted.
      const { sid, sub } = token;
      if (typeof sid !== "string" || typeof sub !== "string") return null;
      return (await validateAdminSession(sid, sub)) ? token : null;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub as string;
        session.user.role = token.role as "SUPER_ADMIN" | "ADMIN";
        session.user.sessionId = token.sid as string;
      }
      return session;
    },
  },
  events: {
    async signOut(message) {
      if (!("token" in message) || !message.token) return;
      const { sid, sub } = message.token;
      if (typeof sid !== "string") return;
      await endAdminSession(sid);
      if (typeof sub === "string") await recordSecurityEvent(sub, "logout");
    },
  },
  logger: {
    error(error) {
      // A wrong password or a request for the authenticator code is expected
      // traffic, not a server fault; the security log records it instead.
      if (error instanceof AuthError && error.type === "CredentialsSignin") return;
      console.error("[auth]", error);
    },
  },
});
