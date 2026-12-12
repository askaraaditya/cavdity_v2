"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, Plane } from "lucide-react";
import { SplitWords } from "@/components/ui/SplitWords";
import { HeroStage, HeroIntro, HeroActions, useHeroMotion } from "@/components/templates/HeroBits";
import { initialsOf, showcaseWords } from "@/components/templates/hero-data";
import { useCopy } from "@/components/CopyProvider";
import type { TemplateHeroProps } from "@/components/templates/types";

/** Round project pictures on the corner card, and skill words in the strip under the sky. */
const THUMB_COUNT = 3;
const STRIP_WORDS = 5;

/** How far the aircraft drifts up and down, in px, and the length of one cycle, in seconds. */
const DRIFT_DISTANCE = 10;
const DRIFT_DURATION = 7;

/**
 * Voyage (PDF page 39): a large rounded card painted as a sky, a three-line
 * headline on the left, an aircraft climbing out of the clouds on the right, a
 * notched card in the corner that leads to the work, and a quiet strip of
 * skill names under it, set where the source shows partner logos.
 */
export function HeroVoyage({ profile, insights }: TemplateHeroProps) {
  const { item, words } = useHeroMotion();
  const copy = useCopy();
  const thumbs = insights.latest.slice(0, THUMB_COUNT);
  const strip = showcaseWords(insights).slice(0, STRIP_WORDS);

  return (
    <section id="top" className="px-3 pt-[calc(var(--tpl-nav-height)+0.75rem)] sm:px-5">
      <div className="relative isolate min-h-[32rem] overflow-hidden rounded-[var(--radius-xl)] bg-[image:var(--tpl-gradient-hero)] px-6 pb-28 pt-12 sm:min-h-[36rem] sm:px-12 sm:pt-16 lg:min-h-[40rem] lg:px-16 lg:pt-20">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <span className="absolute -left-10 top-1/3 h-40 w-72 rounded-full bg-[var(--voy-cloud)] opacity-70 blur-2xl" />
          <span className="absolute right-1/4 top-1/2 h-48 w-96 rounded-full bg-[var(--voy-cloud)] opacity-60 blur-3xl" />
          <span className="absolute -bottom-10 left-1/3 h-44 w-[28rem] rounded-full bg-[var(--voy-cloud)] opacity-80 blur-2xl" />
        </div>

        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, x: 60, y: 40 }}
          animate={{ opacity: 1, x: 0, y: [0, -DRIFT_DISTANCE, 0] }}
          transition={{
            opacity: { duration: 0.7 },
            x: { duration: 0.9, ease: "easeOut" },
            y: { duration: DRIFT_DURATION, repeat: Infinity, ease: "easeInOut" },
          }}
          className="pointer-events-none absolute -right-8 top-6 hidden sm:block lg:-right-4 lg:top-4"
        >
          <span className="absolute right-[48%] top-[56%] h-3 w-[26rem] -rotate-[36deg] rounded-full bg-gradient-to-l from-[var(--voy-cloud)] to-transparent opacity-80 blur-md" />
          <Plane className="relative h-64 w-64 -rotate-[4deg] fill-[var(--voy-cloud)] stroke-transparent drop-shadow-[0_20px_26px_rgba(15,40,90,0.3)] lg:h-[24rem] lg:w-[24rem]" />
        </motion.div>

        <HeroStage className="relative max-w-3xl">
          <motion.h1
            variants={words}
            className="font-display text-[clamp(2.25rem,4.4vw,3.5rem)] leading-[1.08] tracking-[-0.03em] text-[var(--voy-ink)] [overflow-wrap:anywhere]"
          >
            <span className="block" data-fb="voyage-name">
              <SplitWords text={profile.name} />
            </span>
            <span className="block" data-fb="voyage-title">
              <SplitWords text={profile.role} />
            </span>
          </motion.h1>
          <HeroIntro profile={profile} className="mt-5 max-w-md text-[var(--voy-ink)] opacity-80" />
          <HeroActions className="mt-8" />
        </HeroStage>

        <motion.a
          variants={item}
          initial="hidden"
          animate="show"
          href="#projects"
          className="group absolute bottom-0 right-0 flex max-w-[calc(100%-1.5rem)] items-center gap-4 rounded-tl-[var(--radius-xl)] bg-[var(--color-bg)] py-4 pl-5 pr-4 transition-colors duration-[var(--tpl-hover-duration)] hover:bg-[var(--color-bg-elevated)]"
        >
          <span className="flex -space-x-3">
            {thumbs.length > 0
              ? thumbs.map((project) => (
                  <span key={project.title} className="h-11 w-11 overflow-hidden rounded-full border-2 border-[var(--color-bg)] bg-[var(--color-muted)]">
                    {project.thumbnailUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- remote Cloudinary/https URL managed from the CMS
                      <img src={project.thumbnailUrl} alt="" loading="eager" decoding="async" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center font-display text-sm text-[var(--color-link)]">{initialsOf(project.title)}</span>
                    )}
                  </span>
                ))
              : null}
          </span>
          <span className="font-display text-base text-[var(--color-text)]">{copy.hero.knowMore}</span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-primary)] text-[var(--color-on-primary)] transition-transform duration-[var(--tpl-hover-duration)] group-hover:rotate-12 motion-reduce:transition-none">
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </motion.a>
      </div>

      {strip.length > 0 && (
        <ul aria-label={copy.hero.toolkit} data-fb="voyage-chips" className="mx-auto flex max-w-[var(--tpl-container)] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-3 py-8 font-display text-lg text-[var(--color-text-muted)] sm:px-6 sm:text-xl">
          {strip.map((word) => (
            <li key={word}>{word}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
