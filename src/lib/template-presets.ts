import { z } from "zod";
import {
  NAV_STYLE_VALUES,
  PROJECTS_LAYOUT_VALUES,
  SKILLS_LAYOUT_VALUES,
  TEMPLATE_VALUES,
  TESTIMONIALS_LAYOUT_VALUES,
  type Appearance,
  type Template,
} from "@/lib/appearance";
import { resolveArrangement, type SectionArrangement } from "@/lib/sections";

/**
 * The choices a template preset carries on top of its base template. A
 * template's design is code and cannot be copied from the admin, so a preset
 * saves what the admin does control: the optional page blocks, the navigation,
 * projects and skills layouts, and the order and visibility of the sections.
 */

export const PRESET_NAME_MAX = 60;
/** More than this is a sign of a script, not of a person keeping setups. */
export const PRESET_LIMIT = 30;

export const presetSettingsSchema = z.object({
  testimonialsLayout: z.enum(TESTIMONIALS_LAYOUT_VALUES),
  showStats: z.boolean(),
  showCta: z.boolean(),
  showGallery: z.boolean(),
  navStyle: z.enum(NAV_STYLE_VALUES),
  projectsLayout: z.enum(PROJECTS_LAYOUT_VALUES),
  skillsLayout: z.enum(SKILLS_LAYOUT_VALUES),
  showMarquee: z.boolean(),
});

export type PresetSettings = z.infer<typeof presetSettingsSchema>;

export const presetNameSchema = z
  .string()
  .trim()
  .min(1, "Give the copy a name.")
  .max(PRESET_NAME_MAX, `Use at most ${PRESET_NAME_MAX} characters.`);

export const templateIdSchema = z.enum(TEMPLATE_VALUES);

/** The preset fields of an appearance. */
export function settingsOf(appearance: Appearance): PresetSettings {
  return {
    testimonialsLayout: appearance.testimonialsLayout,
    showStats: appearance.showStats,
    showCta: appearance.showCta,
    showGallery: appearance.showGallery,
    navStyle: appearance.navStyle,
    projectsLayout: appearance.projectsLayout,
    skillsLayout: appearance.skillsLayout,
    showMarquee: appearance.showMarquee,
  };
}

/** A stored preset, read back safely: a row that does not parse is dropped, never trusted. */
export interface ParsedPreset {
  id: string;
  name: string;
  baseTemplate: Template;
  settings: PresetSettings;
  arrangement: SectionArrangement;
  createdAt: Date;
}

interface PresetRow {
  id: string;
  name: string;
  baseTemplate: string;
  settings: unknown;
  arrangement: unknown;
  createdAt: Date;
}

export function parsePreset(row: PresetRow): ParsedPreset | null {
  const base = templateIdSchema.safeParse(row.baseTemplate);
  const settings = presetSettingsSchema.safeParse(row.settings);
  if (!base.success || !settings.success) return null;
  return {
    id: row.id,
    name: row.name,
    baseTemplate: base.data,
    settings: settings.data,
    arrangement: resolveArrangement(base.data, { [base.data]: row.arrangement }),
    createdAt: row.createdAt,
  };
}
