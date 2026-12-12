import { desc } from "drizzle-orm";
import { db } from "@/db/client";
import { templatePresets } from "@/db/schema";
import { parsePreset, type ParsedPreset } from "@/lib/template-presets";

/** The saved template copies, newest first. A row whose stored values no longer parse is left out. */
export async function listTemplatePresets(): Promise<ParsedPreset[]> {
  const rows = await db.select().from(templatePresets).orderBy(desc(templatePresets.createdAt));
  return rows.flatMap((row) => {
    const preset = parsePreset(row);
    return preset ? [preset] : [];
  });
}
