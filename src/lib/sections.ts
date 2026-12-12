import { z } from "zod";
import type { Template } from "@/lib/appearance";

/**
 * The sections of the home page between the hero and the contact block, and
 * the rules that decide which of them a visitor sees and in what order.
 *
 * Three things combine:
 * 1. what the template supports (TEMPLATE_SECTIONS): the earlier templates
 *    keep exactly the six sections they always had; the third batch also
 *    has Services, Pricing, Process and FAQ;
 * 2. what the admin arranged for that template (order and hidden, stored per
 *    template in site_settings.section_config, so switching template never
 *    loses an arrangement);
 * 3. whether there is anything to show: an optional section with no published
 *    item is left out rather than shown empty.
 */

export const SECTION_IDS = [
  "about",
  "services",
  "skills",
  "experience",
  "process",
  "projects",
  "gallery",
  "pricing",
  "testimonials",
  "faq",
] as const;
export type SectionId = (typeof SECTION_IDS)[number];

/** The four sections whose content lives in the section_items table. */
export const ITEM_SECTION_IDS = ["services", "pricing", "process", "faq"] as const;
export type ItemSectionId = (typeof ITEM_SECTION_IDS)[number];

export function isItemSection(id: SectionId): id is ItemSectionId {
  return (ITEM_SECTION_IDS as readonly string[]).includes(id);
}

export const SECTION_LABELS: Record<SectionId, string> = {
  about: "About",
  services: "Services",
  skills: "Skills",
  experience: "Experience and education",
  process: "Process",
  projects: "Projects",
  gallery: "Project gallery",
  pricing: "Pricing",
  testimonials: "Testimonials",
  faq: "FAQ",
};

/** Where the admin manages the content of each section. */
export const SECTION_ADMIN_HREF: Record<SectionId, string> = {
  about: "/admin/content",
  services: "/admin/services",
  skills: "/admin/skills",
  experience: "/admin/experience",
  process: "/admin/process",
  projects: "/admin/projects",
  gallery: "/admin/projects",
  pricing: "/admin/pricing",
  testimonials: "/admin/testimonials",
  faq: "/admin/faq",
};

/** The sections every template has had from the start. */
const CORE_SECTIONS: readonly SectionId[] = ["about", "skills", "experience", "projects", "gallery", "testimonials"];

/** Templates that also have the four optional sections. */
const EXTRA_TEMPLATES: readonly Template[] = ["arcade", "lineup", "glacier", "meadow", "voyage"];

export function supportedSections(template: Template): readonly SectionId[] {
  return EXTRA_TEMPLATES.includes(template) ? SECTION_IDS : CORE_SECTIONS;
}

/** What one template's arrangement is made of. */
export interface SectionArrangement {
  /** Every supported section, in the order they appear. */
  order: SectionId[];
  /** Supported sections the admin switched off for this template. */
  hidden: SectionId[];
}

const arrangementSchema = z.object({
  order: z.array(z.enum(SECTION_IDS)).max(SECTION_IDS.length),
  hidden: z.array(z.enum(SECTION_IDS)).max(SECTION_IDS.length),
});

/** The whole stored value: an arrangement per template id. Anything that does not parse is ignored, never trusted. */
const configSchema = z.record(z.string(), arrangementSchema);
export type SectionConfig = z.infer<typeof configSchema>;

/**
 * The arrangement of one template: the stored order and hidden list cleaned
 * up so they only name sections the template supports, with every supported
 * section present exactly once. Sections the admin never placed keep their
 * default position relative to the others.
 */
export function resolveArrangement(template: Template, stored: unknown): SectionArrangement {
  const supported = supportedSections(template);
  const parsed = configSchema.safeParse(stored);
  const entry = parsed.success ? parsed.data[template] : undefined;

  const seen = new Set<SectionId>();
  const order: SectionId[] = [];
  for (const id of entry?.order ?? []) {
    if (supported.includes(id) && !seen.has(id)) {
      seen.add(id);
      order.push(id);
    }
  }
  for (const id of supported) {
    if (!seen.has(id)) {
      seen.add(id);
      order.push(id);
    }
  }
  const hidden = [...new Set(entry?.hidden ?? [])].filter((id) => supported.includes(id));
  return { order, hidden };
}

/** Writes one template's arrangement into the stored config, leaving the other templates' arrangements as they were. */
export function withArrangement(stored: unknown, template: Template, arrangement: SectionArrangement): SectionConfig {
  const parsed = configSchema.safeParse(stored);
  const current = parsed.success ? parsed.data : {};
  return { ...current, [template]: arrangement };
}

export interface ComposeInput {
  template: Template;
  stored: unknown;
  /** The Gallery section is switched by its own setting on the Templates page. */
  galleryOn: boolean;
  /** How many published items each optional section has. */
  itemCounts: Record<ItemSectionId, number>;
}

/** The sections to draw, top to bottom. */
export function composeSections({ template, stored, galleryOn, itemCounts }: ComposeInput): SectionId[] {
  const { order, hidden } = resolveArrangement(template, stored);
  return order.filter((id) => {
    if (hidden.includes(id)) return false;
    if (id === "gallery") return galleryOn;
    if (isItemSection(id)) return itemCounts[id] > 0;
    return true;
  });
}

/** Sections that get a link in the menu. Testimonials and the gallery never had one. */
const NAV_SECTIONS = ["about", "services", "skills", "experience", "process", "projects", "pricing", "faq"] as const;
export type NavSectionId = (typeof NAV_SECTIONS)[number];

function isNavSection(id: SectionId): id is NavSectionId {
  return (NAV_SECTIONS as readonly SectionId[]).includes(id);
}

/** The menu links beyond which a bar gets crowded; the contact link is always kept on top of this. */
export const NAV_SECTION_LIMIT = 6;

export function navSectionIds(visible: readonly SectionId[]): NavSectionId[] {
  return visible.filter(isNavSection).slice(0, NAV_SECTION_LIMIT);
}
