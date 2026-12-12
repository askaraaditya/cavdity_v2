"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db/client";
import { siteSettings } from "@/db/schema";
import { requireAdmin } from "@/lib/actions/shared";
import { PREVIEW_COOKIE, SETTINGS_ROW_ID, getResolvedAppearance } from "@/lib/queries/appearance";
import { setPreviewCookie } from "@/lib/preview";
import { TEMPLATE_RECOMMENDED, TEMPLATE_VALUES, TESTIMONIALS_LAYOUT_VALUES, type Appearance } from "@/lib/appearance";

/** HTML checkboxes and hidden inputs send "true"/"false"; anything else is rejected. */
const booleanField = z.enum(["true", "false"]).transform((value) => value === "true");

const templateSchema = z.object({
  template: z.enum(TEMPLATE_VALUES),
  testimonialsLayout: z.enum(TESTIMONIALS_LAYOUT_VALUES),
  showStats: booleanField,
  showCta: booleanField,
  showGallery: booleanField,
  /** Also adopt the template's recommended navigation, projects, skills and marquee choices. */
  applyRecommended: booleanField,
});

export type TemplateActionState = {
  error?: string;
  success?: boolean;
  kind?: "save" | "preview";
};

type ParsedTemplate = z.infer<typeof templateSchema>;

function parseTemplate(formData: FormData): ParsedTemplate | null {
  const parsed = templateSchema.safeParse(Object.fromEntries(formData.entries()));
  return parsed.success ? parsed.data : null;
}

/**
 * The recommended structural choices come from the server-side table, never
 * from the form, so a tampered request can only ever pick a template and its
 * published recommendation, not arbitrary layout values.
 */
function structuralFrom(values: ParsedTemplate): Partial<Appearance> {
  if (!values.applyRecommended) return {};
  const { navStyle, projectsLayout, skillsLayout, showMarquee } = TEMPLATE_RECOMMENDED[values.template];
  return { navStyle, projectsLayout, skillsLayout, showMarquee };
}

function templateColumns(values: ParsedTemplate) {
  return {
    template: values.template,
    testimonialsLayout: values.testimonialsLayout,
    showStats: values.showStats,
    showCta: values.showCta,
    showGallery: values.showGallery,
    ...structuralFrom(values),
  };
}

export async function saveTemplate(_prev: TemplateActionState, formData: FormData): Promise<TemplateActionState> {
  await requireAdmin();

  const values = parseTemplate(formData);
  if (!values) return { error: "One of the options is not valid. Reload the page and try again.", kind: "save" };

  const columns = templateColumns(values);
  try {
    await db
      .insert(siteSettings)
      .values({ id: SETTINGS_ROW_ID, ...columns })
      .onConflictDoUpdate({ target: siteSettings.id, set: { ...columns, updatedAt: new Date() } });
  } catch (error) {
    console.error("[saveTemplate] upsert failed:", error);
    return { error: "Could not save the template. Please try again.", kind: "save" };
  }

  // Saving replaces any preview that was open, so the site and the editor agree.
  const cookieStore = await cookies();
  cookieStore.delete(PREVIEW_COOKIE);

  // The root layout reads these settings, so every page needs to re-render.
  revalidatePath("/", "layout");
  return { success: true, kind: "save" };
}

export async function startTemplatePreview(_prev: TemplateActionState, formData: FormData): Promise<TemplateActionState> {
  await requireAdmin();

  const values = parseTemplate(formData);
  if (!values) return { error: "One of the options is not valid. Reload the page and try again.", kind: "preview" };

  const { appearance: current } = await getResolvedAppearance();
  await setPreviewCookie({ ...current, ...templateColumns(values) });
  return { success: true, kind: "preview" };
}
