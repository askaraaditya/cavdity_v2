import * as React from "react";
import { cn } from "@/lib/utils";

export const containerSizes = {
  /** Hero and other narrow typographic columns. */
  narrow: "max-w-4xl",
  /** Admin list/form pages. */
  form: "max-w-5xl",
  /** Public content sections (About, Skills, Projects, Experience, Contact). */
  content: "max-w-6xl",
} as const;

export type ContainerSize = keyof typeof containerSizes;

interface ContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: ContainerSize;
}

/**
 * The one place page/section max-width is defined. Previously every page
 * hardcoded its own `max-w-4xl`/`max-w-5xl`/`max-w-6xl` Tailwind class
 * directly (flagged as technical debt in docs/DESIGN.md). This doesn't
 * force every page to the same width — narrow hero copy and wide content
 * grids legitimately need different widths — it gives the three widths
 * actually in use names, so a future change updates one place instead of
 * nine call sites.
 */
export function Container({ size = "content", className, ...props }: ContainerProps) {
  return <div className={cn("mx-auto", containerSizes[size], className)} {...props} />;
}
