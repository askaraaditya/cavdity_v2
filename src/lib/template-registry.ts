import type { Template } from "@/lib/appearance";
import testResults from "@/lib/generated/template-test-results.json";

/**
 * The 45 pages of the reference PDF, what each one is, and which template (if
 * any) was built from it. The Template Manager lists these slots, so the
 * status of every page is written down once and never claimed in passing.
 *
 * Reading the PDF page by page: 13 pages are websites, 26 are posters, icon or
 * colour sheets, and 6 are photographs of a person. The photographs carry no
 * design, so they are not template slots (docs/TEMPLATE-IDENTITY.md).
 */

export type SlotKind = "website" | "website-section" | "poster" | "icon-sheet" | "colour-sheet" | "photo";

export interface ReferenceSlot {
  /** Page number in the reference PDF, 1 to 45. */
  page: number;
  /** What the page shows, in a few words. */
  shows: string;
  kind: SlotKind;
  /** The template built from this page, or null when none exists yet. */
  template: Template | null;
}

export const SLOT_KIND_LABELS: Record<SlotKind, string> = {
  website: "Website",
  "website-section": "Website section",
  poster: "Poster",
  "icon-sheet": "Icon sheet",
  "colour-sheet": "Colour sheet",
  photo: "Photograph",
};

export const REFERENCE_SLOTS: readonly ReferenceSlot[] = [
  { page: 1, shows: "Green cutting-mat desk, sticker lettering", kind: "poster", template: null },
  { page: 2, shows: "3D hand holding glossy blue app tiles", kind: "poster", template: null },
  { page: 3, shows: "Design system sheet, pale grid, stacked plugin cards", kind: "poster", template: null },
  { page: 4, shows: "Glossy folder with letter tiles", kind: "poster", template: null },
  { page: 5, shows: "Hand-painted blue lettering", kind: "poster", template: null },
  { page: 6, shows: "Sticker collage on white", kind: "poster", template: null },
  { page: 7, shows: "Designer portfolio on a desktop with folders", kind: "poster", template: null },
  { page: 8, shows: "Illustrator-style window, red script lettering", kind: "poster", template: null },
  { page: 9, shows: "Black gallery with a red artwork band", kind: "website", template: "showcase" },
  { page: 10, shows: "Frosted folder with photos", kind: "poster", template: null },
  { page: 11, shows: "Frosted folders with soft shadows", kind: "poster", template: null },
  { page: 12, shows: "Blue gradient with hand lettering", kind: "poster", template: null },
  { page: 13, shows: "Blue portfolio title with an editor toolbar", kind: "poster", template: null },
  { page: 14, shows: "Lime UI kit with phone screens", kind: "poster", template: null },
  { page: 15, shows: "Glossy blue 3D cross", kind: "poster", template: null },
  { page: 16, shows: "Everyday tools sheet", kind: "poster", template: null },
  { page: 17, shows: "Phone mockup, dark card with a portrait", kind: "poster", template: null },
  { page: 18, shows: "Sheet of blue 3D interface icons", kind: "icon-sheet", template: null },
  { page: 19, shows: "Dark games site with colourful character cards", kind: "website", template: "arcade" },
  { page: 20, shows: "Blue poster with a rotated card", kind: "poster", template: null },
  { page: 21, shows: "Blue lanyard and badge", kind: "poster", template: null },
  { page: 22, shows: "Blue desk calendar with a ringed date", kind: "poster", template: null },
  { page: 23, shows: "Blue zipper with huge lettering", kind: "poster", template: null },
  { page: 24, shows: "Portfolio with a blue folder and tabs", kind: "website", template: "folio" },
  { page: 25, shows: "Colour palette on a blue gradient", kind: "colour-sheet", template: null },
  { page: 26, shows: "Blue gradient with swatches", kind: "colour-sheet", template: null },
  { page: 27, shows: "Photo collage", kind: "poster", template: null },
  { page: 28, shows: "Blue About panel with a project timeline", kind: "website-section", template: "lineup" },
  { page: 29, shows: "Blue collage with red string", kind: "poster", template: null },
  { page: 30, shows: "Service cards on a grey cutout", kind: "poster", template: null },
  { page: 31, shows: "Pop blue and lime, extra-wide caps", kind: "website", template: "voltage" },
  { page: 32, shows: "Minimal white with a pile of folders", kind: "website", template: "float" },
  { page: 33, shows: "Light site with before and after cards", kind: "website", template: "glacier" },
  { page: 34, shows: "Landscape photo hero", kind: "website", template: "meadow" },
  { page: 35, shows: "White and orange, a ring of text", kind: "website", template: "ember" },
  { page: 36, shows: "Warm paper, serif headline", kind: "website", template: "atelier" },
  { page: 37, shows: "Cobalt designer site with a pricing plan", kind: "website", template: "cobalt" },
  { page: 38, shows: "Near-black and red, condensed caps", kind: "website", template: "crimson" },
  { page: 39, shows: "Travel site with a plane hero", kind: "website", template: "voyage" },
  { page: 40, shows: "Photograph of a person", kind: "photo", template: null },
  { page: 41, shows: "Photograph of a person", kind: "photo", template: null },
  { page: 42, shows: "Photograph of a person", kind: "photo", template: null },
  { page: 43, shows: "Photograph of a person", kind: "photo", template: null },
  { page: 44, shows: "Photograph of a person", kind: "photo", template: null },
  { page: 45, shows: "Photograph of a person", kind: "photo", template: null },
];

/** Where a template came from and how far its numbers can be trusted. */
export interface TemplateSource {
  /** The reference page it was built from, or null for a template that did not come from the PDF. */
  sourcePdfPage: number | null;
  origin: string;
  /** What was read from the page by sampling. */
  measured: readonly string[];
  /** What was estimated by eye from a small raster, so it can be off. */
  estimated: readonly string[];
}

const FROM_PDF_MEASURED = ["Colour palette, sampled from the rendered page"] as const;
const FROM_PDF_ESTIMATED = [
  "Type sizes and spacing, estimated from a raster",
  "Fonts: the nearest free face, never extracted from the PDF",
  "Corner radii and shadows",
] as const;
const FROM_ELSEWHERE = {
  measured: [] as readonly string[],
  estimated: ["Everything: this template did not come from the reference PDF"] as readonly string[],
};

export const TEMPLATE_SOURCE: Record<Template, TemplateSource> = {
  classic: { sourcePdfPage: null, origin: "The original look of the site", ...FROM_ELSEWHERE },
  canopy: { sourcePdfPage: null, origin: "The earlier set of reference images", ...FROM_ELSEWHERE },
  sendapp: { sourcePdfPage: null, origin: "The earlier set of reference images", ...FROM_ELSEWHERE },
  pipe: { sourcePdfPage: null, origin: "The earlier set of reference images", ...FROM_ELSEWHERE },
  sketch: { sourcePdfPage: null, origin: "The earlier set of reference images", ...FROM_ELSEWHERE },
  cape: { sourcePdfPage: null, origin: "The earlier set of reference images", ...FROM_ELSEWHERE },
  voltage: { sourcePdfPage: 31, origin: "Reference PDF, page 31", measured: FROM_PDF_MEASURED, estimated: FROM_PDF_ESTIMATED },
  atelier: { sourcePdfPage: 36, origin: "Reference PDF, page 36", measured: FROM_PDF_MEASURED, estimated: FROM_PDF_ESTIMATED },
  cobalt: { sourcePdfPage: 37, origin: "Reference PDF, page 37", measured: FROM_PDF_MEASURED, estimated: FROM_PDF_ESTIMATED },
  crimson: { sourcePdfPage: 38, origin: "Reference PDF, page 38", measured: FROM_PDF_MEASURED, estimated: FROM_PDF_ESTIMATED },
  folio: { sourcePdfPage: 24, origin: "Reference PDF, page 24", measured: FROM_PDF_MEASURED, estimated: FROM_PDF_ESTIMATED },
  ember: { sourcePdfPage: 35, origin: "Reference PDF, page 35", measured: FROM_PDF_MEASURED, estimated: FROM_PDF_ESTIMATED },
  float: { sourcePdfPage: 32, origin: "Reference PDF, page 32", measured: FROM_PDF_MEASURED, estimated: FROM_PDF_ESTIMATED },
  showcase: { sourcePdfPage: 9, origin: "Reference PDF, page 9", measured: FROM_PDF_MEASURED, estimated: FROM_PDF_ESTIMATED },
  arcade: { sourcePdfPage: 19, origin: "Reference PDF, page 19", measured: FROM_PDF_MEASURED, estimated: FROM_PDF_ESTIMATED },
  lineup: { sourcePdfPage: 28, origin: "Reference PDF, page 28", measured: FROM_PDF_MEASURED, estimated: FROM_PDF_ESTIMATED },
  glacier: { sourcePdfPage: 33, origin: "Reference PDF, page 33", measured: FROM_PDF_MEASURED, estimated: FROM_PDF_ESTIMATED },
  meadow: { sourcePdfPage: 34, origin: "Reference PDF, page 34", measured: FROM_PDF_MEASURED, estimated: FROM_PDF_ESTIMATED },
  voyage: { sourcePdfPage: 39, origin: "Reference PDF, page 39", measured: FROM_PDF_MEASURED, estimated: FROM_PDF_ESTIMATED },
};

/* ---------- status ---------- */

/** The project's own words for how far something is. */
export type BuildStatus = "NOT STARTED" | "IN PROGRESS" | "IMPLEMENTED" | "TESTED" | "PRODUCTION READY";

/** One template's last recorded test run (scripts write it; nothing here invents it). */
export interface TemplateTestRecord {
  passed: number;
  failed: number;
  /** Names of the checks that failed, for the inspector. */
  failures: readonly string[];
  /** What the run covered, in words. */
  covered: readonly string[];
}

export interface TemplateTestResults {
  generatedAt: string | null;
  runner: string | null;
  environment: string | null;
  templates: Partial<Record<Template, TemplateTestRecord>>;
}

export const TEST_RESULTS: TemplateTestResults = testResults as TemplateTestResults;

/**
 * The highest status the code is allowed to show. PRODUCTION READY needs real
 * devices, real screen readers and a human sign-off that no script can give, so
 * a green test run stops at TESTED.
 */
export const HIGHEST_COMPUTED_STATUS: BuildStatus = "TESTED";

/** IMPLEMENTED until a recorded run covers the template with no failure; then TESTED. */
export function templateStatus(template: Template): BuildStatus {
  const record = TEST_RESULTS.templates[template];
  if (record && record.passed > 0 && record.failed === 0) return HIGHEST_COMPUTED_STATUS;
  return "IMPLEMENTED";
}

/** A slot's status: its template's, or NOT STARTED when none was built. A photograph has none. */
export function slotStatus(slot: ReferenceSlot): BuildStatus | null {
  if (slot.kind === "photo") return null;
  return slot.template ? templateStatus(slot.template) : "NOT STARTED";
}

export function slotsOf(template: Template): readonly ReferenceSlot[] {
  return REFERENCE_SLOTS.filter((slot) => slot.template === template);
}
