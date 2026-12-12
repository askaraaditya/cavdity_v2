"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { History } from "lucide-react";
import { useToast } from "@/components/admin/ToastProvider";
import { restoreAssetVersion } from "@/lib/actions/assets";

export interface AssetVersionRow {
  id: string;
  version: number;
  note: string;
  /** Already formatted by the server, so the time zone is the same for everyone. */
  savedAt: string;
  size: string;
  dimensions: string;
}

/**
 * The earlier pictures of an asset. Bringing one back keeps what is live now
 * as a new version first, so a restore can itself be undone.
 */
export function AssetVersions({ assetId, versions }: { assetId: string; versions: readonly AssetVersionRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [pendingId, setPendingId] = React.useState<string | null>(null);

  if (versions.length === 0) {
    return <p className="text-sm text-[var(--color-text-muted)]">No earlier versions yet. The current picture is kept here whenever it is replaced.</p>;
  }

  async function restore(versionId: string) {
    setPendingId(versionId);
    try {
      const outcome = await restoreAssetVersion(assetId, versionId);
      toast(outcome.ok ? { title: outcome.message, tone: "success" } : { title: "Could not restore", description: outcome.error, tone: "error" });
      if (outcome.ok) router.refresh();
    } catch {
      toast({ title: "Could not restore", description: "Check your connection and try again.", tone: "error" });
    } finally {
      setPendingId(null);
    }
  }

  return (
    <ul className="divide-y divide-[var(--color-border)]">
      {versions.map((entry) => (
        <li key={entry.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="min-w-0">
            <p className="text-sm font-medium">
              Version {entry.version}
              <span className="ml-2 font-normal text-[var(--color-text-subtle)]">{entry.savedAt}</span>
            </p>
            <p className="text-xs text-[var(--color-text-muted)] [overflow-wrap:anywhere]">
              {entry.dimensions}, {entry.size}
              {entry.note ? `, ${entry.note}` : ""}
            </p>
          </div>
          <button
            type="button"
            disabled={pendingId !== null}
            onClick={() => void restore(entry.id)}
            aria-label={`Restore version ${entry.version}`}
            className="flex items-center gap-1.5 rounded-[var(--radius-md)] px-3 py-1.5 text-sm font-medium text-link hover:bg-[var(--color-border)] disabled:opacity-50"
          >
            <History className="h-4 w-4" aria-hidden="true" />
            {pendingId === entry.id ? "Restoring" : "Restore"}
          </button>
        </li>
      ))}
    </ul>
  );
}
