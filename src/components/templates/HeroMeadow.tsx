"use client";

import { motion } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { SplitWords } from "@/components/ui/SplitWords";
import { HeroStage, HeroIntro, HeroActions, useHeroMotion } from "@/components/templates/HeroBits";
import { useCopy } from "@/components/CopyProvider";
import type { TemplateHeroProps } from "@/components/templates/types";

/** Flowers scattered over the meadow: how many, the strip of the picture they cover and the three colour tokens they cycle through. */
const FLOWER_COUNT = 96;
const FLOWER_TOP = 696;
const FLOWER_DEPTH = 100;
const FLOWER_FILLS = ["var(--mea-flower-orange)", "var(--mea-flower-violet)", "var(--mea-flower-white)"] as const;

interface Flower {
  x: number;
  y: number;
  r: number;
  fill: string;
}

/**
 * A fixed pseudo-random scatter (a small linear congruential generator with a
 * constant seed), computed once when the module loads. The same flowers appear on
 * the server and in the browser, so the page never hydrates differently.
 */
const FLOWERS: readonly Flower[] = (() => {
  let seed = 7;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  return Array.from({ length: FLOWER_COUNT }, (_, index) => {
    const depth = next();
    return {
      x: Math.round(next() * 1440),
      y: Math.round(FLOWER_TOP + depth * FLOWER_DEPTH),
      r: Math.round((2.5 + depth * 6) * 10) / 10,
      fill: FLOWER_FILLS[index % FLOWER_FILLS.length],
    };
  });
})();

/**
 * The landscape: the sky is the section's own gradient, and everything else is
 * drawn here in the template's hill and flower tokens, so light and dark mode
 * repaint it. Original artwork, not a reproduction of the photograph in the
 * source page.
 */
function Landscape() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 1440 800"
      preserveAspectRatio="xMidYMax slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <radialGradient id="meadow-sun" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="var(--mea-sun)" stopOpacity="0.9" />
          <stop offset="1" stopColor="var(--mea-sun)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="720" cy="520" r="300" fill="url(#meadow-sun)" />
      <path d="M540 650 L720 580 L880 490 L1010 440 L1120 400 L1230 340 L1330 320 L1440 300 V640Z" fill="var(--mea-hill-far)" opacity="0.75" />
      <path d="M0 300 L90 270 L160 232 L230 272 L300 340 L390 420 L470 500 L540 580 L0 650Z" fill="var(--mea-hill-far)" />
      <path d="M0 400 C160 440 360 560 560 636 C640 668 700 688 770 700 L0 770Z" fill="var(--mea-hill-gold)" />
      <path d="M1440 372 C1300 450 1160 540 980 618 C900 654 820 688 720 712 L1440 792Z" fill="var(--mea-hill-green)" opacity="0.92" />
      <path d="M0 646 C240 604 480 654 720 692 C960 654 1200 604 1440 646 V800 H0Z" fill="var(--mea-hill-mid)" />
      {/* the house on the left slope */}
      <rect x="170" y="566" width="84" height="46" fill="var(--mea-sun)" />
      <path d="M160 568 L212 536 L266 568Z" fill="var(--mea-hill-near)" />
      {/* two trees on the middle ground */}
      <rect x="466" y="610" width="8" height="40" fill="var(--mea-hill-near)" />
      <circle cx="470" cy="596" r="40" fill="var(--mea-flower-orange)" opacity="0.85" />
      <rect x="1118" y="598" width="9" height="46" fill="var(--mea-hill-near)" />
      <circle cx="1122" cy="582" r="46" fill="var(--mea-hill-gold)" opacity="0.95" />
      <path d="M0 722 C260 692 520 742 800 724 C1060 708 1260 692 1440 718 V800 H0Z" fill="var(--mea-hill-near)" />
      {FLOWERS.map((flower, index) => (
        <circle key={index} cx={flower.x} cy={flower.y} r={flower.r} fill={flower.fill} />
      ))}
    </svg>
  );
}

/**
 * Meadow (PDF page 34): a landscape hero. One calm headline floats in the
 * sky above layered hills, a house, two trees and a field of flowers, with
 * the pill menu above it and a scroll cue sitting in the grass. The owner's
 * role is set in the serif italic accent under the name.
 */
export function HeroMeadow({ profile }: TemplateHeroProps) {
  const { item, words } = useHeroMotion();
  const copy = useCopy();

  return (
    <section id="top" className="relative isolate flex min-h-[40rem] items-start justify-center overflow-hidden bg-[image:var(--tpl-gradient-hero)] px-6 pb-40 pt-[calc(var(--tpl-nav-height)+5.5rem)] sm:min-h-[46rem] sm:pb-48 lg:min-h-[52rem] lg:pt-[calc(var(--tpl-nav-height)+7rem)]">
      <Landscape />
      <HeroStage className="relative mx-auto flex max-w-[var(--tpl-container)] flex-col items-center text-center">
        <motion.h1
          variants={words}
          className="font-display text-[clamp(2.75rem,8vw,5.5rem)] leading-[1.02] tracking-[-0.035em] text-[var(--color-text)] [overflow-wrap:anywhere]"
        >
          <span className="block">
            <SplitWords text={profile.name} />
          </span>
          <span className="font-accent mt-1 block text-[0.62em] leading-[1.1] text-[var(--color-link)]">
            <SplitWords text={profile.role} />
          </span>
        </motion.h1>
        <HeroIntro profile={profile} className="mt-5 max-w-xl text-[var(--color-text)]" />
        <HeroActions className="mt-8 justify-center" />
      </HeroStage>

      <motion.a
        variants={item}
        initial="hidden"
        animate="show"
        href="#about"
        className="absolute bottom-8 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-[color-mix(in_oklab,var(--mea-hill-near)_72%,transparent)] px-5 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-[var(--mea-flower-white)] backdrop-blur-sm"
      >
        {copy.hero.scroll}
        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
      </motion.a>
    </section>
  );
}
