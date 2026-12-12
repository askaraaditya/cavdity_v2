"use client";

import * as React from "react";
import { MotionConfig } from "framer-motion";
import type { MotionLevel, Template, Theme } from "@/lib/appearance";
import { getMotionPreset, type MotionPreset } from "@/lib/motion";

interface MotionContextValue {
  level: MotionLevel;
  theme: Theme;
  template: Template;
  preset: MotionPreset;
}

const MotionContext = React.createContext<MotionContextValue>({
  level: "full",
  theme: "default",
  template: "classic",
  preset: getMotionPreset("default", "full"),
});

/** The active motion level, theme and presets. Safe to call anywhere under MotionProvider. */
export function useMotionSettings(): MotionContextValue {
  return React.useContext(MotionContext);
}

interface MotionProviderProps {
  children: React.ReactNode;
  level?: MotionLevel;
  theme?: Theme;
  template?: Template;
}

/**
 * Applies the admin's motion choice to every framer-motion component.
 * `reducedMotion="user"` honours the visitor's OS setting (it turns
 * transform animations off); level "off" forces that behaviour for
 * everyone. Runs on mobile and desktop alike: the presets only use
 * opacity, transform and a small blur.
 */
export function MotionProvider({ children, level = "full", theme = "default", template = "classic" }: MotionProviderProps) {
  const value = React.useMemo<MotionContextValue>(
    () => ({ level, theme, template, preset: getMotionPreset(theme, level, template) }),
    [level, theme, template],
  );

  return (
    <MotionContext.Provider value={value}>
      <MotionConfig reducedMotion={level === "off" ? "always" : "user"}>{children}</MotionConfig>
    </MotionContext.Provider>
  );
}
