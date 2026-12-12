"use client";

import * as React from "react";
import type { SiteCopy } from "@/lib/copy/registry";

/**
 * Hands the resolved site copy to client components. The server resolves it
 * once per request (see getSiteCopy) and the root layout mounts this provider,
 * so a hero or a form never has to be given its words one prop at a time.
 *
 * Only the *type* of the copy is imported here, on purpose: the registry of
 * defaults is large and has no business in the visitor's JavaScript.
 */
const CopyContext = React.createContext<SiteCopy | null>(null);

export function CopyProvider({ copy, children }: { copy: SiteCopy; children: React.ReactNode }) {
  return <CopyContext.Provider value={copy}>{children}</CopyContext.Provider>;
}

/** The site's texts. Must be used below the root layout, which mounts the provider. */
export function useCopy(): SiteCopy {
  const copy = React.useContext(CopyContext);
  if (!copy) throw new Error("useCopy must be used inside the CopyProvider mounted by the root layout.");
  return copy;
}
