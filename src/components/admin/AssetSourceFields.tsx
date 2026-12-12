"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Where an asset comes from: a file, code pasted in, or an address. The three
 * ways end in the same server-side check. The radio group is a real set of
 * radio inputs, so its value travels in the form as `mode`.
 */

export type SourceMode = "file" | "paste" | "url";

const MODES: ReadonlyArray<{ value: SourceMode; label: string }> = [
  { value: "file", label: "Upload a file" },
  { value: "paste", label: "Paste code" },
  { value: "url", label: "Import from an address" },
];

interface AssetSourceFieldsProps {
  /** Hosts an address may point at, from the server's list. */
  allowedHosts: readonly string[];
  /** Called when anything the check depends on changes, so an old result is not mistaken for the new input. */
  onChange: () => void;
  /** Prefix for element ids, so two of these on one page do not clash. */
  idPrefix: string;
}

const FIELD =
  "w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)] transition-colors focus:border-primary";

export function AssetSourceFields({ allowedHosts, onChange, idPrefix }: AssetSourceFieldsProps) {
  const [mode, setMode] = React.useState<SourceMode>("file");
  const hintId = `${idPrefix}-hint`;

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="text-sm font-semibold">Source</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {MODES.map((option) => (
            <label key={option.value} className="relative cursor-pointer">
              <input
                type="radio"
                name="mode"
                value={option.value}
                checked={mode === option.value}
                onChange={() => {
                  setMode(option.value);
                  onChange();
                }}
                className="peer sr-only"
              />
              <span
                className={cn(
                  "block rounded-[var(--radius-full)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-4 py-2 text-sm font-medium transition-colors",
                  "hover:border-[var(--color-border-strong)] peer-checked:border-primary peer-checked:bg-primary/10 peer-checked:text-link",
                  "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--color-link)]",
                )}
              >
                {option.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {mode === "file" && (
        <div>
          <label htmlFor={`${idPrefix}-file`} className="mb-2 block text-sm font-medium">
            File
          </label>
          <input
            id={`${idPrefix}-file`}
            name="file"
            type="file"
            accept=".svg,.png,.jsx,.tsx,.vue,image/svg+xml,image/png"
            aria-describedby={hintId}
            onChange={onChange}
            className={cn(
              FIELD,
              "cursor-pointer file:mr-4 file:rounded-[var(--radius-full)] file:border-0 file:bg-primary file:px-4 file:py-1.5 file:text-sm file:font-medium file:text-on-primary",
            )}
          />
          <p id={hintId} className="mt-1.5 text-xs text-[var(--color-text-subtle)]">
            SVG, PNG, or a React (.jsx, .tsx) or Vue (.vue) component that only draws an SVG. The file is read as text and never run.
          </p>
        </div>
      )}

      {mode === "paste" && (
        <div>
          <label htmlFor={`${idPrefix}-text`} className="mb-2 block text-sm font-medium">
            SVG, JSX or Vue code
          </label>
          <textarea
            id={`${idPrefix}-text`}
            name="text"
            rows={9}
            spellCheck={false}
            autoComplete="off"
            aria-describedby={hintId}
            onChange={onChange}
            className={cn(FIELD, "resize-y font-mono text-xs")}
          />
          <p id={hintId} className="mt-1.5 text-xs text-[var(--color-text-subtle)]">
            Paste the drawing only. Code is read as text: scripts, event handlers and anything that loads from outside are refused.
          </p>
        </div>
      )}

      {mode === "url" && (
        <div>
          <label htmlFor={`${idPrefix}-url`} className="mb-2 block text-sm font-medium">
            Address of an SVG or PNG file
          </label>
          <input
            id={`${idPrefix}-url`}
            name="url"
            type="url"
            inputMode="url"
            autoComplete="off"
            aria-describedby={hintId}
            onChange={onChange}
            className={FIELD}
          />
          <p id={hintId} className="mt-1.5 text-xs text-[var(--color-text-subtle)]">
            Direct link to the file, from one of these sources: {allowedHosts.join(", ")}. Check the licence on the page the file came from before you publish it.
          </p>
        </div>
      )}

      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input type="checkbox" name="themeColors" onChange={onChange} className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-primary)]" />
        <span>
          <span className="font-medium">Follow the template&apos;s text colour</span>
          <span className="block text-xs text-[var(--color-text-subtle)]">
            Redraws fixed colours in the text colour, so a single-colour icon fits every template and both colour modes. Leave it off for logos and artwork with several colours.
          </span>
        </span>
      </label>
    </div>
  );
}
