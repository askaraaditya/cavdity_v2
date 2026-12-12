"use client";

import { motion } from "framer-motion";
import { MousePointer2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SplitWords } from "@/components/ui/SplitWords";
import {
  HeroStage,
  HeroIntro,
  ShowcaseImage,
  useHeroMotion,
} from "@/components/templates/HeroBits";
import { useCopy } from "@/components/CopyProvider";
import { fill } from "@/lib/copy/format";
import { initialsOf } from "@/components/templates/hero-data";
import type { TemplateHeroProps } from "@/components/templates/types";

/** Where each floating label sits around the headline. Large screens only, so it never crowds a phone. */
const CURSOR_SLOTS = [
  { position: "left-[2%] top-[10%]", tone: "bg-[var(--deco-pink)]" },
  { position: "left-[7%] top-[40%]", tone: "bg-[var(--deco-coral)]" },
  { position: "right-[3%] top-[6%]", tone: "bg-[var(--deco-yellow)]" },
  { position: "right-[1%] top-[34%]", tone: "bg-[var(--deco-pink)]" },
] as const;

/**
 * Sketch: soft light. A centred headline whose role is an italic serif accent,
 * a dark pill call to action and the showcase project inside a gradient-framed
 * browser window. The labelled cursors floating around the headline carry the
 * names of real skills from the CMS.
 */
export function HeroSketch({ profile, insights }: TemplateHeroProps) {
  const { item, words } = useHeroMotion();
  const copy = useCopy();
  const labels = insights.topSkills.slice(0, CURSOR_SLOTS.length);
  const showcase = insights.showcase;

  return (
    <section
      id="top"
      className="relative overflow-hidden px-6 pb-12 pt-14 sm:px-8 sm:pt-20 lg:pt-24"
    >
      <HeroStage className="relative mx-auto max-w-5xl">
        {labels.map((skill, index) => (
          <motion.div
            key={skill.name}
            variants={item}
            aria-hidden="true"
            className={`pointer-events-none absolute z-10 hidden lg:block ${CURSOR_SLOTS[index].position}`}
          >
            <MousePointer2
              className="h-4 w-4 text-[var(--color-text)]"
              fill="currentColor"
              strokeWidth={1.5}
            />
            <span
              className={`ml-4 -mt-1 block whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium text-[var(--deco-ink)] ${CURSOR_SLOTS[index].tone}`}
            >
              {skill.name}
            </span>
          </motion.div>
        ))}

        <div className="text-center">
          <motion.h1
            variants={words}
            className="font-display text-balance text-4xl font-bold leading-tight text-[var(--color-text)] sm:text-5xl md:text-6xl [overflow-wrap:anywhere]"
          >
            <span className="block">
              <SplitWords text={profile.name} />
            </span>
            <span className="font-accent mt-1 block text-[1.1em] text-link">
              <SplitWords text={profile.role} />
            </span>
          </motion.h1>

          <HeroIntro
            profile={profile}
            className="mx-auto mt-6 max-w-xl text-[var(--color-text-muted)]"
          />

          <motion.div
            variants={item}
            data-fb="sketch-cta"
            className="mt-8 flex flex-wrap justify-center gap-3"
          >
            <Button href="#projects" size="lg">
              {copy.hero.primaryCta}
            </Button>
            <Button href="#contact" variant="secondary" size="lg">
              {copy.hero.secondaryCta}
            </Button>
          </motion.div>
        </div>

        <motion.div variants={item} className="relative mt-12 sm:mt-16">
          <div className="frame-gradient shadow-[var(--shadow-glass)]">
            <div className="overflow-hidden rounded-[calc(var(--radius-xl)-3px)] bg-[var(--color-surface)]">
              <div className="flex items-center gap-3 border-b border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-4 py-2.5">
                <div className="flex gap-1.5" aria-hidden="true">
                  <span className="h-3 w-3 rounded-full bg-[var(--color-border-strong)]/25" />
                  <span className="h-3 w-3 rounded-full bg-[var(--color-border-strong)]/25" />
                  <span className="h-3 w-3 rounded-full bg-[var(--color-border-strong)]/25" />
                </div>
                <p className="mx-auto max-w-[70%] truncate rounded bg-[var(--color-surface)] px-3 py-1 text-xs text-[var(--color-text-muted)]">
                  {showcase
                    ? `${showcase.title} · ${showcase.role}`
                    : profile.name}
                </p>
              </div>
              <div className="relative aspect-[16/10] w-full bg-[var(--color-bg-elevated)]">
                {showcase?.thumbnailUrl ? (
                  <ShowcaseImage
                    src={showcase.thumbnailUrl}
                    alt={fill(copy.a11y.projectPreview, { title: showcase.title })}
                    className="object-top"
                  />
                ) : (
                  <div
                    role="img"
                    aria-label={profile.avatarAlt}
                    className="flex h-full w-full items-center justify-center font-display text-7xl font-bold text-link sm:text-9xl"
                  >
                    {initialsOf(profile.name)}
                  </div>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </HeroStage>
    </section>
  );
}
