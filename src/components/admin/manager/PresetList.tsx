"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Pencil, Rocket } from "lucide-react";
import { applyTemplatePreset, deleteTemplatePreset, renameTemplatePreset } from "@/lib/actions/template-manager";
import { PRESET_NAME_MAX } from "@/lib/template-presets";
import { useToast } from "@/components/admin/ToastProvider";
import { InlineDeleteButton } from "@/components/admin/InlineDeleteButton";

export interface PresetSummary {
  id: string;
  name: string;
  baseTemplateName: string;
  /** Already formatted, so the list shows the same text on the server and in the browser. */
  createdLabel: string;
  /** A short description of the saved setup, e.g. "Navigation: dock. Stats on. 2 sections hidden." */
  summary: string;
}

const ACTION_BUTTON =
  "inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-full)] border border-[var(--color-border-strong)] px-3 text-sm font-medium text-[var(--color-text)] transition-colors hover:bg-[var(--color-border)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-link)] disabled:opacity-50";

function PresetRow({ preset }: { preset: PresetSummary }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = React.useTransition();
  const [renaming, setRenaming] = React.useState(false);
  const inputId = React.useId();

  function apply() {
    startTransition(async () => {
      const result = await applyTemplatePreset(preset.id);
      if (result.error) toast({ title: "Could not apply the copy", description: result.error, tone: "error" });
      else toast({ title: result.success ?? "Applied", tone: "success" });
      router.refresh();
    });
  }

  function rename(formData: FormData) {
    startTransition(async () => {
      const result = await renameTemplatePreset(preset.id, {}, formData);
      if (result.error) {
        toast({ title: "Could not rename the copy", description: result.error, tone: "error" });
        return;
      }
      setRenaming(false);
      router.refresh();
    });
  }

  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        {renaming ? (
          <form action={rename} className="flex flex-wrap items-center gap-2">
            <label htmlFor={inputId} className="sr-only">
              New name for {preset.name}
            </label>
            <input
              id={inputId}
              name="name"
              defaultValue={preset.name}
              maxLength={PRESET_NAME_MAX}
              required
              className="h-9 w-64 max-w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-3 text-sm text-[var(--color-text)]"
            />
            <button type="submit" className={ACTION_BUTTON} disabled={pending}>
              Save name
            </button>
            <button type="button" className={ACTION_BUTTON} onClick={() => setRenaming(false)}>
              Cancel
            </button>
          </form>
        ) : (
          <p className="font-medium text-[var(--color-text)] [overflow-wrap:anywhere]">{preset.name}</p>
        )}
        <p className="mt-0.5 text-sm text-[var(--color-text-muted)]">
          Based on {preset.baseTemplateName}. {preset.summary}
        </p>
        <p className="text-xs text-[var(--color-text-subtle)]">Saved {preset.createdLabel}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={ACTION_BUTTON} disabled={pending} onClick={apply}>
          <Rocket className="h-4 w-4" aria-hidden="true" />
          Apply<span className="sr-only"> {preset.name} to the live site</span>
        </button>
        <button type="button" className={ACTION_BUTTON} disabled={pending} onClick={() => setRenaming(true)}>
          <Pencil className="h-4 w-4" aria-hidden="true" />
          Rename<span className="sr-only"> {preset.name}</span>
        </button>
        <InlineDeleteButton action={deleteTemplatePreset} id={preset.id} label={preset.name} confirmMessage={`Delete "${preset.name}"?`} />
      </div>
    </li>
  );
}

/** The saved copies of template setups, with apply, rename and delete. */
export function PresetList({ presets }: { presets: readonly PresetSummary[] }) {
  if (presets.length === 0) {
    return <p className="text-sm text-[var(--color-text-muted)]">No copies yet. Open a template and press Duplicate setup to save one.</p>;
  }
  return (
    <ul className="divide-y divide-[var(--color-border)]">
      {presets.map((preset) => (
        <PresetRow key={preset.id} preset={preset} />
      ))}
    </ul>
  );
}
