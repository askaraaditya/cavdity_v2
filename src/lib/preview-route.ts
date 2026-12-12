import {
  COLOR_MODE_VALUES,
  TEMPLATE_RECOMMENDED,
  TEMPLATE_VALUES,
  type Appearance,
  type Template,
} from "@/lib/appearance";
import { SECTION_IDS } from "@/lib/sections";

/**
 * The /preview/<template> route of the Template Manager.
 *
 * It draws the real page (or one part of it) in any template without saving
 * anything. The proxy puts the template and colour mode of the URL into these
 * two request headers for a signed-in admin; the appearance resolver reads
 * them. Nothing here imports the database or the session, so the proxy can
 * share it.
 */

export const PREVIEW_TEMPLATE_HEADER = "x-preview-template";
export const PREVIEW_MODE_HEADER = "x-preview-mode";

/** The parts of the page a preview can draw: all of it, or one block. */
export const PREVIEW_PARTS = ["page", "hero", ...SECTION_IDS, "contact", "footer"] as const;
export type PreviewPart = (typeof PREVIEW_PARTS)[number];

export type PreviewMode = "light" | "dark";

export function parsePreviewTemplate(raw: string | null | undefined): Template | null {
  return TEMPLATE_VALUES.find((value) => value === raw) ?? null;
}

export function parsePreviewPart(raw: string | null | undefined): PreviewPart {
  return PREVIEW_PARTS.find((value) => value === raw) ?? "page";
}

export function parsePreviewMode(raw: string | null | undefined): PreviewMode {
  return COLOR_MODE_VALUES.find((value): value is PreviewMode => value === raw && value !== "system") ?? "light";
}

/**
 * The saved site with one template put on it the way the template is designed
 * to be seen: its recommended navigation, skills, projects, testimonials and
 * page blocks, a fixed colour mode and no mode toggle. The visitor-facing
 * choices that are not part of a template (motion, scroll behaviour) stay as
 * the admin saved them.
 */
export function previewAppearance(saved: Appearance, template: Template, mode: PreviewMode): Appearance {
  return {
    ...saved,
    ...TEMPLATE_RECOMMENDED[template],
    template,
    colorMode: mode,
    showModeToggle: false,
  };
}
