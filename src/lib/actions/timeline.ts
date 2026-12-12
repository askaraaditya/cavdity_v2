"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { timelineEntries } from "@/db/schema";
import { fieldErrorsFromZod, requireAdmin, requireSuperAdmin } from "@/lib/actions/shared";

const MAX_TITLE = 120;
const MAX_ORGANIZATION = 120;
const MAX_PERIOD = 60;
const MAX_DESCRIPTION = 600;
const MAX_HIGHLIGHT = 280;
const MAX_HIGHLIGHTS = 12;
const MAX_SORT_ORDER = 9999;

const UNSAFE_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‪-‮⁦-⁩]/g;

/** Trims, removes control and direction-override characters. Rendering escapes the rest. */
function clean(value: string): string {
  return value.replace(UNSAFE_CHARACTERS, "").trim();
}

const text = (label: string, max: number) =>
  z
    .string()
    .transform(clean)
    .pipe(z.string().min(1, `${label} is required.`).max(max, `${label} must be ${max} characters or fewer.`).refine((value) => !value.includes("\n"), `${label} must be a single line.`));

const timelineSchema = z.object({
  kind: z.enum(["EXPERIENCE", "EDUCATION"]),
  title: text("Title", MAX_TITLE),
  organization: text("Organization", MAX_ORGANIZATION),
  period: text("Period", MAX_PERIOD),
  description: z
    .string()
    .transform(clean)
    .pipe(z.string().max(MAX_DESCRIPTION, `Description must be ${MAX_DESCRIPTION} characters or fewer.`)),
  /** One highlight per line. Blank lines are ignored. */
  highlights: z
    .string()
    .transform((value) =>
      value
        .replace(/\r\n?/g, "\n")
        .split("\n")
        .map(clean)
        .filter(Boolean),
    )
    .pipe(
      z
        .array(z.string().max(MAX_HIGHLIGHT, `Each highlight must be ${MAX_HIGHLIGHT} characters or fewer.`))
        .max(MAX_HIGHLIGHTS, `Use at most ${MAX_HIGHLIGHTS} highlights.`),
    ),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  sortOrder: z.coerce.number().int("Order must be a whole number.").min(0, "Order cannot be negative.").max(MAX_SORT_ORDER, `Order must be ${MAX_SORT_ORDER} or less.`),
});

export type TimelineFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  success?: boolean;
};

function parseTimeline(formData: FormData) {
  return timelineSchema.safeParse({
    kind: formData.get("kind"),
    title: formData.get("title") ?? "",
    organization: formData.get("organization") ?? "",
    period: formData.get("period") ?? "",
    description: formData.get("description") ?? "",
    highlights: formData.get("highlights") ?? "",
    status: formData.get("status"),
    sortOrder: formData.get("sortOrder") ?? 0,
  });
}

function revalidateTimeline(): void {
  revalidatePath("/admin/experience");
  revalidatePath("/", "layout");
}

export async function createTimelineEntry(_prev: TimelineFormState, formData: FormData): Promise<TimelineFormState> {
  await requireAdmin();
  const parsed = parseTimeline(formData);
  if (!parsed.success) return { error: "Please fix the errors below.", fieldErrors: fieldErrorsFromZod(parsed.error) };

  try {
    await db.insert(timelineEntries).values(parsed.data);
  } catch (error) {
    console.error("[createTimelineEntry] insert failed:", error);
    return { error: "Could not create the entry. Please try again." };
  }
  revalidateTimeline();
  return { success: true };
}

export async function updateTimelineEntry(id: string, _prev: TimelineFormState, formData: FormData): Promise<TimelineFormState> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return { error: "This entry no longer exists." };
  const parsed = parseTimeline(formData);
  if (!parsed.success) return { error: "Please fix the errors below.", fieldErrors: fieldErrorsFromZod(parsed.error) };

  try {
    const updated = await db
      .update(timelineEntries)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(timelineEntries.id, id))
      .returning({ id: timelineEntries.id });
    if (updated.length === 0) return { error: "This entry no longer exists." };
  } catch (error) {
    console.error("[updateTimelineEntry] update failed:", error);
    return { error: "Could not save the entry. Please try again." };
  }
  revalidateTimeline();
  return { success: true };
}

export async function deleteTimelineEntry(id: string): Promise<void> {
  await requireSuperAdmin();
  if (!z.uuid().safeParse(id).success) return;
  await db.delete(timelineEntries).where(eq(timelineEntries.id, id));
  revalidateTimeline();
}
