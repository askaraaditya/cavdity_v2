"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Search } from "lucide-react";
import { ADMIN_ACTIONS, ADMIN_NAV, type AdminAction, type AdminNavItem } from "@/lib/admin-nav";
import { cn } from "@/lib/utils";

interface PaletteEntry {
  id: string;
  group: "Go to" | "Actions";
  item: AdminNavItem | AdminAction;
  external: boolean;
}

const ENTRIES: readonly PaletteEntry[] = [
  ...ADMIN_NAV.map((item): PaletteEntry => ({ id: `nav-${item.href}`, group: "Go to", item, external: false })),
  ...ADMIN_ACTIONS.map(
    (item): PaletteEntry => ({ id: `action-${item.href}`, group: "Actions", item, external: item.external === true }),
  ),
];

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Keyboard-first jump menu for the admin (Ctrl or Cmd + K, or the Search
 * button). Implements the combobox + listbox pattern: the input keeps focus
 * while arrow keys move the highlighted option, Enter opens it, Escape
 * closes and returns focus to where the person was.
 */
export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const returnFocusRef = React.useRef<HTMLElement | null>(null);
  const listId = React.useId();

  const results = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return ENTRIES;
    return ENTRIES.filter((entry) => `${entry.item.label} ${entry.item.keywords ?? ""}`.toLowerCase().includes(needle));
  }, [query]);

  // Remember what had focus, move focus in, lock page scroll; undo all three on close.
  React.useEffect(() => {
    if (!open) return;
    returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    inputRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      returnFocusRef.current?.focus();
    };
  }, [open]);

  const close = React.useCallback(() => {
    setQuery("");
    setActive(0);
    onClose();
  }, [onClose]);

  function choose(entry: PaletteEntry) {
    close();
    if (entry.external) window.open(entry.item.href, "_blank", "noopener,noreferrer");
    else router.push(entry.item.href);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (results.length === 0 ? 0 : (index + 1) % results.length));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (results.length === 0 ? 0 : (index - 1 + results.length) % results.length));
    } else if (event.key === "Enter") {
      const entry = results[active];
      if (entry) {
        event.preventDefault();
        choose(entry);
      }
    } else if (event.key === "Tab") {
      // The dialog has a single focusable control; keep focus from leaving it.
      event.preventDefault();
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center px-3 pt-[12vh]" onKeyDown={handleKeyDown}>
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close search"
        onClick={close}
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search the admin"
        className="relative w-full max-w-lg overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-strong)]/30 bg-[var(--color-bg-elevated)] shadow-[var(--shadow-glass)]"
      >
        <div className="flex items-center gap-3 border-b border-[var(--color-border)] px-4">
          <Search className="h-4 w-4 shrink-0 text-[var(--color-text-subtle)]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={results[active] ? `${listId}-${results[active].id}` : undefined}
            aria-autocomplete="list"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            placeholder="Search pages and actions"
            autoComplete="off"
            className="min-h-14 w-full bg-transparent text-sm text-[var(--color-text)] outline-none"
          />
          <kbd className="hidden shrink-0 rounded-[var(--radius-sm)] border border-[var(--color-border)] px-1.5 py-0.5 text-[10px] text-[var(--color-text-subtle)] sm:block">
            Esc
          </kbd>
        </div>

        <ul id={listId} role="listbox" aria-label="Results" className="max-h-[50vh] overflow-y-auto p-2">
          {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-[var(--color-text-muted)]">Nothing matches &quot;{query}&quot;.</li>}
          {results.map((entry, index) => {
            const Icon = entry.item.icon;
            const showGroup = index === 0 || results[index - 1].group !== entry.group;
            const selected = index === active;
            return (
              <React.Fragment key={entry.id}>
                {showGroup && (
                  <li role="presentation" className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-subtle)]">
                    {entry.group}
                  </li>
                )}
                <li
                  id={`${listId}-${entry.id}`}
                  role="option"
                  aria-selected={selected}
                  onMouseMove={() => setActive(index)}
                  onClick={() => choose(entry)}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm",
                    selected ? "bg-primary/10 text-link" : "text-[var(--color-text)]",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="flex-1">{entry.item.label}</span>
                  {entry.external && <span className="text-xs text-[var(--color-text-subtle)]">New tab</span>}
                  {selected && <CornerDownLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                </li>
              </React.Fragment>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
