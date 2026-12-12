"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { useCopy } from "@/components/CopyProvider";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { error: copy } = useCopy();

  useEffect(() => {
    console.error("[app-error]", error);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <h1 className="font-display text-2xl font-semibold sm:text-3xl">{copy.title}</h1>
      <p className="mt-3 max-w-md text-[var(--color-text-muted)]">{copy.body}</p>
      <Button onClick={reset} className="mt-8">
        {copy.button}
      </Button>
    </main>
  );
}
