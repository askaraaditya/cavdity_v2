import { existsSync, readFileSync, rmSync } from "node:fs";
import { SNAPSHOT_PATH } from "./global-setup";
import { closeDatabase, restoreSite, type SiteSnapshot } from "./support/site";

export default async function globalTeardown(): Promise<void> {
  if (!existsSync(SNAPSHOT_PATH)) return;
  const snapshot = JSON.parse(readFileSync(SNAPSHOT_PATH, "utf8")) as SiteSnapshot;
  await restoreSite(snapshot);
  await closeDatabase();
  rmSync(SNAPSHOT_PATH);
}
