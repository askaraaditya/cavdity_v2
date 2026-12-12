"use client";

import * as React from "react";
import { useActionState, useTransition } from "react";
import { AlertCircle, CheckCircle2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { AdminField } from "@/components/admin/AdminField";
import { CopyButton } from "@/components/admin/security/CopyButton";
import { RecoveryCodesBox } from "@/components/admin/security/RecoveryCodesBox";
import {
  beginTwoStepSetup,
  confirmTwoStepSetup,
  createNewRecoveryCodes,
  turnOffTwoStep,
  type SecurityFormState,
} from "@/lib/actions/security";
import type { TotpSetup } from "@/lib/security/accounts";

const initialState: SecurityFormState = {};
/** Recovery codes at or below this many left are flagged as running low. */
const LOW_RECOVERY_CODES = 2;

interface TwoStepPanelProps {
  enabled: boolean;
  recoveryCodesRemaining: number;
}

type ManageMode = "idle" | "codes" | "off";

function FormMessage({ state }: { state: SecurityFormState }) {
  return (
    <div aria-live="polite">
      {state.success && !state.recoveryCodes && (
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
  );
}

export function TwoStepPanel({ enabled, recoveryCodesRemaining }: TwoStepPanelProps) {
  const [setup, setSetup] = React.useState<TotpSetup | null>(null);
  const [setupError, setSetupError] = React.useState<string | null>(null);
  const [mode, setMode] = React.useState<ManageMode>("idle");
  const [dismissedCodes, setDismissedCodes] = React.useState<readonly string[] | null>(null);
  const [starting, startTransition] = useTransition();

  const [confirmState, confirmAction, confirming] = useActionState(confirmTwoStepSetup, initialState);
  const [codesState, codesAction, creatingCodes] = useActionState(createNewRecoveryCodes, initialState);
  const [offState, offAction, turningOff] = useActionState(turnOffTwoStep, initialState);

  const freshCodes = codesState.recoveryCodes ?? confirmState.recoveryCodes ?? null;
  const visibleCodes = freshCodes && freshCodes !== dismissedCodes ? freshCodes : null;

  function start() {
    setSetupError(null);
    startTransition(async () => {
      const result = await beginTwoStepSetup();
      if ("error" in result) setSetupError(result.error);
      else setSetup(result);
    });
  }

  if (visibleCodes) {
    return <RecoveryCodesBox codes={visibleCodes} onDone={() => setDismissedCodes(visibleCodes)} />;
  }

  if (!enabled) {
    if (!setup) {
      return (
        <div className="space-y-4">
          <p className="text-sm text-[var(--color-text-muted)]">
            Two-step sign-in asks for a 6-digit code from an authenticator app on your phone, as well as your password.
            A stolen or guessed password alone then cannot open the admin.
          </p>
          {setupError && (
            <p role="alert" className="flex items-center gap-2 text-sm text-danger">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {setupError}
            </p>
          )}
          <Button type="button" onClick={start} loading={starting}>
            Set up two-step sign-in
          </Button>
        </div>
      );
    }

    return (
      <div className="space-y-5">
        <ol className="list-decimal space-y-4 pl-5 text-sm text-[var(--color-text-muted)]">
          <li>
            Open an authenticator app (Google Authenticator, Microsoft Authenticator, Aegis, 1Password or similar), add an
            account and choose to enter a key. Enter this key:
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <code className="select-all break-all rounded-[var(--radius-md)] bg-[var(--color-border)] px-3 py-2 font-mono text-sm text-[var(--color-text)]">
                {setup.display}
              </code>
              <CopyButton value={setup.display.replace(/\s/g, "")} label="Copy key" />
            </div>
            <p className="mt-2 text-xs">
              On the phone with the app, you can also{" "}
              <a href={setup.uri} className="underline hover:text-[var(--color-text)]">
                open this link
              </a>{" "}
              to add the account directly. Keep the key private: it is shown only on this screen.
            </p>
          </li>
          <li>Type the 6-digit code the app now shows, to check that it works.</li>
        </ol>
        <form action={confirmAction} className="max-w-xs space-y-4">
          <AdminField
            id="setup-code"
            label="6-digit code"
            name="code"
            required
            autoComplete="one-time-code"
            inputMode="numeric"
            maxLength={16}
            error={confirmState.fieldErrors?.code}
          />
          <FormMessage state={confirmState} />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={confirming}>
              {confirming ? "Checking" : "Turn on two-step sign-in"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setSetup(null)}>
              Cancel
            </Button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="flex items-center gap-2 text-sm font-medium">
        <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
        Two-step sign-in is on.
      </p>
      <p className="text-sm text-[var(--color-text-muted)]">
        {recoveryCodesRemaining} unused recovery {recoveryCodesRemaining === 1 ? "code" : "codes"} left.
        {recoveryCodesRemaining <= LOW_RECOVERY_CODES && " Create a new set soon."}
      </p>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" size="sm" aria-expanded={mode === "codes"} onClick={() => setMode(mode === "codes" ? "idle" : "codes")}>
          Create new recovery codes
        </Button>
        <Button type="button" variant="secondary" size="sm" aria-expanded={mode === "off"} onClick={() => setMode(mode === "off" ? "idle" : "off")}>
          Turn off two-step sign-in
        </Button>
      </div>

      {mode === "codes" && (
        <form action={codesAction} className="max-w-sm space-y-4">
          <AdminField
            id="codes-current-password"
            label="Current password"
            name="currentPassword"
            type="password"
            required
            autoComplete="current-password"
            hint="The old recovery codes stop working when you create new ones."
            error={codesState.fieldErrors?.currentPassword}
          />
          <FormMessage state={codesState} />
          <Button type="submit" loading={creatingCodes}>
            {creatingCodes ? "Creating" : "Create new codes"}
          </Button>
        </form>
      )}

      {mode === "off" && (
        <form action={offAction} className="max-w-sm space-y-4">
          <AdminField
            id="off-current-password"
            label="Current password"
            name="currentPassword"
            type="password"
            required
            autoComplete="current-password"
            hint="Signing in will then need only the password."
            error={offState.fieldErrors?.currentPassword}
          />
          <FormMessage state={offState} />
          <Button type="submit" loading={turningOff}>
            {turningOff ? "Turning off" : "Turn off two-step sign-in"}
          </Button>
        </form>
      )}
    </div>
  );
}
