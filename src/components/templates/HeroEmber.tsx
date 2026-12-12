"use client";

import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CountUp } from "@/components/ui/CountUp";
import { SplitWords } from "@/components/ui/SplitWords";
import { ProfilePhoto } from "@/components/ProfilePhoto";
import {
  HeroIntro,
  HeroStage,
  ShowcaseImage,
  useHeroMotion,
} from "@/components/templates/HeroBits";
import { useCopy } from "@/components/CopyProvider";
import { heroFigures, showcaseWords } from "@/components/templates/hero-data";
import type { TemplateHeroProps } from "@/components/templates/types";

/** Circle the words travel on: radius in a 400 by 400 view box. */
const RING_RADIUS = 176;
const RING_PATH = `M 200 200 m -${RING_RADIUS} 0 a ${RING_RADIUS} ${RING_RADIUS} 0 1 1 ${RING_RADIUS * 2} 0 a ${RING_RADIUS} ${RING_RADIUS} 0 1 1 -${RING_RADIUS * 2} 0`;

/**
 * About how many characters of the ring's 15px, widely tracked type fit once
 * around the circle. Past this the end of the text runs over its own start.
 */
const RING_CHAR_BUDGET = 76;
const RING_SEPARATOR = " · ";

/**
 * The ring text: whole words only, never more than one lap. With only a few
 * words the list repeats, so the ring is never mostly empty.
 */
function ringLabel(words: readonly string[]): string {
  let unit = "";
  for (const word of words) {
    const next = `${unit}${word.toUpperCase()}${RING_SEPARATOR}`;
    if (next.length > RING_CHAR_BUDGET) break;
    unit = next;
  }
  if (unit === "") return "";
  return unit.repeat(Math.max(1, Math.floor(RING_CHAR_BUDGET / unit.length)));
}

/**
 * Ember: warm white and orange. The name sits over an orange role line, a row
 * of real figures sits under the buttons, and the latest project is a small
 * frosted card. On the right the portrait is circled by a slowly turning ring
 * of the skill names, with a frosted pill per skill category under it.
 */
export function HeroEmber({ profile, insights }: TemplateHeroProps) {
  const { item, words } = useHeroMotion();
  const copy = useCopy();
  const figures = heroFigures(insights, {
    projects: copy.hero.figureProjects,
    skills: copy.hero.figureSkills,
    testimonials: copy.hero.figureTestimonials,
  });
  const ringText = ringLabel(showcaseWords(insights));
  const showcase = insights.showcase;
  const services = insights.categoryTitles.slice(0, 3);

  return (
    <section
      id="top"
      className="relative overflow-hidden px-6 pb-20 pt-28 sm:px-8 sm:pt-32 lg:px-12"
    >
      <HeroStage className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-14 lg:grid-cols-2">
        <div className="min-w-0">
          <motion.h1
            variants={words}
            className="font-display text-[clamp(2.5rem,6.2vw,4.75rem)] leading-[1.04] text-[var(--color-text)] [overflow-wrap:anywhere]"
          >
            <span className="block" data-fb="ember-name">
              <SplitWords text={profile.name} />
            </span>
            <span className="title-highlight mt-1 block" data-fb="ember-title">
              <SplitWords text={profile.role} />
            </span>
          </motion.h1>

          <HeroIntro
            profile={profile}
            className="mt-6 max-w-lg text-[var(--color-text-muted)]"
          />

          <motion.div
            variants={item}
            data-fb="ember-cta"
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <Button href="#projects" size="lg">
              {copy.hero.primaryCta}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button href="#contact" variant="secondary" size="lg">
              {copy.hero.secondaryCta}
            </Button>
          </motion.div>

          {figures.length > 0 && (
            <motion.dl variants={item} className="mt-10 flex flex-wrap gap-y-4">
              {figures.map((figure) => (
                <div
                  key={figure.label}
                  className="border-[var(--color-border-strong)]/20 pr-6 [&:not(:first-child)]:border-l [&:not(:first-child)]:pl-6"
                >
                  <dd className="font-display text-3xl text-[var(--color-text)]">
                    <CountUp value={String(figure.value)} />
                  </dd>
                  <dt className="text-xs text-[var(--color-text-subtle)]">
                    {figure.label}
                  </dt>
                </div>
              ))}
            </motion.dl>
          )}

          {showcase && (
            <motion.a
              variants={item}
              href="#projects"
              className="glass mt-10 flex max-w-sm items-center gap-4 rounded-[var(--radius-lg)] p-3 pr-4"
            >
              {showcase.thumbnailUrl && (
                <span className="block h-14 w-14 shrink-0 overflow-hidden rounded-[var(--radius-md)]">
                  <ShowcaseImage src={showcase.thumbnailUrl} alt="" />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-[var(--color-text-subtle)]">
                  {copy.hero.latestWork}
                </span>
                <span className="block truncate text-sm font-semibold text-[var(--color-text)]">
                  {showcase.title}
                </span>
              </span>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-link"
                aria-hidden="true"
              />
            </motion.a>
          )}
        </div>

        <motion.div
          variants={item}
          className="relative mx-auto w-full max-w-md lg:max-w-none"
        >
          <div className="relative mx-auto aspect-square w-full max-w-[28rem]">
            <svg
              aria-hidden="true"
              viewBox="0 0 400 400"
              className="ring-spin absolute inset-0 h-full w-full text-[var(--color-link)]"
            >
              <path id="ember-ring" d={RING_PATH} fill="none" />
              <text className="fill-current text-[15px] font-bold tracking-[0.3em]">
                <textPath href="#ember-ring">{ringText}</textPath>
              </text>
            </svg>
            <div className="absolute inset-[16%]">
              <ProfilePhoto
                name={profile.name}
                avatarUrl={profile.avatarUrl}
                alt={profile.avatarAlt}
              />
            </div>
          </div>

          {services.length > 0 && (
            <ul
              aria-label={copy.a11y.skillCategories}
              data-fb="ember-chips"
              className="mt-8 flex flex-wrap justify-center gap-3"
            >
              {services.map((title) => (
                <li key={title}>
                  <a
                    href="#skills"
                    className="glass inline-flex items-center gap-3 rounded-[var(--radius-full)] py-2 pl-2 pr-4"
                  >
                    <span
                      aria-hidden="true"
                      className="h-7 w-7 shrink-0 rounded-full bg-[var(--deco-coral)]"
                    />
                    <span className="text-sm font-semibold text-[var(--color-text)]">
                      {title}
                    </span>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]"
                      aria-hidden="true"
                    />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </motion.div>
      </HeroStage>
    </section>
  );
}
