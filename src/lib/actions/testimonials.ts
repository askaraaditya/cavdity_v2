"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { testimonials } from "@/db/schema";
import { requireAdmin, requireSuperAdmin } from "@/lib/actions/shared";

const testimonialSchema = z.object({
  authorName: z.string().trim().min(2, "Author name is required."),
  authorRole: z.string().trim().min(2, "Author role is required."),
  authorCompany: z.string().trim().optional().or(z.literal("")),
  authorPhotoUrl: z
    .string()
    .trim()
    .url("Invalid photo URL.")
    .optional()
    .or(z.literal("")),
  quote: z.string().trim().min(10, "Quote must be at least 10 characters."),
  rating: z.coerce
    .number()
    .int()
    .min(1, "Rating must be 1-5.")
    .max(5, "Rating must be 1-5."),
  featured: z.boolean(),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  sortOrder: z.coerce.number().int().default(0),
});

export type TestimonialFormState = {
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

export async function createTestimonial(
  _prevState: TestimonialFormState,
  formData: FormData,
): Promise<TestimonialFormState> {
  await requireAdmin();

  const parsed = testimonialSchema.safeParse({
    authorName: formData.get("authorName"),
    authorRole: formData.get("authorRole"),
    authorCompany: formData.get("authorCompany") ?? "",
    authorPhotoUrl: formData.get("authorPhotoUrl") ?? "",
    quote: formData.get("quote"),
    rating: formData.get("rating"),
    featured: formData.get("featured") === "on",
    status: formData.get("status"),
    sortOrder: formData.get("sortOrder") ?? 0,
  });

  if (!parsed.success) {
    return {
      error: "Please fix the errors below.",
      fieldErrors: fieldErrorsFromZod(parsed.error),
    };
  }

  try {
    await db.insert(testimonials).values({
      ...parsed.data,
      authorCompany: parsed.data.authorCompany || null,
      authorPhotoUrl: parsed.data.authorPhotoUrl || null,
    });
  } catch (error) {
    console.error("[createTestimonial] insert failed:", error);
    return { error: "Could not create the testimonial. Please try again." };
  }

  revalidatePath("/admin/testimonials");
  revalidatePath("/");
  return { success: true };
}

export async function updateTestimonial(
  id: string,
  _prevState: TestimonialFormState,
  formData: FormData,
): Promise<TestimonialFormState> {
  await requireAdmin();

  const parsed = testimonialSchema.safeParse({
    authorName: formData.get("authorName"),
    authorRole: formData.get("authorRole"),
    authorCompany: formData.get("authorCompany") ?? "",
    authorPhotoUrl: formData.get("authorPhotoUrl") ?? "",
    quote: formData.get("quote"),
    rating: formData.get("rating"),
    featured: formData.get("featured") === "on",
    status: formData.get("status"),
    sortOrder: formData.get("sortOrder") ?? 0,
  });

  if (!parsed.success) {
    return {
      error: "Please fix the errors below.",
      fieldErrors: fieldErrorsFromZod(parsed.error),
    };
  }

  try {
    await db
      .update(testimonials)
      .set({
        ...parsed.data,
        authorCompany: parsed.data.authorCompany || null,
        authorPhotoUrl: parsed.data.authorPhotoUrl || null,
        updatedAt: new Date(),
      })
      .where(eq(testimonials.id, id));
  } catch (error) {
    console.error("[updateTestimonial] update failed:", error);
    return { error: "Could not save the testimonial. Please try again." };
  }

  revalidatePath("/admin/testimonials");
  revalidatePath("/");
  return { success: true };
}

export async function deleteTestimonial(id: string): Promise<void> {
  await requireSuperAdmin();
  await db.delete(testimonials).where(eq(testimonials.id, id));
  revalidatePath("/admin/testimonials");
  revalidatePath("/");
}
