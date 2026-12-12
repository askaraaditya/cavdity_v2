"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

/** How often an open, visible tab asks whether anything changed. One tiny request. */
const POLL_INTERVAL_MS = 15_000;

interface LiveSyncProps {
  /** Fingerprint of the content this page was rendered with. */
  version: string;
}

/**
 * Keeps an open public page in step with the admin. It never changes the
 * page itself: when the server reports a new content fingerprint it asks
 * Next.js to re-render the server components (router.refresh), which keeps
 * scroll position and client state. It only polls while the tab is visible,
 * checks again the moment the tab regains focus, and stays silent on any
 * network error.
 */
export function LiveSync({ version }: LiveSyncProps) {
  const router = useRouter();
  const known = React.useRef(version);

  React.useEffect(() => {
    known.current = version;
  }, [version]);

  React.useEffect(() => {
    let inFlight = false;

    async function check() {
      if (inFlight || document.visibilityState !== "visible") return;
      inFlight = true;
      try {
        const response = await fetch("/api/site-version", { cache: "no-store" });
        if (!response.ok) return;
        const body: unknown = await response.json();
        const next = typeof body === "object" && body !== null && "v" in body ? (body as { v: unknown }).v : null;
        if (typeof next === "string" && next !== "unavailable" && next !== known.current) {
          known.current = next;
          router.refresh();
        }
      } catch {
        // Offline or the server is restarting: try again on the next tick.
      } finally {
        inFlight = false;
      }
    }

    const timer = window.setInterval(check, POLL_INTERVAL_MS);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [router]);

  return null;
}
