import { cache } from "react";
import { db } from "@/db/client";
import { siteCopy } from "@/db/schema";
import { buildCopy, DEFAULT_COPY } from "@/lib/copy/build";
import type { SiteCopy } from "@/lib/copy/registry";
import { getPublicProfile } from "@/lib/queries/profile";

/**
 * The texts the admin has changed, as key and raw value. A failure to read
 * the table (for example a deploy that reached production before migration
 * 0008 was applied) must not take the whole site down for editable words, so it
 * logs and returns nothing, and every text shows its default instead.
 */
export const getCopyOverrides = cache(async (): Promise<Record<string, string>> => {
  try {
    const rows = await db.select({ key: siteCopy.key, value: siteCopy.value }).from(siteCopy);
    return Object.fromEntries(rows.map((row) => [row.key, row.value]));
  } catch (error) {
    console.error("[getCopyOverrides] could not read site_copy, using the default texts:", error);
    return {};
  }
});

/**
 * Every text of the public site, resolved: the admin's version where there is
 * one, the default everywhere else, with the profile's name, role and tagline
 * and the brand filled in. One query per request however many components ask.
 */
export const getSiteCopy = cache(async (): Promise<SiteCopy> => {
  try {
    const [overrides, profile] = await Promise.all([getCopyOverrides(), getPublicProfile()]);
    return buildCopy(overrides, { name: profile.name, role: profile.role, tagline: profile.tagline });
  } catch (error) {
    console.error("[getSiteCopy] could not resolve the copy, using the default texts:", error);
    return DEFAULT_COPY;
  }
});
