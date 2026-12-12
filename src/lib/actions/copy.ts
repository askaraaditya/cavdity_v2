"use server";

import { revalidatePath } from "next/cache";
import { inArray, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { siteCopy } from "@/db/schema";
import { requireAdmin, requireSuperAdmin } from "@/lib/actions/shared";
import { COPY_FIELDS } from "@/lib/copy/registry";
import { validateCopyValues } from "@/lib/copy/validate";
import { getCopyOverrides } from "@/lib/queries/copy";

export type CopyActionState = {
  error?: string;
  /** Messages keyed by field key. */
  fieldErrors?: Record<string, string>;
  success?: boolean;
  /** How many texts were changed by this save (zero means the form matched what was already live). */
  changed?: number;
  /** After a successful save: every text as it is now live, normalised, so the form can adopt it as its baseline. */
  values?: Record<string, string>;
  /** Counts the saves, so the form can tell a fresh result from the one it already showed. */
  attempt?: number;
};

/** Everything a Content save needs the pages to re-render: the public site (all routes) and the admin editor. */
function revalidateCopy(): void {
  revalidatePath("/", "layout");
  revalidatePath("/admin/content");
}

/**
 * Saves the texts the admin edited on /admin/content. The form submits every
 * field; only the ones that differ from what is live are written, so two
 * admins editing different texts never overwrite each other, and an untouched
 * text keeps its timestamp. A text equal to its default is stored as no row,
 * which is what "reset" means. Keys are matched against the registry and the
 * values re-validated here: nothing the browser claims is trusted.
 */
export async function saveCopy(previous: CopyActionState, formData: FormData): Promise<CopyActionState> {
  await requireAdmin();
  const attempt = (previous.attempt ?? 0) + 1;

  const submitted: Record<string, string> = {};
  for (const field of COPY_FIELDS) {
    const entry = formData.get(field.key);
    if (typeof entry === "string") submitted[field.key] = entry;
  }

  const { values, errors } = validateCopyValues(submitted);
  if (Object.keys(errors).length > 0) {
    return { error: "Some texts need a change before they can be saved.", fieldErrors: errors, attempt };
  }

  const current = await getCopyOverrides();
  const upserts: { key: string; value: string }[] = [];
  const removals: string[] = [];

  for (const field of COPY_FIELDS) {
    const next = values[field.key];
    const live = current[field.key] ?? field.default;
    if (next === live) continue;
    if (next === field.default) removals.push(field.key);
    else upserts.push({ key: field.key, value: next });
  }

  if (upserts.length === 0 && removals.length === 0) return { success: true, changed: 0, values, attempt };

  try {
    await db.transaction(async (tx) => {
      if (removals.length > 0) await tx.delete(siteCopy).where(inArray(siteCopy.key, removals));
      if (upserts.length > 0) {
        await tx
          .insert(siteCopy)
          .values(upserts)
          .onConflictDoUpdate({ target: siteCopy.key, set: { value: sql`excluded.value`, updatedAt: new Date() } });
      }
    });
  } catch (error) {
    console.error("[saveCopy] write failed:", error);
    return { error: "Could not save the texts. Please try again.", attempt };
  }

  revalidateCopy();
  return { success: true, changed: upserts.length + removals.length, values, attempt };
}

/** Puts every text back to its default. Destructive, so it is reserved for the Super Admin like deleting content. */
export async function resetAllCopy(previous: CopyActionState): Promise<CopyActionState> {
  await requireSuperAdmin();
  const attempt = (previous.attempt ?? 0) + 1;
  try {
    await db.delete(siteCopy);
  } catch (error) {
    console.error("[resetAllCopy] delete failed:", error);
    return { error: "Could not reset the texts. Please try again.", attempt };
  }
  revalidateCopy();
  return { success: true, attempt };
}
