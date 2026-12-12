"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db/client";
import { siteSettings } from "@/db/schema";
import { requireAdmin } from "@/lib/actions/shared";
import { PREVIEW_COOKIE, SETTINGS_ROW_ID, getResolvedAppearance } from "@/lib/queries/appearance";
import { setPreviewCookie } from "@/lib/preview";
import {
  ACCENT_VALUES,
  COLOR_MODE_VALUES,
  COMPONENT_VALUES,
  HERO_LAYOUT_VALUES,
  MOTION_VALUES,
  NAV_STYLE_VALUES,
  PROJECTS_LAYOUT_VALUES,
  SKILLS_LAYOUT_VALUES,
  THEME_VALUES,
} from "@/lib/appearance";
import { SCROLL_EFFECT_VALUES, SCROLL_INDICATOR_VALUES } from "@/lib/scroll";

/** HTML checkboxes and hidden inputs send "true"/"false"; anything else is rejected. */
const booleanField = z.enum(["true", "false"]).transform((value) => value === "true");

const appearanceSchema = z.object({
  theme: z.enum(THEME_VALUES),
  colorMode: z.enum(COLOR_MODE_VALUES),
  showModeToggle: booleanField,
  accent: z.enum(ACCENT_VALUES),
  components: z.enum(COMPONENT_VALUES),
  heroLayout: z.enum(HERO_LAYOUT_VALUES),
  projectsLayout: z.enum(PROJECTS_LAYOUT_VALUES),
  skillsLayout: z.enum(SKILLS_LAYOUT_VALUES),
  navStyle: z.enum(NAV_STYLE_VALUES),
  motion: z.enum(MOTION_VALUES),
  showMarquee: booleanField,
  showScrollProgress: booleanField,
  // Absent from a form that was opened before these options existed: fall back to the defaults.
  scrollEffect: z.enum(SCROLL_EFFECT_VALUES).default("auto"),
  scrollIndicator: z.enum(SCROLL_INDICATOR_VALUES).default("auto"),
  scrollDepth: booleanField.default(true),
});

export type AppearanceActionState = {
  error?: string;
  success?: boolean;
  /** Which action produced this state, so the form can react to the right one. */
  kind?: "save" | "preview";
};

function parseAppearance(formData: FormData) {
  const parsed = appearanceSchema.safeParse(Object.fromEntries(formData.entries()));
  return parsed.success ? parsed.data : null;
}

export async function saveAppearance(
  _prevState: AppearanceActionState,
  formData: FormData,
): Promise<AppearanceActionState> {
  await requireAdmin();

  const values = parseAppearance(formData);
  if (!values) {
    return { error: "One of the options is not valid. Reload the page and try again.", kind: "save" };
  }

  try {
    await db
      .insert(siteSettings)
      .values({ id: SETTINGS_ROW_ID, ...values })
      .onConflictDoUpdate({ target: siteSettings.id, set: { ...values, updatedAt: new Date() } });
  } catch (error) {
    console.error("[saveAppearance] upsert failed:", error);
    return { error: "Could not save the appearance. Please try again.", kind: "save" };
  }

  // Saving replaces any preview that was open, so the site and the editor agree.
  const cookieStore = await cookies();
  cookieStore.delete(PREVIEW_COOKIE);

  // The root layout reads these settings, so every page needs to re-render.
  revalidatePath("/", "layout");
  return { success: true, kind: "save" };
}

/**
 * Stores the unsaved choices in a short-lived httpOnly cookie. The root
 * layout only honours it for a signed-in admin (see getResolvedAppearance),
 * so this never changes what a visitor sees.
 */
export async function startAppearancePreview(
  _prevState: AppearanceActionState,
  formData: FormData,
): Promise<AppearanceActionState> {
  await requireAdmin();

  const values = parseAppearance(formData);
  if (!values) {
    return { error: "One of the options is not valid. Reload the page and try again.", kind: "preview" };
  }

  // The form only carries the look fields. The template fields come from what the site currently shows
  // (a running preview, otherwise the saved look), so previewing a new theme never drops the active template.
  const { appearance: current } = await getResolvedAppearance();
  await setPreviewCookie({ ...current, ...values });

  return { success: true, kind: "preview" };
}

export async function endAppearancePreview(): Promise<void> {
  await requireAdmin();
  const cookieStore = await cookies();
  cookieStore.delete(PREVIEW_COOKIE);
  revalidatePath("/", "layout");
}
