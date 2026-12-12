"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Copy } from "lucide-react";
import { duplicateTemplate, type ManagerActionState } from "@/lib/actions/template-manager";
import { PRESET_NAME_MAX } from "@/lib/template-presets";
import type { Template } from "@/lib/appearance";
import { Button } from "@/components/ui/Button";
import { AdminField } from "@/components/admin/AdminField";

const INITIAL: ManagerActionState = {};

/**
 * Saves a named copy of this template's setup (page blocks, layouts and
 * section order). The design itself lives in code and is not copied, which
 * the text under the field says in plain words.
 */
export function DuplicateTemplateForm({ template, name }: { template: Template; name: string }) {
  const [state, formAction, pending] = useActionState(duplicateTemplate, INITIAL);
  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="template" value={template} />
      <AdminField
        label="Name of the copy"
        name="name"
        defaultValue={`${name} copy`}
        maxLength={PRESET_NAME_MAX}
        required
        hint="A copy keeps the page blocks, layouts and section order of this template under a name, so you can bring them back in one click. It does not create a new design: the colours, type and layouts stay the template's own."
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="secondary" loading={pending}>
          <Copy className="h-4 w-4" aria-hidden="true" />
          Duplicate setup
        </Button>
        <p role="status" aria-live="polite" className="text-sm">
          {state.success && (
            <span className="inline-flex items-center gap-1.5 text-success">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> {state.success}
            </span>
          )}
          {state.error && (
            <span className="inline-flex items-center gap-1.5 text-danger">
              <AlertCircle className="h-4 w-4" aria-hidden="true" /> {state.error}
            </span>
          )}
        </p>
      </div>
    </form>
  );
}
