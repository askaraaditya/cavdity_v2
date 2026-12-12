"use client";

import * as React from "react";
import { analyseAsset, type AnalysisView } from "@/lib/actions/assets";
import { ASSET_LIMITS } from "@/lib/assets/limits";

/**
 * Runs the server's check on whatever the form holds right now. The check
 * stores nothing: it only returns what the editor needs to show a preview and
 * the notes. A file that is too large for one request is refused here, with a
 * plain message, instead of failing in the network layer.
 */

export interface AssetCheck {
  view: AnalysisView | null;
  checking: boolean;
  /** Checks the form's current input. `onResult` runs with the answer once it is in. */
  run: (onResult?: (view: AnalysisView) => void) => void;
  /** Forgets the last answer, because the input changed since. */
  clear: () => void;
}

function refusal(message: string): AnalysisView {
  return { ok: false, issues: [{ level: "error", code: "refused", message }] };
}

const MAX_FILE_BYTES = Math.max(ASSET_LIMITS.pngBytes, ASSET_LIMITS.sourceBytes);

export function useAssetCheck(formRef: React.RefObject<HTMLFormElement | null>): AssetCheck {
  const [view, setView] = React.useState<AnalysisView | null>(null);
  const [checking, startTransition] = React.useTransition();

  const run = React.useCallback(
    (onResult?: (view: AnalysisView) => void) => {
      const form = formRef.current;
      if (!form) return;
      const data = new FormData(form);
      const file = data.get("file");
      if (data.get("mode") === "file" && file instanceof File && file.size > MAX_FILE_BYTES) {
        setView(refusal(`This file is ${Math.ceil(file.size / 1024)} KB. The largest file the site takes is ${Math.round(MAX_FILE_BYTES / 1024)} KB.`));
        return;
      }
      startTransition(async () => {
        let answer: AnalysisView;
        try {
          answer = await analyseAsset(data);
        } catch {
          answer = refusal("The check could not reach the server. Try again in a moment.");
        }
        setView(answer);
        onResult?.(answer);
      });
    },
    [formRef],
  );

  const clear = React.useCallback(() => setView(null), []);
  return { view, checking, run, clear };
}
