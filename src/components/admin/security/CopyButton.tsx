"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/Button";

const COPIED_MS = 2000;

interface CopyButtonProps {
  /** The text put on the clipboard. */
  value: string;
  label: string;
}

/** Copies `value`, and says so for screen readers as well as on the button. Does nothing visible if the browser refuses clipboard access. */
export function CopyButton({ value, label }: CopyButtonProps) {
  const [copied, setCopied] = React.useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), COPIED_MS);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Button type="button" variant="secondary" size="sm" onClick={copy}>
      {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
      {copied ? "Copied" : label}
      <span role="status" className="sr-only">
        {copied ? `${label}: copied to the clipboard` : ""}
      </span>
    </Button>
  );
}
