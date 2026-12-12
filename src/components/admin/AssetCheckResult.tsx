"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, TriangleAlert } from "lucide-react";
import { AssetSurfaces } from "@/components/admin/AssetSurfaces";
import type { AnalysisView } from "@/lib/actions/assets";
import { renderSvgTree } from "@/lib/assets/svg-react";
import type { SvgIssue } from "@/lib/assets/svg-tree";

/**
 * What the check found: whether the file can be used, how it will look on a
 * light and a dark surface, and every note the checker made. The preview is
 * drawn from the cleaned tree the server sent back, never from the text that
 * was uploaded.
 */

function formatBytes(bytes: number): string {
  return bytes < 1024 ? `${bytes} bytes` : `${(bytes / 1024).toFixed(1)} KB`;
}

export function IssueList({ issues }: { issues: readonly SvgIssue[] }) {
  if (issues.length === 0) return null;
  return (
    <ul className="space-y-1.5 text-sm">
      {issues.map((issue, index) => (
        <li key={`${issue.code}-${index}`} className="flex items-start gap-2">
          {issue.level === "error" ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
          ) : (
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
          )}
          <span className="min-w-0 [overflow-wrap:anywhere]">
            <span className="sr-only">{issue.level === "error" ? "Problem: " : "Note: "}</span>
            {issue.message}
            {issue.line ? <span className="text-[var(--color-text-subtle)]"> (line {issue.line})</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function AssetCheckResult({ view }: { view: AnalysisView }) {
  const instance = React.useId().replace(/[^A-Za-z0-9_-]/g, "");

  if (!view.ok) {
    return (
      <div role="alert" className="space-y-3 rounded-[var(--radius-lg)] border border-danger/40 p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-danger">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          This file cannot be used
        </p>
        <IssueList issues={view.issues} />
      </div>
    );
  }

  const { summary } = view;
  const draw = (size: number, key: string): React.ReactNode =>
    view.kind === "SVG" ? (
      renderSvgTree(view.tree, { idPrefix: `pv-${instance}-${key}`, size })
    ) : (
      // eslint-disable-next-line @next/next/no-img-element -- a data: URL of the rebuilt PNG, shown only in this preview
      <img src={view.previewUrl} alt="" width={size} height={size} className="object-contain" />
    );

  return (
    <div role="status" className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-success">
        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        This file can be used
      </p>

      <AssetSurfaces draw={draw} />

      <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-[var(--color-text-subtle)]">Type</dt>
          <dd className="font-medium">{view.kind}</dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--color-text-subtle)]">Size</dt>
          <dd className="font-medium tabular-nums">
            {summary.width} × {summary.height} px
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--color-text-subtle)]">Stored as</dt>
          <dd className="font-medium">{formatBytes(summary.byteLength)}</dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--color-text-subtle)]">Colour</dt>
          <dd className="font-medium">{view.kind === "PNG" ? "Own colours" : summary.themeable ? "Follows the theme" : "Own colours"}</dd>
        </div>
      </dl>

      {summary.colors.length > 0 && (
        <ul aria-label="Colours in the file" className="flex flex-wrap gap-2">
          {summary.colors.map((colour) => (
            <li key={colour} className="flex items-center gap-1.5 rounded-[var(--radius-full)] border border-[var(--color-border)] px-2 py-0.5 text-xs">
              <svg aria-hidden="true" focusable="false" viewBox="0 0 12 12" width={12} height={12}>
                <circle cx={6} cy={6} r={5} fill={colour} stroke="currentColor" strokeOpacity={0.4} />
              </svg>
              <span className="tabular-nums">{colour}</span>
            </li>
          ))}
        </ul>
      )}

      {summary.strippedBytes > 0 && (
        <p className="text-xs text-[var(--color-text-muted)]">{formatBytes(summary.strippedBytes)} of hidden data (text, camera details, colour profile) was removed from the PNG.</p>
      )}
      {summary.syntax !== "svg" && summary.syntax !== "png" && (
        <p className="text-xs text-[var(--color-text-muted)]">Read from a {summary.syntax === "jsx" ? "React" : "Vue"} component as text. Nothing in it was run.</p>
      )}
      {view.sourceNote && <p className="text-xs text-[var(--color-text-muted)]">{view.sourceNote}</p>}

      <IssueList issues={view.issues} />
    </div>
  );
}
