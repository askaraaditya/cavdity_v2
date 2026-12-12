"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { IconPicker } from "@/components/admin/IconPicker";
import { GlassCard } from "@/components/ui/GlassCard";
import { createSkillCategory, updateSkillCategory, type ActionState } from "@/lib/actions/skills";
import type { SkillCategory } from "@/db/schema";

const initialState: ActionState = {};

export function SkillCategoryForm({ category }: { category?: SkillCategory }) {
  const router = useRouter();
  const isEditing = !!category;
  const action = isEditing ? updateSkillCategory.bind(null, category.id) : createSkillCategory;
  const [state, formAction, pending] = useActionState(action, initialState);

  React.useEffect(() => {
    if (state.success) {
      router.push("/admin/skills");
      router.refresh();
    }
  }, [state.success, router]);

  return (
    <form action={formAction} className="space-y-5">
      <GlassCard className="space-y-5">
        <div>
          <label htmlFor="title" className="mb-2 block text-sm font-medium text-[var(--color-text)]">
            Title
          </label>
          <input
            id="title"
            name="title"
            type="text"
            required
            defaultValue={category?.title}
            aria-invalid={!!state.fieldErrors?.title}
            className={`w-full rounded-[var(--radius-md)] border bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)] transition-colors focus:border-primary ${
              state.fieldErrors?.title ? "border-danger" : "border-[var(--color-border)]"
            }`}
          />
          {state.fieldErrors?.title && <p className="mt-1.5 text-sm text-danger">{state.fieldErrors.title}</p>}
        </div>

        <div>
          <label htmlFor="description" className="mb-2 block text-sm font-medium text-[var(--color-text)]">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            required
            rows={2}
            defaultValue={category?.description}
            aria-invalid={!!state.fieldErrors?.description}
            className={`w-full resize-none rounded-[var(--radius-md)] border bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)] transition-colors focus:border-primary ${
              state.fieldErrors?.description ? "border-danger" : "border-[var(--color-border)]"
            }`}
          />
          {state.fieldErrors?.description && (
            <p className="mt-1.5 text-sm text-danger">{state.fieldErrors.description}</p>
          )}
        </div>

        <div>
          <p className="mb-2 block text-sm font-medium text-[var(--color-text)]">Icon</p>
          <IconPicker value={category?.icon ?? null} slot="category" itemName={category?.title} idPrefix="category-icon" error={state.fieldErrors?.icon} />
        </div>

        <div className="grid grid-cols-2 gap-5">
          <div>
            <label htmlFor="sortOrder" className="mb-2 block text-sm font-medium text-[var(--color-text)]">
              Sort order
            </label>
            <input
              id="sortOrder"
              name="sortOrder"
              type="number"
              defaultValue={category?.sortOrder ?? 0}
              className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)] focus:border-primary"
            />
          </div>
          <div>
            <label htmlFor="status" className="mb-2 block text-sm font-medium text-[var(--color-text)]">
              Status
            </label>
            <select
              id="status"
              name="status"
              defaultValue={category?.status ?? "DRAFT"}
              className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)]"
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
          {isEditing ? "Save changes" : "Create category"}
        </Button>
        <Button href="/admin/skills" variant="secondary">
          Cancel
        </Button>
      </div>
    </form>
  );
}
