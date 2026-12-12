"use client";

import * as React from "react";
import { useActionState } from "react";
import { Plus } from "lucide-react";
import { IconPicker } from "@/components/admin/IconPicker";
import { createSkill, type ActionState } from "@/lib/actions/skills";

const initialState: ActionState = {};

export function AddSkillForm({ categoryId }: { categoryId: string }) {
  const [state, formAction, pending] = useActionState(createSkill, initialState);
  const formRef = React.useRef<HTMLFormElement>(null);

  React.useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
    }
  }, [state.success]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-wrap items-end gap-2 pt-3">
      <input type="hidden" name="categoryId" value={categoryId} />
      <div className="min-w-[140px] flex-1">
        <label htmlFor={`name-${categoryId}`} className="sr-only">
          Skill name
        </label>
        <input
          id={`name-${categoryId}`}
          name="name"
          type="text"
          required
          placeholder="Skill name"
          className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-sm text-[var(--color-text)] focus:border-primary"
        />
      </div>
      <div className="w-20">
        <label htmlFor={`level-${categoryId}`} className="sr-only">
          Level
        </label>
        <input
          id={`level-${categoryId}`}
          name="level"
          type="number"
          min={0}
          max={100}
          defaultValue={50}
          required
          className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-sm text-[var(--color-text)] focus:border-primary"
        />
      </div>
      <div>
        <label htmlFor={`status-${categoryId}`} className="sr-only">
          Status
        </label>
        <select
          id={`status-${categoryId}`}
          name="status"
          defaultValue="DRAFT"
          className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-sm text-[var(--color-text)]"
        >
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
        </select>
      </div>
      <button
        type="submit"
        disabled={pending}
        className="flex items-center gap-1.5 rounded-[var(--radius-md)] bg-primary px-3 py-2 text-sm font-medium text-on-primary transition-colors hover:bg-[var(--color-primary-hover)] disabled:opacity-50"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        {pending ? "Adding" : "Add skill"}
      </button>
      <div className="w-full">
        <IconPicker value={null} slot="skill" idPrefix={`add-icon-${categoryId}`} error={state.fieldErrors?.icon} />
      </div>
      {state.error && <p className="w-full text-sm text-danger">{state.error}</p>}
    </form>
  );
}
