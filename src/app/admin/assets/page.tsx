export const dynamic = "force-dynamic";

import Link from "next/link";
import { ImageIcon, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { GlassCard } from "@/components/ui/GlassCard";
import { AssetGraphic } from "@/components/icons/AssetGraphic";
import { EmptyState } from "@/components/admin/EmptyState";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { ASSET_CATEGORIES, ASSET_CATEGORY_LABELS, isAssetCategory } from "@/lib/assets/meta";
import { ASSET_PAGE_SIZE, getAssetCounts, listAssets, type AssetListItem } from "@/lib/queries/assets";
import { cn } from "@/lib/utils";

interface AssetsSearchParams {
  q?: string;
  category?: string;
  status?: string;
  kind?: string;
  page?: string;
}

const FIELD =
  "min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-sm text-[var(--color-text)] focus:border-primary";

/** Keeps the filters in the address when moving between pages. */
function pageHref(params: AssetsSearchParams, page: number): string {
  const search = new URLSearchParams();
  for (const key of ["q", "category", "status", "kind"] as const) {
    const value = params[key];
    if (value) search.set(key, value);
  }
  if (page > 1) search.set("page", String(page));
  const query = search.toString();
  return query ? `/admin/assets?${query}` : "/admin/assets";
}

function Thumbnail({ asset }: { asset: AssetListItem }) {
  return (
    <div
      data-scope="preview"
      data-theme="default"
      data-components="glass"
      data-accent="blue"
      data-mode="light"
      className="theme-scope flex h-28 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-text)]"
    >
      <AssetGraphic asset={asset} size={56} />
    </div>
  );
}

export default async function AdminAssetsPage({ searchParams }: { searchParams: Promise<AssetsSearchParams> }) {
  const params = await searchParams;
  const [{ items, total, page, pageCount }, counts] = await Promise.all([
    listAssets({ q: params.q, category: params.category, status: params.status, kind: params.kind, page: Number(params.page) || 1 }),
    getAssetCounts(),
  ]);
  const filtered = Boolean(params.q || params.category || params.status || params.kind);

  const newButton = (
    <Button href="/admin/assets/new" size="sm" className="w-fit">
      <Plus className="h-4 w-4" aria-hidden="true" />
      Add asset
    </Button>
  );
  const headerActions = (
    <div className="flex flex-wrap items-center gap-2">
      <Button href="/admin/assets/library" size="sm" variant="secondary" className="w-fit">
        Built-in library
      </Button>
      {newButton}
    </div>
  );

  return (
    <Container size="form">
      <PageHeader
        title="Assets"
        description={`${counts.total} file${counts.total === 1 ? "" : "s"}, ${counts.published} published. Icons and pictures you can use on skills and categories.`}
        breadcrumbs={[{ label: "Assets" }]}
        actions={headerActions}
      />

      <form method="get" action="/admin/assets" role="search" aria-label="Filter assets" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]">
        <div className="relative">
          <label htmlFor="asset-q" className="sr-only">
            Search by name, address or tag
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-subtle)]" aria-hidden="true" />
          <input id="asset-q" name="q" type="search" defaultValue={params.q ?? ""} placeholder="Search name or tag" maxLength={80} className={cn(FIELD, "pl-9")} />
        </div>
        <div>
          <label htmlFor="asset-category" className="sr-only">
            Category
          </label>
          <select id="asset-category" name="category" defaultValue={params.category && isAssetCategory(params.category) ? params.category : ""} className={FIELD}>
            <option value="">All categories</option>
            {ASSET_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {ASSET_CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="asset-kind" className="sr-only">
            Type
          </label>
          <select id="asset-kind" name="kind" defaultValue={params.kind === "SVG" || params.kind === "PNG" ? params.kind : ""} className={FIELD}>
            <option value="">SVG and PNG</option>
            <option value="SVG">SVG</option>
            <option value="PNG">PNG</option>
          </select>
        </div>
        <div>
          <label htmlFor="asset-status" className="sr-only">
            Status
          </label>
          <select id="asset-status" name="status" defaultValue={params.status === "DRAFT" || params.status === "PUBLISHED" ? params.status : ""} className={FIELD}>
            <option value="">Draft and published</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
          </select>
        </div>
        <Button type="submit" variant="secondary" className="w-full sm:w-fit">
          Apply
        </Button>
      </form>

      {items.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title={filtered ? "No assets match these filters" : "No assets yet"}
          description={
            filtered
              ? "Try a different word or clear a filter."
              : "Upload an SVG or PNG, paste code, or import a file from an icon library. Then choose it as the icon of a skill."
          }
          action={filtered ? <Button href="/admin/assets" variant="secondary" size="sm">Clear filters</Button> : newButton}
        />
      ) : (
        <>
          <p className="mb-3 text-sm text-[var(--color-text-muted)]" aria-live="polite">
            {total} result{total === 1 ? "" : "s"}
            {pageCount > 1 ? `, page ${page} of ${pageCount}` : ""}
          </p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((asset) => (
              <li key={asset.id}>
                <GlassCard className="h-full space-y-3 p-4 sm:p-4">
                  <Thumbnail asset={asset} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/admin/assets/${asset.id}`} className="font-medium text-[var(--color-text)] [overflow-wrap:anywhere] hover:underline">
                        {asset.name}
                      </Link>
                      <StatusBadge status={asset.status} />
                    </div>
                    <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                      {asset.kind} · {isAssetCategory(asset.category) ? ASSET_CATEGORY_LABELS[asset.category] : asset.category} · {asset.width}×{asset.height}
                    </p>
                    {asset.tags.length > 0 && <p className="mt-1 text-xs text-[var(--color-text-subtle)] [overflow-wrap:anywhere]">{asset.tags.join(", ")}</p>}
                  </div>
                </GlassCard>
              </li>
            ))}
          </ul>

          {pageCount > 1 && (
            <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-3 text-sm">
              {page > 1 ? (
                <Link href={pageHref(params, page - 1)} rel="prev" className="font-medium text-link hover:underline">
                  Previous
                </Link>
              ) : (
                <span aria-hidden="true" />
              )}
              <span className="text-[var(--color-text-muted)]">
                {(page - 1) * ASSET_PAGE_SIZE + 1} to {Math.min(page * ASSET_PAGE_SIZE, total)} of {total}
              </span>
              {page < pageCount ? (
                <Link href={pageHref(params, page + 1)} rel="next" className="font-medium text-link hover:underline">
                  Next
                </Link>
              ) : (
                <span aria-hidden="true" />
              )}
            </nav>
          )}
        </>
      )}
    </Container>
  );
}
