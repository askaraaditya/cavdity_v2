"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, ExternalLink, RotateCcw, Save, Search, Undo2, UserRound } from "lucide-react";
import Link from "next/link";
import { COPY_FIELDS, COPY_GROUPS } from "@/lib/copy/registry";
import type { CopyField, CopyGroup, CopyKind } from "@/lib/copy/types";
import { validateCopyValues } from "@/lib/copy/validate";
import { resetAllCopy, saveCopy, type CopyActionState } from "@/lib/actions/copy";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/GlassCard";

const GROUPS: readonly CopyGroup[] = COPY_GROUPS;

const DEFAULTS: Readonly<Record<string, string>> = Object.fromEntries(COPY_FIELDS.map((field) => [field.key, field.default]));

const initialState: CopyActionState = {};

/** Fields this long or of these kinds take the whole row; short lines sit two to a row. */
const WIDE_LIMIT = 80;
const WIDE_KINDS: readonly CopyKind[] = ["text", "paragraphs"];

const INPUT_TYPE: Partial<Record<CopyKind, React.HTMLInputTypeAttribute>> = {
  url: "url",
  email: "email",
  phone: "tel",
};

const INPUT_CLASS =
  "min-h-11 w-full rounded-[var(--radius-md)] border bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)] transition-colors focus:border-primary";

function fieldId(key: string): string {
  return `copy-${key.replace(".", "-")}`;
}

function groupAnchor(id: string): string {
  return `copy-group-${id}`;
}

function isWide(field: CopyField): boolean {
  return WIDE_KINDS.includes(field.kind) || field.max > WIDE_LIMIT;
}

interface FieldRowProps {
  field: CopyField;
  value: string;
  error: string | undefined;
  onChange: (key: string, value: string) => void;
}

/**
 * One editable text: label, the input that suits its kind, a live character
 * count, the placeholders it understands and a button that puts the default
 * back. Memoised, so typing in one field does not redraw the other hundred.
 */
const FieldRow = React.memo(function FieldRow({ field, value, error, onChange }: FieldRowProps) {
  const id = fieldId(field.key);
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const edited = value !== field.default;
  const describedBy = [field.hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;
  const tooLong = value.length > field.max;
  const multiline = field.kind === "paragraphs" || (field.kind === "text" && field.max > WIDE_LIMIT);

  const shared = {
    id,
    name: field.key,
    value,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    autoComplete: "off",
    spellCheck: field.kind === "line" || field.kind === "text" || field.kind === "paragraphs",
    className: cn(INPUT_CLASS, error ? "border-danger" : "border-[var(--color-border)]", multiline && "resize-y"),
  };

  return (
    <div className={cn(isWide(field) && "md:col-span-2")}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <label htmlFor={id} className="flex flex-wrap items-center gap-x-2 text-sm font-medium text-[var(--color-text)]">
          {field.label}
          {field.optional && <span className="font-normal text-[var(--color-text-subtle)]">(optional)</span>}
          {edited && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-link">Edited</span>}
        </label>
        {edited && (
          <button
            type="button"
            onClick={() => onChange(field.key, field.default)}
            aria-label={`Reset ${field.label} to its default text`}
            className="-my-3.5 inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-sm)] px-2 py-3.5 text-xs font-medium text-link hover:underline"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Reset
          </button>
        )}
      </div>

      {multiline ? (
        <textarea
          {...shared}
          rows={field.kind === "paragraphs" ? 10 : 3}
          onChange={(event) => onChange(field.key, field.kind === "text" ? event.target.value.replace(/\s*\n+\s*/g, " ") : event.target.value)}
        />
      ) : (
        <input
          {...shared}
          type={INPUT_TYPE[field.kind] ?? "text"}
          inputMode={field.kind === "phone" ? "tel" : undefined}
          onChange={(event) => onChange(field.key, event.target.value.replace(/\s*\n+\s*/g, " "))}
        />
      )}

      <div className="mt-1.5 flex items-start justify-between gap-3 text-xs text-[var(--color-text-subtle)]">
        <div className="min-w-0 space-y-1">
          {field.hint && (
            <p id={hintId} className="[overflow-wrap:anywhere]">
              {field.hint}
            </p>
          )}
          {field.tokens && field.tokens.length > 0 && (
            <p>
              Placeholders:{" "}
              {field.tokens.map((token, index) => (
                <React.Fragment key={token}>
                  {index > 0 && " "}
                  <code className="rounded bg-[var(--color-border)] px-1 py-0.5">{`{${token}}`}</code>
                </React.Fragment>
              ))}
            </p>
          )}
          {edited && <p className="[overflow-wrap:anywhere]">Default: {field.default === "" ? "(blank)" : field.default}</p>}
        </div>
        <span aria-hidden="true" className={cn("shrink-0 tabular-nums", tooLong && "font-semibold text-danger")}>
          {value.length}/{field.max}
        </span>
      </div>
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
});

interface ContentFormProps {
  /** What every text says right now: the saved override, or the default where none is saved. */
  initialValues: Record<string, string>;
  /** Only a Super Admin may put every text back to its default. */
  canResetAll: boolean;
}

/**
 * The editor for every word on the public site. Texts are grouped by where
 * they appear and can be searched. The same checks the server runs are run
 * here while typing, so a mistake is explained before it can be saved. Saving
 * writes only the texts that changed, and the site (including pages that are
 * already open) shows them within seconds.
 */
export function ContentForm({ initialValues, canResetAll }: ContentFormProps) {
  const router = useRouter();
  const [values, setValues] = React.useState<Record<string, string>>(initialValues);
  const [saved, setSaved] = React.useState<Record<string, string>>(initialValues);
  const [query, setQuery] = React.useState("");
  const deferredQuery = React.useDeferredValue(query);
  const [confirmingReset, setConfirmingReset] = React.useState(false);
  const searchId = React.useId();
  const jumpId = React.useId();

  const [saveState, saveAction, savePending] = useActionState(saveCopy, initialState);
  const [resetState, resetAction, resetPending] = useActionState(resetAllCopy, initialState);

  // A finished save: the values the server stored are now what the site shows.
  const [handledSave, setHandledSave] = React.useState<number | undefined>(undefined);
  if (saveState.success && saveState.values && saveState.attempt !== handledSave) {
    setHandledSave(saveState.attempt);
    setSaved(saveState.values);
  }
  React.useEffect(() => {
    if (saveState.success) router.refresh();
  }, [saveState, router]);

  // A finished reset: every text is back to its default.
  const [handledReset, setHandledReset] = React.useState<number | undefined>(undefined);
  if (resetState.success && resetState.attempt !== handledReset) {
    setHandledReset(resetState.attempt);
    setValues(DEFAULTS);
    setSaved(DEFAULTS);
    setConfirmingReset(false);
  }
  React.useEffect(() => {
    if (resetState.success) router.refresh();
  }, [resetState, router]);

  const handleChange = React.useCallback((key: string, next: string) => {
    setValues((current) => (current[key] === next ? current : { ...current, [key]: next }));
  }, []);

  const checked = React.useMemo(() => validateCopyValues(values), [values]);
  const clientErrors = checked.errors;
  const errors = React.useMemo(() => ({ ...saveState.fieldErrors, ...clientErrors }), [saveState.fieldErrors, clientErrors]);
  const errorCount = Object.keys(clientErrors).length;

  // Compared after tidying (trimmed ends, no stray line breaks), the way the server stores them.
  const unsavedCount = React.useMemo(
    () => COPY_FIELDS.filter((field) => checked.values[field.key] !== saved[field.key]).length,
    [checked, saved],
  );
  const dirty = unsavedCount > 0;

  const needle = deferredQuery.trim().toLowerCase();
  const visibleGroups = React.useMemo(() => {
    return GROUPS.map((group) => ({
      group,
      fields: group.fields.filter(
        (field) =>
          needle === "" || [field.label, field.hint ?? "", field.key, values[field.key]].join(" ").toLowerCase().includes(needle),
      ),
    })).filter((entry) => entry.fields.length > 0);
  }, [needle, values]);
  const visibleCount = visibleGroups.reduce((total, entry) => total + entry.fields.length, 0);

  const editedByGroup = React.useMemo(
    () => new Map(GROUPS.map((group) => [group.id, group.fields.filter((field) => values[field.key] !== field.default).length])),
    [values],
  );

  const error = saveState.error ?? resetState.error;

  function discard() {
    setValues(saved);
  }

  return (
    <div className="xl:grid xl:grid-cols-[14rem_minmax(0,1fr)] xl:items-start xl:gap-8">
      {/* Group index: a sticky list on wide screens, a select on small ones. */}
      <aside className="mb-6 xl:sticky xl:top-6 xl:mb-0">
        <div className="xl:hidden">
          <label htmlFor={jumpId} className="mb-2 block text-sm font-medium text-[var(--color-text)]">
            Jump to a group
          </label>
          <select
            id={jumpId}
            defaultValue=""
            onChange={(event) => {
              if (event.target.value) window.location.hash = event.target.value;
            }}
            className={cn(INPUT_CLASS, "border-[var(--color-border)]")}
          >
            <option value="" disabled>
              Choose where the text appears
            </option>
            {GROUPS.map((group) => (
              <option key={group.id} value={groupAnchor(group.id)}>
                {group.label}
              </option>
            ))}
          </select>
        </div>
        <nav aria-label="Text groups" className="hidden xl:block">
          <ul className="space-y-0.5">
            {GROUPS.map((group) => {
              const edited = editedByGroup.get(group.id) ?? 0;
              return (
                <li key={group.id}>
                  <a
                    href={`#${groupAnchor(group.id)}`}
                    className="flex items-center justify-between gap-2 rounded-[var(--radius-md)] px-3 py-2 text-sm text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-border)] hover:text-[var(--color-text)]"
                  >
                    <span className="truncate">{group.label}</span>
                    {edited > 0 && (
                      <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-link">{edited}</span>
                    )}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      <div className="min-w-0 space-y-6">
        <GlassCard className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-sm text-[var(--color-text-muted)]">
            <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-link" aria-hidden="true" />
            <span>
              Your name, role, tagline and photo are edited on the{" "}
              <Link href="/admin/profile" className="font-medium text-link hover:underline">
                Profile page
              </Link>
              . Experience and education entries are on the{" "}
              <Link href="/admin/experience" className="font-medium text-link hover:underline">
                Experience page
              </Link>
              .
            </span>
          </p>
        </GlassCard>

        <div className="relative">
          <label htmlFor={searchId} className="sr-only">
            Search texts
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-subtle)]"
            aria-hidden="true"
          />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by word, label or place, for example tagline or footer"
            autoComplete="off"
            className={cn(INPUT_CLASS, "border-[var(--color-border)] pl-10")}
          />
          <p role="status" className="mt-2 text-xs text-[var(--color-text-subtle)]">
            {needle === "" ? `${COPY_FIELDS.length} texts in ${GROUPS.length} groups.` : `Showing ${visibleCount} of ${COPY_FIELDS.length} texts.`}
          </p>
        </div>

        <form action={saveAction} noValidate className="space-y-6">
          {visibleGroups.map(({ group, fields }) => (
            <section
              key={group.id}
              id={groupAnchor(group.id)}
              aria-labelledby={`${groupAnchor(group.id)}-title`}
              className="scroll-mt-6"
            >
              <GlassCard className="space-y-6">
                <header>
                  <h2 id={`${groupAnchor(group.id)}-title`} className="font-display text-lg font-semibold">
                    {group.label}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--color-text-muted)]">{group.description}</p>
                </header>
                <div className="grid grid-cols-1 gap-x-5 gap-y-6 md:grid-cols-2">
                  {fields.map((field) => (
                    <FieldRow key={field.key} field={field} value={values[field.key]} error={errors[field.key]} onChange={handleChange} />
                  ))}
                </div>
              </GlassCard>
            </section>
          ))}

          {visibleGroups.length === 0 && (
            <p role="status" className="rounded-[var(--radius-xl)] border border-dashed border-[var(--color-border-strong)]/40 px-6 py-10 text-center text-sm text-[var(--color-text-muted)]">
              No text matches &ldquo;{deferredQuery.trim()}&rdquo;. Try another word.
            </p>
          )}

          {/* Texts hidden by the search still have to be saved with the rest, so they travel as hidden fields. */}
          {GROUPS.flatMap((group) => group.fields)
            .filter((field) => !visibleGroups.some((entry) => entry.fields.includes(field)))
            .map((field) => (
              <input key={field.key} type="hidden" name={field.key} value={values[field.key]} />
            ))}

          {/* Status and actions stay in view while scrolling through a long form. */}
          <div className="sticky bottom-4 z-20">
            <GlassCard className="space-y-3 shadow-[var(--shadow-glass)]">
              {error && (
                <p role="alert" className="flex items-center gap-2 text-sm text-danger">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {error}
                </p>
              )}
              {errorCount > 0 && (
                <p role="alert" className="flex items-center gap-2 text-sm text-danger">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {errorCount === 1 ? "1 text needs a change before you can save." : `${errorCount} texts need a change before you can save.`}
                </p>
              )}
              {saveState.success && !dirty && errorCount === 0 && (
                <p role="status" className="flex items-center gap-2 text-sm text-success">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {saveState.changed === 0
                    ? "Nothing to change: the site already shows these texts."
                    : `Saved ${saveState.changed} ${saveState.changed === 1 ? "text" : "texts"}. The site shows them now, and open pages update within seconds.`}
                </p>
              )}
              {resetState.success && !dirty && (
                <p role="status" className="flex items-center gap-2 text-sm text-success">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Every text is back to its default.
                </p>
              )}
              {dirty && errorCount === 0 && (
                <p role="status" className="text-sm text-[var(--color-text-muted)]">
                  {unsavedCount === 1 ? "1 text has" : `${unsavedCount} texts have`} changes that are not saved yet.
                </p>
              )}

              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Button type="submit" loading={savePending} disabled={savePending || !dirty || errorCount > 0} className="w-full sm:w-auto">
                  <Save className="h-4 w-4" aria-hidden="true" />
                  Save texts
                </Button>
                <Button type="button" variant="ghost" onClick={discard} disabled={savePending || !dirty} className="w-full sm:w-auto">
                  <Undo2 className="h-4 w-4" aria-hidden="true" />
                  Discard changes
                </Button>
                <Button href="/" variant="secondary" target="_blank" rel="noopener noreferrer" className="w-full sm:w-auto">
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Open the site
                </Button>
              </div>
            </GlassCard>
          </div>
        </form>

        {canResetAll && (
          <GlassCard className="space-y-3">
            <h2 className="font-display text-lg font-semibold">Start over</h2>
            <p className="text-sm text-[var(--color-text-muted)]">
              Puts every text on this page back to the default it shipped with. Your projects, skills, experience, testimonials and
              profile are not touched.
            </p>
            <form action={resetAction} className="flex flex-wrap items-center gap-3">
              {confirmingReset ? (
                <>
                  <span className="text-sm text-[var(--color-text)]">Reset all texts to their defaults?</span>
                  <Button type="submit" variant="secondary" size="sm" loading={resetPending} disabled={resetPending}>
                    Yes, reset everything
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmingReset(false)} disabled={resetPending}>
                    Cancel
                  </Button>
                </>
              ) : (
                <Button type="button" variant="secondary" size="sm" onClick={() => setConfirmingReset(true)}>
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Reset all texts
                </Button>
              )}
            </form>
          </GlassCard>
        )}
      </div>
    </div>
  );
}
