"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { count, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { siteSettings, templatePresets } from "@/db/schema";
import { requireAdmin } from "@/lib/actions/shared";
import { PREVIEW_COOKIE, SETTINGS_ROW_ID, getSavedAppearance } from "@/lib/queries/appearance";
import { getStoredSectionConfig } from "@/lib/queries/sections";
import { listTemplatePresets } from "@/lib/queries/template-presets";
import { TEMPLATE_RECOMMENDED, type Template } from "@/lib/appearance";
import { resolveArrangement, withArrangement } from "@/lib/sections";
import {
  PRESET_LIMIT,
  presetNameSchema,
  settingsOf,
  templateIdSchema,
} from "@/lib/template-presets";

export type ManagerActionState = { error?: string; success?: string };

const booleanField = z.enum(["true", "false"]).transform((value) => value === "true");

/** The root layout reads these settings, so every page has to render again after one changes. */
function refreshEverything(): void {
  revalidatePath("/", "layout");
  revalidatePath("/admin/templates", "layout");
}

async function dropOpenPreview(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(PREVIEW_COOKIE);
}

/**
 * Puts one template on the live site. The structural choices (navigation,
 * layouts, page blocks) only come along when the admin asks for them, and
 * they come from the server-side table, never from the form.
 */
export async function applyTemplate(_prev: ManagerActionState, formData: FormData): Promise<ManagerActionState> {
  await requireAdmin();
  const template = templateIdSchema.safeParse(formData.get("template"));
  const recommended = booleanField.safeParse(formData.get("applyRecommended") ?? "false");
  if (!template.success || !recommended.success) return { error: "That request is not valid. Reload the page and try again." };

  const columns = {
    template: template.data,
    ...(recommended.data ? TEMPLATE_RECOMMENDED[template.data] : {}),
  };
  try {
    await db
      .insert(siteSettings)
      .values({ id: SETTINGS_ROW_ID, ...columns })
      .onConflictDoUpdate({ target: siteSettings.id, set: { ...columns, updatedAt: new Date() } });
  } catch (error) {
    console.error("[applyTemplate] upsert failed:", error);
    return { error: "Could not apply the template. Please try again." };
  }
  await dropOpenPreview();
  refreshEverything();
  return { success: "The template is now on the live site." };
}

/**
 * Saves a named copy of a template's setup: the page blocks and layouts the
 * site has now when this template is the live one (otherwise the template's
 * own recommendation), and this template's section order.
 */
export async function duplicateTemplate(_prev: ManagerActionState, formData: FormData): Promise<ManagerActionState> {
  await requireAdmin();
  const template = templateIdSchema.safeParse(formData.get("template"));
  const name = presetNameSchema.safeParse(formData.get("name"));
  if (!template.success) return { error: "That request is not valid. Reload the page and try again." };
  if (!name.success) return { error: name.error.issues[0]?.message ?? "Give the copy a name." };

  const [{ total }] = await db.select({ total: count() }).from(templatePresets);
  if (total >= PRESET_LIMIT) return { error: `You already have ${PRESET_LIMIT} copies. Delete one before adding another.` };

  const saved = await getSavedAppearance();
  const base: Template = template.data;
  const settings = saved.template === base ? settingsOf(saved) : settingsOf({ ...saved, ...TEMPLATE_RECOMMENDED[base] });
  const arrangement = resolveArrangement(base, await getStoredSectionConfig());

  try {
    await db.insert(templatePresets).values({ name: name.data, baseTemplate: base, settings, arrangement });
  } catch (error) {
    console.error("[duplicateTemplate] insert failed:", error);
    return { error: "Could not save the copy. Please try again." };
  }
  revalidatePath("/admin/templates", "layout");
  return { success: `Saved "${name.data}".` };
}

export async function renameTemplatePreset(id: string, _prev: ManagerActionState, formData: FormData): Promise<ManagerActionState> {
  await requireAdmin();
  const parsedId = z.string().uuid().safeParse(id);
  const name = presetNameSchema.safeParse(formData.get("name"));
  if (!parsedId.success) return { error: "That copy does not exist." };
  if (!name.success) return { error: name.error.issues[0]?.message ?? "Give the copy a name." };
  try {
    await db.update(templatePresets).set({ name: name.data, updatedAt: new Date() }).where(eq(templatePresets.id, parsedId.data));
  } catch (error) {
    console.error("[renameTemplatePreset] update failed:", error);
    return { error: "Could not rename the copy. Please try again." };
  }
  revalidatePath("/admin/templates", "layout");
  return { success: "Renamed." };
}

export async function deleteTemplatePreset(id: string): Promise<void> {
  await requireAdmin();
  const parsedId = z.string().uuid().safeParse(id);
  if (!parsedId.success) return;
  await db.delete(templatePresets).where(eq(templatePresets.id, parsedId.data));
  revalidatePath("/admin/templates", "layout");
}

/** Applies a saved copy: its base template, its page blocks and layouts, and its section order, in one write. */
export async function applyTemplatePreset(id: string): Promise<ManagerActionState> {
  await requireAdmin();
  const parsedId = z.string().uuid().safeParse(id);
  if (!parsedId.success) return { error: "That copy does not exist." };

  const preset = (await listTemplatePresets()).find((item) => item.id === parsedId.data);
  if (!preset) return { error: "That copy could not be read. It may have been deleted." };

  try {
    const sectionConfig = withArrangement(await getStoredSectionConfig(), preset.baseTemplate, preset.arrangement);
    const columns = { template: preset.baseTemplate, ...preset.settings, sectionConfig };
    await db
      .insert(siteSettings)
      .values({ id: SETTINGS_ROW_ID, ...columns })
      .onConflictDoUpdate({ target: siteSettings.id, set: { ...columns, updatedAt: new Date() } });
  } catch (error) {
    console.error("[applyTemplatePreset] write failed:", error);
    return { error: "Could not apply the copy. Please try again." };
  }
  await dropOpenPreview();
  refreshEverything();
  return { success: `"${preset.name}" is now on the live site.` };
}
