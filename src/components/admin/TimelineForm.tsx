"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/GlassCard";
import { AdminField } from "@/components/admin/AdminField";
import { createTimelineEntry, updateTimelineEntry, type TimelineFormState } from "@/lib/actions/timeline";
import type { TimelineEntryRow } from "@/db/schema";
import { cn } from "@/lib/utils";

const initialState: TimelineFormState = {};

type Kind = TimelineEntryRow["kind"];

const KIND_OPTIONS: readonly { value: Kind; label: string }[] = [
  { value: "EXPERIENCE", label: "Experience" },
  { value: "EDUCATION", label: "Education" },
];

/** The words the form uses change with the kind, because a degree is not a job title. */
const KIND_WORDS: Record<Kind, { title: string; titleHint: string; organization: string; organizationHint: string }> = {
  EXPERIENCE: {
    title: "Position",
    titleHint: "Your job title, for example Frontend Engineer.",
    organization: "Company",
    organizationHint: "Where you worked.",
  },
  EDUCATION: {
    title: "Degree or course",
    titleHint: "For example Informatics / Software Engineering.",
    organization: "School or university",
    organizationHint: "Where you studied.",
  },
};

interface TimelineFormProps {
  entry?: TimelineEntryRow;
  /** Which kind a new entry starts as (the Experience page's two buttons pass this). */
  initialKind?: Kind;
}

export function TimelineForm({ entry, initialKind = "EXPERIENCE" }: TimelineFormProps) {
  const router = useRouter();
  const isEditing = Boolean(entry);
  const action = entry ? updateTimelineEntry.bind(null, entry.id) : createTimelineEntry;
  const [state, formAction, pending] = useActionState(action, initialState);
  const [kind, setKind] = React.useState<Kind>(entry?.kind ?? initialKind);
  const words = KIND_WORDS[kind];
  const errors = state.fieldErrors;

  React.useEffect(() => {
    if (state.success) {
      router.push("/admin/experience");
      router.refresh();
    }
  }, [state.success, router]);

  return (
    <form action={formAction} className="space-y-5">
      <GlassCard className="space-y-5">
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-[var(--color-text)]">Type</legend>
          <div className="inline-flex rounded-[var(--radius-full)] border border-[var(--color-border)] p-0.5">
            {KIND_OPTIONS.map((option) => (
              <label
                key={option.value}
                className={cn(
                  "min-h-11 cursor-pointer rounded-[var(--radius-full)] px-5 py-2.5 text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--color-link)]",
                  kind === option.value ? "bg-primary text-on-primary" : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]",
                )}
              >
                <input
                  type="radio"
                  name="kind"
                  value={option.value}
                  checked={kind === option.value}
                  onChange={() => setKind(option.value)}
                  className="sr-only"
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <AdminField
            label={words.title}
            name="title"
            required
            defaultValue={entry?.title}
            error={errors?.title}
            hint={words.titleHint}
            maxLength={120}
            autoComplete="off"
          />
          <AdminField
            label={words.organization}
            name="organization"
            required
            defaultValue={entry?.organization}
            error={errors?.organization}
            hint={words.organizationHint}
            maxLength={120}
            autoComplete="off"
          />
        </div>

        <AdminField
          label="Period"
          name="period"
          required
          defaultValue={entry?.period}
          error={errors?.period}
          hint="Free text, so any style works: 2023 to Present, Jan 2022 - Mar 2024, or a single year."
          maxLength={60}
          autoComplete="off"
        />

        <AdminField
          label="Description"
          name="description"
          multiline
          rows={4}
          defaultValue={entry?.description}
          error={errors?.description}
          hint="A short summary shown under the title."
          maxLength={600}
        />

        <AdminField
          label="Highlights"
          name="highlights"
          multiline
          rows={6}
          defaultValue={entry?.highlights.join("\n")}
          error={errors?.highlights}
          hint="One achievement or topic per line. Shown as a bullet list. Up to 12 lines."
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="status" className="mb-2 block text-sm font-medium text-[var(--color-text)]">
              Status
            </label>
            <select
              id="status"
              name="status"
              defaultValue={entry?.status ?? "DRAFT"}
              className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)]"
            >
              <option value="DRAFT">Draft (hidden)</option>
              <option value="PUBLISHED">Published (visible)</option>
            </select>
          </div>
          <div>
            <label htmlFor="sortOrder" className="mb-2 block text-sm font-medium text-[var(--color-text)]">
              Order
            </label>
            <input
              id="sortOrder"
              name="sortOrder"
              type="number"
              inputMode="numeric"
              min={0}
              max={9999}
              step={1}
              defaultValue={entry?.sortOrder ?? 0}
              aria-invalid={errors?.sortOrder ? true : undefined}
              aria-describedby="sortOrder-hint"
              className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)]"
            />
            <p id="sortOrder-hint" className="mt-1.5 text-xs text-[var(--color-text-subtle)]">
              Smaller numbers come first within Experience or Education.
            </p>
            {errors?.sortOrder && <p className="mt-1.5 text-sm text-danger">{errors.sortOrder}</p>}
          </div>
        </div>

        {state.error && (
          <p role="alert" className="flex items-center gap-2 text-sm text-danger">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {state.error}
          </p>
        )}
      </GlassCard>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button type="submit" loading={pending} className="w-full sm:w-auto">
          {isEditing ? "Save changes" : "Create entry"}
        </Button>
        <Button href="/admin/experience" variant="secondary" className="w-full sm:w-auto">
          Cancel
        </Button>
      </div>
    </form>
  );
}
