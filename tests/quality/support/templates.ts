import { TEMPLATE_OPTIONS, TEMPLATE_RECOMMENDED, type Template } from "../../../src/lib/appearance";

/** Every template, from the same list the admin offers: a new template is picked up by the gate without editing it. */
export const TEMPLATES: readonly Template[] = TEMPLATE_OPTIONS.map((option) => option.value);
export const MODES = ["light", "dark"] as const;
export type Mode = (typeof MODES)[number];

export interface Viewport {
  name: string;
  width: number;
  height: number;
}

const viewport = (width: number, height: number): Viewport => ({ name: `${width}x${height}`, width, height });

/** Phone, small phone, tablet, laptop, desktop and full HD. */
export const VIEWPORTS: readonly Viewport[] = [
  viewport(320, 640),
  viewport(360, 800),
  viewport(390, 844),
  viewport(768, 1024),
  viewport(1280, 800),
  viewport(1440, 900),
  viewport(1920, 1080),
];

/** Where axe runs: it is slow, and one phone and one desktop width cover both layouts. */
export const AXE_VIEWPORTS: ReadonlySet<string> = new Set(["390x844", "1440x900"]);

/** Widths that fall around the points where a line wraps differently, for the font swap scan. */
export const SCAN_WIDTHS: readonly number[] = [
  320, 328, 344, 360, 375, 390, 392, 393, 412, 414, 430, 480, 540, 600, 640, 720, 768, 820, 900, 1024, 1080, 1180, 1280, 1366, 1440, 1536, 1680, 1920,
];

/** The widths the typing line of the call-to-action band is tested at. */
export const CTA_WIDTHS: readonly number[] = [320, 328, 360, 375, 390, 393, 414, 430, 768, 1024, 1080, 1280, 1440, 1920];

/** Narrow the run to some templates (QUALITY_TEMPLATES=cobalt,arcade), for a quick check or to resume a long run. */
export function selectedTemplates(): readonly Template[] {
  const only = process.env.QUALITY_TEMPLATES?.split(",").map((name) => name.trim()).filter(Boolean);
  if (!only || only.length === 0) return TEMPLATES;
  return TEMPLATES.filter((template) => only.includes(template));
}

export function selectedModes(): readonly Mode[] {
  const only = process.env.QUALITY_MODES?.split(",").map((name) => name.trim()).filter(Boolean);
  if (!only || only.length === 0) return MODES;
  return MODES.filter((mode) => only.includes(mode));
}

export function recommendedFor(template: Template) {
  return TEMPLATE_RECOMMENDED[template];
}
