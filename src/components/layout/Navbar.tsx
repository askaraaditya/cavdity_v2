"use client";

import * as React from "react";
import { Menu, X } from "lucide-react";
import { navLinks } from "@/lib/copy/links";
import type { NavStyle } from "@/lib/appearance";
import type { NavSectionId } from "@/lib/sections";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/Button";
import { useCopy } from "@/components/CopyProvider";

interface NavbarProps {
  /** "bar": full-width, gains a surface on scroll. "floating": a centred pill. Chosen in Appearance. */
  navStyle?: NavStyle;
  /** Whether the admin lets visitors switch light/dark. */
  showModeToggle?: boolean;
  /**
   * Keeps the bar's surface visible at the top of the page. Templates whose hero is a dark or
   * coloured band need it, because the theme's text colour would otherwise sit directly on the band.
   */
  solid?: boolean;
  /** The sections the page shows, in order. Left out, the menu is the classic five links. */
  sections?: readonly NavSectionId[];
}

/** Matches Tailwind's `md` breakpoint, where the inline links replace the mobile menu. */
const DESKTOP_QUERY = "(min-width: 768px)";

export function Navbar({ navStyle = "bar", showModeToggle = true, solid = false, sections }: NavbarProps) {
  const copy = useCopy();
  const links = navLinks(copy, sections);
  const [scrolled, setScrolled] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const floating = navStyle === "floating";

  React.useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock page scroll while the mobile menu is open.
  React.useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  // Escape closes the menu, and so does growing past the breakpoint, where the menu no longer exists.
  React.useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileOpen(false);
    }
    const media = window.matchMedia(DESKTOP_QUERY);
    function onChange(event: MediaQueryListEvent) {
      if (event.matches) setMobileOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    media.addEventListener("change", onChange);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      media.removeEventListener("change", onChange);
    };
  }, [mobileOpen]);

  return (
    <header
      className={cn(
        "z-50",
        floating ? "pointer-events-none fixed inset-x-0 top-3 px-3 sm:top-4 sm:px-6" : "sticky top-0",
      )}
    >
      {/*
        The bar's surface is its own layer that fades in on scroll. Putting
        the border and shadow on the header itself would change its box (a
        border adds height) and shift the page by a few pixels the moment
        the surface appears; an absolutely positioned layer cannot.
      */}
      {!floating && (
        <div
          aria-hidden="true"
          className={cn(
            "glass pointer-events-none absolute inset-0 shadow-[var(--shadow-sm)]",
            "transition-opacity duration-[var(--duration-base)]",
            scrolled || solid ? "opacity-100" : "opacity-0",
          )}
        />
      )}
      <a
        href="#main-content"
        className="sr-only-focusable fixed left-4 top-4 z-[100] rounded-[var(--radius-md)] bg-primary px-4 py-2 text-sm font-medium text-on-primary"
      >
        {copy.a11y.skip}
      </a>

      <div className={cn(floating && "pointer-events-auto mx-auto max-w-4xl")}>
        <nav
          aria-label="Primary"
          className={cn(
            "relative mx-auto flex items-center justify-between",
            floating
              ? cn(
                  "glass h-14 rounded-[var(--radius-full)] px-4 shadow-[var(--shadow-glass)] sm:px-6",
                  scrolled && "shadow-[var(--shadow-md)]",
                )
              : "h-16 max-w-(--breakpoint-2xl) px-6 sm:px-8 lg:px-12",
          )}
        >
          <a href="#top" className="font-display text-lg font-semibold tracking-tight">
            {copy.brand.name}
          </a>

          <ul className="hidden items-center gap-8 md:flex">
            {links.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="text-sm font-medium text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text)]"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="hidden items-center gap-3 md:flex">
            {showModeToggle && <ThemeToggle />}
            <Button href="#contact" size="sm">
              {copy.nav.cta}
            </Button>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            {showModeToggle && <ThemeToggle />}
            <button
              type="button"
              aria-label={mobileOpen ? copy.a11y.menuClose : copy.a11y.menuOpen}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
              onClick={() => setMobileOpen((open) => !open)}
              className="ui-btn-glass glass flex h-10 w-10 items-center justify-center rounded-[var(--radius-full)]"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </nav>

        {mobileOpen && (
          <div
            id="mobile-menu"
            className={cn(
              "glass relative rounded-[var(--radius-xl)] p-6 shadow-[var(--shadow-glass)] md:hidden",
              floating ? "mt-2" : "mx-4 mb-4",
            )}
          >
            <ul className="flex flex-col gap-1">
              {links.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-[var(--radius-md)] px-3 py-3 text-base font-medium text-[var(--color-text)] hover:bg-[var(--color-border)]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
            <Button href="#contact" className="mt-4 w-full" onClick={() => setMobileOpen(false)}>
              {copy.nav.cta}
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
