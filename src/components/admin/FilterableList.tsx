"use client";

import * as React from "react";
import { SearchX, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/admin/EmptyState";
import type { PublishStatus } from "@/components/admin/StatusBadge";

export interface FilterableItem {
  id: string;
  /** Everything a search should match (title, slug, tags...), joined into one string. */
  searchText: string;
  /** Used for A to Z ordering. */
  sortKey: string;
  status: PublishStatus;
  /** The row, rendered on the server and slotted in here. */
  node: React.ReactNode;
}

interface FilterableListProps {
  items: readonly FilterableItem[];
  /** Singular and plural noun for the result count, e.g. "project". */
  noun: string;
  searchLabel: string;
  searchPlaceholder: string;
  /** "list" stacks full-width rows; "grid" lays cards out in columns. */
  layout?: "list" | "grid";
}

type StatusFilter = "ALL" | PublishStatus;
type SortMode = "recent" | "alpha";

const STATUS_FILTERS: readonly { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PUBLISHED", label: "Published" },
  { value: "DRAFT", label: "Draft" },
];

/**
 * Search, status filter and sort for an admin list. The page loads every row
 * once; narrowing happens instantly in the browser, so there is no round
 * trip per keystroke. Rows arrive pre-ordered by last update ("recent").
 */
export function FilterableList({ items, noun, searchLabel, searchPlaceholder, layout = "list" }: FilterableListProps) {
  const [query, setQuery] = React.useState("");
  const [status, setStatus] = React.useState<StatusFilter>("ALL");
  const [sort, setSort] = React.useState<SortMode>("recent");
  const deferredQuery = React.useDeferredValue(query);
  const searchId = React.useId();

  const counts = React.useMemo(
    () => ({
      ALL: items.length,
      PUBLISHED: items.filter((item) => item.status === "PUBLISHED").length,
      DRAFT: items.filter((item) => item.status === "DRAFT").length,
    }),
    [items],
  );

  const visible = React.useMemo(() => {
    const needle = deferredQuery.trim().toLowerCase();
    const filtered = items.filter(
      (item) => (status === "ALL" || item.status === status) && (!needle || item.searchText.toLowerCase().includes(needle)),
    );
    return sort === "alpha" ? [...filtered].sort((a, b) => a.sortKey.localeCompare(b.sortKey)) : filtered;
  }, [items, deferredQuery, status, sort]);

  const filtering = query.trim() !== "" || status !== "ALL";

  return (
    <div>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <label htmlFor={searchId} className="sr-only">
            {searchLabel}
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--color-text-subtle)]" aria-hidden="true" />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={searchPlaceholder}
            autoComplete="off"
            className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] py-2.5 pr-10 pl-10 text-sm text-[var(--color-text)] focus:border-primary"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-subtle)] hover:bg-[var(--color-border)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div role="group" aria-label="Filter by status" className="flex rounded-[var(--radius-md)] border border-[var(--color-border)] p-0.5">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              aria-pressed={status === filter.value}
              onClick={() => setStatus(filter.value)}
              className={cn(
                "min-h-10 flex-1 rounded-[var(--radius-sm)] px-3 text-sm font-medium transition-colors",
                status === filter.value
                  ? "bg-primary text-on-primary"
                  : "text-[var(--color-text-muted)] hover:bg-[var(--color-border)] hover:text-[var(--color-text)]",
              )}
            >
              {filter.label} <span className="opacity-80">({counts[filter.value]})</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor={`${searchId}-sort`} className="text-sm text-[var(--color-text-muted)]">
            Sort
          </label>
          <select
            id={`${searchId}-sort`}
            value={sort}
            onChange={(event) => setSort(event.target.value as SortMode)}
            className="min-h-11 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 text-sm text-[var(--color-text)]"
          >
            <option value="recent">Recently updated</option>
            <option value="alpha">A to Z</option>
          </select>
        </div>
      </div>

      <p aria-live="polite" className="mt-3 text-xs text-[var(--color-text-subtle)]">
        {filtering
          ? `Showing ${visible.length} of ${items.length} ${noun}${items.length === 1 ? "" : "s"}.`
          : `${items.length} ${noun}${items.length === 1 ? "" : "s"} total.`}
      </p>

      {visible.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={SearchX}
            title={`No ${noun}s match`}
            description="Try a different word, or clear the filters."
            action={
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setStatus("ALL");
                }}
                className="text-sm font-medium text-link hover:underline"
              >
                Clear filters
              </button>
            }
          />
        </div>
      ) : (
        <ul className={cn("mt-4", layout === "grid" ? "grid gap-5 sm:grid-cols-2 lg:grid-cols-3" : "space-y-3")}>
          {visible.map((item) => (
            <li key={item.id} className={cn(layout === "grid" && "[&>*]:h-full")}>
              {item.node}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
