"use server";

import { revalidatePath } from "next/cache";
import { and, desc, eq, lte, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { assetVersions, skillCategories, skills, visualAssets, type VisualAsset } from "@/db/schema";
import { isUniqueViolation, requireAdmin, requireSuperAdmin } from "@/lib/actions/shared";
import { createRateLimiter } from "@/lib/rate-limit";
import { analyseInput, type AnalyseInput, type Analysis } from "@/lib/assets/analyze";
import { ASSET_LIMITS } from "@/lib/assets/limits";
import { ASSET_CATEGORIES, MAX_VERSIONS, parseTags, slugify } from "@/lib/assets/meta";
import type { SvgElementNode, SvgIssue } from "@/lib/assets/svg-tree";

/**
 * Server actions of the Asset Manager. Every one starts by requiring an admin
 * session, and every file or address is run through the same pipeline
 * (src/lib/assets/analyze.ts) on the server, whatever a preview showed in the
 * browser. Nothing a person uploads is ever executed or stored as it arrived:
 * an SVG is stored as the cleaned markup, a PNG as the bytes that were
 * rebuilt from its validated chunks.
 *
 * Called from the client with a FormData, not as a form action, so a file
 * input keeps its file after the call (React resets form actions' inputs).
 */

/** At most this many checks and saves a minute per admin, and fewer address imports. */
const workLimiter = createRateLimiter({ windowMs: 60_000, max: 40 });
const importLimiter = createRateLimiter({ windowMs: 60_000, max: 10 });

const PNG_MIME = "image/png";
const SLUG_TRIES = 20;

export interface AnalysisSummary {
  width: number;
  height: number;
  byteLength: number;
  /** Fixed colours the artwork paints with. */
  colors: string[];
  /** SVG only: nothing is painted in a fixed colour, so it follows the theme. */
  themeable: boolean;
  /** Bytes dropped from a PNG (text, EXIF, colour profile). */
  strippedBytes: number;
  /** How an SVG arrived: a plain file or a component read as text. */
  syntax: string;
}

export type AnalysisView =
  | { ok: true; kind: "SVG"; tree: SvgElementNode; suggestedName: string; sourceNote: string; issues: SvgIssue[]; summary: AnalysisSummary }
  | { ok: true; kind: "PNG"; previewUrl: string; suggestedName: string; sourceNote: string; issues: SvgIssue[]; summary: AnalysisSummary }
  | { ok: false; issues: SvgIssue[] };

export type AssetActionResult =
  | { ok: true; id: string; slug: string; message: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string>; issues?: SvgIssue[] };

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function inputOf(formData: FormData): AnalyseInput {
  const mode = text(formData, "mode");
  const file = formData.get("file");
  return {
    mode: mode === "paste" || mode === "url" ? mode : "file",
    file: file instanceof File && file.size > 0 ? file : null,
    text: text(formData, "text"),
    url: text(formData, "url"),
    themeColors: formData.get("themeColors") === "on",
  };
}

function failure(message: string): { ok: false; issues: SvgIssue[] } {
  return { ok: false, issues: [{ level: "error", code: "failed", message }] };
}

/** Runs the pipeline for a signed-in admin, with the rate limits. Never throws to the browser. */
async function analyseFor(formData: FormData): Promise<{ analysis: Analysis } | { refusal: string }> {
  const session = await requireAdmin();
  const who = session.user.id ?? session.user.email ?? "admin";
  if (workLimiter.check(`work:${who}`)) return { refusal: "Too many checks in a minute. Wait a little and try again." };
  const input = inputOf(formData);
  if (input.mode === "url" && importLimiter.check(`import:${who}`)) return { refusal: "Too many address imports in a minute. Wait a little and try again." };
  try {
    return { analysis: await analyseInput(input) };
  } catch (error) {
    console.error("[assets] analysis failed:", error);
    return { refusal: "The file could not be checked. Try another file." };
  }
}

function viewOf(analysis: Analysis): AnalysisView {
  if (!analysis.ok) return analysis;
  if (analysis.kind === "SVG") {
    return {
      ok: true,
      kind: "SVG",
      tree: analysis.tree,
      suggestedName: analysis.suggestedName,
      sourceNote: analysis.sourceNote,
      issues: analysis.issues,
      summary: {
        width: analysis.info.width,
        height: analysis.info.height,
        byteLength: analysis.info.byteLength,
        colors: analysis.info.colors,
        themeable: analysis.info.themeable,
        strippedBytes: 0,
        syntax: analysis.syntax,
      },
    };
  }
  return {
    ok: true,
    kind: "PNG",
    previewUrl: `data:${PNG_MIME};base64,${Buffer.from(analysis.bytes).toString("base64")}`,
    suggestedName: analysis.suggestedName,
    sourceNote: analysis.sourceNote,
    issues: analysis.issues,
    summary: {
      width: analysis.info.width,
      height: analysis.info.height,
      byteLength: analysis.info.byteLength,
      colors: [],
      themeable: false,
      strippedBytes: analysis.info.strippedBytes,
      syntax: "png",
    },
  };
}

/** Checks a file, pasted code or an address and returns what the editor needs to preview it. Stores nothing. */
export async function analyseAsset(formData: FormData): Promise<AnalysisView> {
  const result = await analyseFor(formData);
  if ("refusal" in result) return failure(result.refusal);
  return viewOf(result.analysis);
}

// ---- details -----------------------------------------------------------------

const detailsSchema = z.object({
  name: z.string().trim().min(2, "Give the asset a name of at least 2 characters.").max(ASSET_LIMITS.nameMax, `Use at most ${ASSET_LIMITS.nameMax} characters.`),
  category: z.enum(ASSET_CATEGORIES, { error: "Choose a category." }),
  tags: z.string().max(ASSET_LIMITS.tagsMax * (ASSET_LIMITS.tagMax + 2), "Too many tags."),
  license: z.string().trim().max(ASSET_LIMITS.licenseMax, `Use at most ${ASSET_LIMITS.licenseMax} characters.`),
  sourceNote: z.string().trim().max(ASSET_LIMITS.noteMax, `Use at most ${ASSET_LIMITS.noteMax} characters.`),
  status: z.enum(["DRAFT", "PUBLISHED"], { error: "Choose a status." }),
});

type Details = { name: string; category: (typeof ASSET_CATEGORIES)[number]; tags: string[]; license: string; sourceNote: string; status: "DRAFT" | "PUBLISHED" };

function detailsOf(formData: FormData): { ok: true; details: Details } | { ok: false; result: AssetActionResult } {
  const parsed = detailsSchema.safeParse({
    name: text(formData, "name"),
    category: text(formData, "category"),
    tags: text(formData, "tags"),
    license: text(formData, "license"),
    sourceNote: text(formData, "sourceNote"),
    status: text(formData, "status"),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0]);
      if (!(key in fieldErrors)) fieldErrors[key] = issue.message;
    }
    return { ok: false, result: { ok: false, error: "Please fix the errors below.", fieldErrors } };
  }
  const tags = parseTags(parsed.data.tags);
  if ("error" in tags) return { ok: false, result: { ok: false, error: "Please fix the errors below.", fieldErrors: { tags: tags.error } } };
  return { ok: true, details: { ...parsed.data, tags: tags.tags } };
}

function revalidateAssets() {
  revalidatePath("/admin/assets");
  revalidatePath("/admin/skills");
  revalidatePath("/");
}

/** The fields that carry an analysed picture, ready to store. */
function contentOf(analysis: Extract<Analysis, { ok: true }>) {
  if (analysis.kind === "SVG") {
    return {
      kind: "SVG" as const,
      markup: analysis.markup,
      data: null,
      width: analysis.info.width,
      height: analysis.info.height,
      byteLength: analysis.info.byteLength,
      themeable: analysis.info.themeable,
      colors: analysis.info.colors,
    };
  }
  return {
    kind: "PNG" as const,
    markup: null,
    data: analysis.bytes,
    width: analysis.info.width,
    height: analysis.info.height,
    byteLength: analysis.info.byteLength,
    themeable: false,
    colors: [] as string[],
  };
}

async function freeSlug(name: string): Promise<string> {
  const base = slugify(name) || "asset";
  for (let attempt = 1; attempt <= SLUG_TRIES; attempt += 1) {
    const candidate = attempt === 1 ? base : `${base.slice(0, 44)}-${attempt}`;
    const [taken] = await db.select({ id: visualAssets.id }).from(visualAssets).where(eq(visualAssets.slug, candidate)).limit(1);
    if (!taken) return candidate;
  }
  return `${base.slice(0, 36)}-${Date.now().toString(36)}`;
}

/** Stores a new asset. The file is checked again here; the slug is made from the name and never changes. */
export async function createAsset(formData: FormData): Promise<AssetActionResult> {
  const checked = detailsOf(formData);
  if (!checked.ok) {
    await requireAdmin();
    return checked.result;
  }
  const result = await analyseFor(formData);
  if ("refusal" in result) return { ok: false, error: result.refusal };
  const { analysis } = result;
  if (!analysis.ok) return { ok: false, error: "This file cannot be used. See the notes below.", issues: analysis.issues };

  const content = contentOf(analysis);
  const { details } = checked;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const slug = await freeSlug(details.name);
    try {
      const [row] = await db
        .insert(visualAssets)
        .values({ slug, name: details.name, category: details.category, tags: details.tags, license: details.license, sourceNote: details.sourceNote, status: details.status, ...content })
        .returning({ id: visualAssets.id, slug: visualAssets.slug });
      if (!row) return { ok: false, error: "The asset could not be saved. Please try again." };
      revalidateAssets();
      return { ok: true, id: row.id, slug: row.slug, message: "Asset saved." };
    } catch (error) {
      // Two admins saving the same name at once: take the next free slug.
      if (isUniqueViolation(error)) continue;
      console.error("[createAsset] insert failed:", error);
      return { ok: false, error: "The asset could not be saved. Please try again." };
    }
  }
  return { ok: false, error: "A free name could not be found for this asset. Change the name and try again." };
}

/** Changes the name, category, tags, licence, source note and status. The slug and the picture stay as they are. */
export async function updateAssetDetails(id: string, formData: FormData): Promise<AssetActionResult> {
  await requireAdmin();
  const checked = detailsOf(formData);
  if (!checked.ok) return checked.result;
  const { details } = checked;
  try {
    const [row] = await db
      .update(visualAssets)
      .set({ name: details.name, category: details.category, tags: details.tags, license: details.license, sourceNote: details.sourceNote, status: details.status, updatedAt: new Date() })
      .where(eq(visualAssets.id, id))
      .returning({ id: visualAssets.id, slug: visualAssets.slug });
    if (!row) return { ok: false, error: "That asset no longer exists." };
    revalidateAssets();
    return { ok: true, id: row.id, slug: row.slug, message: "Details saved." };
  } catch (error) {
    console.error("[updateAssetDetails] failed:", error);
    return { ok: false, error: "The details could not be saved. Please try again." };
  }
}

// ---- content and versions ----------------------------------------------------

type ContentRow = Pick<VisualAsset, "markup" | "data" | "width" | "height" | "byteLength" | "themeable" | "colors">;

const CONTENT_COLUMNS = {
  markup: visualAssets.markup,
  data: visualAssets.data,
  width: visualAssets.width,
  height: visualAssets.height,
  byteLength: visualAssets.byteLength,
  themeable: visualAssets.themeable,
  colors: visualAssets.colors,
} as const;

/** The same columns as above, read from a stored version instead of the live row. */
const VERSION_CONTENT_COLUMNS = {
  markup: assetVersions.markup,
  data: assetVersions.data,
  width: assetVersions.width,
  height: assetVersions.height,
  byteLength: assetVersions.byteLength,
  themeable: assetVersions.themeable,
  colors: assetVersions.colors,
} as const;

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Keeps the current content as a numbered version, then drops the versions beyond the limit. */
async function snapshot(tx: Transaction, assetId: string, current: ContentRow, note: string): Promise<void> {
  const [latest] = await tx
    .select({ version: assetVersions.version })
    .from(assetVersions)
    .where(eq(assetVersions.assetId, assetId))
    .orderBy(desc(assetVersions.version))
    .limit(1);
  const next = (latest?.version ?? 0) + 1;
  await tx.insert(assetVersions).values({ assetId, version: next, note: note.slice(0, ASSET_LIMITS.noteMax), ...current });
  await tx.delete(assetVersions).where(and(eq(assetVersions.assetId, assetId), lte(assetVersions.version, next - MAX_VERSIONS)));
}

/** Puts a new picture in place of the current one, of the same kind. The old one stays as a version. */
export async function replaceAssetContent(id: string, formData: FormData): Promise<AssetActionResult> {
  await requireAdmin();
  const result = await analyseFor(formData);
  if ("refusal" in result) return { ok: false, error: result.refusal };
  const { analysis } = result;
  if (!analysis.ok) return { ok: false, error: "This file cannot be used. See the notes below.", issues: analysis.issues };
  const content = contentOf(analysis);
  const note = text(formData, "note").trim();

  try {
    const saved = await db.transaction(async (tx): Promise<{ error: string } | { slug: string }> => {
      const [current] = await tx.select({ kind: visualAssets.kind, slug: visualAssets.slug, ...CONTENT_COLUMNS }).from(visualAssets).where(eq(visualAssets.id, id)).limit(1);
      if (!current) return { error: "That asset no longer exists." };
      if (current.kind !== content.kind) return { error: `This asset is an ${current.kind}. Upload an ${current.kind}, or add a new asset for the ${content.kind}.` };
      await snapshot(tx, id, current, note || "Replaced");
      await tx
        .update(visualAssets)
        .set({ markup: content.markup, data: content.data, width: content.width, height: content.height, byteLength: content.byteLength, themeable: content.themeable, colors: content.colors, updatedAt: new Date() })
        .where(eq(visualAssets.id, id));
      return { slug: current.slug };
    });
    if ("error" in saved) return { ok: false, error: saved.error };
    revalidateAssets();
    return { ok: true, id, slug: saved.slug, message: "Picture replaced. The previous one is kept under Versions." };
  } catch (error) {
    console.error("[replaceAssetContent] failed:", error);
    return { ok: false, error: "The picture could not be replaced. Please try again." };
  }
}

/** Brings back an earlier version. What is live now is kept as a new version first, so a restore can be undone. */
export async function restoreAssetVersion(id: string, versionId: string): Promise<AssetActionResult> {
  await requireAdmin();
  try {
    const restored = await db.transaction(async (tx): Promise<{ error: string } | { slug: string; number: number }> => {
      const [current] = await tx.select({ slug: visualAssets.slug, ...CONTENT_COLUMNS }).from(visualAssets).where(eq(visualAssets.id, id)).limit(1);
      if (!current) return { error: "That asset no longer exists." };
      const [version] = await tx
        .select({ version: assetVersions.version, ...VERSION_CONTENT_COLUMNS })
        .from(assetVersions)
        .where(and(eq(assetVersions.id, versionId), eq(assetVersions.assetId, id)))
        .limit(1);
      if (!version) return { error: "That version no longer exists." };
      await snapshot(tx, id, current, `Before restoring version ${version.version}`);
      await tx
        .update(visualAssets)
        .set({ markup: version.markup, data: version.data, width: version.width, height: version.height, byteLength: version.byteLength, themeable: version.themeable, colors: version.colors, updatedAt: new Date() })
        .where(eq(visualAssets.id, id));
      return { slug: current.slug, number: version.version };
    });
    if ("error" in restored) return { ok: false, error: restored.error };
    revalidateAssets();
    return { ok: true, id, slug: restored.slug, message: `Version ${restored.number} is live again.` };
  } catch (error) {
    console.error("[restoreAssetVersion] failed:", error);
    return { ok: false, error: "The version could not be restored. Please try again." };
  }
}

/** Deletes an asset and takes it off every skill and category that used it, so nothing points at a missing file. */
export async function deleteAsset(id: string): Promise<AssetActionResult> {
  await requireSuperAdmin();
  try {
    const removed = await db.transaction(async (tx) => {
      const [asset] = await tx.select({ slug: visualAssets.slug }).from(visualAssets).where(eq(visualAssets.id, id)).limit(1);
      if (!asset) return null;
      const reference = `asset:${asset.slug}`;
      await tx.update(skills).set({ icon: null }).where(eq(skills.icon, reference));
      await tx.update(skillCategories).set({ icon: null }).where(eq(skillCategories.icon, reference));
      await tx.delete(visualAssets).where(eq(visualAssets.id, id));
      return asset.slug;
    });
    if (!removed) return { ok: false, error: "That asset no longer exists." };
    revalidateAssets();
    return { ok: true, id, slug: removed, message: "Asset deleted." };
  } catch (error) {
    console.error("[deleteAsset] failed:", error);
    return { ok: false, error: "The asset could not be deleted. Please try again." };
  }
}

/** For tests and the editor: how many versions an asset keeps. */
export async function countAssetVersions(id: string): Promise<number> {
  await requireAdmin();
  const [row] = await db.select({ value: sql<number>`count(*)`.mapWith(Number) }).from(assetVersions).where(eq(assetVersions.assetId, id));
  return row?.value ?? 0;
}
