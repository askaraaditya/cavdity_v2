"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, X } from "lucide-react";
import { ADMIN_NAV, activeNavHref } from "@/lib/admin-nav";
import { SignOutButton } from "@/components/admin/SignOutButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CommandPalette } from "@/components/admin/CommandPalette";

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const activeHref = activeNavHref(pathname);
  return (
    // min-h-0 + overflow-y-auto: when the list is taller than the viewport the links scroll
    // while the account footer (theme toggle, Sign out) stays pinned and reachable.
    <nav aria-label="Admin sections" className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 py-4">
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        // Overview is only active on its own URL; sections stay active on their sub-pages (/admin/projects/new).
        const active = item.href === activeHref;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={pathname === item.href ? "page" : active ? "true" : undefined}
            className={`flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium transition-colors ${
              active
                ? "bg-primary/10 text-link"
                : "text-[var(--color-text-muted)] hover:bg-[var(--color-border)] hover:text-[var(--color-text)]"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Responsive by design, not an afterthought: a fixed sidebar on desktop
 * (md and up), collapsing to a topbar + slide-in drawer on mobile. The
 * previous version was a fixed w-64 flex column with no mobile handling
 * at all, which on a phone-width viewport left roughly 130px for the
 * entire admin content area — every form, table, and upload control was
 * crushed into that space. This was found via an actual mobile
 * screenshot, not assumed.
 */
export function AdminSidebar({ userName, userRole }: { userName: string; userRole: string }) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [paletteOpen, setPaletteOpen] = React.useState(false);

  // Ctrl or Cmd + K opens the command palette from anywhere in the admin.
  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  React.useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden h-screen w-64 shrink-0 flex-col border-r border-[var(--color-border)] bg-[var(--color-bg-elevated)] md:flex">
        <div className="border-b border-[var(--color-border)] px-6 py-5">
          <p className="font-display text-base font-semibold">Cavdity Admin</p>
          <p className="mt-0.5 text-xs text-[var(--color-text-subtle)]">{userRole}</p>
        </div>
        <div className="px-3 pt-4">
          <SearchButton onClick={() => setPaletteOpen(true)} />
        </div>
        <NavLinks />
        <div className="border-t border-[var(--color-border)] p-3">
          <div className="flex items-center justify-between gap-2 px-3 py-1">
            <p className="truncate text-xs text-[var(--color-text-subtle)]">{userName}</p>
            <ThemeToggle className="h-9 w-9" />
          </div>
          <SignOutButton />
        </div>
      </aside>

      {/* Mobile topbar */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-4 md:hidden">
        <p className="font-display text-base font-semibold">Cavdity Admin</p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Search the admin"
            className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text)] hover:bg-[var(--color-border)]"
          >
            <Search className="h-5 w-5" aria-hidden="true" />
          </button>
          <ThemeToggle className="h-9 w-9" />
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open admin menu"
            aria-expanded={mobileOpen}
            className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text)] hover:bg-[var(--color-border)]"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close menu overlay"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-black/40"
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-[var(--color-bg-elevated)] shadow-[var(--shadow-glass)]">
            <div className="flex items-center justify-between border-b border-[var(--color-border)] px-6 py-5">
              <div>
                <p className="font-display text-base font-semibold">Cavdity Admin</p>
                <p className="mt-0.5 text-xs text-[var(--color-text-subtle)]">{userRole}</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text)] hover:bg-[var(--color-border)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <NavLinks onNavigate={() => setMobileOpen(false)} />
            <div className="border-t border-[var(--color-border)] p-3">
              <p className="truncate px-3 py-1 text-xs text-[var(--color-text-subtle)]">{userName}</p>
              <SignOutButton />
            </div>
          </aside>
        </div>
      )}

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  );
}

/** The sidebar's visible entry point to the command palette. */
function SearchButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-10 w-full items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 text-sm text-[var(--color-text-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text)]"
    >
      <Search className="h-4 w-4" aria-hidden="true" />
      <span className="flex-1 text-left">Search</span>
      <kbd className="rounded-[var(--radius-sm)] border border-[var(--color-border)] px-1.5 py-0.5 text-[10px] text-[var(--color-text-subtle)]">
        Ctrl K
      </kbd>
    </button>
  );
}
