"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { projects } from "@/db/schema";
import { requireAdmin, requireSuperAdmin, isUniqueViolation } from "@/lib/actions/shared";

const projectSchema = z.object({
  title: z.string().trim().min(2, "Title is required."),
  slug: z
    .string()
    .trim()
    .min(2, "Slug is required.")
    .regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers and hyphens."),
  role: z.string().trim().min(2, "Role is required."),
  year: z.string().trim().min(4, "Year is required."),
  description: z.string().trim().min(10, "Description must be at least 10 characters."),
  tags: z
    .string()
    .transform((val) => val.split(",").map((t) => t.trim()).filter(Boolean)),
  liveUrl: z.string().trim().optional().or(z.literal("")),
  repoUrl: z.string().trim().optional().or(z.literal("")),
  thumbnailUrl: z.string().trim().url("Invalid thumbnail URL.").optional().or(z.literal("")),
  videoUrl: z.string().trim().url("Invalid video URL.").optional().or(z.literal("")),
  featured: z.boolean(),
  status: z.enum(["DRAFT", "PUBLISHED"]),
});

export type ProjectFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  success?: boolean;
};

/**
 * Note: these actions deliberately return `{ success: true }` instead of
 * calling `redirect()` server-side. Next.js resolves a server-action
 * redirect target through the proxy/middleware chain before the response
 * reaches the browser; with a JWT session that rotates on each request,
 * that internal resolution can race against the just-issued refreshed
 * session cookie and incorrectly treat the follow-up navigation as
 * unauthenticated. Redirecting from the client (see ProjectForm) after a
 * successful, fully-hydrated response sidesteps that race entirely.
 *
 * Also note: the pre-check `SELECT ... WHERE slug = ?` below is a
 * best-effort UX nicety (fast feedback for the common case), not the
 * actual guarantee of uniqueness — the database's UNIQUE constraint on
 * `slug` is. Two concurrent submissions with the same slug can both pass
 * the SELECT check before either INSERT commits; the second INSERT is
 * caught below and turned into the same friendly field error rather than
 * crashing.
 */

export async function createProject(_prevState: ProjectFormState, formData: FormData): Promise<ProjectFormState> {
  await requireAdmin();

  const parsed = projectSchema.safeParse({
    title: formData.get("title"),
    slug: formData.get("slug"),
    role: formData.get("role"),
    year: formData.get("year"),
    description: formData.get("description"),
    tags: formData.get("tags") ?? "",
    liveUrl: formData.get("liveUrl") ?? "",
    repoUrl: formData.get("repoUrl") ?? "",
    thumbnailUrl: formData.get("thumbnailUrl") ?? "",
    videoUrl: formData.get("videoUrl") ?? "",
    featured: formData.get("featured") === "on",
    status: formData.get("status"),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0])] = issue.message;
    }
    return { error: "Please fix the errors below.", fieldErrors };
  }

  const existing = await db.select().from(projects).where(eq(projects.slug, parsed.data.slug)).limit(1);
  if (existing.length > 0) {
    return { error: "Please fix the errors below.", fieldErrors: { slug: "This slug is already in use." } };
  }

  try {
    await db.insert(projects).values({
      ...parsed.data,
      liveUrl: parsed.data.liveUrl || null,
      repoUrl: parsed.data.repoUrl || null,
      thumbnailUrl: parsed.data.thumbnailUrl || null,
      videoUrl: parsed.data.videoUrl || null,
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "Please fix the errors below.", fieldErrors: { slug: "This slug is already in use." } };
    }
    throw error;
  }

  revalidatePath("/admin/projects");
  revalidatePath("/");
  return { success: true };
}

export async function updateProject(
  id: string,
  _prevState: ProjectFormState,
  formData: FormData
): Promise<ProjectFormState> {
  await requireAdmin();

  const parsed = projectSchema.safeParse({
    title: formData.get("title"),
    slug: formData.get("slug"),
    role: formData.get("role"),
    year: formData.get("year"),
    description: formData.get("description"),
    tags: formData.get("tags") ?? "",
    liveUrl: formData.get("liveUrl") ?? "",
    repoUrl: formData.get("repoUrl") ?? "",
    thumbnailUrl: formData.get("thumbnailUrl") ?? "",
    videoUrl: formData.get("videoUrl") ?? "",
    featured: formData.get("featured") === "on",
    status: formData.get("status"),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0])] = issue.message;
    }
    return { error: "Please fix the errors below.", fieldErrors };
  }

  const existing = await db.select().from(projects).where(eq(projects.slug, parsed.data.slug)).limit(1);
  if (existing.length > 0 && existing[0].id !== id) {
    return { error: "Please fix the errors below.", fieldErrors: { slug: "This slug is already in use." } };
  }

  try {
    await db
      .update(projects)
      .set({
        ...parsed.data,
        liveUrl: parsed.data.liveUrl || null,
        repoUrl: parsed.data.repoUrl || null,
        thumbnailUrl: parsed.data.thumbnailUrl || null,
        videoUrl: parsed.data.videoUrl || null,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, id));
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "Please fix the errors below.", fieldErrors: { slug: "This slug is already in use." } };
    }
    throw error;
  }

  revalidatePath("/admin/projects");
  revalidatePath("/");
  return { success: true };
}

export async function deleteProject(id: string): Promise<void> {
  await requireSuperAdmin();
  await db.delete(projects).where(eq(projects.id, id));
  revalidatePath("/admin/projects");
  revalidatePath("/");
}
