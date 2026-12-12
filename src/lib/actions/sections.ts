"use server";

import { revalidatePath } from "next/cache";
import { and, asc, eq, gt, lt, desc, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { sectionItems, siteSettings } from "@/db/schema";
import { requireAdmin, requireSuperAdmin, fieldErrorsFromZod } from "@/lib/actions/shared";
import { isValidIconRefInput } from "@/lib/assets/icon-ref";
import { TEMPLATE_VALUES } from "@/lib/appearance";
import { SECTION_IDS, resolveArrangement, supportedSections, withArrangement } from "@/lib/sections";
import { getStoredSectionConfig } from "@/lib/queries/sections";
import { SETTINGS_ROW_ID } from "@/lib/queries/appearance";

/** What a form action returns: success, a general error, or an error per field. */
export type SectionItemFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  success?: boolean;
};

const templateSchema = z.enum(TEMPLATE_VALUES);
const KIND = z.enum(["SERVICE", "PRICING", "PROCESS", "FAQ"]);
type Kind = z.infer<typeof KIND>;

/** Limits that keep a card readable and a row small. */
const TITLE_MAX = 120;
const BODY_MAX = 1200;
const META_MAX = 60;
const POINT_MAX = 120;
const POINTS_MAX = 12;
const CTA_LABEL_MAX = 40;

/** A link a visitor can follow: https, mailto, a page of this site or an anchor on it. Never javascript: or data:. */
const SAFE_LINK = /^(https:\/\/[^\s]+|mailto:[^\s]+|\/[^\s]*|#[a-z0-9-]+)$/i;

const itemSchema = z.object({
  title: z.string().trim().min(2, "Give it a title of at least 2 characters.").max(TITLE_MAX, `At most ${TITLE_MAX} characters.`),
  body: z.string().trim().max(BODY_MAX, `At most ${BODY_MAX} characters.`),
  meta: z.string().trim().max(META_MAX, `At most ${META_MAX} characters.`),
  points: z.array(z.string().trim().min(1).max(POINT_MAX, `Each line at most ${POINT_MAX} characters.`)).max(POINTS_MAX, `At most ${POINTS_MAX} lines.`),
  ctaLabel: z.string().trim().max(CTA_LABEL_MAX, `At most ${CTA_LABEL_MAX} characters.`),
  ctaUrl: z.string().trim().max(300).refine((value) => value === "" || SAFE_LINK.test(value), "Use an https:// link, a mailto: link, a page such as /about or an anchor such as #contact."),
  icon: z.string().trim().refine((value) => value === "" || isValidIconRefInput(value), "Choose an icon from the list."),
  highlighted: z.boolean(),
  status: z.enum(["DRAFT", "PUBLISHED"]),
});

/** The answer of a FAQ item is its body, so it may not be empty. The other kinds may leave it blank. */
function readForm(formData: FormData) {
  const lines = String(formData.get("points") ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  return itemSchema.safeParse({
    title: formData.get("title") ?? "",
    body: formData.get("body") ?? "",
    meta: formData.get("meta") ?? "",
    points: lines,
    ctaLabel: formData.get("ctaLabel") ?? "",
    ctaUrl: formData.get("ctaUrl") ?? "",
    icon: formData.get("icon") ?? "",
    highlighted: formData.get("highlighted") === "on",
    status: formData.get("status"),
  });
}

function refreshPublicPages() {
  revalidatePath("/");
  for (const path of ["services", "pricing", "process", "faq"]) revalidatePath(`/admin/${path}`);
}

/** The next free position at the end of a section. */
async function nextSortOrder(kind: Kind): Promise<number> {
  const [row] = await db
    .select({ max: sql<number>`coalesce(max(${sectionItems.sortOrder}), -1)` })
    .from(sectionItems)
    .where(eq(sectionItems.kind, kind));
  return (row?.max ?? -1) + 1;
}

export async function createSectionItem(kindInput: string, _prev: SectionItemFormState, formData: FormData): Promise<SectionItemFormState> {
  await requireAdmin();
  const kind = KIND.safeParse(kindInput);
  if (!kind.success) return { error: "Unknown section." };

  const parsed = readForm(formData);
  if (!parsed.success) return { error: "Please fix the errors below.", fieldErrors: fieldErrorsFromZod(parsed.error) };
  if (kind.data === "FAQ" && parsed.data.body === "") {
    return { error: "Please fix the errors below.", fieldErrors: { body: "Write the answer." } };
  }

  try {
    await db.insert(sectionItems).values({
      kind: kind.data,
      ...parsed.data,
      meta: parsed.data.meta || null,
      ctaLabel: parsed.data.ctaLabel || null,
      ctaUrl: parsed.data.ctaUrl || null,
      icon: parsed.data.icon || null,
      sortOrder: await nextSortOrder(kind.data),
    });
  } catch (error) {
    console.error("[createSectionItem] insert failed:", error);
    return { error: "Could not save this. Please try again." };
  }

  refreshPublicPages();
  return { success: true };
}

export async function updateSectionItem(id: string, _prev: SectionItemFormState, formData: FormData): Promise<SectionItemFormState> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return { error: "Unknown item." };

  const parsed = readForm(formData);
  if (!parsed.success) return { error: "Please fix the errors below.", fieldErrors: fieldErrorsFromZod(parsed.error) };

  try {
    const [current] = await db.select({ kind: sectionItems.kind }).from(sectionItems).where(eq(sectionItems.id, id)).limit(1);
    if (!current) return { error: "This item no longer exists." };
    if (current.kind === "FAQ" && parsed.data.body === "") {
      return { error: "Please fix the errors below.", fieldErrors: { body: "Write the answer." } };
    }
    await db
      .update(sectionItems)
      .set({
        ...parsed.data,
        meta: parsed.data.meta || null,
        ctaLabel: parsed.data.ctaLabel || null,
        ctaUrl: parsed.data.ctaUrl || null,
        icon: parsed.data.icon || null,
        updatedAt: new Date(),
      })
      .where(eq(sectionItems.id, id));
  } catch (error) {
    console.error("[updateSectionItem] update failed:", error);
    return { error: "Could not save this. Please try again." };
  }

  refreshPublicPages();
  return { success: true };
}

/** Deleting is reserved for the Super Admin, like every other content type. */
export async function deleteSectionItem(id: string): Promise<void> {
  await requireSuperAdmin();
  if (!z.uuid().safeParse(id).success) return;
  await db.delete(sectionItems).where(eq(sectionItems.id, id));
  refreshPublicPages();
}

/** Switches one item between Draft and Published. */
export async function toggleSectionItemStatus(id: string): Promise<void> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return;
  await db
    .update(sectionItems)
    .set({
      status: sql`case when ${sectionItems.status} = 'PUBLISHED' then 'DRAFT'::section_item_status else 'PUBLISHED'::section_item_status end`,
      updatedAt: new Date(),
    })
    .where(eq(sectionItems.id, id));
  refreshPublicPages();
}

/** Copies an item as a draft at the end of its section, so a variation can be edited without touching the original. */
export async function duplicateSectionItem(id: string): Promise<void> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return;
  const [source] = await db.select().from(sectionItems).where(eq(sectionItems.id, id)).limit(1);
  if (!source) return;
  await db.insert(sectionItems).values({
    kind: source.kind,
    title: `${source.title} (copy)`.slice(0, TITLE_MAX),
    body: source.body,
    meta: source.meta,
    points: source.points,
    icon: source.icon,
    ctaLabel: source.ctaLabel,
    ctaUrl: source.ctaUrl,
    highlighted: false,
    status: "DRAFT",
    sortOrder: await nextSortOrder(source.kind),
  });
  refreshPublicPages();
}

/**
 * Moves an item one place up or down inside its section by swapping its
 * position with its neighbour's. Positions are compared, not assumed to be
 * 0, 1, 2, so gaps left by deleted items do not matter.
 */
export async function moveSectionItem(id: string, direction: "up" | "down"): Promise<void> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return;
  const [item] = await db.select().from(sectionItems).where(eq(sectionItems.id, id)).limit(1);
  if (!item) return;

  const [neighbour] = await db
    .select()
    .from(sectionItems)
    .where(
      and(
        eq(sectionItems.kind, item.kind),
        direction === "up" ? lt(sectionItems.sortOrder, item.sortOrder) : gt(sectionItems.sortOrder, item.sortOrder),
      ),
    )
    .orderBy(direction === "up" ? desc(sectionItems.sortOrder) : asc(sectionItems.sortOrder))
    .limit(1);
  if (!neighbour) return;

  await db.transaction(async (tx) => {
    await tx.update(sectionItems).set({ sortOrder: neighbour.sortOrder, updatedAt: new Date() }).where(eq(sectionItems.id, item.id));
    await tx.update(sectionItems).set({ sortOrder: item.sortOrder, updatedAt: new Date() }).where(eq(sectionItems.id, neighbour.id));
  });
  refreshPublicPages();
}

export type ArrangementState = { error?: string; success?: boolean };

/**
 * Saves the order and the on/off state of the sections of ONE template.
 * The form sends `order` (every section id, in order) and `hidden` (the ones
 * switched off); anything the template does not support is dropped, so a
 * forged request cannot enable a section a template has no design for.
 */
export async function saveSectionArrangement(_prev: ArrangementState, formData: FormData): Promise<ArrangementState> {
  await requireAdmin();
  const parsedTemplate = templateSchema.safeParse(formData.get("template"));
  if (!parsedTemplate.success) return { error: "Unknown template." };
  const template = parsedTemplate.data;

  // Bounded on purpose: a real form sends at most one entry per section, and zod (4.6.6 and later) checks an explicit
  // size limit before it parses the elements, so an oversized forged list is refused cheaply instead of being walked.
  const idSchema = z.array(z.enum(SECTION_IDS)).max(SECTION_IDS.length);
  const order = idSchema.safeParse(formData.getAll("order").map(String));
  const hidden = idSchema.safeParse(formData.getAll("hidden").map(String));
  if (!order.success || !hidden.success) return { error: "That arrangement is not valid." };

  const supported = supportedSections(template);
  const arrangement = resolveArrangement(template, {
    [template]: { order: order.data.filter((id) => supported.includes(id)), hidden: hidden.data.filter((id) => supported.includes(id)) },
  });

  try {
    const stored = await getStoredSectionConfig();
    const next = withArrangement(stored, template, arrangement);
    await db
      .insert(siteSettings)
      .values({ id: SETTINGS_ROW_ID, sectionConfig: next })
      .onConflictDoUpdate({ target: siteSettings.id, set: { sectionConfig: next, updatedAt: new Date() } });
  } catch (error) {
    console.error("[saveSectionArrangement] save failed:", error);
    return { error: "Could not save the arrangement. Please try again." };
  }

  revalidatePath("/");
  revalidatePath("/admin/templates", "layout");
  return { success: true };
}

/** Puts a template back to its own default order with nothing hidden. */
export async function resetSectionArrangement(templateInput: string): Promise<void> {
  await requireAdmin();
  const parsedTemplate = templateSchema.safeParse(templateInput);
  if (!parsedTemplate.success) return;
  const templateId = parsedTemplate.data;
  const stored = await getStoredSectionConfig();
  const current = typeof stored === "object" && stored !== null ? { ...(stored as Record<string, unknown>) } : {};
  delete current[templateId];
  await db
    .insert(siteSettings)
    .values({ id: SETTINGS_ROW_ID, sectionConfig: current })
    .onConflictDoUpdate({ target: siteSettings.id, set: { sectionConfig: current, updatedAt: new Date() } });
  revalidatePath("/");
  revalidatePath("/admin/templates", "layout");
}
