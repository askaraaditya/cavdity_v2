import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: "SUPER_ADMIN" | "ADMIN";
      /** The signed-in device's row in `admin_sessions`. */
      sessionId: string;
    } & DefaultSession["user"];
  }

  interface User {
    role: "SUPER_ADMIN" | "ADMIN";
    /** Set by `authorize`, copied into the token so each request can be checked against its row. */
    sid?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: "SUPER_ADMIN" | "ADMIN";
    sid?: string;
  }
}
