import type { ReactNode } from "react";
import { SlotIcon } from "@/components/icons/SlotIcon";
import type { IconSizeName } from "@/components/icons/Icon";
import { assetSlugsIn, resolveSlotIcon, type ResolvedIcon } from "@/lib/assets/slot-icon";
import { getPublishedAssetsBySlug } from "@/lib/queries/assets";
import type { SkillCategoryWithSkills } from "@/lib/queries/skills";

/**
 * The icons of the Skills section, worked out once per request. Only the
 * assets the skills actually name are loaded (and the table is not touched at
 * all when none is named), so a site that uses built-in icons only pays nothing
 * for the Asset Manager.
 */
export interface SkillIcons {
  category(id: string, size: IconSizeName): ReactNode;
  skill(id: string, size: IconSizeName): ReactNode;
}

/** Pre-drawn icons for the client components, which cannot call the methods above. */
export interface SkillIconNodes {
  category: Readonly<Record<string, ReactNode>>;
  skill: Readonly<Record<string, ReactNode>>;
}

export async function loadSkillIcons(categories: readonly SkillCategoryWithSkills[]): Promise<SkillIcons> {
  const references = categories.flatMap((category) => [category.icon, ...category.skills.map((skill) => skill.icon)]);
  const slugs = assetSlugsIn(references);
  const assets = await getPublishedAssetsBySlug(slugs);

  const forCategory = new Map<string, ResolvedIcon>();
  const forSkill = new Map<string, ResolvedIcon>();
  for (const category of categories) {
    const resolved = resolveSlotIcon("category", category.icon, category.title, assets);
    if (resolved) forCategory.set(category.id, resolved);
    for (const skill of category.skills) {
      const own = resolveSlotIcon("skill", skill.icon, skill.name, assets);
      if (own) forSkill.set(skill.id, own);
    }
  }

  const draw = (map: ReadonlyMap<string, ResolvedIcon>, id: string, size: IconSizeName): ReactNode => {
    const icon = map.get(id);
    return icon ? <SlotIcon icon={icon} size={size} /> : null;
  };
  return {
    category: (id, size) => draw(forCategory, id, size),
    skill: (id, size) => draw(forSkill, id, size),
  };
}

/** Draws every icon of the given sizes now, for a client component to place. */
export function drawSkillIcons(
  icons: SkillIcons,
  categories: readonly SkillCategoryWithSkills[],
  sizes: { category: IconSizeName; skill: IconSizeName },
): SkillIconNodes {
  const category: Record<string, ReactNode> = {};
  const skill: Record<string, ReactNode> = {};
  for (const entry of categories) {
    category[entry.id] = icons.category(entry.id, sizes.category);
    for (const item of entry.skills) skill[item.id] = icons.skill(item.id, sizes.skill);
  }
  return { category, skill };
}
