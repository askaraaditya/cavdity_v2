"use client";

import * as React from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useMotionSettings } from "@/components/MotionProvider";

/** Largest tilt, in degrees. Small on purpose: the cards can contain video controls. */
const MAX_TILT_DEGREES = 4;
const TILT_SPRING = { stiffness: 220, damping: 22, mass: 0.6 } as const;
const PERSPECTIVE_PX = 900;

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Tilts its content toward a mouse pointer and gives touch and pen input a
 * small press response. Only the themes whose motion preset enables it tilt
 * (see src/lib/motion.ts); everywhere else this renders a plain wrapper, so
 * it costs nothing when motion is subtle or off. Keyboard focus never moves
 * the card.
 */
export function TiltCard({ children, className }: TiltCardProps) {
  const { level, preset } = useMotionSettings();
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [MAX_TILT_DEGREES, -MAX_TILT_DEGREES]), TILT_SPRING);
  const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-MAX_TILT_DEGREES, MAX_TILT_DEGREES]), TILT_SPRING);

  if (level === "off" || !preset.tilt) {
    return <div className={className}>{children}</div>;
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((event.clientY - rect.top) / rect.height - 0.5);
  }

  function reset() {
    pointerX.set(0);
    pointerY.set(0);
  }

  return (
    <motion.div
      className={className}
      style={{ rotateX, rotateY, transformPerspective: PERSPECTIVE_PX }}
      whileTap={{ scale: 0.99 }}
      onPointerMove={handlePointerMove}
      onPointerLeave={reset}
      onPointerCancel={reset}
    >
      {children}
    </motion.div>
  );
}
