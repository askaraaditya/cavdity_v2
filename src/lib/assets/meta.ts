import { ASSET_LIMITS } from "@/lib/assets/limits";
import { SLUG_PATTERN } from "@/lib/assets/icon-ref";

/**
 * Names, slugs and tags for assets. Pure functions with no database or
 * framework in them, so the rules are the same in the form, the server action
 * and the checks in scripts/check-asset-pipeline.ts.
 */

export const ASSET_CATEGORIES = ["icon", "illustration", "pattern", "logo", "other"] as const;
export type AssetCategory = (typeof ASSET_CATEGORIES)[number];

export const ASSET_CATEGORY_LABELS: Readonly<Record<AssetCategory, string>> = {
  icon: "Icon",
  illustration: "Illustration",
  pattern: "Pattern",
  logo: "Logo",
  other: "Other",
};

export function isAssetCategory(value: string): value is AssetCategory {
  return (ASSET_CATEGORIES as readonly string[]).includes(value);
}

const SLUG_MAX = 48;

/** "My Sensor Icon (v2)!" becomes "my-sensor-icon-v2". Empty when nothing usable is left. */
export function slugify(text: string): string {
  const base = text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX)
    .replace(/-+$/g, "");
  return SLUG_PATTERN.test(base) ? base : "";
}

/** A readable name from a file name: "arduino_uno-board.svg" becomes "Arduino uno board". */
export function nameFromFileName(fileName: string): string {
  const withoutPath = fileName.split(/[\\/]/).pop() ?? fileName;
  const withoutExtension = withoutPath.replace(/\.[A-Za-z0-9]{1,5}$/, "");
  const spaced = withoutExtension.replace(/[_\-.]+/g, " ").replace(/\s+/g, " ").trim();
  const name = spaced.charAt(0).toUpperCase() + spaced.slice(1);
  return name.slice(0, ASSET_LIMITS.nameMax);
}

const TAG_PATTERN = /^[a-z0-9][a-z0-9 -]*$/;

/** Splits "Sensor, PLC ,sensor" into ["sensor", "plc"]. Returns an error message for a tag that is not allowed. */
export function parseTags(input: string): { tags: string[] } | { error: string } {
  const seen = new Set<string>();
  for (const part of input.split(",")) {
    const tag = part.trim().toLowerCase().replace(/\s+/g, " ");
    if (tag === "") continue;
    if (tag.length > ASSET_LIMITS.tagMax || !TAG_PATTERN.test(tag)) {
      return { error: `"${part.trim().slice(0, 30)}" is not a valid tag. Use letters, digits, spaces and hyphens, up to ${ASSET_LIMITS.tagMax} characters.` };
    }
    seen.add(tag);
  }
  if (seen.size > ASSET_LIMITS.tagsMax) return { error: `Use at most ${ASSET_LIMITS.tagsMax} tags.` };
  return { tags: [...seen] };
}

/** How many past contents an asset keeps. */
export const MAX_VERSIONS = 10;
