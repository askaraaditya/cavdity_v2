"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/GlassCard";
import { AssetCheckResult, IssueList } from "@/components/admin/AssetCheckResult";
import { AssetDetailsFields } from "@/components/admin/AssetDetailsFields";
import { AssetSourceFields } from "@/components/admin/AssetSourceFields";
import { useToast } from "@/components/admin/ToastProvider";
import { useAssetCheck } from "@/components/admin/use-asset-check";
import { createAsset, type AnalysisView, type AssetActionResult } from "@/lib/actions/assets";

type Failure = Extract<AssetActionResult, { ok: false }>;

/** Fills an empty field with a suggestion from the check, without touching what the admin already typed. */
function fillIfEmpty(form: HTMLFormElement, field: string, value: string) {
  const element = form.elements.namedItem(field);
  if ((element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) && element.value.trim() === "") {
    element.value = value;
  }
}

export function AssetCreateForm({ allowedHosts }: { allowedHosts: readonly string[] }) {
  const router = useRouter();
  const toast = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);
  const check = useAssetCheck(formRef);
  const [saving, startSaving] = React.useTransition();
  const [failure, setFailure] = React.useState<Failure | null>(null);

  const ready = check.view?.ok === true;

  function onChecked(view: AnalysisView) {
    const form = formRef.current;
    if (!form || !view.ok) return;
    fillIfEmpty(form, "name", view.suggestedName);
    fillIfEmpty(form, "sourceNote", view.sourceNote);
  }

  function save() {
    const form = formRef.current;
    if (!form || !ready) return;
    const data = new FormData(form);
    setFailure(null);
    startSaving(async () => {
      try {
        const outcome = await createAsset(data);
        if (outcome.ok) {
          toast({ title: outcome.message, tone: "success" });
          router.push(`/admin/assets/${outcome.id}`);
        } else {
          setFailure(outcome);
        }
      } catch {
        setFailure({ ok: false, error: "The asset could not be saved. Check your connection and try again." });
      }
    });
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      className="space-y-5"
    >
      <GlassCard className="space-y-5">
        <h2 className="font-display text-lg font-semibold">1. Choose the picture</h2>
        <AssetSourceFields
          idPrefix="create"
          allowedHosts={allowedHosts}
          onChange={() => {
            check.clear();
            setFailure(null);
          }}
        />
        <div>
          <Button type="button" variant="secondary" loading={check.checking} onClick={() => check.run(onChecked)}>
            Check and preview
          </Button>
        </div>
        <div aria-live="polite">{check.view && <AssetCheckResult view={check.view} />}</div>
      </GlassCard>

      <GlassCard className="space-y-5">
        <h2 className="font-display text-lg font-semibold">2. Describe it</h2>
        <AssetDetailsFields
          defaults={{ name: "", category: "icon", tags: "", license: "", sourceNote: "", status: "DRAFT" }}
          errors={failure?.fieldErrors}
        />
      </GlassCard>

      {failure && (
        <div role="alert" className="space-y-2">
          <p className="flex items-center gap-2 text-sm text-danger">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {failure.error}
          </p>
          {failure.issues && <IssueList issues={failure.issues} />}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={saving} disabled={!ready}>
          Save asset
        </Button>
        <Button href="/admin/assets" variant="secondary">
          Cancel
        </Button>
        {!ready && <p className="text-xs text-[var(--color-text-subtle)]">Check the picture first. Saving is possible once it passes.</p>}
      </div>
    </form>
  );
}
