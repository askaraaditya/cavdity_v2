"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { AdminField } from "@/components/admin/AdminField";
import { PASSWORD_MIN_LENGTH } from "@/lib/security/password-policy";
import { changePassword, type SecurityFormState } from "@/lib/actions/security";

const initialState: SecurityFormState = {};

export function ChangePasswordForm() {
  const [state, formAction, pending] = useActionState(changePassword, initialState);

  return (
    <form action={formAction} className="space-y-5">
      <AdminField
        id="change-current-password"
        label="Current password"
        name="currentPassword"
        type="password"
        required
        autoComplete="current-password"
        error={state.fieldErrors?.currentPassword}
      />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <AdminField
          label="New password"
          name="newPassword"
          type="password"
          required
          autoComplete="new-password"
          hint={`At least ${PASSWORD_MIN_LENGTH} characters. Not your email or name, and not a common password.`}
          error={state.fieldErrors?.newPassword}
        />
        <AdminField
          label="Repeat the new password"
          name="confirmPassword"
          type="password"
          required
          autoComplete="new-password"
          error={state.fieldErrors?.confirmPassword}
        />
      </div>

      <div aria-live="polite">
        {state.success && (
          <p className="flex items-center gap-2 text-sm text-success">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {state.success}
          </p>
        )}
        {state.error && (
          <p role="alert" className="flex items-center gap-2 text-sm text-danger">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {state.error}
          </p>
        )}
      </div>

      <Button type="submit" loading={pending}>
        {pending ? "Changing password" : "Change password"}
      </Button>
    </form>
  );
}
