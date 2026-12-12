import { cache } from "react";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { sectionItems, siteSettings, type SectionItem } from "@/db/schema";
import { ITEM_SECTION_IDS, type ItemSectionId } from "@/lib/sections";
import { SETTINGS_ROW_ID } from "@/lib/queries/appearance";

/** The database kind behind each optional section. */
export const KIND_OF_SECTION: Record<ItemSectionId, SectionItem["kind"]> = {
  services: "SERVICE",
  pricing: "PRICING",
  process: "PROCESS",
  faq: "FAQ",
};

export type SectionItemsByKind = Record<ItemSectionId, SectionItem[]>;

function emptyGroups(): SectionItemsByKind {
  return { services: [], pricing: [], process: [], faq: [] };
}

/**
 * Every published item of the optional sections, grouped by section and in the
 * admin's order. One query for all four so the page, the menu and the footer
 * share it. A read failure (for example a database that has not been migrated
 * yet) leaves the sections empty instead of taking the page down.
 */
export const getPublishedSectionItems = cache(async (): Promise<SectionItemsByKind> => {
  const groups = emptyGroups();
  try {
    const rows = await db
      .select()
      .from(sectionItems)
      .where(eq(sectionItems.status, "PUBLISHED"))
      .orderBy(asc(sectionItems.sortOrder), asc(sectionItems.createdAt));
    for (const id of ITEM_SECTION_IDS) groups[id] = rows.filter((row) => row.kind === KIND_OF_SECTION[id]);
  } catch (error) {
    console.error("[getPublishedSectionItems] could not read section_items:", error);
  }
  return groups;
});

/** The stored section arrangement of every template, untrusted until resolveArrangement has parsed it. */
export const getStoredSectionConfig = cache(async (): Promise<unknown> => {
  try {
    const [row] = await db
      .select({ sectionConfig: siteSettings.sectionConfig })
      .from(siteSettings)
      .where(eq(siteSettings.id, SETTINGS_ROW_ID))
      .limit(1);
    return row?.sectionConfig ?? {};
  } catch (error) {
    console.error("[getStoredSectionConfig] could not read site_settings:", error);
    return {};
  }
});

/** How many published items each optional section has. */
export function countItems(groups: SectionItemsByKind): Record<ItemSectionId, number> {
  return {
    services: groups.services.length,
    pricing: groups.pricing.length,
    process: groups.process.length,
    faq: groups.faq.length,
  };
}
