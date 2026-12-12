"use client";

import * as React from "react";
import Link from "next/link";
import { useActionState } from "react";
import { AlertCircle, ArrowDown, ArrowUp, CheckCircle2, Eye, EyeOff, RotateCcw, Save } from "lucide-react";
import { resetSectionArrangement, saveSectionArrangement, type ArrangementState } from "@/lib/actions/sections";
import { SECTION_ADMIN_HREF, SECTION_LABELS, type SectionId } from "@/lib/sections";
import type { Template } from "@/lib/appearance";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const INITIAL: ArrangementState = {};

const ICON_BUTTON =
  "inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-text-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-link)] disabled:cursor-not-allowed disabled:opacity-40";

interface SectionArrangementEditorProps {
  template: Template;
  /** Every section the template supports, in the order it shows them now. */
  order: readonly SectionId[];
  hidden: readonly SectionId[];
  /** Optional sections that have no published item, so the page leaves them out whatever is chosen here. */
  empty: readonly SectionId[];
}

/**
 * Order and on/off for the sections of ONE template. Each template keeps its
 * own arrangement, so changing it here never touches another template. Nothing
 * is saved until the Save button is pressed; the same arrangement is then what
 * the live page and the previews use.
 */
export function SectionArrangementEditor({ template, order: initialOrder, hidden: initialHidden, empty }: SectionArrangementEditorProps) {
  const [order, setOrder] = React.useState<SectionId[]>([...initialOrder]);
  const [hidden, setHidden] = React.useState<SectionId[]>([...initialHidden]);
  // After a save or a reset the page sends the arrangement it now stores. Taking it over here, rather than
  // remounting the form, keeps the "Saved" message on screen.
  const signature = `${initialOrder.join(",")}|${initialHidden.join(",")}`;
  const [syncedSignature, setSyncedSignature] = React.useState(signature);
  if (signature !== syncedSignature) {
    setSyncedSignature(signature);
    setOrder([...initialOrder]);
    setHidden([...initialHidden]);
  }
  const [state, formAction, pending] = useActionState(saveSectionArrangement, INITIAL);
  const [resetting, startReset] = React.useTransition();
  const [resetState, setResetState] = React.useState<"idle" | "done" | "failed">("idle");

  function reset() {
    startReset(async () => {
      try {
        await resetSectionArrangement(template);
        setResetState("done");
      } catch {
        setResetState("failed");
      }
    });
  }

  function move(index: number, direction: -1 | 1) {
    setOrder((current) => {
      setResetState("idle");
      const next = [...current];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target] as SectionId, next[index] as SectionId];
      return next;
    });
  }

  function toggle(id: SectionId) {
    setResetState("idle");
    setHidden((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  return (
    <form action={formAction} onSubmit={() => setResetState("idle")} className="space-y-4">
      <input type="hidden" name="template" value={template} />
      {order.map((id) => (
        <input key={`order-${id}`} type="hidden" name="order" value={id} />
      ))}
      {hidden.map((id) => (
        <input key={`hidden-${id}`} type="hidden" name="hidden" value={id} />
      ))}

      <ol className="divide-y divide-[var(--color-border)] rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]">
        {order.map((id, index) => {
          const off = hidden.includes(id);
          const unpublished = empty.includes(id);
          return (
            <li key={id} className="flex items-center gap-3 px-4 py-3">
              <span className="w-6 text-sm tabular-nums text-[var(--color-text-subtle)]" aria-hidden="true">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className={cn("text-sm font-medium text-[var(--color-text)]", off && "line-through opacity-70")}>{SECTION_LABELS[id]}</p>
                {unpublished && (
                  <p className="text-xs text-[var(--color-text-subtle)]">
                    Nothing is published yet, so the page leaves it out.{" "}
                    <Link href={SECTION_ADMIN_HREF[id]} className="text-link underline underline-offset-2">
                      Add content
                    </Link>
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1.5" role="group" aria-label={`Actions for ${SECTION_LABELS[id]}`}>
                <button type="button" className={ICON_BUTTON} disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move ${SECTION_LABELS[id]} up`}>
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
                <button type="button" className={ICON_BUTTON} disabled={index === order.length - 1} onClick={() => move(index, 1)} aria-label={`Move ${SECTION_LABELS[id]} down`}>
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={cn(ICON_BUTTON, !off && "text-link")}
                  aria-pressed={!off}
                  onClick={() => toggle(id)}
                  aria-label={off ? `Show ${SECTION_LABELS[id]}` : `Hide ${SECTION_LABELS[id]}`}
                >
                  {off ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={pending}>
          <Save className="h-4 w-4" aria-hidden="true" />
          Save arrangement
        </Button>
        <Button type="button" variant="secondary" onClick={reset} disabled={pending || resetting}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Back to the template&apos;s own order
        </Button>
        <p role="status" aria-live="polite" className="text-sm">
          {resetState === "done" && (
            <span className="inline-flex items-center gap-1.5 text-success">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Default order restored, with nothing hidden.
            </span>
          )}
          {resetState === "failed" && (
            <span className="inline-flex items-center gap-1.5 text-danger">
              <AlertCircle className="h-4 w-4" aria-hidden="true" /> Could not restore the default order. Please try again.
            </span>
          )}
          {resetState === "idle" && state.success && (
            <span className="inline-flex items-center gap-1.5 text-success">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Saved. The live page and the previews use it now.
            </span>
          )}
          {resetState === "idle" && state.error && (
            <span className="inline-flex items-center gap-1.5 text-danger">
              <AlertCircle className="h-4 w-4" aria-hidden="true" /> {state.error}
            </span>
          )}
        </p>
      </div>
    </form>
  );
}
