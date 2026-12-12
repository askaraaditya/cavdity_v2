import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

declare global {
  var __dbClient: ReturnType<typeof postgres> | undefined;
}

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and set it to a real Postgres connection string."
    );
  }
  // `prepare: false` is required when DATABASE_URL points at a
  // transaction-mode connection pooler (e.g. Supabase/Neon's "Transaction"
  // pooler, PgBouncer in transaction mode). Those poolers don't support
  // session-level prepared statements, which postgres.js uses by default —
  // without this flag, every query fails at the database level. This
  // surfaces in the app as Auth.js's generic "There was a problem with the
  // server configuration" error on login, because the credentials lookup
  // query throws before Auth.js ever gets to check the password.
  return postgres(connectionString, { max: 10, prepare: false });
}

// Reuse the connection across hot-reloads in development so we don't leak
// connections on every file save; production always gets a fresh client.
const client = globalThis.__dbClient ?? createClient();
if (process.env.NODE_ENV !== "production") {
  globalThis.__dbClient = client;
}

export const db = drizzle(client, { schema });
