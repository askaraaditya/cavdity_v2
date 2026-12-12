"use client";

import * as React from "react";
import { motion, useMotionValueEvent, useScroll, useSpring } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { useMotionSettings } from "@/components/MotionProvider";
import { useCopy } from "@/components/CopyProvider";
import type { ScrollIndicatorName } from "@/lib/scroll";
import { cn } from "@/lib/utils";

/** The back-to-top ring appears once the page has been scrolled this far, in px. */
const RING_SHOW_AFTER = 480;
/** Ring geometry in SVG units: the viewBox is 44 wide and the circle sits 2 inside its edge. */
const RING_VIEWBOX = 44;
const RING_CENTER = 22;
const RING_RADIUS = 20;
const RING_STROKE = 3;

const SPRING = { stiffness: 140, damping: 30, restDelta: 0.001 } as const;

interface ScrollProgressProps {
  indicator: ScrollIndicatorName;
  /** True when the floating dock is at the bottom of the screen: the ring then sits above it. */
  docked: boolean;
}

/**
 * Reading progress, drawn the way the active template wants it:
 *   bar   a thin line along the top edge
 *   rail  a slim vertical line on the right edge
 *   ring  a progress ring around a back-to-top button
 * All three are scroll-linked, so they follow touch scrolling as well as a
 * wheel, and all three render nothing when motion is off. The bar and rail are
 * decorative (aria-hidden); the ring is a real button with a label the admin
 * can edit.
 */
export function ScrollProgress({ indicator, docked }: ScrollProgressProps) {
  const { level } = useMotionSettings();
  if (level === "off") return null;
  if (indicator === "ring") return <ProgressRing docked={docked} />;
  return <ProgressLine axis={indicator === "rail" ? "y" : "x"} />;
}

function ProgressLine({ axis }: { axis: "x" | "y" }) {
  const { scrollYProgress } = useScroll();
  const scale = useSpring(scrollYProgress, SPRING);

  if (axis === "y") {
    return (
      <div
        aria-hidden="true"
        data-scroll-indicator="rail"
        className="pointer-events-none fixed right-1.5 top-1/2 z-[70] h-[40vh] w-[3px] -translate-y-1/2 rounded-full bg-[var(--color-border)]"
      >
        <motion.div style={{ scaleY: scale }} className="h-full w-full origin-top rounded-full bg-[var(--color-primary)]" />
      </div>
    );
  }

  return (
    <motion.div
      aria-hidden="true"
      data-scroll-indicator="bar"
      style={{ scaleX: scale }}
      className="fixed inset-x-0 top-0 z-[70] h-[3px] origin-left bg-[var(--color-primary)]"
    />
  );
}

function ProgressRing({ docked }: { docked: boolean }) {
  const copy = useCopy();
  const { scrollY, scrollYProgress } = useScroll();
  const pathLength = useSpring(scrollYProgress, SPRING);
  const [visible, setVisible] = React.useState(false);

  // setState bails out when the value is unchanged, so this does not re-render on every scroll tick.
  useMotionValueEvent(scrollY, "change", (value) => setVisible(value > RING_SHOW_AFTER));

  function backToTop() {
    window.scrollTo({ top: 0 });
    // The button hides once the top is reached, so keyboard focus moves to the page's main region first.
    document.getElementById("main-content")?.focus({ preventScroll: true });
  }

  return (
    <button
      type="button"
      onClick={backToTop}
      aria-label={copy.footer.backToTop}
      data-scroll-indicator="ring"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      className={cn(
        "glass fixed right-4 z-[60] flex h-12 w-12 items-center justify-center rounded-[var(--radius-full)] text-[var(--color-text)] shadow-[var(--shadow-md)] transition-[opacity,transform] duration-300",
        docked ? "bottom-24" : "bottom-5",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0",
      )}
    >
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox={`0 0 ${RING_VIEWBOX} ${RING_VIEWBOX}`}
        className="absolute inset-0 h-full w-full -rotate-90"
      >
        <circle
          cx={RING_CENTER}
          cy={RING_CENTER}
          r={RING_RADIUS}
          fill="none"
          strokeWidth={RING_STROKE}
          className="stroke-[var(--color-border)]"
        />
        <motion.circle
          cx={RING_CENTER}
          cy={RING_CENTER}
          r={RING_RADIUS}
          fill="none"
          strokeWidth={RING_STROKE}
          strokeLinecap="round"
          style={{ pathLength }}
          className="stroke-[var(--color-primary)]"
        />
      </svg>
      <ArrowUp aria-hidden="true" className="relative h-4 w-4" />
    </button>
  );
}
