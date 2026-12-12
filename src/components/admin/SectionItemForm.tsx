"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/GlassCard";
import { AdminField } from "@/components/admin/AdminField";
import { IconPicker } from "@/components/admin/IconPicker";
import { createSectionItem, updateSectionItem, type SectionItemFormState } from "@/lib/actions/sections";
import { SECTION_ADMIN, type SectionKindName } from "@/lib/section-admin";
import type { SectionItem } from "@/db/schema";

const initialState: SectionItemFormState = {};

interface SectionItemFormProps {
  kind: SectionKindName;
  item?: SectionItem;
}

/**
 * The one form behind Services, Pricing, Process and FAQ. Which fields it
 * shows, and what they are called, comes from SECTION_ADMIN, so each section
 * gets only the inputs that mean something for it.
 */
export function SectionItemForm({ kind, item }: SectionItemFormProps) {
  const router = useRouter();
  const config = SECTION_ADMIN[kind];
  const isEditing = !!item;
  const action = isEditing ? updateSectionItem.bind(null, item.id) : createSectionItem.bind(null, kind);
  const [state, formAction, pending] = useActionState(action, initialState);
  const listHref = `/admin/${config.path}`;

  React.useEffect(() => {
    if (state.success) {
      router.push(listHref);
      router.refresh();
    }
  }, [state.success, router, listHref]);

  return (
    <form action={formAction} className="space-y-5">
      <GlassCard className="space-y-5">
        <AdminField
          label={config.titleLabel}
          name="title"
          required
          maxLength={120}
          defaultValue={item?.title}
          error={state.fieldErrors?.title}
          hint={config.titleHint}
        />
        <AdminField
          label={config.bodyLabel}
          name="body"
          multiline
          rows={5}
          required={config.bodyRequired}
          maxLength={1200}
          defaultValue={item?.body}
          error={state.fieldErrors?.body}
          hint={config.bodyHint}
        />

        {config.meta && (
          <AdminField
            label={config.meta.label}
            name="meta"
            maxLength={60}
            defaultValue={item?.meta}
            error={state.fieldErrors?.meta}
            hint={config.meta.hint}
            placeholder={config.meta.placeholder}
          />
        )}

        {config.points && (
          <AdminField
            label={config.points.label}
            name="points"
            multiline
            rows={5}
            defaultValue={item?.points.join("\n")}
            error={state.fieldErrors?.points}
            hint={config.points.hint}
          />
        )}

        {config.icon && <IconPicker value={item?.icon ?? null} slot="section" itemName={item?.title} idPrefix="section-icon" error={state.fieldErrors?.icon} />}

        {config.cta && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <AdminField
              label="Button label"
              name="ctaLabel"
              maxLength={40}
              defaultValue={item?.ctaLabel}
              error={state.fieldErrors?.ctaLabel}
              hint="Blank shows no button."
              placeholder="Choose this plan"
            />
            <AdminField
              label="Button link"
              name="ctaUrl"
              maxLength={300}
              defaultValue={item?.ctaUrl}
              error={state.fieldErrors?.ctaUrl}
              hint="An https:// link, a mailto: link or #contact. Blank goes to the contact section."
              placeholder="#contact"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-6">
          {config.highlight && (
            <label className="flex items-start gap-2 text-sm font-medium text-[var(--color-text)]">
              <input type="checkbox" name="highlighted" defaultChecked={item?.highlighted} className="mt-0.5 h-4 w-4 rounded border-[var(--color-border)] accent-primary" />
              <span>
                {config.highlight.label}
                <span className="block text-xs font-normal text-[var(--color-text-subtle)]">{config.highlight.hint}</span>
              </span>
            </label>
          )}

          <div>
            <label htmlFor="status" className="sr-only">
              Status
            </label>
            <select
              id="status"
              name="status"
              defaultValue={item?.status ?? "DRAFT"}
              className="min-h-11 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-sm text-[var(--color-text)]"
            >
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
            </select>
          </div>
        </div>

        {state.error && (
          <p role="alert" className="flex items-center gap-2 text-sm text-danger">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {state.error}
          </p>
        )}
      </GlassCard>

      <div className="flex items-center gap-3">
        <Button type="submit" loading={pending}>
          {isEditing ? "Save changes" : `Create ${config.singular}`}
        </Button>
        <Button href={listHref} variant="secondary">
          Cancel
        </Button>
      </div>
    </form>
  );
}
