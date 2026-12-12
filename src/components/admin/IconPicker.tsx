"use client";

import * as React from "react";
import Link from "next/link";
import { BrandMark } from "@/components/icons/BrandMark";
import { Icon } from "@/components/icons/Icon";
import { useAssetChoices } from "@/components/admin/AssetChoicesProvider";
import { BRANDS, GLYPH_NAMES, glyphLabel, type BrandName } from "@/components/icons/registry";
import { parseIconRef } from "@/lib/assets/icon-ref";
import { automaticIcon, type SlotKind } from "@/lib/assets/slot-icon";
import type { AssetChoice } from "@/lib/queries/assets";
import { cn } from "@/lib/utils";

/**
 * Chooses the icon of a skill or a skill category. The choice travels in the
 * form as one hidden field, `icon`:
 *
 *   empty          automatic: the site picks from the name
 *   glyph:<name>   a built-in line icon
 *   brand:<name>   a technology logo
 *   asset:<slug>   a file from the Asset Manager
 *
 * Every option is a real button with a name, the current choice is marked with
 * text as well as colour, and the whole picker works with the keyboard.
 */

type Source = "automatic" | "glyph" | "brand" | "asset";

const SOURCES: ReadonlyArray<{ value: Source; label: string }> = [
  { value: "automatic", label: "Automatic" },
  { value: "glyph", label: "Built-in icons" },
  { value: "brand", label: "Logos" },
  { value: "asset", label: "My files" },
];

const BRAND_NAMES = Object.keys(BRANDS) as BrandName[];

interface IconPickerProps {
  /** The stored reference, or null for automatic. */
  value: string | null;
  slot: SlotKind;
  /** The name the automatic choice is made from, when it is known. */
  itemName?: string;
  /** Unique on the page. */
  idPrefix: string;
  error?: string;
}

function sourceOf(reference: string): Source {
  const parsed = parseIconRef(reference);
  return parsed ? parsed.kind : "automatic";
}

function AssetThumb({ slug, version }: { slug: string; version?: number }) {
  return (
    <span
      data-scope="preview"
      data-theme="default"
      data-components="glass"
      data-accent="blue"
      data-mode="light"
      className="theme-scope flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- served by /api/assets, a small admin-only preview */}
      <img src={`/api/assets/${slug}${version ? `?v=${version}` : ""}`} alt="" width={24} height={24} loading="lazy" className="h-6 w-6 object-contain" />
    </span>
  );
}

function Current({ reference, assets, slot, itemName }: { reference: string; assets: readonly AssetChoice[]; slot: IconPickerProps["slot"]; itemName?: string }) {
  const parsed = parseIconRef(reference);
  if (parsed?.kind === "glyph") {
    return (
      <>
        <Icon name={parsed.name} size="nav" />
        <span>Built-in icon: {glyphLabel(parsed.name)}</span>
      </>
    );
  }
  if (parsed?.kind === "brand") {
    return (
      <>
        <BrandMark name={parsed.name} size="nav" />
        <span>Logo: {BRANDS[parsed.name].title}</span>
      </>
    );
  }
  if (parsed?.kind === "asset") {
    const found = assets.find((asset) => asset.slug === parsed.slug);
    return (
      <>
        <AssetThumb slug={parsed.slug} />
        <span>File: {found ? found.name : "no longer available"}</span>
      </>
    );
  }
  const automatic = itemName ? automaticIcon(slot, itemName) : null;
  if (automatic?.kind === "brand") {
    return (
      <>
        <BrandMark name={automatic.name} size="nav" />
        <span>Automatic: {BRANDS[automatic.name].title} logo</span>
      </>
    );
  }
  if (automatic?.kind === "glyph") {
    return (
      <>
        <Icon name={automatic.name} size="nav" />
        <span>Automatic: {glyphLabel(automatic.name)}</span>
      </>
    );
  }
  return <span>Automatic</span>;
}

const OPTION =
  "flex min-w-0 flex-col items-center gap-1 rounded-[var(--radius-md)] border p-2 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-link)]";

function optionClass(selected: boolean): string {
  return cn(OPTION, selected ? "border-primary bg-primary/10 text-link" : "border-[var(--color-border)] hover:border-[var(--color-border-strong)]");
}

export function IconPicker({ value, slot, itemName, idPrefix, error }: IconPickerProps) {
  const assets = useAssetChoices();
  const initial = value ?? "";
  const [selected, setSelected] = React.useState(initial);
  const [source, setSource] = React.useState<Source>(sourceOf(initial));
  const [query, setQuery] = React.useState("");
  const hidden = React.useRef<HTMLInputElement>(null);

  // A form that resets itself (the "add skill" row after adding) puts the picker back to how it began.
  React.useEffect(() => {
    const form = hidden.current?.form;
    if (!form) return;
    const onReset = () => {
      setSelected(initial);
      setSource(sourceOf(initial));
      setQuery("");
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [initial]);

  const needle = query.trim().toLowerCase();
  const glyphs = React.useMemo(() => GLYPH_NAMES.filter((name) => needle === "" || name.includes(needle) || glyphLabel(name).toLowerCase().includes(needle)), [needle]);
  const brands = React.useMemo(() => BRAND_NAMES.filter((name) => needle === "" || name.includes(needle) || BRANDS[name].title.toLowerCase().includes(needle)), [needle]);
  const files = React.useMemo(() => assets.filter((asset) => needle === "" || asset.name.toLowerCase().includes(needle) || asset.slug.includes(needle)), [assets, needle]);

  const errorId = `${idPrefix}-error`;
  const searchable = source !== "automatic";

  return (
    <div>
      <input ref={hidden} type="hidden" name="icon" value={selected} />
      <details className="group rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)]">
        <summary
          aria-describedby={error ? errorId : undefined}
          className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-[var(--radius-md)] px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-link)]"
        >
          <span className="flex min-w-0 items-center gap-2.5 text-[var(--color-text)]">
            <span className="text-[var(--color-text-subtle)]">Icon</span>
            <span className="flex min-w-0 items-center gap-2 font-medium [overflow-wrap:anywhere] text-link">
              <Current reference={selected} assets={assets} slot={slot} itemName={itemName} />
            </span>
          </span>
          <span className="shrink-0 text-xs font-medium text-link group-open:hidden">Change</span>
          <span className="hidden shrink-0 text-xs font-medium text-link group-open:inline">Close</span>
        </summary>

        <div className="space-y-3 border-t border-[var(--color-border)] p-3">
          <div role="group" aria-label="Kind of icon" className="flex flex-wrap gap-2">
            {SOURCES.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={source === option.value}
                onClick={() => {
                  setSource(option.value);
                  setQuery("");
                  if (option.value === "automatic") setSelected("");
                }}
                className={cn(
                  "rounded-[var(--radius-full)] border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-link)]",
                  source === option.value ? "border-primary bg-primary/10 text-link" : "border-[var(--color-border)] hover:border-[var(--color-border-strong)]",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>

          {source === "automatic" && (
            <p className="text-xs text-[var(--color-text-muted)]">
              {slot === "skill"
                ? "The site shows the logo of the technology when the name matches one (React, PostgreSQL, Docker and so on), a built-in icon when the words match one (API, PLC, brand and so on), and no icon otherwise."
                : "The site picks a built-in icon from the words in the title (Embedded, Cloud, Design and so on), and no icon otherwise."}
            </p>
          )}

          {searchable && (
            <div>
              <label htmlFor={`${idPrefix}-search`} className="sr-only">
                Search icons
              </label>
              <input
                id={`${idPrefix}-search`}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                maxLength={40}
                placeholder="Search"
                autoComplete="off"
                className="min-h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-[var(--color-text)] focus:border-primary"
              />
            </div>
          )}

          {source === "glyph" && (
            <ul className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4 lg:grid-cols-6" aria-label="Built-in icons">
              {glyphs.map((name) => {
                const reference = `glyph:${name}`;
                return (
                  <li key={name}>
                    <button type="button" aria-pressed={selected === reference} onClick={() => setSelected(reference)} className={cn(optionClass(selected === reference), "w-full")}>
                      <Icon name={name} size="nav" />
                      <span className="w-full truncate text-[10px]">{glyphLabel(name)}</span>
                    </button>
                  </li>
                );
              })}
              {glyphs.length === 0 && <li className="col-span-full text-xs text-[var(--color-text-muted)]">Nothing matches &quot;{query}&quot;.</li>}
            </ul>
          )}

          {source === "brand" && (
            <ul className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4 lg:grid-cols-6" aria-label="Technology logos">
              {brands.map((name) => {
                const reference = `brand:${name}`;
                return (
                  <li key={name}>
                    <button type="button" aria-pressed={selected === reference} onClick={() => setSelected(reference)} className={cn(optionClass(selected === reference), "w-full")}>
                      <BrandMark name={name} size="nav" />
                      <span className="w-full truncate text-[10px]">{BRANDS[name].title}</span>
                    </button>
                  </li>
                );
              })}
              {brands.length === 0 && <li className="col-span-full text-xs text-[var(--color-text-muted)]">Nothing matches &quot;{query}&quot;.</li>}
            </ul>
          )}

          {source === "asset" && (
            <div className="space-y-2">
              {assets.length === 0 ? (
                <p className="text-xs text-[var(--color-text-muted)]">
                  No files yet.{" "}
                  <Link href="/admin/assets/new" className="font-medium text-link hover:underline">
                    Add an SVG or PNG
                  </Link>{" "}
                  first, then come back and choose it here.
                </p>
              ) : (
                <>
                  <ul className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4 lg:grid-cols-6" aria-label="Your files">
                    {files.map((asset) => {
                      const reference = `asset:${asset.slug}`;
                      return (
                        <li key={asset.slug}>
                          <button type="button" aria-pressed={selected === reference} onClick={() => setSelected(reference)} className={cn(optionClass(selected === reference), "w-full")}>
                            <AssetThumb slug={asset.slug} />
                            <span className="w-full truncate text-[10px]">{asset.name}</span>
                            {asset.status === "DRAFT" && <span className="text-[10px] text-[var(--color-text-subtle)]">Draft</span>}
                          </button>
                        </li>
                      );
                    })}
                    {files.length === 0 && <li className="col-span-full text-xs text-[var(--color-text-muted)]">Nothing matches &quot;{query}&quot;.</li>}
                  </ul>
                  <p className="text-xs text-[var(--color-text-subtle)]">A draft file shows the automatic icon on the public site until it is published.</p>
                </>
              )}
            </div>
          )}
        </div>
      </details>
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
