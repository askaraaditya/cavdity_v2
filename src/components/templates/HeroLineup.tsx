"use client";

import { motion } from "framer-motion";
import { HeroStage, HeroIntro, HeroActions, useHeroMotion } from "@/components/templates/HeroBits";
import { showcaseWords } from "@/components/templates/hero-data";
import { useCopy } from "@/components/CopyProvider";
import { BAND_PRIMARY, BAND_SECONDARY } from "@/components/templates/band-styles";
import type { TemplateHeroProps } from "@/components/templates/types";
import { cn } from "@/lib/utils";

/** Pills in the pile, and the fill class of each (coral, white, cream, periwinkle, sky, peach, mint). */
const PILE_SIZE = 8;
const PILL_FILLS = ["lin-pill-1", "lin-pill-2", "lin-pill-3", "lin-pill-4", "lin-pill-5", "lin-pill-6", "lin-pill-7", "lin-pill-2"] as const;

/**
 * Tilt and sideways offset of each pill. Below the large breakpoint the pile is a
 * plain wrapping cluster, so only the tilt applies; from there on the pills form
 * the loose column of the source, pushed past the right edge of the panel.
 */
const PILL_POSES = [
  "-rotate-[10deg] lg:translate-x-2",
  "rotate-[6deg] lg:translate-x-16",
  "-rotate-[14deg] lg:-translate-x-2",
  "rotate-[8deg] lg:translate-x-14",
  "-rotate-[5deg] lg:translate-x-4",
  "rotate-[11deg] lg:translate-x-20",
  "-rotate-[8deg] lg:translate-x-1",
  "rotate-[5deg] lg:translate-x-12",
] as const;

/**
 * Lineup (PDF page 28): a flat electric-blue panel on deep navy. A huge,
 * light word sits at the bottom left with one short paragraph under it, and a
 * pile of tilted pastel pills (the owner's skills) spills over the right edge.
 * The tiny three-part label along the top is the owner's name, role and the
 * panel number, set the way the source sets its page header.
 */
export function HeroLineup({ profile, insights }: TemplateHeroProps) {
  const { item } = useHeroMotion();
  const copy = useCopy();
  const pills = showcaseWords(insights).slice(0, PILE_SIZE);

  return (
    <section id="top" className="px-3 pb-3 pt-[calc(var(--tpl-nav-height)+0.75rem)] sm:px-5">
      <div className="band relative isolate min-h-[34rem] overflow-hidden rounded-[var(--radius-xl)] px-6 pb-10 pt-6 sm:px-10 sm:pb-12 lg:min-h-[44rem]">
        <HeroStage className="relative flex h-full min-h-[inherit] flex-col">
          <motion.div variants={item} className="flex items-center justify-between gap-4 text-xs font-medium text-[var(--band-text)]">
            <span className="truncate">{profile.name}</span>
            <span className="hidden truncate sm:inline">{profile.role}</span>
            <span className="tabular-nums">01</span>
          </motion.div>

          {pills.length > 0 && (
            <ul
              aria-hidden="true"
              className="mt-8 flex flex-wrap gap-3 lg:pointer-events-none lg:absolute lg:-right-24 lg:top-6 lg:mt-0 lg:w-[46%] lg:flex-col lg:items-start lg:gap-4"
            >
              {pills.map((word, index) => (
                <motion.li
                  key={word}
                  variants={item}
                  className={cn(
                    "flex list-none items-center gap-3 rounded-full py-2.5 pl-3 pr-6 text-base font-semibold text-[var(--lin-pill-ink)] shadow-[var(--shadow-sm)] sm:text-lg lg:py-3 lg:pl-4 lg:pr-9 lg:text-[1.375rem]",
                    PILL_FILLS[index],
                    PILL_POSES[index],
                  )}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--lin-pill-ink)] text-sm font-bold text-[var(--lin-white)] lg:h-10 lg:w-10">
                    {word.charAt(0).toUpperCase()}
                  </span>
                  {word}
                </motion.li>
              ))}
            </ul>
          )}

          <div className="mt-auto pt-14 lg:max-w-[62%]">
            <motion.h1
              variants={item}
              className="font-display text-[clamp(3.75rem,15vw,10.5rem)] leading-[0.9] tracking-[-0.045em] text-[var(--band-text)] [overflow-wrap:anywhere]"
            >
              <span className="sr-only">{profile.name}: </span>
              {copy.hero.portfolioWord}
            </motion.h1>
            <HeroIntro profile={profile} className="band-muted mt-5 max-w-xl text-base leading-snug sm:text-lg" />
            <HeroActions className="mt-7" primaryClassName={BAND_PRIMARY} secondaryClassName={BAND_SECONDARY} />
          </div>
        </HeroStage>
      </div>
    </section>
  );
}
