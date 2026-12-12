import type { ReactNode } from "react";
import { SlotIcon } from "@/components/icons/SlotIcon";
import type { IconSizeName } from "@/components/icons/Icon";
import type { SectionItem } from "@/db/schema";
import { assetSlugsIn, resolveSlotIcon, type ResolvedIcon } from "@/lib/assets/slot-icon";
import { getPublishedAssetsBySlug } from "@/lib/queries/assets";

/** The icon of each item of an optional section, worked out once per request. */
export type ItemIcons = (id: string, size: IconSizeName) => ReactNode;

/**
 * Resolves the icons of Services and Process items. Only the assets the items
 * name are loaded, and the table is not touched when none is named. An item
 * with no choice of its own, or whose chosen asset is gone, wears the
 * automatic icon for its title when there is one and no icon when there is not.
 */
export async function loadItemIcons(items: readonly SectionItem[]): Promise<ItemIcons> {
  const slugs = assetSlugsIn(items.map((item) => item.icon));
  const assets = await getPublishedAssetsBySlug(slugs);
  const resolved = new Map<string, ResolvedIcon>();
  for (const item of items) {
    const icon = resolveSlotIcon("section", item.icon, item.title, assets);
    if (icon) resolved.set(item.id, icon);
  }
  const draw: ItemIcons = (id, size) => {
    const icon = resolved.get(id);
    return icon ? <SlotIcon icon={icon} size={size} /> : null;
  };
  return draw;
}
