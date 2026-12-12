"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { AdminField } from "@/components/admin/AdminField";
import { AssetCheckResult, IssueList } from "@/components/admin/AssetCheckResult";
import { AssetSourceFields } from "@/components/admin/AssetSourceFields";
import { useToast } from "@/components/admin/ToastProvider";
import { useAssetCheck } from "@/components/admin/use-asset-check";
import { replaceAssetContent, type AssetActionResult } from "@/lib/actions/assets";
import { ASSET_LIMITS } from "@/lib/assets/limits";

type Failure = Extract<AssetActionResult, { ok: false }>;

interface AssetReplaceFormProps {
  id: string;
  /** A replacement must be the same kind as the file it replaces. */
  kind: "SVG" | "PNG";
  allowedHosts: readonly string[];
}

export function AssetReplaceForm({ id, kind, allowedHosts }: AssetReplaceFormProps) {
  const router = useRouter();
  const toast = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);
  const check = useAssetCheck(formRef);
  const [saving, startSaving] = React.useTransition();
  const [failure, setFailure] = React.useState<Failure | null>(null);
  // Bumped after a replacement so the source fields start empty again.
  const [round, setRound] = React.useState(0);

  const wrongKind = check.view?.ok === true && check.view.kind !== kind;
  const ready = check.view?.ok === true && !wrongKind;

  function replace() {
    const form = formRef.current;
    if (!form || !ready) return;
    const data = new FormData(form);
    setFailure(null);
    startSaving(async () => {
      try {
        const outcome = await replaceAssetContent(id, data);
        if (outcome.ok) {
          toast({ title: outcome.message, tone: "success" });
          check.clear();
          setRound((value) => value + 1);
          router.refresh();
        } else {
          setFailure(outcome);
        }
      } catch {
        setFailure({ ok: false, error: "The picture could not be replaced. Check your connection and try again." });
      }
    });
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        replace();
      }}
      className="space-y-5"
    >
      <AssetSourceFields
        key={round}
        idPrefix="replace"
        allowedHosts={allowedHosts}
        onChange={() => {
          check.clear();
          setFailure(null);
        }}
      />
      <div>
        <Button type="button" variant="secondary" loading={check.checking} onClick={() => check.run()}>
          Check and preview
        </Button>
      </div>
      <div aria-live="polite">{check.view && <AssetCheckResult view={check.view} />}</div>

      {wrongKind && (
        <p role="alert" className="flex items-center gap-2 text-sm text-danger">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          This asset is {kind === "SVG" ? "an SVG" : "a PNG"}. Choose {kind === "SVG" ? "an SVG" : "a PNG"} file, or add a new asset instead.
        </p>
      )}

      <AdminField
        key={`note-${round}`}
        label="Note about this change"
        name="note"
        maxLength={ASSET_LIMITS.noteMax}
        hint="Kept with the old picture under Versions, so you can tell them apart."
      />

      {failure && (
        <div role="alert" className="space-y-2">
          <p className="flex items-center gap-2 text-sm text-danger">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {failure.error}
          </p>
          {failure.issues && <IssueList issues={failure.issues} />}
        </div>
      )}

      <Button type="submit" loading={saving} disabled={!ready}>
        Replace picture
      </Button>
    </form>
  );
}
