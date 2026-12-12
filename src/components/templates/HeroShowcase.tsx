"use client";

import { motion } from "framer-motion";
import { SplitWords } from "@/components/ui/SplitWords";
import { HeroStage, HeroIntro, HeroActions, ShowcaseImage, useHeroMotion } from "@/components/templates/HeroBits";
import { heroFigures, initialsOf } from "@/components/templates/hero-data";
import { useCopy } from "@/components/CopyProvider";
import { fill } from "@/lib/copy/format";
import { BAND_PRIMARY, BAND_SECONDARY } from "@/components/templates/band-styles";
import type { TemplateHeroProps } from "@/components/templates/types";

/** Skills shown as stat bars in the panel. */
const STAT_ROWS = 4;

/**
 * Showcase (PDF page 9): a dark gallery whose first screen is a red,
 * game-style artwork band. A panel in the corner reads like a character sheet:
 * the owner's strongest skills as stat bars. The big picture is the showcase
 * project from the CMS; with none, the band shows the owner's initials.
 */
export function HeroShowcase({ profile, insights }: TemplateHeroProps) {
  const { item, words } = useHeroMotion();
  const copy = useCopy();
  const year = new Date().getFullYear();
  const showcase = insights.showcase;
  const stats = insights.topSkills.slice(0, STAT_ROWS);
  const figures = heroFigures(insights, {
    projects: copy.hero.figureProjects,
    skills: copy.hero.figureSkills,
    testimonials: copy.hero.figureTestimonials,
  });

  return (
    <section id="top" className="band band-grain relative overflow-hidden px-6 pb-16 pt-24 sm:px-8 sm:pb-20 sm:pt-28 lg:px-12">
      {/* The artwork: the showcase project in greyscale (so any picture sits in the red), fading out to the left so the headline stays readable. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-full opacity-40 lg:w-3/5 lg:opacity-70">
        {showcase?.thumbnailUrl ? (
          <ShowcaseImage src={showcase.thumbnailUrl} alt="" className="object-cover grayscale" />
        ) : (
          <div className="flex h-full w-full items-center justify-end pr-6 font-display text-[16rem] leading-none text-[var(--band-text)] opacity-20">
            {initialsOf(profile.name)}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[var(--band-bg)] via-[color-mix(in_oklab,var(--band-bg)_55%,transparent)] to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--band-bg-end)] to-transparent" />
      </div>

      <HeroStage className="relative mx-auto grid max-w-[75rem] items-end gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <motion.p
            variants={item}
            className="inline-flex items-center gap-2 border border-[var(--band-border)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--band-text)]"
          >
            {fill(copy.hero.edition, { year })}
          </motion.p>

          <motion.h1
            variants={words}
            className="mt-6 font-display text-5xl leading-[0.92] text-[var(--band-text)] sm:text-7xl lg:text-8xl [overflow-wrap:anywhere]"
          >
            <span className="block">
              <SplitWords text={profile.name} />
            </span>
            <span className="font-accent mt-2 block text-[0.6em] normal-case italic text-[var(--band-highlight)]">
              <SplitWords text={profile.role} />
            </span>
          </motion.h1>

          <HeroIntro profile={profile} className="band-muted mt-6 max-w-xl" />
          <HeroActions className="mt-8" primaryClassName={BAND_PRIMARY} secondaryClassName={BAND_SECONDARY} />
        </div>

        {stats.length > 0 && (
          <motion.div
            variants={item}
            className="rounded-[var(--radius-lg)] border border-[var(--band-border)] bg-[var(--band-surface)] p-5 text-[var(--band-on-surface)] shadow-[var(--shadow-glass)] lg:col-span-5"
          >
            <p className="font-display text-xl uppercase tracking-wide">{copy.hero.strongestSkills}</p>
            <ul className="mt-4 space-y-3">
              {stats.map((skill) => (
                <li key={skill.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5">
                  <span className="truncate text-sm font-medium">{skill.name}</span>
                  <span className="font-display text-base tabular-nums text-[var(--band-highlight)]">{skill.level}</span>
                  <span className="col-span-2 block h-1.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--band-on-surface)_16%,transparent)]">
                    <motion.span
                      className="block h-full rounded-full bg-[var(--color-primary)]"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(4, Math.min(100, skill.level))}%` }}
                      transition={{ duration: 0.9, ease: "easeOut", delay: 0.4 }}
                    />
                  </span>
                </li>
              ))}
            </ul>
            {figures.length > 0 && (
              <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-[color-mix(in_oklab,var(--band-on-surface)_16%,transparent)] pt-4">
                {figures.map((figure) => (
                  <div key={figure.label}>
                    <dd className="font-display text-2xl tabular-nums">{figure.value}</dd>
                    <dt className="truncate text-xs text-[color-mix(in_oklab,var(--band-on-surface)_72%,var(--band-surface))]">{figure.label}</dt>
                  </div>
                ))}
              </dl>
            )}
          </motion.div>
        )}
      </HeroStage>
    </section>
  );
}
