"use client";

import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CountUp } from "@/components/ui/CountUp";
import { ProfilePhoto } from "@/components/ProfilePhoto";
import {
  HeroIntro,
  HeroStage,
  useHeroMotion,
} from "@/components/templates/HeroBits";
import {
  BAND_PRIMARY,
  BAND_SECONDARY,
} from "@/components/templates/band-styles";
import { heroFigures } from "@/components/templates/hero-data";
import { useCopy } from "@/components/CopyProvider";
import type { TemplateHeroProps } from "@/components/templates/types";

/**
 * Crimson: near-black and red. An oversized word in the extra-condensed face
 * sits behind the portrait, the name is stacked word by word in tall caps with
 * an italic greeting above it, and a column of real figures (projects, skills,
 * testimonials) with big red numerals runs down the right. The band stays dark
 * in light mode as well. Figures that are zero are left out.
 */
export function HeroCrimson({ profile, insights }: TemplateHeroProps) {
  const { item, words } = useHeroMotion();
  const copy = useCopy();
  const nameWords = profile.name.split(/\s+/).filter(Boolean);
  const figures = heroFigures(insights, {
    projects: copy.hero.figureProjects,
    skills: copy.hero.figureSkills,
    testimonials: copy.hero.figureTestimonials,
  });

  return (
    <section
      id="top"
      className="band band-glow relative isolate overflow-hidden"
    >
      <span
        aria-hidden="true"
        className="display-xl pointer-events-none absolute inset-x-0 top-6 -z-10 select-none text-center text-[clamp(5rem,23vw,21rem)] text-[var(--deco-pink)] [mask-image:linear-gradient(to_bottom,black_45%,transparent_95%)]"
      >
        {copy.hero.portfolioWord}
      </span>

      <HeroStage className="mx-auto grid max-w-6xl items-end gap-10 px-6 pb-16 pt-24 sm:px-8 sm:pt-32 lg:grid-cols-[1fr_1.1fr_auto] lg:px-12">
        <div>
          <motion.p
            variants={item}
            className="font-accent text-4xl text-[var(--band-text)] sm:text-5xl"
          >
            {copy.hero.crimsonGreeting}
          </motion.p>
          <motion.h1
            variants={words}
            className="font-display mt-2 text-[clamp(2.75rem,8vw,5.5rem)] leading-[0.92] text-[var(--band-text)] [overflow-wrap:anywhere]"
          >
            {nameWords.map((word) => (
              <motion.span key={word} variants={item} className="block">
                {word}
              </motion.span>
            ))}
          </motion.h1>
          <motion.p
            variants={item}
            className="font-display mt-5 text-lg font-bold uppercase leading-snug tracking-[0.06em] text-[var(--band-highlight)] sm:text-xl"
          >
            {profile.role}
          </motion.p>
          <HeroIntro
            profile={profile}
            className="band-muted mt-5 max-w-md text-base"
          />
          <motion.div
            variants={item}
            data-fb="crimson-cta"
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <Button href="#projects" size="lg" className={BAND_PRIMARY}>
              {copy.hero.primaryCta}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              href="#contact"
              variant="secondary"
              size="lg"
              className={BAND_SECONDARY}
            >
              {copy.hero.secondaryCta}
            </Button>
          </motion.div>
        </div>

        <motion.div
          variants={item}
          className="mx-auto w-full max-w-sm lg:max-w-none"
        >
          <div className="[mask-image:linear-gradient(to_bottom,black_70%,transparent)]">
            <ProfilePhoto
              name={profile.name}
              avatarUrl={profile.avatarUrl}
              alt={profile.avatarAlt}
            />
          </div>
        </motion.div>

        {figures.length > 0 && (
          <motion.dl
            variants={item}
            className="grid grid-cols-3 gap-6 lg:block lg:min-w-40 lg:space-y-6"
          >
            {figures.map((figure) => (
              <div
                key={figure.label}
                className="border-t border-[var(--band-border)] pt-4"
              >
                <dd className="font-display text-4xl text-[var(--band-highlight)] sm:text-5xl">
                  <CountUp value={String(figure.value)} />
                </dd>
                <dt className="band-muted mt-1 text-xs font-semibold uppercase tracking-[0.18em]">
                  {figure.label}
                </dt>
              </div>
            ))}
          </motion.dl>
        )}
      </HeroStage>
    </section>
  );
}
