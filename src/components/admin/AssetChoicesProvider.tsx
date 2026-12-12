"use client";

import * as React from "react";
import type { AssetChoice } from "@/lib/queries/assets";

const AssetChoicesContext = React.createContext<readonly AssetChoice[]>([]);

/**
 * Hands the list of Asset Manager files to every icon picker below it, once,
 * so a page with many skills does not repeat the list in each row.
 */
export function AssetChoicesProvider({ choices, children }: { choices: readonly AssetChoice[]; children: React.ReactNode }) {
  return <AssetChoicesContext.Provider value={choices}>{children}</AssetChoicesContext.Provider>;
}

export function useAssetChoices(): readonly AssetChoice[] {
  return React.useContext(AssetChoicesContext);
}
