"use client";

import { motion } from "framer-motion";
import { TrendingUp } from "lucide-react";
import { SplitWords } from "@/components/ui/SplitWords";
import { HeroStage, HeroIntro, HeroActions, useHeroMotion } from "@/components/templates/HeroBits";
import { heroFigures, initialsOf } from "@/components/templates/hero-data";
import { RoundAvatar } from "@/components/templates/RoundAvatar";
import { useCopy } from "@/components/CopyProvider";
import type { TemplateHeroProps } from "@/components/templates/types";
import { cn } from "@/lib/utils";

/** Skills listed on the right-hand card. */
const SKILL_ROWS = 4;

/** Where each floating figure chip sits on its card, and how it is turned. Full class names so Tailwind sees them. */
const CHIP_POSES = [
  "-left-3 -top-4 -rotate-[8deg] sm:-left-8",
  "-bottom-3 -right-3 rotate-[7deg] sm:-right-8",
  "-right-3 -top-4 rotate-[6deg] sm:-right-8",
] as const;

/** A small white chip with a label and a growing number, like the "Followers" and "Profile views" notes of the source. */
function FigureChip({ label, value, pose }: { label: string; value: number; pose: string }) {
  return (
    <div className={cn("absolute z-10 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 shadow-[var(--shadow-md)]", pose)}>
      <p className="text-[0.6875rem] text-[var(--color-text-muted)]">{label}</p>
      <p className="flex items-center gap-1 font-display text-lg leading-none text-[var(--gla-up)]">
        <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
        {value}
      </p>
    </div>
  );
}

/**
 * Glacier (PDF page 33): a sky-blue card that fades to white, a tight bold
 * headline centred under a floating pill menu, one glowing button, and two
 * tilted cards that fade into the page at the bottom. The left card is the
 * owner (photo, name, role); the right card lists the strongest skills. The
 * numbers on the chips are the real counts of published content, and a chip
 * for a count of zero is left out.
 */
export function HeroGlacier({ profile, insights }: TemplateHeroProps) {
  const { item, words } = useHeroMotion();
  const copy = useCopy();
  const figures = heroFigures(insights, {
    projects: copy.hero.figureProjects,
    skills: copy.hero.figureSkills,
    testimonials: copy.hero.figureTestimonials,
  });
  const skills = insights.topSkills.slice(0, SKILL_ROWS);

  return (
    <section id="top" className="px-3 pt-3 sm:px-5 sm:pt-4">
      <div className="relative isolate overflow-hidden rounded-[var(--radius-xl)] bg-[image:var(--tpl-gradient-hero)] px-5 pt-[calc(var(--tpl-nav-height)+5.5rem)] sm:px-10">
        <HeroStage className="mx-auto flex max-w-[var(--tpl-container)] flex-col items-center text-center">
          <motion.h1
            variants={words}
            className="font-display text-[clamp(2.25rem,5.6vw,3.75rem)] leading-[1.08] tracking-[-0.04em] text-[var(--color-text)] [overflow-wrap:anywhere]"
          >
            <span className="block" data-fb="glacier-name">
              <span
                aria-hidden="true"
                className="mr-3 inline-flex h-[0.95em] min-w-[0.95em] items-center justify-center rounded-[0.22em] bg-[var(--color-surface)] px-[0.12em] align-[-0.1em] text-[0.55em] text-[var(--color-link)] shadow-[var(--shadow-md)]"
              >
                {initialsOf(profile.name)}
              </span>
              <SplitWords text={profile.name} />
            </span>
            <span className="block" data-fb="glacier-title">
              <SplitWords text={profile.role} />
            </span>
          </motion.h1>
          <HeroIntro profile={profile} fb="glacier-intro" className="mt-5 max-w-xl text-[var(--color-text-muted)]" />
          <HeroActions className="mt-8 justify-center" />
        </HeroStage>

        <motion.div
          variants={item}
          initial="hidden"
          animate="show"
          className="relative mx-auto mt-16 grid max-w-[56rem] gap-10 pb-0 sm:mt-20 md:grid-cols-2 md:gap-16"
        >
          <div className="relative">
            <p className="mb-3 text-center font-display text-xl text-[var(--color-text-subtle)]">{copy.hero.profileLabel}</p>
            <div className="relative -rotate-[3deg] rounded-[var(--radius-xl)] border-[6px] border-[color-mix(in_oklab,var(--color-primary)_18%,var(--color-surface))] bg-[var(--color-surface)] p-5 pb-24 shadow-[var(--shadow-md)]">
              <RoundAvatar name={profile.name} avatarUrl={profile.avatarUrl} alt={profile.avatarAlt} className="h-20 w-20 text-2xl sm:h-24 sm:w-24" />
              <p className="mt-4 font-display text-xl text-[var(--color-text)]">{profile.name}</p>
              <p className="text-sm font-semibold text-[var(--color-text)]" data-fb="glacier-sub">{profile.role}</p>
              <p className="mt-1 text-sm text-[var(--color-text-muted)]">{profile.tagline}</p>
              {figures[0] && <FigureChip label={figures[0].label} value={figures[0].value} pose={CHIP_POSES[0]} />}
              {figures[1] && <FigureChip label={figures[1].label} value={figures[1].value} pose={CHIP_POSES[1]} />}
            </div>
          </div>

          <div className="relative">
            <p className="mb-3 text-center font-display text-xl text-[var(--color-text-subtle)]">{copy.hero.toolkit}</p>
            <div className="relative rotate-[3deg] rounded-[var(--radius-xl)] border-[6px] border-[color-mix(in_oklab,var(--color-primary)_18%,var(--color-surface))] bg-[var(--color-surface)] p-5 pb-24 shadow-[var(--shadow-md)]">
              <ul className="space-y-3">
                {skills.map((skill) => (
                  <li key={skill.name}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate font-semibold text-[var(--color-text)]">{skill.name}</span>
                      <span className="font-display tabular-nums text-[var(--color-text-muted)]">{skill.level}</span>
                    </div>
                    <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-[var(--color-muted)]">
                      <motion.span
                        className="block h-full rounded-full bg-[image:var(--tpl-gradient-accent)]"
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.max(4, Math.min(100, skill.level))}%` }}
                        transition={{ duration: 0.9, ease: "easeOut", delay: 0.5 }}
                      />
                    </span>
                  </li>
                ))}
              </ul>
              {figures[2] && <FigureChip label={figures[2].label} value={figures[2].value} pose={CHIP_POSES[2]} />}
            </div>
          </div>

          <svg aria-hidden="true" viewBox="0 0 160 60" fill="none" className="pointer-events-none absolute left-1/2 top-[55%] hidden h-14 w-40 -translate-x-1/2 text-[var(--color-primary)] opacity-50 md:block">
            <path d="M4 52C30 10 98 4 150 40" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            <path d="M132 36l20 6-10 18" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {/* The foot of the hero fades into the page, so the cards seem to rise out of it. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-[-5%] bottom-0 h-1/2 bg-gradient-to-t from-[var(--color-bg)] via-[color-mix(in_oklab,var(--color-bg)_72%,transparent)] to-transparent" />
        </motion.div>
      </div>
    </section>
  );
}
