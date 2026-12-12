import * as React from "react";
import { cn } from "@/lib/utils";

type AdminFieldType = "text" | "email" | "url" | "tel" | "password";

interface AdminFieldProps {
  label: string;
  /** Form field name; also used to build the input id and aria ids. */
  name: string;
  /** Overrides the id (and the aria ids built from it) when the same name appears in more than one form on a page. */
  id?: string;
  defaultValue?: string | null;
  /** Validation message from the server action; marks the field invalid. */
  error?: string;
  /** Helper text shown under the input. */
  hint?: string;
  placeholder?: string;
  required?: boolean;
  type?: AdminFieldType;
  /** Render a textarea instead of a single-line input. */
  multiline?: boolean;
  rows?: number;
  maxLength?: number;
  autoComplete?: string;
  /** Keyboard a phone shows, for codes and other short numeric input. */
  inputMode?: "text" | "numeric";
}

/**
 * One labelled admin form field, fully driven by props: single-line or
 * multiline, optional hint, optional error. It wires up the label,
 * `aria-invalid` and `aria-describedby` itself so every form that uses it
 * is accessible by default, and keeps a 44px minimum height so it is easy
 * to tap on a phone.
 */
export function AdminField({
  label,
  name,
  id,
  defaultValue,
  error,
  hint,
  placeholder,
  required = false,
  type = "text",
  multiline = false,
  rows = 3,
  maxLength,
  autoComplete,
  inputMode,
}: AdminFieldProps) {
  const fieldId = id ?? name;
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;

  const shared = {
    id: fieldId,
    name,
    defaultValue: defaultValue ?? "",
    placeholder,
    required,
    maxLength,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    className: cn(
      "min-h-11 w-full rounded-[var(--radius-md)] border bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)] transition-colors focus:border-primary",
      error ? "border-danger" : "border-[var(--color-border)]",
      multiline && "resize-none"
    ),
  };

  return (
    <div>
      <label htmlFor={fieldId} className="mb-2 block text-sm font-medium text-[var(--color-text)]">
        {label}
        {!required && <span className="font-normal text-[var(--color-text-subtle)]"> (optional)</span>}
      </label>
      {multiline ? (
        <textarea {...shared} rows={rows} />
      ) : (
        <input {...shared} type={type} autoComplete={autoComplete} inputMode={inputMode} />
      )}
      {hint && (
        <p id={hintId} className="mt-1.5 text-xs text-[var(--color-text-subtle)]">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
