import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe subset of the Auth.js config. Middleware runs on the Edge
 * runtime, which can't load bcryptjs or the Postgres driver — so this
 * file must never import anything that touches the database. The actual
 * Credentials provider (which does need the database) is added on top of
 * this in `src/auth.ts`, which is only ever imported from Node.js
 * server contexts (route handlers, server actions, server components).
 */
export const authConfig = {
  trustHost: true,
  pages: {
    signIn: "/admin/login",
  },
  providers: [],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub as string;
        session.user.role = token.role as "SUPER_ADMIN" | "ADMIN";
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
