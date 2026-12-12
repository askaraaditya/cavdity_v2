import type { ReactNode } from "react";

/**
 * The coloured box an icon sits in beside a heading or a name. It renders
 * nothing when there is no icon, so an item without one keeps no empty gap.
 */
export function IconSlot({ children }: { children: ReactNode }) {
  if (!children) return null;
  return <span className="shrink-0 text-[var(--color-primary)]">{children}</span>;
}
