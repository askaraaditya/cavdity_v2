import { cache } from "react";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { timelineEntries, type TimelineEntryRow } from "@/db/schema";

export interface PublicTimeline {
  experience: TimelineEntryRow[];
  education: TimelineEntryRow[];
}

/** Published entries, each kind in the admin's order. A read failure shows an empty timeline rather than an error page. */
export const getPublishedTimeline = cache(async (): Promise<PublicTimeline> => {
  try {
    const rows = await db
      .select()
      .from(timelineEntries)
      .where(eq(timelineEntries.status, "PUBLISHED"))
      .orderBy(asc(timelineEntries.sortOrder), asc(timelineEntries.createdAt));
    return {
      experience: rows.filter((row) => row.kind === "EXPERIENCE"),
      education: rows.filter((row) => row.kind === "EDUCATION"),
    };
  } catch (error) {
    console.error("[getPublishedTimeline] could not read timeline_entries, showing none:", error);
    return { experience: [], education: [] };
  }
});

/** Every entry for the admin list, newest edit first. */
export async function getAllTimelineEntries(): Promise<TimelineEntryRow[]> {
  return db.select().from(timelineEntries).orderBy(asc(timelineEntries.kind), asc(timelineEntries.sortOrder), asc(timelineEntries.createdAt));
}

export async function getTimelineEntry(id: string): Promise<TimelineEntryRow | null> {
  const [row] = await db.select().from(timelineEntries).where(and(eq(timelineEntries.id, id))).limit(1);
  return row ?? null;
}
