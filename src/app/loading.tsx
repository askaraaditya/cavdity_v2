"use client";

import { useCopy } from "@/components/CopyProvider";

export default function Loading() {
  const { a11y } = useCopy();

  return (
    <div className="flex min-h-screen items-center justify-center" role="status" aria-label={a11y.loading}>
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </div>
  );
}
