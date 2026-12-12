"use client";

import * as React from "react";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform, type Easing } from "framer-motion";
import { useMotionSettings } from "@/components/MotionProvider";

const COUNT_DURATION_SECONDS = 1.4;
const easeOutExpo: Easing = [0.16, 1, 0.3, 1];

interface CountUpProps {
  /** A figure such as "3+" or "40+": the leading number is counted up, the rest is kept as written. */
  value: string;
  className?: string;
}

/**
 * Counts a statistic up from zero the first time it scrolls into view.
 * The server renders the final figure, so the text is correct without
 * JavaScript, for search engines and for anyone with reduced motion or
 * motion switched off, who never see the count at all.
 */
export function CountUp({ value, className }: CountUpProps) {
  const match = /^(\d+)(.*)$/.exec(value.trim());
  const target = match ? Number(match[1]) : 0;
  const suffix = match ? match[2] : "";

  const { level } = useMotionSettings();
  const prefersReducedMotion = useReducedMotion();
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const count = useMotionValue(target);
  const shown = useTransform(count, (latest) => Math.round(latest).toString());
  const canAnimate = Boolean(match) && level !== "off" && !prefersReducedMotion;

  React.useEffect(() => {
    if (!canAnimate) return;
    if (!inView) {
      count.set(0);
      return;
    }
    const controls = animate(count, target, { duration: COUNT_DURATION_SECONDS, ease: easeOutExpo });
    return () => controls.stop();
  }, [canAnimate, inView, count, target]);

  if (!match) return <span className={className}>{value}</span>;

  return (
    <span ref={ref} className={className}>
      <motion.span>{shown}</motion.span>
      {suffix}
    </span>
  );
}
