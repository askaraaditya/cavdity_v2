"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import type { ColorMode } from "@/lib/appearance";

interface ThemeProviderProps {
  children: React.ReactNode;
  /** The colour mode the admin chose in Appearance. */
  defaultMode: ColorMode;
  /**
   * True when the admin hid the light/dark button. Visitors then have no
   * way to change the mode, so the admin's choice is applied to them as-is.
   */
  lockMode: boolean;
}

/** The admin area keeps its own light/dark choice whatever the public site is set to. */
const ADMIN_PATH_PREFIX = "/admin";

/**
 * next-themes reads its default mode once, when it mounts. A signed-in admin
 * can change that default without reloading (saving, or starting and ending
 * a preview), so this applies the new default straight away. It does not
 * record it as the person's own choice: the stored value is cleared again,
 * so later changes to the default keep applying. Visitors only ever load
 * fresh pages, so for them this never fires.
 */
function DefaultModeSync({ defaultMode, storageKey }: { defaultMode: ColorMode; storageKey: string }) {
  const { setTheme } = useTheme();
  const applied = React.useRef(defaultMode);

  React.useEffect(() => {
    if (applied.current === defaultMode) return;
    applied.current = defaultMode;
    setTheme(defaultMode);
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Storage can be blocked; the mode is already applied for this page view.
    }
  }, [defaultMode, setTheme, storageKey]);

  return null;
}

/**
 * Wraps next-themes so the rest of the app can stay agnostic of the
 * theming library. next-themes writes the resolved mode both as a class and
 * as `data-mode` on <html>; the design tokens in globals.css key off
 * `data-mode`. Also provides the Auth.js session context needed by client
 * components like the admin SignOutButton.
 *
 * Locking: next-themes cannot force "system", so a locked "light" or "dark"
 * is passed as forcedTheme, while a locked "system" simply uses a storage
 * key nothing ever writes to, so a mode a visitor picked before the button
 * was hidden cannot linger.
 */
export function ThemeProvider({ children, defaultMode, lockMode }: ThemeProviderProps) {
  const pathname = usePathname();
  const inAdmin = pathname.startsWith(ADMIN_PATH_PREFIX);
  const forcedTheme = lockMode && !inAdmin && defaultMode !== "system" ? defaultMode : undefined;
  const storageKey = lockMode ? "theme-locked" : "theme";

  return (
    <NextThemesProvider
      attribute={["class", "data-mode"]}
      defaultTheme={defaultMode}
      enableSystem
      disableTransitionOnChange
      forcedTheme={forcedTheme}
      storageKey={storageKey}
    >
      <DefaultModeSync defaultMode={defaultMode} storageKey={storageKey} />
      {children}
    </NextThemesProvider>
  );
}
