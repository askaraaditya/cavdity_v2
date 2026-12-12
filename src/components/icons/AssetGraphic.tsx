import { useId } from "react";
import { renderSvgTree } from "@/lib/assets/svg-react";
import { sanitizeSvg } from "@/lib/assets/svg-sanitize";
import type { SvgElementNode } from "@/lib/assets/svg-tree";
import type { PublicAsset } from "@/lib/queries/assets";
import { ICON_SIZES, type IconSizeName } from "@/components/icons/Icon";
import { cn } from "@/lib/utils";

/**
 * Draws a file from the Asset Manager on the public site.
 *
 * An SVG is drawn inline, as React elements, so it can follow the text colour
 * of the template. The stored markup is run through the sanitiser again here:
 * the database is trusted less than the code, so a row that was edited by hand
 * still cannot put anything but allowlisted drawing elements on the page. A PNG
 * is an ordinary image served by /api/assets/<slug>, which sends it with a
 * fixed content type and a locked-down policy. The version in the address
 * changes whenever the file changes, so a replaced icon is never stale.
 *
 * Server-safe: no state, no effects.
 */

export interface AssetGraphicProps {
  asset: PublicAsset;
  size?: IconSizeName | number;
  /** Spoken name. Leave out when the name is written next to the picture. */
  label?: string;
  className?: string;
}

/** Cleaned trees by asset version, so a busy page does not parse the same file on every request. */
const TREE_CACHE_LIMIT = 200;
const treeCache = new Map<string, SvgElementNode | null>();

function treeFor(asset: PublicAsset): SvgElementNode | null {
  if (asset.markup === null) return null;
  const key = `${asset.id}:${asset.updatedAt.getTime()}`;
  const cached = treeCache.get(key);
  if (cached !== undefined) return cached;
  const result = sanitizeSvg(asset.markup);
  const tree = result.ok ? result.tree : null;
  if (treeCache.size >= TREE_CACHE_LIMIT) {
    const oldest = treeCache.keys().next();
    if (!oldest.done) treeCache.delete(oldest.value);
  }
  treeCache.set(key, tree);
  return tree;
}

export function AssetGraphic({ asset, size = "md", label, className }: AssetGraphicProps) {
  const instance = useId();
  const pixels = typeof size === "number" ? size : ICON_SIZES[size];
  const classes = cn("asset-graphic shrink-0", className);

  if (asset.kind === "PNG") {
    return (
      // A plain <img>: next/image would need the per-version query string allowed in its config, and a small icon gains nothing from resizing.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/api/assets/${asset.slug}?v=${asset.updatedAt.getTime()}`}
        width={pixels}
        height={pixels}
        alt={label ?? ""}
        loading="lazy"
        decoding="async"
        data-asset={asset.slug}
        className={cn(classes, "object-contain")}
      />
    );
  }

  const tree = treeFor(asset);
  if (!tree) return null;
  // The identifier React gives this one place on the page, reduced to characters that are safe inside url(#...).
  const idPrefix = `ag-${instance.replace(/[^A-Za-z0-9_-]/g, "")}`;
  return renderSvgTree(tree, { idPrefix, size: pixels, label, className: classes, data: { asset: asset.slug } });
}
