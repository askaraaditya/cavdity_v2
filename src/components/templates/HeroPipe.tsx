"use client";

import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CountUp } from "@/components/ui/CountUp";
import { SplitWords } from "@/components/ui/SplitWords";
import { ProfilePhoto } from "@/components/ProfilePhoto";
import {
  HeroIntro,
  HeroStage,
  useHeroMotion,
} from "@/components/templates/HeroBits";
import { useCopy } from "@/components/CopyProvider";
import { fill } from "@/lib/copy/format";
import { BAND_PRIMARY } from "@/components/templates/band-styles";
import { splitRole } from "@/components/templates/hero-data";
import type { TemplateHeroProps } from "@/components/templates/types";

/**
 * Pipe: gradient bento. A blue band carries the headline; the portrait on the
 * right is overlaid by two floating white cards, one charting the most
 * advanced skills and one counting published projects and skills. All values
 * come from the CMS, and a card whose data is empty is simply left out.
 */
export function HeroPipe({ profile, insights }: TemplateHeroProps) {
  const { item, words } = useHeroMotion();
  const copy = useCopy();
  const role = splitRole(profile.role);
  const chartSkills = insights.topSkills.slice(0, 4);

  return (
    <section
      id="top"
      className="band relative overflow-hidden px-6 pb-16 pt-14 sm:px-10 sm:pt-20 lg:px-16"
    >
      <HeroStage className="relative z-10 mx-auto max-w-6xl">
        <div className="grid items-start gap-14 lg:grid-cols-2">
          <div className="max-w-xl">
            <motion.h1
              variants={words}
              className="font-display text-4xl font-bold leading-[1.08] text-[var(--band-text)] sm:text-5xl lg:text-[3.5rem] [overflow-wrap:anywhere]"
            >
              <span className="block">
                <SplitWords text={profile.name} />
              </span>
              <span className="mt-2 block">
                <span className="text-[var(--band-highlight)]">
                  <SplitWords text={role.lead} />
                </span>
                {role.joiner && (
                  <>
                    {" "}
                    <SplitWords text={`${role.joiner} ${role.tail}`} />
                  </>
                )}
              </span>
            </motion.h1>

            <HeroIntro profile={profile} className="band-muted mt-6" />

            <motion.div
              variants={item}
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
                className="border-[var(--band-border)] bg-transparent text-[var(--band-text)] hover:text-[var(--band-text)]"
              >
                {copy.hero.secondaryCta}
              </Button>
            </motion.div>
          </div>

          <motion.div
            variants={item}
            className="relative mx-auto w-full max-w-md lg:max-w-none"
          >
            {chartSkills.length > 0 && (
              <div className="absolute -top-5 right-3 z-20 w-56 rounded-[var(--radius-lg)] bg-[var(--band-surface)] p-4 text-[var(--band-on-surface)] shadow-[var(--shadow-glass)] sm:right-8 lg:right-0">
                <p className="text-xs font-semibold">{copy.hero.strongestSkills}</p>
                <ul className="mt-3 space-y-2.5">
                  {chartSkills.map((skill) => (
                    <li key={skill.name}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="truncate">{skill.name}</span>
                        <span className="ml-2 shrink-0 opacity-70">
                          {skill.level}%
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--color-border)]">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${skill.level}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {insights.projectCount > 0 && (
              <div className="absolute -left-2 top-40 z-20 min-w-[11rem] rounded-[var(--radius-lg)] bg-[var(--band-surface)] p-4 text-[var(--band-on-surface)] shadow-[var(--shadow-glass)] sm:left-0 lg:-left-8">
                <p className="text-xs opacity-70">{copy.hero.projectsLabel}</p>
                <p className="font-display text-3xl font-bold">
                  <CountUp value={String(insights.projectCount)} />
                </p>
                {insights.skillCount > 0 && (
                  <p className="mt-2 border-t border-[var(--color-border)] pt-2 text-xs opacity-80">
                    {fill(copy.hero.skillsLine, { count: insights.skillCount })}
                  </p>
                )}
              </div>
            )}

            <div className="ml-8 lg:ml-16">
              <ProfilePhoto
                name={profile.name}
                avatarUrl={profile.avatarUrl}
                alt={profile.avatarAlt}
              />
            </div>
          </motion.div>
        </div>

        {insights.topSkills.length > 0 && (
          <motion.div variants={item} className="mt-16">
            <p className="band-muted text-xs uppercase tracking-widest">
              {copy.hero.toolkit}
            </p>
            <ul
              aria-label={copy.hero.toolkit}
              className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-3 sm:gap-x-10"
            >
              {insights.topSkills.map((skill) => (
                <li
                  key={skill.name}
                  className="font-display text-base font-bold text-[var(--band-text)] opacity-80"
                >
                  {skill.name}
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </HeroStage>
    </section>
  );
}
