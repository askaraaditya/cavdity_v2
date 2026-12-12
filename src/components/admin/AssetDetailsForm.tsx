"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { AssetDetailsFields, type AssetDetailsDefaults } from "@/components/admin/AssetDetailsFields";
import { useToast } from "@/components/admin/ToastProvider";
import { updateAssetDetails, type AssetActionResult } from "@/lib/actions/assets";

type Failure = Extract<AssetActionResult, { ok: false }>;

export function AssetDetailsForm({ id, defaults }: { id: string; defaults: AssetDetailsDefaults }) {
  const router = useRouter();
  const toast = useToast();
  const [saving, startSaving] = React.useTransition();
  const [failure, setFailure] = React.useState<Failure | null>(null);

  function save(form: HTMLFormElement) {
    const data = new FormData(form);
    setFailure(null);
    startSaving(async () => {
      try {
        const outcome = await updateAssetDetails(id, data);
        if (outcome.ok) {
          toast({ title: outcome.message, tone: "success" });
          router.refresh();
        } else {
          setFailure(outcome);
        }
      } catch {
        setFailure({ ok: false, error: "The details could not be saved. Check your connection and try again." });
      }
    });
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save(event.currentTarget);
      }}
      className="space-y-5"
    >
      <AssetDetailsFields defaults={defaults} errors={failure?.fieldErrors} />
      {failure && (
        <p role="alert" className="flex items-center gap-2 text-sm text-danger">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {failure.error}
        </p>
      )}
      <Button type="submit" loading={saving}>
        Save details
      </Button>
    </form>
  );
}
