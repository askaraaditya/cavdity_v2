import { cache } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { profile, type Profile } from "@/db/schema";
import { siteConfig } from "@/lib/site-config";

/** The profile is a singleton: one owner, always stored under this id. */
export const PROFILE_ROW_ID = 1;

/** Raw stored row (nullable overrides), for the admin form. Null if never saved. */
export async function getProfileRow(): Promise<Profile | null> {
  const [row] = await db.select().from(profile).where(eq(profile.id, PROFILE_ROW_ID)).limit(1);
  return row ?? null;
}

/** What the homepage hero renders: stored values with site-config as the fallback. */
export interface PublicProfile {
  name: string;
  role: string;
  tagline: string;
  /** Null until a photo has been set; the hero then shows an initials monogram. */
  avatarUrl: string | null;
  avatarAlt: string;
}

/**
 * Resolves the public profile. A failure to read the table (for example a
 * deploy that reached production before migration 0005 was applied) must
 * not take the whole homepage down for an optional enhancement, so it logs
 * and falls back to site-config instead of throwing.
 */
export const getPublicProfile = cache(async (): Promise<PublicProfile> => {
  let row: Profile | null = null;
  try {
    row = await getProfileRow();
  } catch (error) {
    console.error("[getPublicProfile] could not read profile, using site-config defaults:", error);
  }

  const name = row?.displayName || siteConfig.name;
  return {
    name,
    role: row?.role || siteConfig.role,
    tagline: row?.tagline || siteConfig.tagline,
    avatarUrl: row?.avatarUrl || null,
    avatarAlt: row?.avatarAlt || `Portrait of ${name}`,
  };
});
