"use client";

import type { ReactNode } from "react";
import { motion, type Easing } from "framer-motion";

const easeOutExpo: Easing = [0.16, 1, 0.3, 1];

export function SkillBar({ name, level, icon }: { name: string; level: number; icon?: ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
        <span className="flex min-w-0 items-center gap-2.5 font-medium text-[var(--color-text)]">
          {icon}
          <span className="[overflow-wrap:anywhere]">{name}</span>
        </span>
        <span className="shrink-0 text-[var(--color-text-subtle)]">{level}%</span>
      </div>
      <div
        className="h-1.5 w-full overflow-hidden rounded-[var(--radius-full)] bg-[var(--color-border)]"
        role="progressbar"
        aria-label={name}
        aria-valuenow={level}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <motion.div
          className="h-full rounded-[var(--radius-full)] bg-gradient-to-r from-primary to-accent"
          initial={{ width: 0 }}
          whileInView={{ width: `${level}%` }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: easeOutExpo }}
        />
      </div>
    </div>
  );
}
