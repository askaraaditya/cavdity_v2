import { cn } from "@/lib/utils";

type BadgeTone = "success" | "neutral" | "brand";

const TONE_CLASS: Record<BadgeTone, string> = {
  success: "bg-success/10 text-success",
  neutral: "bg-[var(--color-border)] text-[var(--color-text-subtle)]",
  brand: "bg-primary/10 text-link",
};

interface BadgeProps {
  tone: BadgeTone;
  children: React.ReactNode;
  className?: string;
}

/** A small label pill. The words always carry the meaning; the tone only reinforces it. */
export function Badge({ tone, children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-[var(--radius-full)] px-2 py-0.5 text-xs font-medium",
        TONE_CLASS[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export type PublishStatus = "PUBLISHED" | "DRAFT";

/** Published or draft, rendered identically on every admin list (previously copy-pasted per page). */
export function StatusBadge({ status }: { status: PublishStatus }) {
  return status === "PUBLISHED" ? <Badge tone="success">Published</Badge> : <Badge tone="neutral">Draft</Badge>;
}
