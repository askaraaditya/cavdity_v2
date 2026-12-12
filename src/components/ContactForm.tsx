"use client";

import * as React from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { useCopy } from "@/components/CopyProvider";
import type { SiteCopy } from "@/lib/copy/registry";

interface FormState {
  name: string;
  email: string;
  message: string;
  company: string; // honeypot — must stay empty
}

const initialState: FormState = { name: "", email: "", message: "", company: "" };

type Status = "idle" | "submitting" | "success" | "error";

function validate(values: FormState, messages: SiteCopy["form"]): Partial<Record<keyof FormState, string>> {
  const errors: Partial<Record<keyof FormState, string>> = {};
  if (values.name.trim().length < 2) errors.name = messages.errorName;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) errors.email = messages.errorEmail;
  if (values.message.trim().length < 10) errors.message = messages.errorMessage;
  return errors;
}

/**
 * Contact form. Validates client-side before submit, then posts to
 * /api/contact. Handles idle, submitting, success and error states
 * distinctly, and never allows a double submission.
 */
export function ContactForm() {
  const { form } = useCopy();
  const [values, setValues] = React.useState<FormState>(initialState);
  const [errors, setErrors] = React.useState<Partial<Record<keyof FormState, string>>>({});
  const [status, setStatus] = React.useState<Status>("idle");
  const [serverError, setServerError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (status === "submitting") return;

    const validationErrors = validate(values, form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setStatus("submitting");
    setServerError(null);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json();

      if (!response.ok) {
        setServerError(data.error ?? "Something went wrong. Please try again.");
        setStatus("error");
        return;
      }

      setStatus("success");
      setValues(initialState);
    } catch {
      setServerError("Network error. Check your connection and try again.");
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div
        role="status"
        className="glass flex flex-col items-center gap-3 rounded-[var(--radius-xl)] p-10 text-center"
      >
        <CheckCircle2 className="h-10 w-10 text-success" aria-hidden="true" />
        <h3 className="font-display text-lg font-semibold">{form.successTitle}</h3>
        <p className="text-sm text-[var(--color-text-muted)]">{form.successBody}</p>
        <Button variant="secondary" size="sm" onClick={() => setStatus("idle")}>
          {form.another}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5" aria-describedby={serverError ? "form-error" : undefined}>
      {/* Honeypot — hidden from sighted users and keyboard tab order, bots often fill it in. */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="company">Company</label>
        <input
          id="company"
          name="company"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={values.company}
          onChange={(e) => setValues((v) => ({ ...v, company: e.target.value }))}
        />
      </div>

      <div>
        <label htmlFor="name" className="mb-2 block text-sm font-medium text-[var(--color-text)]">
          {form.name}
        </label>
        <input
          id="name"
          name="name"
          type="text"
          autoComplete="name"
          value={values.name}
          onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? "name-error" : undefined}
          className={cn(
            "w-full rounded-[var(--radius-md)] border bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)]",
            "transition-colors focus:border-primary",
            errors.name ? "border-danger" : "border-[var(--color-border)]"
          )}
        />
        {errors.name && (
          <p id="name-error" className="mt-1.5 text-sm text-danger">
            {errors.name}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="email" className="mb-2 block text-sm font-medium text-[var(--color-text)]">
          {form.email}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? "email-error" : undefined}
          className={cn(
            "w-full rounded-[var(--radius-md)] border bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)]",
            "transition-colors focus:border-primary",
            errors.email ? "border-danger" : "border-[var(--color-border)]"
          )}
        />
        {errors.email && (
          <p id="email-error" className="mt-1.5 text-sm text-danger">
            {errors.email}
          </p>
        )}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="message" className="block text-sm font-medium text-[var(--color-text)]">
            {form.message}
          </label>
          <span className="text-xs text-[var(--color-text-subtle)]">{values.message.length}/4000</span>
        </div>
        <textarea
          id="message"
          name="message"
          rows={5}
          maxLength={4000}
          value={values.message}
          onChange={(e) => setValues((v) => ({ ...v, message: e.target.value }))}
          aria-invalid={!!errors.message}
          aria-describedby={errors.message ? "message-error" : undefined}
          className={cn(
            "w-full resize-none rounded-[var(--radius-md)] border bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)]",
            "transition-colors focus:border-primary",
            errors.message ? "border-danger" : "border-[var(--color-border)]"
          )}
        />
        {errors.message && (
          <p id="message-error" className="mt-1.5 text-sm text-danger">
            {errors.message}
          </p>
        )}
      </div>

      {serverError && (
        <p id="form-error" role="alert" className="flex items-center gap-2 text-sm text-danger">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {serverError}
        </p>
      )}

      <Button type="submit" size="lg" loading={status === "submitting"} className="w-full sm:w-auto">
        {status === "submitting" ? form.sending : form.send}
      </Button>
    </form>
  );
}
