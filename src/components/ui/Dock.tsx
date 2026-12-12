"use client";

import * as React from "react";
import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Dock geometry. The rest size doubles as the minimum touch target
 * (44px, WCAG 2.5.5), the peak size is what an icon grows to directly
 * under the cursor, and the influence radius is how far (in px) from the
 * cursor an icon still reacts.
 */
const DOCK_REST_SIZE = 44;
const DOCK_PEAK_SIZE = 64;
const DOCK_INFLUENCE = 140;

export interface DockEntry {
  label: string;
  href: string;
  icon: React.ElementType;
  /** Opens in a new tab with a safe rel. Social links do; in-page anchors do not. */
  external?: boolean;
}

function DockIcon({ mouseX, entry, tooltip }: { mouseX: MotionValue<number>; entry: DockEntry; tooltip: "above" | "below" }) {
  const ref = React.useRef<HTMLLIElement>(null);
  const [hovered, setHovered] = React.useState(false);

  const distance = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect();
    // No pointer over the dock (touch devices, or before the first mouse
    // move) or not mounted yet: park the icon outside the influence range
    // so it renders at rest size. Returning 0 here used to leave every
    // icon stuck at peak size on touch screens, which made the dock
    // 410px wide and pushed it off a 320-390px phone viewport.
    if (!bounds || !Number.isFinite(val)) return DOCK_INFLUENCE * 2;
    return val - bounds.x - bounds.width / 2;
  });

  const sizeTarget = useTransform(
    distance,
    [-DOCK_INFLUENCE, 0, DOCK_INFLUENCE],
    [DOCK_REST_SIZE, DOCK_PEAK_SIZE, DOCK_REST_SIZE],
  );
  const size = useSpring(sizeTarget, { mass: 0.15, stiffness: 220, damping: 16 });

  const Icon = entry.icon;

  return (
    <li ref={ref} className="relative flex flex-col items-center">
      {hovered && (
        <span
          role="tooltip"
          className={cn(
            "glass pointer-events-none absolute whitespace-nowrap rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-medium text-[var(--color-text)] shadow-[var(--shadow-sm)]",
            tooltip === "above" ? "-top-11" : "top-full mt-2",
          )}
        >
          {entry.label}
        </span>
      )}
      <motion.a
        href={entry.href}
        {...(entry.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        aria-label={entry.label}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        style={{ width: size, height: size }}
        className="flex items-center justify-center rounded-full bg-[var(--color-bg-elevated)] text-[var(--color-text)] shadow-[var(--shadow-xs)] transition-colors hover:text-link"
      >
        <Icon className="h-1/2 w-1/2" aria-hidden="true" />
      </motion.a>
    </li>
  );
}

interface DockProps {
  entries: readonly DockEntry[];
  /** Accessible name of the list. */
  label: string;
  className?: string;
  /** Where each icon's tooltip appears. A dock fixed to the bottom of the screen opens it above. */
  tooltip?: "above" | "below";
}

/**
 * macOS-style row of links. Icons magnify based on cursor proximity via a
 * shared motion value; on touch devices no mousemove fires, so every icon
 * stays at its rest size with no JS-driven layout. Used for the social
 * links and, when the admin picks the "dock" navigation, for the page menu.
 */
export function Dock({ entries, label, className, tooltip = "above" }: DockProps) {
  const mouseX = useMotionValue(Infinity);

  return (
    <ul
      aria-label={label}
      onMouseMove={(event) => mouseX.set(event.clientX)}
      onMouseLeave={() => mouseX.set(Infinity)}
      className={cn(
        "glass flex max-w-full flex-wrap items-end justify-center gap-1.5 rounded-[var(--radius-full)] px-3 py-3 shadow-[var(--shadow-glass)] sm:gap-3 sm:px-5",
        className,
      )}
    >
      {entries.map((entry) => (
        <DockIcon key={entry.label} entry={entry} mouseX={mouseX} tooltip={tooltip} />
      ))}
    </ul>
  );
}
