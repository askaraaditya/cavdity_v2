import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Levels at or above these values read as core and strong tools. */
export const SKILL_CORE_LEVEL = 85;
export const SKILL_STRONG_LEVEL = 70;

/**
 * A compact skill tag. The fill says how deep the skill is (solid for core,
 * tinted for strong, plain for working knowledge); the exact level is also
 * read out to screen readers, so the colour is never the only signal.
 * The optional icon is decorative: the name beside it says the same thing.
 */
export function SkillChip({ name, level, icon }: { name: string; level: number; icon?: ReactNode }) {
  return (
    <li
      className={cn(
        "ui-chip flex items-center gap-2 px-3.5 py-1.5 text-sm font-medium",
        level >= SKILL_CORE_LEVEL && "border-transparent bg-primary text-on-primary",
        level >= SKILL_STRONG_LEVEL && level < SKILL_CORE_LEVEL && "bg-primary/15 text-[var(--color-text)]",
        level < SKILL_STRONG_LEVEL && "text-[var(--color-text-muted)]",
      )}
    >
      {icon}
      <span>{name}</span>
      <span className="sr-only">, {level} percent</span>
    </li>
  );
}
