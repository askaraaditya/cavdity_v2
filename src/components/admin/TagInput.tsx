"use client";

import * as React from "react";
import { Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";

const MAX_TAGS = 12;
const MAX_TAG_LENGTH = 40;
const MAX_SUGGESTIONS = 8;

interface TagInputProps {
  /** Form field name. The tags are submitted as one comma-separated value under this name. */
  name: string;
  label: string;
  defaultValue?: readonly string[];
  hint?: string;
  error?: string;
  /** Quick-add options (for example the skills already in the CMS). */
  suggestions?: readonly string[];
}

function normalise(raw: string): string {
  return raw.trim().replace(/\s+/g, " ").slice(0, MAX_TAG_LENGTH);
}

/**
 * Tag entry as removable chips. Enter or a comma adds the typed tag, Backspace
 * on an empty field removes the last one, pasted lists are split on commas.
 * Submission is unchanged from the plain text field it replaces: a single
 * hidden input carrying "a, b, c", which the server action already parses.
 */
export function TagInput({ name, label, defaultValue = [], hint, error, suggestions = [] }: TagInputProps) {
  const [tags, setTags] = React.useState<string[]>(() => [...defaultValue]);
  const [draft, setDraft] = React.useState("");
  const inputId = `${name}-input`;
  const describedBy = [hint ? `${name}-hint` : null, error ? `${name}-error` : null].filter(Boolean).join(" ") || undefined;

  const addTags = React.useCallback((raw: string) => {
    setTags((current) => {
      const next = [...current];
      for (const part of raw.split(",")) {
        const tag = normalise(part);
        if (!tag || next.length >= MAX_TAGS) continue;
        if (next.some((existing) => existing.toLowerCase() === tag.toLowerCase())) continue;
        next.push(tag);
      }
      return next;
    });
  }, []);

  function commitDraft() {
    if (draft.trim()) addTags(draft);
    setDraft("");
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      // Enter inside a form would submit it; here it means "add this tag".
      if (draft.trim() || event.key === ",") {
        event.preventDefault();
        commitDraft();
      }
    } else if (event.key === "Backspace" && draft === "" && tags.length > 0) {
      setTags((current) => current.slice(0, -1));
    }
  }

  const unusedSuggestions = suggestions
    .filter((suggestion) => !tags.some((tag) => tag.toLowerCase() === suggestion.toLowerCase()))
    .slice(0, MAX_SUGGESTIONS);
  const full = tags.length >= MAX_TAGS;

  return (
    <div>
      <label htmlFor={inputId} className="mb-2 block text-sm font-medium text-[var(--color-text)]">
        {label} <span className="font-normal text-[var(--color-text-subtle)]">(optional)</span>
      </label>

      <div
        className={cn(
          "flex min-h-11 flex-wrap items-center gap-2 rounded-[var(--radius-md)] border bg-[var(--color-bg-elevated)] px-3 py-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-[var(--color-link)]",
          error ? "border-danger" : "border-[var(--color-border)]",
        )}
      >
        {tags.map((tag) => (
          <span key={tag} className="ui-chip inline-flex items-center gap-1 py-1 pr-1 pl-3 text-xs font-medium text-[var(--color-text)]">
            {tag}
            {/* The icon stays small inside the chip; the invisible ::after grows the touch area to 44px. */}
            <button
              type="button"
              onClick={() => setTags((current) => current.filter((existing) => existing !== tag))}
              aria-label={`Remove ${tag}`}
              className="relative flex h-5 w-5 items-center justify-center rounded-full text-[var(--color-text-subtle)] hover:bg-[var(--color-border)] hover:text-[var(--color-text)] after:absolute after:-inset-3 after:content-['']"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          id={inputId}
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={commitDraft}
          onPaste={(event) => {
            const pasted = event.clipboardData.getData("text");
            if (pasted.includes(",")) {
              event.preventDefault();
              addTags(pasted);
            }
          }}
          disabled={full}
          maxLength={MAX_TAG_LENGTH}
          placeholder={full ? "Tag limit reached" : tags.length === 0 ? "Type a tag, press Enter" : "Add another"}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          autoComplete="off"
          // The wrapper draws the focus ring; the global :focus-visible outline would add a second box inside it.
          className="min-w-32 flex-1 bg-transparent py-1 text-sm text-[var(--color-text)] outline-none! disabled:cursor-not-allowed"
        />
      </div>

      <input type="hidden" name={name} value={tags.join(", ")} />

      {unusedSuggestions.length > 0 && !full && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-[var(--color-text-subtle)]">Quick add:</span>
          {unusedSuggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => addTags(suggestion)}
              className="ui-chip inline-flex items-center gap-1 px-2.5 py-1 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              {suggestion}
            </button>
          ))}
        </div>
      )}

      <p id={`${name}-hint`} className="mt-1.5 text-xs text-[var(--color-text-subtle)]">
        {hint ?? `Up to ${MAX_TAGS} tags. Press Enter or a comma to add one.`}
      </p>
      {error && (
        <p id={`${name}-error`} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
