import { cn } from "@/lib/utils";

/** A pulsing placeholder block. The pulse is skipped for visitors who ask for reduced motion. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("motion-safe:animate-pulse rounded-[var(--radius-md)] bg-[var(--color-border)]", className)}
    />
  );
}
