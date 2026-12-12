"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/GlassCard";
import { AdminField } from "@/components/admin/AdminField";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { saveProfile, type ProfileFormState } from "@/lib/actions/profile";
import type { Profile } from "@/db/schema";

const initialState: ProfileFormState = {};

interface ProfileFormProps {
  /** Stored row, or null if the profile has never been saved. */
  profile: Profile | null;
  /** What each text field falls back to when left blank. Shown as placeholders. */
  defaults: { name: string; role: string; tagline: string };
}

export function ProfileForm({ profile, defaults }: ProfileFormProps) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(saveProfile, initialState);

  // After a save, keep showing what was just saved. React resets uncontrolled
  // fields when a form action finishes, so falling back to the props alone
  // would briefly flash the old values until the server refresh lands.
  const current = {
    displayName: state.values?.displayName ?? profile?.displayName ?? "",
    role: state.values?.role ?? profile?.role ?? "",
    tagline: state.values?.tagline ?? profile?.tagline ?? "",
    avatarAlt: state.values?.avatarAlt ?? profile?.avatarAlt ?? "",
    avatarUrl: state.values?.avatarUrl ?? profile?.avatarUrl ?? "",
  };

  React.useEffect(() => {
    if (state.success) router.refresh();
  }, [state.success, router]);

  return (
    <form action={formAction} className="space-y-5">
      <GlassCard className="space-y-5">
        <div>
          <ImageUploadField
            name="avatarUrl"
            label="Profile photo"
            defaultValue={current.avatarUrl}
            previewShape="portrait"
            context="profile-photo"
            allowManualUrl
          />
          <p className="mt-2 text-xs text-[var(--color-text-subtle)]">
            Shown in the homepage hero in a 4:5 portrait frame. Photos are cropped to fit, never stretched. A
            vertical photo with your face in the upper half works best.
          </p>
          {state.fieldErrors?.avatarUrl && <p className="mt-1.5 text-sm text-danger">{state.fieldErrors.avatarUrl}</p>}
        </div>

        <AdminField
          label="Photo description"
          name="avatarAlt"
          defaultValue={current.avatarAlt}
          error={state.fieldErrors?.avatarAlt}
          placeholder={`Portrait of ${defaults.name}`}
          hint="Read aloud by screen readers. Leave blank to use the default shown in the field."
          maxLength={160}
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <AdminField
            label="Display name"
            name="displayName"
            defaultValue={current.displayName}
            error={state.fieldErrors?.displayName}
            placeholder={defaults.name}
            hint="Blank uses the default."
            maxLength={80}
            autoComplete="off"
          />
          <AdminField
            label="Role"
            name="role"
            defaultValue={current.role}
            error={state.fieldErrors?.role}
            placeholder={defaults.role}
            hint="Blank uses the default."
            maxLength={120}
            autoComplete="off"
          />
        </div>

        <AdminField
          label="Tagline"
          name="tagline"
          multiline
          rows={3}
          defaultValue={current.tagline}
          error={state.fieldErrors?.tagline}
          placeholder={defaults.tagline}
          hint="The line under your name in the hero. Blank uses the default."
          maxLength={240}
        />

        {state.error && (
          <p role="alert" className="flex items-center gap-2 text-sm text-danger">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {state.error}
          </p>
        )}
        {state.success && (
          <p role="status" className="flex items-center gap-2 text-sm text-success">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Saved. The homepage hero now shows these details.
          </p>
        )}
      </GlassCard>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button type="submit" loading={pending} className="w-full sm:w-auto">
          Save profile
        </Button>
        <Button href="/" variant="secondary" className="w-full sm:w-auto" target="_blank" rel="noopener noreferrer">
          View homepage
        </Button>
      </div>
    </form>
  );
}
