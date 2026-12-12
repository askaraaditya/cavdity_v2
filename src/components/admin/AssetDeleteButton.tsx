"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { useToast } from "@/components/admin/ToastProvider";
import { deleteAsset } from "@/lib/actions/assets";

interface AssetDeleteButtonProps {
  id: string;
  name: string;
  /** How many skills and categories wear this file as their icon; they go back to the automatic icon. */
  usedBy: number;
}

/** Delete with a confirmation that says what else changes. Only offered to a Super Admin. */
export function AssetDeleteButton({ id, name, usedBy }: AssetDeleteButtonProps) {
  const router = useRouter();
  const toast = useToast();
  const [confirming, setConfirming] = React.useState(false);
  const [pending, setPending] = React.useState(false);

  async function remove() {
    setPending(true);
    try {
      const outcome = await deleteAsset(id);
      if (outcome.ok) {
        toast({ title: `Deleted "${name}"`, tone: "success" });
        router.push("/admin/assets");
        return;
      }
      toast({ title: "Could not delete", description: outcome.error, tone: "error" });
    } catch {
      toast({ title: "Could not delete", description: "Nothing was removed. Try again.", tone: "error" });
    }
    setPending(false);
    setConfirming(false);
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="flex items-center gap-1.5 text-sm font-medium text-[var(--color-text-muted)] hover:text-danger"
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
        Delete this asset
      </button>
    );
  }

  return (
    <div role="alertdialog" aria-label={`Delete ${name}`} className="space-y-3 rounded-[var(--radius-lg)] border border-danger/40 p-4">
      <p className="text-sm">
        Delete &quot;{name}&quot; and all its earlier versions?
        {usedBy > 0 ? ` It is the icon of ${usedBy} skill${usedBy === 1 ? "" : "s or categories"}, which go back to their automatic icon.` : ""}
      </p>
      <div className="flex items-center gap-4 text-sm">
        <button type="button" disabled={pending} onClick={() => void remove()} className="font-medium text-danger hover:underline disabled:opacity-50">
          {pending ? "Deleting" : "Yes, delete"}
        </button>
        <button type="button" disabled={pending} onClick={() => setConfirming(false)} className="font-medium text-[var(--color-text-muted)] hover:underline">
          Cancel
        </button>
      </div>
    </div>
  );
}
