import * as React from "react";
import { cn } from "@/lib/utils";

interface EmphasisProps {
  text: string;
  /** Every occurrence of this phrase is set in the emphasis style. Blank means none. */
  phrase: string;
  className?: string;
}

/**
 * Draws a sentence with one phrase (usually the brand name) emphasised, wherever
 * it appears. The text may come from the admin, so it is only ever split and
 * rendered as plain text nodes, never as markup.
 */
export function Emphasis({ text, phrase, className }: EmphasisProps) {
  if (!phrase) return <>{text}</>;
  const parts = text.split(phrase);
  return (
    <>
      {parts.map((part, index) => (
        <React.Fragment key={index}>
          {index > 0 && <span className={cn("font-semibold", className)}>{phrase}</span>}
          {part}
        </React.Fragment>
      ))}
    </>
  );
}
