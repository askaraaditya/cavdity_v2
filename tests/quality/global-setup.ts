import { mkdirSync, writeFileSync } from "node:fs";
import { closeDatabase, snapshotSite } from "./support/site";

/** Remembers the site settings before the gate changes them, so the teardown (or `npm run quality-gate -- --restore`) can put them back. */
export const SNAPSHOT_PATH = "quality-report/site-snapshot.json";

export default async function globalSetup(): Promise<void> {
  mkdirSync("quality-report", { recursive: true });
  const snapshot = await snapshotSite();
  if (!snapshot) throw new Error("The site settings row is missing; seed the database before running the gate.");
  writeFileSync(SNAPSHOT_PATH, JSON.stringify(snapshot, null, 2));
  await closeDatabase();
}
