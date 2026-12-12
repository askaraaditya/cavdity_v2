"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff } from "lucide-react";
import { useToast } from "@/components/admin/ToastProvider";
import { duplicateSectionItem, moveSectionItem, toggleSectionItemStatus } from "@/lib/actions/sections";
import { cn } from "@/lib/utils";

interface SectionItemControlsProps {
  id: string;
  title: string;
  published: boolean;
  isFirst: boolean;
  isLast: boolean;
}

const BUTTON =
  "inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-text-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-link)] disabled:cursor-not-allowed disabled:opacity-40";

/**
 * Move up, move down, publish or unpublish and duplicate for one list row.
 * Each is a real button with its own name, so a screen reader hears what it
 * will do to which item, and the buttons at the ends of the list are disabled
 * rather than doing nothing.
 */
export function SectionItemControls({ id, title, published, isFirst, isLast }: SectionItemControlsProps) {
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = React.useTransition();

  function run(task: () => Promise<void>, failure: string) {
    startTransition(async () => {
      try {
        await task();
        router.refresh();
      } catch {
        toast({ title: failure, description: "Nothing was changed. Try again.", tone: "error" });
      }
    });
  }

  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={`Actions for ${title}`}>
      <button type="button" className={BUTTON} disabled={pending || isFirst} onClick={() => run(() => moveSectionItem(id, "up"), "Could not move it")} aria-label={`Move ${title} up`}>
        <ArrowUp className="h-4 w-4" aria-hidden="true" />
      </button>
      <button type="button" className={BUTTON} disabled={pending || isLast} onClick={() => run(() => moveSectionItem(id, "down"), "Could not move it")} aria-label={`Move ${title} down`}>
        <ArrowDown className="h-4 w-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        className={cn(BUTTON, published && "text-link")}
        disabled={pending}
        onClick={() => run(() => toggleSectionItemStatus(id), "Could not change the status")}
        aria-label={published ? `Unpublish ${title}` : `Publish ${title}`}
      >
        {published ? <Eye className="h-4 w-4" aria-hidden="true" /> : <EyeOff className="h-4 w-4" aria-hidden="true" />}
      </button>
      <button type="button" className={BUTTON} disabled={pending} onClick={() => run(() => duplicateSectionItem(id), "Could not duplicate it")} aria-label={`Duplicate ${title}`}>
        <Copy className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
