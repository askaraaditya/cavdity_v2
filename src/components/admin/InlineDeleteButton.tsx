"use client";

import * as React from "react";
import { Trash2 } from "lucide-react";
import { useToast } from "@/components/admin/ToastProvider";

interface InlineDeleteButtonProps {
  /** What to call when the user confirms — the actual delete server action. */
  action: (id: string) => Promise<void>;
  id: string;
  /** Used in the default confirmation prompt and aria-label, e.g. the item's title/name. */
  label: string;
  /**
   * Full confirmation message text, precomputed by the caller (must be a
   * plain string, not a function — a Server Component can't pass an
   * arbitrary closure across to this Client Component, only serializable
   * values and Server Actions). Defaults to `Delete "{label}"?`.
   */
  confirmMessage?: string;
  className?: string;
  /** false renders an icon-only trigger (e.g. compact inline rows like SkillRow). Defaults to true. */
  showLabel?: boolean;
}

/**
 * Generic inline confirm-then-delete control. Replaces three near-
 * identical implementations that existed separately for Projects, Skill
 * Categories, and (originally) Testimonials — same UI pattern, different
 * delete action each time. Consolidating removes duplicate component
 * logic, which is exactly the kind of debt flagged in docs/DESIGN.md as
 * a compromise made under time pressure, now fixed properly.
 */
export function InlineDeleteButton({
  action,
  id,
  label,
  confirmMessage,
  className,
  showLabel = true,
}: InlineDeleteButtonProps) {
  const [confirming, setConfirming] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const toast = useToast();
  const message = confirmMessage ?? `Delete "${label}"?`;

  if (confirming) {
    return (
      <div className="flex items-center gap-2 text-sm">
        {showLabel && <span className="text-[var(--color-text-muted)]">{message}</span>}
        <button
          type="button"
          disabled={pending}
          onClick={async () => {
            setPending(true);
            try {
              await action(id);
              toast({ title: `Deleted "${label}"`, tone: "success" });
            } catch {
              // The action refuses (not a Super Admin, row already gone, database down): say so instead of failing silently.
              setPending(false);
              setConfirming(false);
              toast({ title: `Could not delete "${label}"`, description: "Nothing was removed. Try again.", tone: "error" });
            }
          }}
          className="font-medium text-danger hover:underline disabled:opacity-50"
        >
          {pending ? "Deleting…" : "Confirm"}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          disabled={pending}
          className="font-medium text-[var(--color-text-muted)] hover:underline"
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      aria-label={`Delete ${label}`}
      className={className ?? "flex items-center gap-1.5 text-sm font-medium text-[var(--color-text-muted)] hover:text-danger"}
    >
      <Trash2 className="h-4 w-4" aria-hidden="true" />
      {showLabel && "Delete"}
    </button>
  );
}
