"use client";

import { Briefcase, CircleHelp, FolderKanban, Layers, Mail, Route, Sparkles, Tag, UserRound } from "lucide-react";
import { navLinks } from "@/lib/copy/links";
import type { NavSectionId } from "@/lib/sections";
import { Dock, type DockEntry } from "@/components/ui/Dock";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useCopy } from "@/components/CopyProvider";

/** One icon per menu entry, matched by anchor so a renamed menu word keeps its icon. */
const NAV_ICONS: Record<string, DockEntry["icon"]> = {
  "#about": UserRound,
  "#skills": Sparkles,
  "#experience": Briefcase,
  "#projects": FolderKanban,
  "#contact": Mail,
  "#services": Layers,
  "#process": Route,
  "#pricing": Tag,
  "#faq": CircleHelp,
};

interface NavbarDockProps {
  showModeToggle?: boolean;
  /** The sections the page shows, in order. Left out, the menu is the classic five links. */
  sections?: readonly NavSectionId[];
}

/**
 * The "dock" navigation: the brand and the colour-mode button sit top left
 * and top right as two small glass chips (so they stay readable over any
 * hero), and the page menu is a magnifying dock fixed to the bottom of the
 * screen. The chips carry their own surface, so no scroll state is needed.
 * This is a client component because the icons are component references,
 * which cannot be passed from a server component to the client Dock.
 */
export function NavbarDock({ showModeToggle = true, sections }: NavbarDockProps) {
  const copy = useCopy();
  const entries: readonly DockEntry[] = navLinks(copy, sections).map((item) => ({
    label: item.label,
    href: item.href,
    icon: NAV_ICONS[item.href] ?? UserRound,
  }));

  return (
    <>
      <a
        href="#main-content"
        className="sr-only-focusable fixed left-4 top-4 z-[100] rounded-[var(--radius-md)] bg-primary px-4 py-2 text-sm font-medium text-on-primary"
      >
        {copy.a11y.skip}
      </a>
      <header className="pointer-events-none absolute inset-x-0 top-0 z-50 flex items-start justify-between px-4 pt-4 sm:px-8">
        <a
          href="#top"
          className="glass pointer-events-auto rounded-[var(--radius-full)] px-5 py-2.5 font-display text-base font-semibold tracking-tight shadow-[var(--shadow-glass)]"
        >
          {copy.brand.name}
        </a>
        {showModeToggle && (
          <div className="pointer-events-auto">
            <ThemeToggle />
          </div>
        )}
      </header>
      <nav aria-label="Primary" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-3">
        <Dock entries={entries} label={copy.a11y.pageSections} tooltip="above" className="pointer-events-auto" />
      </nav>
    </>
  );
}
