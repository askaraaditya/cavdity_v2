import { and, asc, count, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db/client";
import { assetVersions, sectionItems, skillCategories, skills, visualAssets, type AssetVersion, type VisualAsset } from "@/db/schema";
import { isAssetCategory, type AssetCategory } from "@/lib/assets/meta";
import { SLUG_PATTERN } from "@/lib/assets/icon-ref";

/**
 * Reads for the Asset Manager. The list and the editor never select the PNG
 * bytes: the admin shows a PNG through /api/assets/<slug>, so a page of assets
 * stays light however large the pictures are.
 */

export const ASSET_PAGE_SIZE = 24;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** An asset without its PNG bytes. */
export type AssetListItem = Omit<VisualAsset, "data">;

export interface AssetFilter {
  q?: string;
  category?: string;
  status?: string;
  kind?: string;
  page?: number;
}

export interface AssetPage {
  items: AssetListItem[];
  total: number;
  page: number;
  pageCount: number;
}

/** The columns every read returns: everything except the bytes. */
const LIST_COLUMNS = {
  id: visualAssets.id,
  slug: visualAssets.slug,
  name: visualAssets.name,
  kind: visualAssets.kind,
  status: visualAssets.status,
  category: visualAssets.category,
  tags: visualAssets.tags,
  license: visualAssets.license,
  sourceNote: visualAssets.sourceNote,
  markup: visualAssets.markup,
  width: visualAssets.width,
  height: visualAssets.height,
  byteLength: visualAssets.byteLength,
  themeable: visualAssets.themeable,
  colors: visualAssets.colors,
  createdAt: visualAssets.createdAt,
  updatedAt: visualAssets.updatedAt,
} as const;

/** Search text with the LIKE wildcards made literal, so "50%" finds "50%" and not everything. */
function likePattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, (character) => `\\${character}`)}%`;
}

export async function listAssets(filter: AssetFilter = {}): Promise<AssetPage> {
  const conditions: SQL[] = [];
  const q = filter.q?.trim().slice(0, 80) ?? "";
  if (q !== "") {
    const pattern = likePattern(q);
    const byText = or(ilike(visualAssets.name, pattern), ilike(visualAssets.slug, pattern), sql`exists (select 1 from unnest(${visualAssets.tags}) as tag where tag ilike ${pattern})`);
    if (byText) conditions.push(byText);
  }
  if (filter.category && isAssetCategory(filter.category)) conditions.push(eq(visualAssets.category, filter.category));
  if (filter.status === "DRAFT" || filter.status === "PUBLISHED") conditions.push(eq(visualAssets.status, filter.status));
  if (filter.kind === "SVG" || filter.kind === "PNG") conditions.push(eq(visualAssets.kind, filter.kind));
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [totalRow] = await db.select({ value: count() }).from(visualAssets).where(where);
  const total = totalRow?.value ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / ASSET_PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.trunc(filter.page ?? 1) || 1), pageCount);

  const items = await db
    .select(LIST_COLUMNS)
    .from(visualAssets)
    .where(where)
    .orderBy(desc(visualAssets.updatedAt), asc(visualAssets.slug))
    .limit(ASSET_PAGE_SIZE)
    .offset((page - 1) * ASSET_PAGE_SIZE);

  return { items, total, page, pageCount };
}

/** One asset for the editor, or null for an unknown or malformed id. */
export async function getAsset(id: string): Promise<AssetListItem | null> {
  if (!UUID_PATTERN.test(id)) return null;
  const [row] = await db.select(LIST_COLUMNS).from(visualAssets).where(eq(visualAssets.id, id)).limit(1);
  return row ?? null;
}

export type AssetVersionItem = Omit<AssetVersion, "data">;

export async function getAssetVersions(assetId: string): Promise<AssetVersionItem[]> {
  if (!UUID_PATTERN.test(assetId)) return [];
  return db
    .select({
      id: assetVersions.id,
      assetId: assetVersions.assetId,
      version: assetVersions.version,
      markup: assetVersions.markup,
      width: assetVersions.width,
      height: assetVersions.height,
      byteLength: assetVersions.byteLength,
      themeable: assetVersions.themeable,
      colors: assetVersions.colors,
      note: assetVersions.note,
      createdAt: assetVersions.createdAt,
    })
    .from(assetVersions)
    .where(eq(assetVersions.assetId, assetId))
    .orderBy(desc(assetVersions.version));
}

export interface AssetUsage {
  skills: Array<{ id: string; name: string }>;
  categories: Array<{ id: string; title: string }>;
  /** Services, plans, process steps and FAQ entries that wear the file as their icon. */
  sections: Array<{ id: string; title: string; kind: "SERVICE" | "PRICING" | "PROCESS" | "FAQ" }>;
}

/** Where an asset is used as an icon, so the editor can say what deleting it would affect. */
export async function getAssetUsage(slug: string): Promise<AssetUsage> {
  if (!SLUG_PATTERN.test(slug)) return { skills: [], categories: [], sections: [] };
  const reference = `asset:${slug}`;
  const [usedBySkills, usedByCategories, usedBySections] = await Promise.all([
    db.select({ id: skills.id, name: skills.name }).from(skills).where(eq(skills.icon, reference)).orderBy(asc(skills.name)),
    db.select({ id: skillCategories.id, title: skillCategories.title }).from(skillCategories).where(eq(skillCategories.icon, reference)).orderBy(asc(skillCategories.title)),
    db.select({ id: sectionItems.id, title: sectionItems.title, kind: sectionItems.kind }).from(sectionItems).where(eq(sectionItems.icon, reference)).orderBy(asc(sectionItems.title)),
  ]);
  return { skills: usedBySkills, categories: usedByCategories, sections: usedBySections };
}

/** Every slug, for the icon picker. Names and kinds only, never the content. */
export interface AssetChoice {
  slug: string;
  name: string;
  kind: "SVG" | "PNG";
  status: "DRAFT" | "PUBLISHED";
  category: AssetCategory;
}

export async function listAssetChoices(): Promise<AssetChoice[]> {
  const rows = await db
    .select({ slug: visualAssets.slug, name: visualAssets.name, kind: visualAssets.kind, status: visualAssets.status, category: visualAssets.category })
    .from(visualAssets)
    .orderBy(asc(visualAssets.name));
  return rows.map((row) => ({ ...row, category: isAssetCategory(row.category) ? row.category : "other" }));
}

/** What the public site needs to draw a published asset. */
export interface PublicAsset {
  id: string;
  slug: string;
  name: string;
  kind: "SVG" | "PNG";
  markup: string | null;
  width: number;
  height: number;
  themeable: boolean;
  updatedAt: Date;
}

/** The published assets among the given slugs, by slug. A draft or an unknown slug is simply absent. */
export async function getPublishedAssetsBySlug(slugs: readonly string[]): Promise<Map<string, PublicAsset>> {
  const wanted = [...new Set(slugs.filter((slug) => SLUG_PATTERN.test(slug)))];
  if (wanted.length === 0) return new Map();
  const rows = await db
    .select({
      id: visualAssets.id,
      slug: visualAssets.slug,
      name: visualAssets.name,
      kind: visualAssets.kind,
      markup: visualAssets.markup,
      width: visualAssets.width,
      height: visualAssets.height,
      themeable: visualAssets.themeable,
      updatedAt: visualAssets.updatedAt,
    })
    .from(visualAssets)
    .where(and(inArray(visualAssets.slug, wanted), eq(visualAssets.status, "PUBLISHED")));
  return new Map(rows.map((row) => [row.slug, row]));
}

/** The one asset the serving route sends, with its bytes. */
export type ServedAsset = Pick<VisualAsset, "slug" | "kind" | "status" | "markup" | "data" | "updatedAt">;

export async function getAssetForServing(slug: string): Promise<ServedAsset | null> {
  if (!SLUG_PATTERN.test(slug) || slug.length > 48) return null;
  const [row] = await db
    .select({
      slug: visualAssets.slug,
      kind: visualAssets.kind,
      status: visualAssets.status,
      markup: visualAssets.markup,
      data: visualAssets.data,
      updatedAt: visualAssets.updatedAt,
    })
    .from(visualAssets)
    .where(eq(visualAssets.slug, slug))
    .limit(1);
  return row ?? null;
}

/** Counts for the overview card and the page header. */
export async function getAssetCounts(): Promise<{ total: number; published: number }> {
  const [row] = await db
    .select({ total: count(), published: sql<number>`count(*) filter (where ${visualAssets.status} = 'PUBLISHED')`.mapWith(Number) })
    .from(visualAssets);
  return { total: row?.total ?? 0, published: row?.published ?? 0 };
}
