/**
 * Sets a new password for an admin account from the command line, for the case
 * where the owner can no longer sign in (the site has no emailed reset link, so
 * this is the way back in for someone with access to the server).
 *
 *   npm run admin:reset-password -- --email you@example.com
 *   npm run admin:reset-password -- --email you@example.com --disable-two-step
 *
 * The new password is typed at a hidden prompt, or taken from ADMIN_NEW_PASSWORD
 * when there is no terminal. It is held to the same rules as a password changed
 * in the admin. Every signed-in device of that account is signed out. With
 * --disable-two-step the account's two-step sign-in and recovery codes are
 * cleared too, for a lost phone with no recovery codes left.
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";
import { checkPassword } from "../src/lib/security/password-policy";

const BCRYPT_COST = 12;

function readOption(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

function readHidden(prompt: string): Promise<string> {
  process.stdout.write(prompt);
  const input = process.stdin;
  input.setRawMode(true);
  input.resume();
  input.setEncoding("utf8");
  return new Promise((resolve, reject) => {
    let value = "";
    const finish = () => {
      input.off("data", onData);
      input.setRawMode(false);
      input.pause();
      process.stdout.write("\n");
    };
    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === "\r" || char === "\n") {
          finish();
          resolve(value);
          return;
        }
        if (char === "\u0003") {
          finish();
          reject(new Error("Cancelled."));
          return;
        }
        if (char === "\u007f" || char === "\b") {
          value = value.slice(0, -1);
        } else {
          value += char;
        }
      }
    };
    input.on("data", onData);
  });
}

async function readNewPassword(): Promise<string> {
  if (process.stdin.isTTY) {
    const first = await readHidden("New password: ");
    const second = await readHidden("Repeat the new password: ");
    if (first !== second) throw new Error("The two passwords do not match.");
    return first;
  }
  const fromEnv = process.env.ADMIN_NEW_PASSWORD;
  if (!fromEnv) throw new Error("There is no terminal to type the password in. Set ADMIN_NEW_PASSWORD for this one command.");
  return fromEnv;
}

async function main() {
  const email = readOption("email");
  if (!email) throw new Error("Pass the account with --email <address>.");
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set (see .env.example).");
  const disableTwoStep = process.argv.includes("--disable-two-step");

  const client = postgres(connectionString, { max: 1, prepare: false });
  const db = drizzle(client, { schema });
  try {
    const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
    if (!user) throw new Error(`No admin account uses ${email}.`);

    const password = await readNewPassword();
    const problem = checkPassword(password, { email: user.email, name: user.name });
    if (problem) throw new Error(`That password was not accepted: ${problem}`);

    const now = new Date();
    await db
      .update(schema.users)
      .set({
        passwordHash: await bcrypt.hash(password, BCRYPT_COST),
        passwordChangedAt: now,
        updatedAt: now,
        ...(disableTwoStep ? { totpEnabled: false, totpSecretEnc: null, totpLastStep: null, recoveryCodeHashes: [] } : {}),
      })
      .where(eq(schema.users.id, user.id));
    const signedOut = await db.delete(schema.adminSessions).where(eq(schema.adminSessions.userId, user.id)).returning({ id: schema.adminSessions.id });
    await db.insert(schema.securityEvents).values({ userId: user.id, type: "password_changed", detail: "reset from the command line" });
    if (disableTwoStep) await db.insert(schema.securityEvents).values({ userId: user.id, type: "totp_disabled", detail: "reset from the command line" });

    console.log(`Password changed for ${user.email}. ${signedOut.length} signed-in device(s) were signed out.`);
    if (disableTwoStep) console.log("Two-step sign-in was turned off for this account. Turn it on again from /admin/security.");
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
