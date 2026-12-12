import type { BuildStatus } from "@/lib/template-registry";
import { cn } from "@/lib/utils";

/**
 * The project's status words. The words carry the meaning; the tone only
 * reinforces it. The two highest statuses stay visibly different from
 * IMPLEMENTED so a template that has been run through the tests is not
 * mistaken for one that has not.
 */
const TONE: Record<BuildStatus, string> = {
  // The muted text colour, not the subtle one: the subtle one is under 4.5:1 on this tinted fill in light mode.
  "NOT STARTED": "bg-[var(--color-border)] text-[var(--color-text-muted)]",
  "IN PROGRESS": "border border-dashed border-[var(--color-border-strong)] text-[var(--color-text)]",
  IMPLEMENTED: "bg-primary/10 text-link",
  TESTED: "bg-success/10 text-success",
  "PRODUCTION READY": "bg-success text-white",
};

export function BuildStatusBadge({ status, className }: { status: BuildStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-[var(--radius-full)] px-2 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-[0.06em]",
        TONE[status],
        className,
      )}
    >
      {status}
    </span>
  );
}
