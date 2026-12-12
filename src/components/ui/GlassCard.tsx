import * as React from "react";
import { cn } from "@/lib/utils";

interface GlassCardProps extends React.HTMLAttributes<HTMLElement> {
  as?: "div" | "article" | "li";
  interactive?: boolean;
}

/**
 * The site's one signature surface, used for project tiles, skill groups,
 * timeline entries and stat blocks. Keeping it in a single component
 * guarantees visual consistency everywhere it's used. Despite the name it
 * is not always glass: background, border, shadow, radius and hover motion
 * all come from the active component variant (see globals.css), so the
 * same card is translucent glass, a solid panel, an outline or a hard-
 * shadow brutalist block depending on the Appearance the admin picked.
 */
export function GlassCard({ as = "div", interactive = false, className, ...props }: GlassCardProps) {
  const Tag = as;
  return (
    <Tag
      className={cn(
        "glass rounded-[var(--radius-xl)] p-6 sm:p-8",
        "transition-all duration-[var(--duration-base)] ease-[var(--ease-out-expo)]",
        interactive && "ui-card-interactive",
        className
      )}
      {...props}
    />
  );
}
