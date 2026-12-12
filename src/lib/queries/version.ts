import { sql } from "drizzle-orm";
import { db } from "@/db/client";

/**
 * A short fingerprint of everything a visitor can see: the saved look and the
 * published content. It changes whenever the admin saves a template or a text, edits the
 * profile or adds, edits or removes a published project, skill, testimonial, timeline entry
 * or service, price, process step or FAQ answer.
 * Open tabs compare it to the one they rendered with (see LiveSync) and
 * refresh themselves when it moves, which is what makes an admin change show
 * up for visitors without a manual reload.
 *
 * It exposes nothing but an opaque hash. The result is memoised for a few
 * seconds so many open tabs cost the database one query, not one each.
 */
const CACHE_MS = 5_000;
let cached: { value: string; at: number } | null = null;

export async function getContentVersion(): Promise<string> {
  const now = Date.now();
  if (cached && now - cached.at < CACHE_MS) return cached.value;

  try {
    const rows = await db.execute<{ v: string }>(sql`
      select md5(concat_ws('|',
        (select coalesce(max(updated_at)::text, '') from site_settings),
        (select coalesce(max(updated_at)::text, '') from profile),
        (select coalesce(max(updated_at)::text, '') || ':' || count(*) from projects where status = 'PUBLISHED'),
        (select coalesce(max(updated_at)::text, '') || ':' || count(*) from skill_categories where status = 'PUBLISHED'),
        (select coalesce(max(updated_at)::text, '') || ':' || count(*) from skills where status = 'PUBLISHED'),
        (select coalesce(max(updated_at)::text, '') || ':' || count(*) from testimonials where status = 'PUBLISHED'),
        (select coalesce(max(updated_at)::text, '') || ':' || count(*) from site_copy),
        (select coalesce(max(updated_at)::text, '') || ':' || count(*) from timeline_entries where status = 'PUBLISHED'),
        (select coalesce(max(updated_at)::text, '') || ':' || count(*) from section_items where status = 'PUBLISHED')
      )) as v
    `);
    const value = rows[0]?.v ?? "unavailable";
    cached = { value, at: now };
    return value;
  } catch (error) {
    // A cosmetic sync feature must never take the page down; "unavailable" never matches a real hash,
    // and clients treat an unchanged "unavailable" as "nothing to do".
    console.error("[getContentVersion] could not compute the content version:", error);
    return "unavailable";
  }
}
