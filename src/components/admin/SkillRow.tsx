"use client";

import * as React from "react";
import { useActionState } from "react";
import { Pencil } from "lucide-react";
import { updateSkill, deleteSkill, type ActionState } from "@/lib/actions/skills";
import { IconPicker } from "@/components/admin/IconPicker";
import { InlineDeleteButton } from "@/components/admin/InlineDeleteButton";
import type { Skill } from "@/db/schema";

const initialState: ActionState = {};

export function SkillRow({ skill, canDelete }: { skill: Skill; canDelete: boolean }) {
  const [editing, setEditing] = React.useState(false);
  const action = updateSkill.bind(null, skill.id);
  const [state, formAction, pending] = useActionState(action, initialState);

  React.useEffect(() => {
    // Intentional: closing the inline edit form is a direct reaction to
    // the server action's result, not state derived from existing
    // props/state — same accepted pattern as ThemeToggle's mounted guard.
    if (state.success) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEditing(false);
    }
  }, [state.success]);

  if (editing) {
    return (
      <form action={formAction} className="flex flex-wrap items-end gap-2 rounded-[var(--radius-md)] bg-[var(--color-border)] p-2">
        <input type="hidden" name="categoryId" value={skill.categoryId} />
        <input
          name="name"
          type="text"
          required
          defaultValue={skill.name}
          className="min-w-[120px] flex-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-sm text-[var(--color-text)]"
        />
        <input
          name="level"
          type="number"
          min={0}
          max={100}
          defaultValue={skill.level}
          required
          className="w-20 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-sm text-[var(--color-text)]"
        />
        <select
          name="status"
          defaultValue={skill.status}
          className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-sm text-[var(--color-text)]"
        >
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
        </select>
        <button
          type="submit"
          disabled={pending}
          className="rounded-[var(--radius-md)] bg-primary px-3 py-2 text-sm font-medium text-on-primary disabled:opacity-50"
        >
          {pending ? "Saving" : "Save"}
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium text-[var(--color-text-muted)] hover:bg-[var(--color-bg-elevated)]"
        >
          Cancel
        </button>
        <div className="w-full">
          <IconPicker value={skill.icon} slot="skill" itemName={skill.name} idPrefix={`icon-${skill.id}`} error={state.fieldErrors?.icon} />
        </div>
        {state.error && <p className="w-full text-sm text-danger">{state.error}</p>}
      </form>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] px-2 py-2 hover:bg-[var(--color-border)]">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="truncate text-sm font-medium text-[var(--color-text)]">{skill.name}</span>
        <span className="shrink-0 text-xs text-[var(--color-text-subtle)]">{skill.level}%</span>
        <span
          className={`shrink-0 rounded-[var(--radius-full)] px-2 py-0.5 text-xs font-medium ${
            skill.status === "PUBLISHED" ? "bg-success/10 text-success" : "bg-[var(--color-border)] text-[var(--color-text-subtle)]"
          }`}
        >
          {skill.status === "PUBLISHED" ? "Published" : "Draft"}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label={`Edit ${skill.name}`}
          className="text-[var(--color-text-muted)] hover:text-link"
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </button>
        {canDelete && (
          <InlineDeleteButton
            action={deleteSkill}
            id={skill.id}
            label={skill.name}
            showLabel={false}
            className="text-[var(--color-text-muted)] hover:text-danger"
          />
        )}
      </div>
    </div>
  );
}
