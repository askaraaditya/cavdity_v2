"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { useMotionSettings } from "@/components/MotionProvider";

interface SplitWordsProps {
  text: string;
  className?: string;
  /** The words' own fallback face, named by its hook ("voltage-pill"); see ROLE_FALLBACKS in scripts/font-registry.mjs. */
  fb?: string;
}

/**
 * Renders text as individual words that enter one after another, using the
 * word preset of the active theme. Must sit inside a motion parent that
 * runs the "hidden" to "show" variants (the Hero container does). Words are
 * separated by real spaces, so screen readers and copy/paste read the text
 * normally.
 */
export function SplitWords({ text, className, fb }: SplitWordsProps) {
  const { preset } = useMotionSettings();
  const words = text.split(/\s+/).filter(Boolean);

  return (
    <>
      {words.map((word, index) => (
        <React.Fragment key={`${word}-${index}`}>
          <motion.span
            variants={preset.word}
            transition={preset.wordTransition}
            className={`inline-block ${className ?? ""}`}
            data-fb={fb}
          >
            {word}
          </motion.span>
          {index < words.length - 1 ? " " : null}
        </React.Fragment>
      ))}
    </>
  );
}
