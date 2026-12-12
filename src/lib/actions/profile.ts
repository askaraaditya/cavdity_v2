"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db/client";
import { profile } from "@/db/schema";
import { fieldErrorsFromZod, requireAdmin } from "@/lib/actions/shared";
import { PROFILE_ROW_ID } from "@/lib/queries/profile";

const MAX_NAME_LENGTH = 80;
const MAX_ROLE_LENGTH = 120;
const MAX_TAGLINE_LENGTH = 240;
const MAX_ALT_LENGTH = 160;
const MAX_URL_LENGTH = 2048;

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function boundedText(max: number, label: string) {
  return z.string().trim().max(max, `${label} must be ${max} characters or fewer.`);
}

const profileSchema = z.object({
  displayName: boundedText(MAX_NAME_LENGTH, "Name"),
  role: boundedText(MAX_ROLE_LENGTH, "Role"),
  tagline: boundedText(MAX_TAGLINE_LENGTH, "Tagline"),
  avatarAlt: boundedText(MAX_ALT_LENGTH, "Photo description"),
  // https only: the value is rendered as an <img src> on a public page, so
  // http would trigger mixed-content blocking and javascript:/data: URLs
  // must never be accepted.
  avatarUrl: z
    .string()
    .trim()
    .max(MAX_URL_LENGTH, "Photo link is too long.")
    .refine((value) => value === "" || isHttpsUrl(value), "Photo link must be a valid https:// URL."),
});

export type ProfileFormValues = z.infer<typeof profileSchema>;

export type ProfileFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  success?: boolean;
  /** The values that were just saved, so the form can keep showing them. */
  values?: ProfileFormValues;
};

export async function saveProfile(_prevState: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  await requireAdmin();

  const parsed = profileSchema.safeParse({
    displayName: formData.get("displayName") ?? "",
    role: formData.get("role") ?? "",
    tagline: formData.get("tagline") ?? "",
    avatarAlt: formData.get("avatarAlt") ?? "",
    avatarUrl: formData.get("avatarUrl") ?? "",
  });

  if (!parsed.success) {
    return { error: "Please fix the errors below.", fieldErrors: fieldErrorsFromZod(parsed.error) };
  }

  // Empty means "use the site-config default", stored as NULL.
  const stored = {
    displayName: parsed.data.displayName || null,
    role: parsed.data.role || null,
    tagline: parsed.data.tagline || null,
    avatarAlt: parsed.data.avatarAlt || null,
    avatarUrl: parsed.data.avatarUrl || null,
  };

  try {
    await db
      .insert(profile)
      .values({ id: PROFILE_ROW_ID, ...stored })
      .onConflictDoUpdate({ target: profile.id, set: { ...stored, updatedAt: new Date() } });
  } catch (error) {
    console.error("[saveProfile] upsert failed:", error);
    return { error: "Could not save the profile. Please try again.", values: parsed.data };
  }

  revalidatePath("/admin/profile");
  revalidatePath("/");
  return { success: true, values: parsed.data };
}
