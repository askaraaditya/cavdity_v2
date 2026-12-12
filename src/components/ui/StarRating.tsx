"use client";

import * as React from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  value: number;
  onChange?: (value: number) => void;
  readOnly?: boolean;
  size?: "sm" | "md";
  name?: string;
}

const sizeMap = {
  sm: "h-3.5 w-3.5",
  md: "h-5 w-5",
};

/**
 * A single component used two different ways, driven entirely by props:
 * - Interactive: pass `onChange`, renders clickable stars for the admin
 *   form (also submits a hidden `<input>` so it works as a real form
 *   field, not just client-side state).
 * - Read-only: omit `onChange` (or pass `readOnly`), renders static
 *   stars for the public testimonial card.
 *
 * This is the kind of reuse the design system is supposed to produce:
 * one implementation, two genuinely different visual contexts, instead
 * of a copy-pasted "AdminStarRating" and "PublicStarRating".
 */
export function StarRating({ value, onChange, readOnly = false, size = "md", name }: StarRatingProps) {
  const interactive = !readOnly && !!onChange;
  const stars = [1, 2, 3, 4, 5];

  return (
    <div
      role={interactive ? "radiogroup" : "img"}
      aria-label={interactive ? "Rating" : `Rated ${value} out of 5 stars`}
      className="inline-flex items-center gap-1"
    >
      {name && <input type="hidden" name={name} value={value} />}
      {stars.map((star) => {
        const filled = star <= value;
        if (!interactive) {
          return (
            <Star
              key={star}
              className={cn(sizeMap[size], filled ? "fill-primary text-link" : "fill-none text-[var(--color-border)]")}
              aria-hidden="true"
            />
          );
        }
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={star === value}
            aria-label={`${star} star${star === 1 ? "" : "s"}`}
            onClick={() => onChange?.(star)}
            className="transition-transform hover:scale-110"
          >
            <Star
              className={cn(sizeMap[size], filled ? "fill-primary text-link" : "fill-none text-[var(--color-border)]")}
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
}
