"use client";

import * as React from "react";
import { Check } from "lucide-react";
import type { Option } from "@/lib/appearance";
import { cn } from "@/lib/utils";

/**
 * Form controls shared by the admin settings pages (Appearance and Templates):
 * a group of mutually exclusive choices drawn as cards, and an on/off switch.
 */

interface OptionGroupProps<T extends string> {
  legend: string;
  hint?: string;
  /** Radio group name, which is also the form field the server action reads. */
  name: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  thumb?: (option: Option<T>) => React.ReactNode;
  /** Tailwind grid-cols classes for the option grid. */
  columns: string;
  /** Hide the description and use tighter padding (short, self-explanatory options). */
  compact?: boolean;
}

/**
 * A group of mutually exclusive choices drawn as cards. Each card wraps a
 * real radio input, so the browser provides grouping, arrow-key movement
 * and form submission, while the card shows a thumbnail, the label and a
 * check mark (selection is never shown by colour alone).
 */
export function OptionGroup<T extends string>({
  legend,
  hint,
  name,
  options,
  value,
  onChange,
  thumb,
  columns,
  compact = false,
}: OptionGroupProps<T>) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold">{legend}</legend>
      {hint && <p className="mt-1 text-xs text-[var(--color-text-muted)]">{hint}</p>}
      <div className={cn("mt-3 grid gap-3", columns)}>
        {options.map((option) => (
          <label key={option.value} className="relative block cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span
              className={cn(
                "block h-full rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] transition-[box-shadow,border-color]",
                "hover:border-[var(--color-border-strong)] peer-checked:border-primary peer-checked:ring-2 peer-checked:ring-primary",
                "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--color-link)]",
                "p-3",
              )}
            >
              {thumb?.(option)}
              <span className={cn("flex items-center justify-between gap-2", thumb && "mt-2")}>
                <span className="text-sm font-semibold">{option.label}</span>
                {value === option.value && <Check className="h-4 w-4 shrink-0 text-link" aria-hidden="true" />}
              </span>
              {!compact && (
                <span className="mt-0.5 block text-xs leading-snug text-[var(--color-text-muted)]">{option.description}</span>
              )}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface SwitchFieldProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function SwitchField({ id, label, description, checked, onChange }: SwitchFieldProps) {
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;
  return (
    <div className="flex items-start justify-between gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4">
      <div className="min-w-0">
        <p id={labelId} className="text-sm font-semibold">
          {label}
        </p>
        <p id={descriptionId} className="mt-0.5 text-xs leading-snug text-[var(--color-text-muted)]">
          {description}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        id={id}
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={descriptionId}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 h-7 w-12 shrink-0 rounded-full border transition-colors duration-[var(--duration-base)]",
          checked ? "border-primary bg-primary" : "border-[var(--color-border-strong)] bg-[var(--color-border)]",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-[var(--color-bg-elevated)] shadow-[var(--shadow-xs)] transition-transform duration-[var(--duration-base)]",
            checked && "translate-x-5",
          )}
        />
        <span className="sr-only">{checked ? "On" : "Off"}</span>
      </button>
    </div>
  );
}
