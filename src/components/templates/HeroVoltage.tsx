"use client";

import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SplitWords } from "@/components/ui/SplitWords";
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
import { showcaseWords, splitRole } from "@/components/templates/hero-data";
import { useCopy } from "@/components/CopyProvider";
import { SkillRibbon } from "@/components/templates/SkillRibbon";
import type { TemplateHeroProps } from "@/components/templates/types";

/** The four square handles of a design tool's selection box, one per corner. */
const HANDLE_POSITIONS = [
  "-left-2 -top-2",
  "-right-2 -top-2",
  "-bottom-2 -left-2",
  "-bottom-2 -right-2",
] as const;

/**
 * Voltage: pop blue and lime. An extra-wide caps headline on a blueprint grid,
 * the role set in a tilted lime pill, the portrait inside a selection box with
 * square handles and a name tag (the language of a design canvas), and a tilted
 * ribbon of real skills across the bottom.
 */
export function HeroVoltage({ profile, insights }: TemplateHeroProps) {
  const { item, words } = useHeroMotion();
  const copy = useCopy();
  const role = splitRole(profile.role);
  const ribbonWords = showcaseWords(insights);

  return (
    <section
      id="top"
      className="band band-grid relative overflow-hidden pt-16 sm:pt-20"
    >
      <HeroStage className="relative mx-auto max-w-6xl px-6 sm:px-8 lg:px-12">
        <div className="grid items-center gap-12 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <motion.h1
              variants={words}
              className="font-display text-[clamp(2rem,5vw,3.75rem)] leading-[1.02] text-[var(--band-text)] [overflow-wrap:anywhere]"
            >
              <span className="block" data-fb="voltage-name">
                <SplitWords text={profile.name} />
              </span>
              <span className="mt-4 block">
                <span
                  className="inline-block -rotate-2 rounded-full bg-[var(--band-cta-bg)] px-5 py-1 text-[var(--band-cta-fg)]"
                  data-fb="voltage-pill"
                >
                  <SplitWords text={role.lead} />
                </span>
                {role.joiner && (
                  <>
                    {" "}
                    <SplitWords text={`${role.joiner} ${role.tail}`} fb="voltage-pill" />
                  </>
                )}
              </span>
            </motion.h1>

            <HeroIntro profile={profile} className="band-muted mt-7 max-w-xl" />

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
                className={BAND_SECONDARY}
              >
                {copy.hero.secondaryCta}
              </Button>
            </motion.div>
          </div>

          <motion.div
            variants={item}
            className="relative mx-auto w-full max-w-sm pb-4 lg:max-w-none"
          >
            <div className="relative rounded-[var(--radius-lg)] border-2 border-[var(--band-cta-bg)] p-3">
              {HANDLE_POSITIONS.map((position) => (
                <span
                  key={position}
                  aria-hidden="true"
                  className={`absolute h-3.5 w-3.5 bg-[var(--band-cta-bg)] ${position}`}
                />
              ))}
              <ProfilePhoto
                name={profile.name}
                avatarUrl={profile.avatarUrl}
                alt={profile.avatarAlt}
              />
              <p className="absolute -bottom-5 right-4 rounded-[var(--radius-sm)] bg-[var(--band-cta-bg)] px-3 py-1 text-sm font-bold text-[var(--band-cta-fg)]">
                {profile.name}
              </p>
            </div>
          </motion.div>
        </div>
      </HeroStage>

      <SkillRibbon words={ribbonWords} className="-mx-8 mb-10 mt-16 sm:mb-14" />
    </section>
  );
}
