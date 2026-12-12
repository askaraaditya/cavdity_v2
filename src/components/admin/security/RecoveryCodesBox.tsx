"use client";

import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/admin/security/CopyButton";

interface RecoveryCodesBoxProps {
  codes: readonly string[];
  onDone: () => void;
}

/** Shows freshly created recovery codes once, with the warning that this is the only time they are visible. */
export function RecoveryCodesBox({ codes, onDone }: RecoveryCodesBoxProps) {
  return (
    <section aria-labelledby="recovery-codes-title" className="rounded-[var(--radius-lg)] border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-5">
      <h3 id="recovery-codes-title" className="flex items-center gap-2 text-sm font-semibold">
        <KeyRound className="h-4 w-4" aria-hidden="true" />
        Your recovery codes
      </h3>
      <p className="mt-1 text-sm text-[var(--color-text-muted)]">
        Save these somewhere safe, such as a password manager. Each code works once, in place of the code from your
        app, if you lose your phone. They are shown only now.
      </p>
      <ul className="mt-4 grid grid-cols-1 gap-2 font-mono text-sm sm:grid-cols-2">
        {codes.map((code) => (
          <li key={code} className="rounded-[var(--radius-md)] bg-[var(--color-border)] px-3 py-2 tracking-wider">
            {code}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <CopyButton value={codes.join("\n")} label="Copy all codes" />
        <Button type="button" size="sm" onClick={onDone}>
          I have saved these codes
        </Button>
      </div>
    </section>
  );
}
