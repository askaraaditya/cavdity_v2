"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/GlassCard";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { VideoUploadField } from "@/components/admin/VideoUploadField";
import { TagInput } from "@/components/admin/TagInput";
import { createProject, updateProject, type ProjectFormState } from "@/lib/actions/projects";
import type { Project } from "@/db/schema";

const initialState: ProjectFormState = {};

function Field({
  label,
  name,
  defaultValue,
  error,
  required = true,
  type = "text",
}: {
  label: string;
  name: string;
  defaultValue?: string;
  error?: string;
  required?: boolean;
  type?: string;
}) {
  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-sm font-medium text-[var(--color-text)]">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue}
        aria-invalid={!!error}
        className={`w-full rounded-[var(--radius-md)] border bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)] transition-colors focus:border-primary ${
          error ? "border-danger" : "border-[var(--color-border)]"
        }`}
      />
      {error && <p className="mt-1.5 text-sm text-danger">{error}</p>}
    </div>
  );
}

interface ProjectFormProps {
  project?: Project;
  /** Skill names offered as one-click tags. */
  tagSuggestions?: readonly string[];
}

export function ProjectForm({ project, tagSuggestions = [] }: ProjectFormProps) {
  const router = useRouter();
  const isEditing = !!project;
  const action = isEditing ? updateProject.bind(null, project.id) : createProject;
  const [state, formAction, pending] = useActionState(action, initialState);

  React.useEffect(() => {
    if (state.success) {
      router.push("/admin/projects");
      router.refresh();
    }
  }, [state.success, router]);

  return (
    <form action={formAction} className="space-y-5">
      <GlassCard className="space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Title" name="title" defaultValue={project?.title} error={state.fieldErrors?.title} />
          <Field
            label="Slug"
            name="slug"
            defaultValue={project?.slug}
            error={state.fieldErrors?.slug}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Role" name="role" defaultValue={project?.role} error={state.fieldErrors?.role} />
          <Field label="Year" name="year" defaultValue={project?.year} error={state.fieldErrors?.year} />
        </div>

        <div>
          <label htmlFor="description" className="mb-2 block text-sm font-medium text-[var(--color-text)]">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            required
            rows={4}
            defaultValue={project?.description}
            aria-invalid={!!state.fieldErrors?.description}
            className={`w-full resize-none rounded-[var(--radius-md)] border bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)] transition-colors focus:border-primary ${
              state.fieldErrors?.description ? "border-danger" : "border-[var(--color-border)]"
            }`}
          />
          {state.fieldErrors?.description && (
            <p className="mt-1.5 text-sm text-danger">{state.fieldErrors.description}</p>
          )}
        </div>

        <TagInput
          name="tags"
          label="Technology tags"
          defaultValue={project?.tags}
          error={state.fieldErrors?.tags}
          suggestions={tagSuggestions}
        />

        <ImageUploadField
          name="thumbnailUrl"
          label="Thumbnail (optional)"
          defaultValue={project?.thumbnailUrl}
          previewShape="wide"
          context="project-thumbnail"
        />
        {state.fieldErrors?.thumbnailUrl && <p className="text-sm text-danger">{state.fieldErrors.thumbnailUrl}</p>}

        <VideoUploadField name="videoUrl" label="Demo video (optional)" defaultValue={project?.videoUrl} />
        {state.fieldErrors?.videoUrl && <p className="text-sm text-danger">{state.fieldErrors.videoUrl}</p>}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field
            label="Live URL"
            name="liveUrl"
            required={false}
            defaultValue={project?.liveUrl ?? ""}
            error={state.fieldErrors?.liveUrl}
          />
          <Field
            label="Repository URL"
            name="repoUrl"
            required={false}
            defaultValue={project?.repoUrl ?? ""}
            error={state.fieldErrors?.repoUrl}
          />
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <label className="flex items-center gap-2 text-sm font-medium text-[var(--color-text)]">
            <input
              type="checkbox"
              name="featured"
              defaultChecked={project?.featured}
              className="h-4 w-4 rounded border-[var(--color-border)] accent-primary"
            />
            Featured
          </label>

          <div>
            <label htmlFor="status" className="sr-only">
              Status
            </label>
            <select
              id="status"
              name="status"
              defaultValue={project?.status ?? "DRAFT"}
              className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-sm text-[var(--color-text)]"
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
          {isEditing ? "Save changes" : "Create project"}
        </Button>
        <Button href="/admin/projects" variant="secondary">
          Cancel
        </Button>
      </div>
    </form>
  );
}
