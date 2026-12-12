"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { skillCategories, skills, visualAssets } from "@/db/schema";
import { requireAdmin, requireSuperAdmin } from "@/lib/actions/shared";
import { isValidIconRefInput, parseIconRef } from "@/lib/assets/icon-ref";

const categorySchema = z.object({
  title: z.string().trim().min(2, "Title is required."),
  description: z.string().trim().min(5, "Description is required."),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  sortOrder: z.coerce.number().int().default(0),
});

const skillSchema = z.object({
  categoryId: z.string().uuid("Invalid category."),
  name: z.string().trim().min(1, "Name is required."),
  level: z.coerce.number().int().min(0, "Level must be 0-100.").max(100, "Level must be 0-100."),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  sortOrder: z.coerce.number().int().default(0),
});

export type ActionState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  success?: boolean;
};

function fieldErrorsFromZod(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    fieldErrors[String(issue.path[0])] = issue.message;
  }
  return fieldErrors;
}

type IconChoice = { ok: true; present: boolean; icon: string | null } | { ok: false; message: string };

/**
 * Reads the icon field of a skill or category form. An empty value means
 * "automatic" and is stored as null. A form that does not carry the field at
 * all (an older client) leaves the stored icon untouched on update. A file from
 * the Asset Manager must exist; it may still be a draft, which simply shows the
 * automatic icon on the public site until it is published.
 */
async function readIcon(formData: FormData): Promise<IconChoice> {
  if (!formData.has("icon")) return { ok: true, present: false, icon: null };
  const raw = formData.get("icon");
  const value = typeof raw === "string" ? raw.trim() : "";
  if (!isValidIconRefInput(value)) return { ok: false, message: "Choose an icon from the list." };
  const reference = parseIconRef(value);
  if (reference?.kind === "asset") {
    const [found] = await db.select({ id: visualAssets.id }).from(visualAssets).where(eq(visualAssets.slug, reference.slug)).limit(1);
    if (!found) return { ok: false, message: "That file is not in the Asset Manager any more. Choose another icon." };
  }
  return { ok: true, present: true, icon: value === "" ? null : value };
}

function iconFailure(message: string): ActionState {
  return { error: "Please fix the errors below.", fieldErrors: { icon: message } };
}

// ---- Skill Categories ----

export async function createSkillCategory(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();

  const parsed = categorySchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    status: formData.get("status"),
    sortOrder: formData.get("sortOrder") ?? 0,
  });

  if (!parsed.success) {
    return { error: "Please fix the errors below.", fieldErrors: fieldErrorsFromZod(parsed.error) };
  }
  const icon = await readIcon(formData);
  if (!icon.ok) return iconFailure(icon.message);

  try {
    await db.insert(skillCategories).values({ ...parsed.data, icon: icon.icon });
  } catch (error) {
    console.error("[createSkillCategory] insert failed:", error);
    return { error: "Could not create the category. Please try again." };
  }

  revalidatePath("/admin/skills");
  revalidatePath("/");
  return { success: true };
}

export async function updateSkillCategory(
  id: string,
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const parsed = categorySchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    status: formData.get("status"),
    sortOrder: formData.get("sortOrder") ?? 0,
  });

  if (!parsed.success) {
    return { error: "Please fix the errors below.", fieldErrors: fieldErrorsFromZod(parsed.error) };
  }
  const icon = await readIcon(formData);
  if (!icon.ok) return iconFailure(icon.message);

  try {
    await db
      .update(skillCategories)
      .set({ ...parsed.data, ...(icon.present ? { icon: icon.icon } : {}), updatedAt: new Date() })
      .where(eq(skillCategories.id, id));
  } catch (error) {
    console.error("[updateSkillCategory] update failed:", error);
    return { error: "Could not save the category. Please try again." };
  }

  revalidatePath("/admin/skills");
  revalidatePath("/");
  return { success: true };
}

export async function deleteSkillCategory(id: string): Promise<void> {
  await requireSuperAdmin();
  // Cascades to delete all skills under this category (see schema.ts:
  // skills.categoryId references skillCategories.id with onDelete: "cascade").
  await db.delete(skillCategories).where(eq(skillCategories.id, id));
  revalidatePath("/admin/skills");
  revalidatePath("/");
}

// ---- Skills ----

export async function createSkill(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();

  const parsed = skillSchema.safeParse({
    categoryId: formData.get("categoryId"),
    name: formData.get("name"),
    level: formData.get("level"),
    status: formData.get("status"),
    sortOrder: formData.get("sortOrder") ?? 0,
  });

  if (!parsed.success) {
    return { error: "Please fix the errors below.", fieldErrors: fieldErrorsFromZod(parsed.error) };
  }
  const icon = await readIcon(formData);
  if (!icon.ok) return iconFailure(icon.message);

  try {
    await db.insert(skills).values({ ...parsed.data, icon: icon.icon });
  } catch (error) {
    console.error("[createSkill] insert failed:", error);
    return { error: "Could not add the skill. Please try again." };
  }

  revalidatePath("/admin/skills");
  revalidatePath("/");
  return { success: true };
}

export async function updateSkill(id: string, _prevState: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();

  const parsed = skillSchema.safeParse({
    categoryId: formData.get("categoryId"),
    name: formData.get("name"),
    level: formData.get("level"),
    status: formData.get("status"),
    sortOrder: formData.get("sortOrder") ?? 0,
  });

  if (!parsed.success) {
    return { error: "Please fix the errors below.", fieldErrors: fieldErrorsFromZod(parsed.error) };
  }
  const icon = await readIcon(formData);
  if (!icon.ok) return iconFailure(icon.message);

  try {
    await db
      .update(skills)
      .set({ ...parsed.data, ...(icon.present ? { icon: icon.icon } : {}), updatedAt: new Date() })
      .where(eq(skills.id, id));
  } catch (error) {
    console.error("[updateSkill] update failed:", error);
    return { error: "Could not save the skill. Please try again." };
  }

  revalidatePath("/admin/skills");
  revalidatePath("/");
  return { success: true };
}

export async function deleteSkill(id: string): Promise<void> {
  await requireSuperAdmin();
  await db.delete(skills).where(eq(skills.id, id));
  revalidatePath("/admin/skills");
  revalidatePath("/");
}
