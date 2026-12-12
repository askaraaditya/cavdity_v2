import type { BrandName, GlyphName } from "@/components/icons/registry";
import { autoBrandFor, autoGlyphFor, autoSkillGlyphFor, parseIconRef } from "@/lib/assets/icon-ref";
import type { PublicAsset } from "@/lib/queries/assets";

/**
 * Decides which picture a skill or a skill category wears. Nothing here draws
 * anything or reads the database: it turns a stored reference (see icon-ref.ts)
 * plus the published assets the page already loaded into one plain answer.
 *
 * The order is the same everywhere:
 *   1. the admin's own choice, when it still points at something that exists;
 *   2. otherwise the automatic choice from the name (for a skill, the logo of
 *      the technology or else a built-in line icon for words like "API" or
 *      "PLC"; for a category, a built-in line icon);
 *   3. otherwise nothing, and the item is shown without an icon.
 * A reference to an asset that was deleted or is still a draft therefore never
 * leaves a hole or an error on the public site: it falls back to step 2.
 */

export type SlotKind = "skill" | "category" | "section";

export type ResolvedIcon =
  | { kind: "glyph"; name: GlyphName }
  | { kind: "brand"; name: BrandName }
  | { kind: "asset"; asset: PublicAsset };

/** Every asset slug that the given references name, so the page can load them in one query. */
export function assetSlugsIn(references: ReadonlyArray<string | null | undefined>): string[] {
  const slugs = new Set<string>();
  for (const reference of references) {
    const parsed = parseIconRef(reference);
    if (parsed?.kind === "asset") slugs.add(parsed.slug);
  }
  return [...slugs];
}

/** What the site picks by itself from a name, with no choice made in the admin. */
export function automaticIcon(slot: SlotKind, name: string): ResolvedIcon | null {
  if (slot === "skill") {
    const brand = autoBrandFor(name);
    if (brand) return { kind: "brand", name: brand };
    const glyph = autoSkillGlyphFor(name);
    return glyph ? { kind: "glyph", name: glyph } : null;
  }
  const glyph = autoGlyphFor(name);
  return glyph ? { kind: "glyph", name: glyph } : null;
}

export function resolveSlotIcon(
  slot: SlotKind,
  reference: string | null | undefined,
  name: string,
  assets: ReadonlyMap<string, PublicAsset>,
): ResolvedIcon | null {
  const chosen = parseIconRef(reference);
  if (chosen?.kind === "glyph" || chosen?.kind === "brand") return chosen;
  if (chosen?.kind === "asset") {
    const asset = assets.get(chosen.slug);
    if (asset) return { kind: "asset", asset };
  }
  return automaticIcon(slot, name);
}
