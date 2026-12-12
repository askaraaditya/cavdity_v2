"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { authenticate } from "@/lib/actions/auth";

const INPUT_CLASS =
  "w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)] transition-colors focus:border-primary";

export function LoginForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/admin";

  // Controlled, so the email and password survive the form being reset when the
  // action finishes and the authenticator code step appears below them.
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [code, setCode] = React.useState("");
  const [needsCode, setNeedsCode] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    setError(null);
    const result = await authenticate(formData, callbackUrl);
    if (result && "needsCode" in result) {
      setNeedsCode(true);
      setPending(false);
    } else if (result?.error) {
      setError(result.error);
      setPending(false);
    }
    // On success, authenticate() redirects server-side and this component unmounts.
  }

  return (
    <form action={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="email" className="mb-2 block text-sm font-medium text-[var(--color-text)]">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor="password" className="mb-2 block text-sm font-medium text-[var(--color-text)]">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className={INPUT_CLASS}
        />
      </div>

      {needsCode && (
        <div>
          <label htmlFor="code" className="mb-2 block text-sm font-medium text-[var(--color-text)]">
            Authentication code
          </label>
          <input
            id="code"
            name="code"
            type="text"
            required
            autoFocus
            autoComplete="one-time-code"
            inputMode="text"
            maxLength={32}
            aria-describedby="code-hint"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            className={INPUT_CLASS}
          />
          <p id="code-hint" className="mt-1.5 text-xs text-[var(--color-text-subtle)]">
            Enter the 6-digit code from your authenticator app, or one of your recovery codes.
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="flex items-center gap-2 text-sm text-danger">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      <Button type="submit" size="lg" loading={pending} className="w-full">
        {pending ? "Signing in" : needsCode ? "Verify and sign in" : "Sign in"}
      </Button>
    </form>
  );
}
