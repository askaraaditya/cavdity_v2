import type { CopyField } from "@/lib/copy/types";
import { BRAND_GROUP, NAV_GROUP } from "@/lib/copy/groups/identity";
import { HERO_GROUP } from "@/lib/copy/groups/hero";
import {
  ABOUT_GROUP,
  CONTACT_GROUP,
  CTA_GROUP,
  EXPERIENCE_GROUP,
  FAQ_GROUP,
  GALLERY_GROUP,
  PRICING_GROUP,
  PROCESS_GROUP,
  PROJECTS_GROUP,
  SERVICES_GROUP,
  SKILLS_GROUP,
  STATS_GROUP,
  TESTIMONIALS_GROUP,
} from "@/lib/copy/groups/sections";
import { A11Y_GROUP, FOOTER_GROUP, PAGES_GROUP, SEO_GROUP } from "@/lib/copy/groups/chrome";

/**
 * Every editable text of the site, grouped the way the admin page shows
 * them. This list is the single source of truth: the defaults a fresh site
 * shows, the allowed length and kind of each text, the form on
 * /admin/content and the `SiteCopy` type components read are all derived
 * from it. To make a new sentence editable, add one entry here and read it
 * from `useCopy()` or `getSiteCopy()`; nothing else needs to change.
 */
export const COPY_GROUPS = [
  BRAND_GROUP,
  NAV_GROUP,
  HERO_GROUP,
  STATS_GROUP,
  ABOUT_GROUP,
  SKILLS_GROUP,
  EXPERIENCE_GROUP,
  PROJECTS_GROUP,
  GALLERY_GROUP,
  TESTIMONIALS_GROUP,
  SERVICES_GROUP,
  PRICING_GROUP,
  PROCESS_GROUP,
  FAQ_GROUP,
  CONTACT_GROUP,
  CTA_GROUP,
  FOOTER_GROUP,
  PAGES_GROUP,
  A11Y_GROUP,
  SEO_GROUP,
] as const;

/** "hero.intro", "about.title" and so on, as a union of the exact keys above. */
export type CopyKey = (typeof COPY_GROUPS)[number]["fields"][number]["key"];

type GroupName<K> = K extends `${infer G}.${string}` ? G : never;
type FieldName<K, G extends string> = K extends `${G}.${infer F}` ? F : never;

/** The texts as components read them: `copy.hero.primaryCta`, `copy.about.title`. */
export type SiteCopy = {
  [G in GroupName<CopyKey>]: { [F in FieldName<CopyKey, G>]: string };
};

/** Every field, in the order the admin page lists them. */
export const COPY_FIELDS: readonly CopyField[] = COPY_GROUPS.flatMap<CopyField>((group) => [...group.fields]);

const FIELD_BY_KEY: ReadonlyMap<string, CopyField> = new Map(COPY_FIELDS.map((field) => [field.key, field]));

/** The field behind a key, or undefined for a key this site does not know (never trust a key from a request). */
export function copyFieldFor(key: string): CopyField | undefined {
  return FIELD_BY_KEY.get(key);
}
