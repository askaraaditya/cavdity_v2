"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { useCopy } from "@/components/CopyProvider";

interface Reaction {
  emoji: string;
  label: string;
}

const reactions: Reaction[] = [
  { emoji: "👍", label: "Like" },
  { emoji: "🎉", label: "Celebrate" },
  { emoji: "🔥", label: "Fire" },
  { emoji: "🚀", label: "Inspiring" },
  { emoji: "⭐", label: "Star" },
];

const STORAGE_KEY = "cavdity-reactions";

type Counts = Record<string, number>;
type Selected = Record<string, boolean>;

/**
 * Lightweight reaction bar for page or project feedback. Persists counts
 * to localStorage so a reload doesn't lose them. There is no backend yet —
 * swap the two localStorage calls below for API calls once a
 * `/api/reactions` endpoint exists, keeping the same component contract.
 */
export function ReactionBar({ targetId }: { targetId: string }) {
  const copy = useCopy();
  const [counts, setCounts] = React.useState<Counts>({});
  const [selected, setSelected] = React.useState<Selected>({});

  React.useEffect(() => {
    // Intentional: localStorage only exists client-side, so state must
    // start empty on the server and sync from storage after mount to
    // avoid a hydration mismatch — this is a read from an external system,
    // not state derived from existing props/state.
    try {
      const raw = window.localStorage.getItem(`${STORAGE_KEY}:${targetId}`);
      if (raw) {
        const parsed = JSON.parse(raw) as { counts: Counts; selected: Selected };
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCounts(parsed.counts ?? {});
        setSelected(parsed.selected ?? {});
      }
    } catch {
      // Corrupt or unavailable storage — fall back to empty state silently.
    }
  }, [targetId]);

  function toggle(emoji: string) {
    setCounts((prevCounts) => {
      const isSelected = !!selected[emoji];
      const nextCounts = {
        ...prevCounts,
        [emoji]: Math.max(0, (prevCounts[emoji] ?? 0) + (isSelected ? -1 : 1)),
      };
      const nextSelected = { ...selected, [emoji]: !isSelected };
      setSelected(nextSelected);
      try {
        window.localStorage.setItem(
          `${STORAGE_KEY}:${targetId}`,
          JSON.stringify({ counts: nextCounts, selected: nextSelected })
        );
      } catch {
        // Ignore storage write failures (private browsing, quota, etc).
      }
      return nextCounts;
    });
  }

  return (
    <div
      role="group"
      aria-label={copy.a11y.reactions}
      className="glass inline-flex flex-wrap items-center gap-2 rounded-[var(--radius-full)] p-2"
    >
      {reactions.map((reaction) => {
        const isSelected = !!selected[reaction.emoji];
        const count = counts[reaction.emoji] ?? 0;
        return (
          <button
            key={reaction.emoji}
            type="button"
            onClick={() => toggle(reaction.emoji)}
            aria-pressed={isSelected}
            className={cn(
              "flex items-center gap-1.5 rounded-[var(--radius-full)] px-3 py-1.5 text-sm transition-all duration-[var(--duration-fast)]",
              "hover:-translate-y-0.5 active:scale-95",
              isSelected ? "bg-primary/15 text-link" : "text-[var(--color-text-muted)] hover:bg-[var(--color-border)]"
            )}
          >
            <span aria-hidden="true">{reaction.emoji}</span>
            {/* The name comes from the content, not from an aria-label: a label that leaves out the visible count fails WCAG 2.5.3 (label in name). */}
            <span className="sr-only">{reaction.label}</span>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={count}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.15 }}
                className="tabular-nums"
              >
                {count}
              </motion.span>
            </AnimatePresence>
          </button>
        );
      })}
    </div>
  );
}
