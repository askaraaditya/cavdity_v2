"use client";

import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SplitWords } from "@/components/ui/SplitWords";
import { CountUp } from "@/components/ui/CountUp";
import { ProfilePhoto } from "@/components/ProfilePhoto";
import {
  HeroIntro,
  HeroStage,
  useHeroMotion,
} from "@/components/templates/HeroBits";
import { useCopy } from "@/components/CopyProvider";
import { fill } from "@/lib/copy/format";
import type { TemplateHeroProps } from "@/components/templates/types";

/** Pastel dots in front of the tiles that float over the portrait. Fixed order, repeated if needed. */
const TILE_DOTS = [
  "bg-[var(--deco-pink)]",
  "bg-[var(--deco-coral)]",
  "bg-[var(--deco-yellow)]",
] as const;

/**
 * Atelier: warm paper and a high-contrast serif. The headline sets the name in
 * roman and the role in italic, two frosted cards lean in from the sides, and
 * the portrait is crossed by glass tiles carrying the skill categories.
 */
export function HeroAtelier({ profile, insights }: TemplateHeroProps) {
  const { item, words } = useHeroMotion();
  const copy = useCopy();
  const tiles = insights.categoryTitles.slice(0, 3);

  return (
    <section
      id="top"
      className="relative overflow-hidden px-6 pb-20 pt-28 sm:px-8 sm:pt-32 lg:px-12"
    >
      <HeroStage className="mx-auto max-w-6xl">
        <div className="text-center">
          <motion.h1
            variants={words}
            className="font-display text-balance text-[clamp(2.75rem,8vw,6.25rem)] leading-[0.98] text-[var(--color-text)] [overflow-wrap:anywhere]"
          >
            <span className="block">
              <SplitWords text={profile.name} />
            </span>
            <span className="mt-1 block italic">
              <SplitWords text={profile.role} />
            </span>
          </motion.h1>

          <HeroIntro
            profile={profile}
            className="mx-auto mt-6 max-w-xl text-[var(--color-text-muted)]"
          />

          <motion.div
            variants={item}
            data-fb="atelier-cta"
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            <Button href="#projects" size="lg">
              {copy.hero.primaryCta}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button href="#contact" variant="secondary" size="lg">
              {copy.hero.secondaryCta}
            </Button>
          </motion.div>
        </div>

        <div className="mt-14 grid items-end gap-8 lg:grid-cols-[1fr_minmax(0,22rem)_1fr] lg:gap-10">
          <motion.div
            variants={item}
            className="glass rounded-[var(--radius-xl)] p-6 lg:-rotate-3"
          >
            <p className="font-display text-2xl leading-snug text-[var(--color-text)]">
              {profile.tagline}
            </p>
          </motion.div>

          <motion.div
            variants={item}
            className="relative order-first mx-auto w-full max-w-[22rem] lg:order-none"
          >
            <ProfilePhoto
              name={profile.name}
              avatarUrl={profile.avatarUrl}
              alt={profile.avatarAlt}
            />
            {tiles.length > 0 && (
              <ul
                aria-label={copy.a11y.skillCategories}
                className="absolute inset-x-3 bottom-4 flex flex-col gap-2"
              >
                {tiles.map((title, index) => (
                  <li
                    key={title}
                    className="glass flex items-center gap-3 rounded-[var(--radius-lg)] px-4 py-2.5 text-sm font-medium text-[var(--color-text)] odd:mr-10 even:ml-10"
                  >
                    <span
                      aria-hidden="true"
                      className={`h-3 w-3 shrink-0 rounded-full ${TILE_DOTS[index % TILE_DOTS.length]}`}
                    />
                    <span className="truncate">{title}</span>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>

          <motion.div
            variants={item}
            className="glass rounded-[var(--radius-xl)] p-6 lg:rotate-3"
          >
            {insights.projectCount > 0 ? (
              <>
                <p className="font-display text-5xl text-[var(--color-text)]">
                  <CountUp value={String(insights.projectCount)} />
                </p>
                <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                  {insights.projectCount === 1
                    ? copy.hero.projectCaptionOne
                    : copy.hero.projectCaption}
                  {insights.skillCount > 0
                    ? `, ${fill(copy.hero.skillsLine, { count: insights.skillCount })}`
                    : ""}
                </p>
              </>
            ) : (
              <p className="font-display text-2xl leading-snug text-[var(--color-text)]">
                {profile.role}
              </p>
            )}
          </motion.div>
        </div>
      </HeroStage>
    </section>
  );
}
