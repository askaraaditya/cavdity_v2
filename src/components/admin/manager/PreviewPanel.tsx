"use client";

import * as React from "react";
import { ExternalLink, Monitor, Moon, Smartphone, Sun, Tablet } from "lucide-react";
import type { Template } from "@/lib/appearance";
import type { PreviewMode, PreviewPart } from "@/lib/preview-route";
import { cn } from "@/lib/utils";

export interface PreviewPartOption {
  value: PreviewPart;
  label: string;
}

type Device = "fit" | "tablet" | "mobile";

/** Literal class names so Tailwind sees them. "fit" is the width of the panel itself. */
const DEVICES: readonly { value: Device; label: string; width: string; icon: typeof Monitor }[] = [
  { value: "fit", label: "Desktop", width: "w-full", icon: Monitor },
  { value: "tablet", label: "Tablet, 768 px", width: "w-[768px] max-w-full", icon: Tablet },
  { value: "mobile", label: "Phone, 390 px", width: "w-[390px] max-w-full", icon: Smartphone },
];

const CONTROL =
  "inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-full)] border px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-link)]";

interface PreviewPanelProps {
  template: Template;
  parts: readonly PreviewPartOption[];
  /** Which part to start on. Defaults to the whole page. */
  initialPart?: PreviewPart;
  /** A short label for the frame title, so two panels on one page are told apart by a screen reader. */
  label?: string;
}

/**
 * The real page of one template inside a frame: the whole page, or one part of
 * it (hero, a section, contact, footer), light or dark, at desktop, tablet or
 * phone width. The frame loads /preview/<template>, which is admin-only and
 * draws the same components the public page does, so it is never a drawing of
 * the page. The frame's own width is its viewport, so the template's real
 * breakpoints apply.
 */
export function PreviewPanel({ template, parts, initialPart = "page", label }: PreviewPanelProps) {
  const [part, setPart] = React.useState<PreviewPart>(initialPart);
  const [mode, setMode] = React.useState<PreviewMode>("light");
  const [device, setDevice] = React.useState<Device>("fit");
  const selectId = React.useId();

  const query = new URLSearchParams({ mode });
  if (part !== "page") query.set("part", part);
  const src = `/preview/${template}?${query.toString()}`;
  const width = DEVICES.find((item) => item.value === device)?.width ?? "w-full";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor={selectId} className="mb-1 block text-xs font-medium text-[var(--color-text-subtle)]">
            Show
          </label>
          <select
            id={selectId}
            value={part}
            onChange={(event) => setPart(event.target.value as PreviewPart)}
            className="h-9 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-link)]"
          >
            {parts.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div role="group" aria-label="Colour mode" className="flex gap-1.5">
          {(["light", "dark"] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => setMode(value)}
              className={cn(CONTROL, mode === value ? "border-[var(--color-link)] text-link" : "border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]")}
            >
              {value === "light" ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
              {value === "light" ? "Light" : "Dark"}
            </button>
          ))}
        </div>

        <div role="group" aria-label="Screen width" className="flex gap-1.5">
          {DEVICES.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={device === item.value}
              onClick={() => setDevice(item.value)}
              className={cn(CONTROL, device === item.value ? "border-[var(--color-link)] text-link" : "border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]")}
            >
              <item.icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </button>
          ))}
        </div>

        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(CONTROL, "ms-auto border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]")}
        >
          Open in a tab
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>

      <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg)] p-2">
        <iframe
          key={src}
          title={`${label ?? template} preview, ${part === "page" ? "whole page" : part}, ${mode} mode`}
          src={src}
          loading="lazy"
          className={cn("mx-auto block h-[640px] rounded-[var(--radius-md)] border-0 bg-white", width)}
        />
      </div>
    </div>
  );
}
