"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Moon, Sun, Monitor } from "lucide-react";
import { cn } from "@/lib/utils";

const modes = ["light", "dark", "system"] as const;
type Mode = (typeof modes)[number];

const icons: Record<Mode, React.ElementType> = {
  light: Sun,
  dark: Moon,
  system: Monitor,
};

/**
 * Cycles through light -> dark -> system on click. Renders nothing
 * meaningful until mounted to avoid a hydration mismatch between server
 * and client theme state.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  // Intentional: this is the standard mounted-guard used to avoid a
  // server/client hydration mismatch on theme-dependent UI (next-themes
  // itself recommends this pattern), not state derived from props/state.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  React.useEffect(() => setMounted(true), []);

  // Until mounted the stored mode is unknown to the server, so the first
  // client render must match what the server rendered: no mode-specific text.
  const current: Mode = mounted && modes.includes(theme as Mode) ? (theme as Mode) : "system";
  const Icon = icons[current];

  function handleClick() {
    const currentIndex = modes.indexOf(current);
    const next = modes[(currentIndex + 1) % modes.length];
    setTheme(next);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={mounted ? `Switch theme, current theme: ${current}` : "Switch theme"}
      title={mounted ? `Theme: ${current}` : "Switch theme"}
      className={cn(
        "flex h-10 w-10 items-center justify-center rounded-[var(--radius-full)]",
        "glass text-[var(--color-text)] transition-transform duration-[var(--duration-base)]",
        "hover:scale-105 active:scale-95",
        className
      )}
    >
      {mounted ? <Icon className="h-[18px] w-[18px]" aria-hidden="true" /> : <span className="h-[18px] w-[18px]" />}
    </button>
  );
}
