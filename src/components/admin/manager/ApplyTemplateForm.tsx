"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Rocket } from "lucide-react";
import { applyTemplate, type ManagerActionState } from "@/lib/actions/template-manager";
import type { Template } from "@/lib/appearance";
import { Button } from "@/components/ui/Button";

const INITIAL: ManagerActionState = {};

interface ApplyTemplateFormProps {
  template: Template;
  name: string;
  /** True when this template is already the live one. */
  live: boolean;
}

/**
 * Puts the template on the live site. It changes what every visitor sees, so
 * the button says so; the layouts and page blocks the template was designed
 * around only come along when the box is ticked.
 */
export function ApplyTemplateForm({ template, name, live }: ApplyTemplateFormProps) {
  const [state, formAction, pending] = useActionState(applyTemplate, INITIAL);
  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="template" value={template} />
      <label className="flex items-start gap-2 text-sm text-[var(--color-text-muted)]">
        <input type="checkbox" name="applyRecommended" value="true" className="mt-1 h-4 w-4 accent-[var(--color-primary)]" />
        <span>Also use the navigation, projects and skills layouts, testimonials style and page blocks this template was designed around.</span>
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={pending}>
          <Rocket className="h-4 w-4" aria-hidden="true" />
          {live ? `Apply ${name} again` : `Apply ${name} to the live site`}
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
      <p className="text-xs text-[var(--color-text-subtle)]">This changes the public site for every visitor. Your content is not touched.</p>
    </form>
  );
}
