"use client";

import { motion } from "framer-motion";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SplitWords } from "@/components/ui/SplitWords";
import { SocialDock } from "@/components/SocialDock";
import {
  HeroIntro,
  HeroStage,
  useHeroMotion,
} from "@/components/templates/HeroBits";
import { BAND_PRIMARY } from "@/components/templates/band-styles";
import { useCopy } from "@/components/CopyProvider";
import { initialsOf } from "@/components/templates/hero-data";
import type { TemplateHeroProps } from "@/components/templates/types";

/**
 * Cape: glassmorphism on dark. A full-height cinematic band: soft violet light
 * pools, film grain, the portrait fading in from the right (or the monogram
 * as a watermark when there is no photo), and a bottom-left headline whose
 * role is set in the italic serif accent. The band stays dark in light mode.
 */
export function HeroCape({ profile }: TemplateHeroProps) {
  const { item, words } = useHeroMotion();
  const copy = useCopy();

  return (
    <section
      id="top"
      className="band band-grain relative isolate min-h-[100svh] overflow-hidden"
    >
      <div aria-hidden="true" className="band-glow absolute inset-0 -z-10" />

      {profile.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote Cloudinary/https URL managed from the CMS
        <img
          src={profile.avatarUrl}
          alt=""
          aria-hidden="true"
          decoding="async"
          fetchPriority="high"
          className="absolute inset-y-0 right-0 -z-10 h-full w-full object-cover object-top opacity-40 [mask-image:linear-gradient(to_left,black_30%,transparent_95%)] lg:w-[55%] lg:opacity-70"
        />
      ) : (
        <span
          aria-hidden="true"
          className="font-display absolute -right-6 bottom-0 -z-10 select-none text-[34vw] font-bold leading-none text-[var(--band-text)] opacity-[0.05]"
        >
          {initialsOf(profile.name)}
        </span>
      )}

      <HeroStage className="relative flex min-h-[100svh] flex-col justify-end px-6 pb-24 pt-36 sm:px-12 lg:px-20 lg:pb-28">
        <div className="mx-auto w-full max-w-6xl">
          <motion.h1
            variants={words}
            className="font-display max-w-4xl text-[var(--band-text)] [overflow-wrap:anywhere]"
          >
            <span className="block text-[clamp(2.75rem,8.5vw,6.5rem)] font-bold leading-[1.02]">
              <SplitWords text={profile.name} />
            </span>
            <span className="font-accent mt-3 block text-[clamp(1.75rem,4.6vw,3.5rem)] leading-[1.1] text-[var(--band-highlight)]">
              <SplitWords text={profile.role} />
            </span>
          </motion.h1>

          <HeroIntro profile={profile} className="band-muted mt-6 max-w-xl" />

          <motion.div
            variants={item}
            className="mt-10 flex flex-wrap items-center gap-4"
          >
            <Button href="#projects" size="lg" className={BAND_PRIMARY}>
              {copy.hero.primaryCta}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              href="#contact"
              variant="secondary"
              size="lg"
              className="border-[var(--band-border)] bg-white/5 text-[var(--band-text)] backdrop-blur-sm hover:text-[var(--band-text)]"
            >
              {copy.hero.secondaryCta}
            </Button>
          </motion.div>

          <motion.div variants={item} className="mt-12 w-fit max-w-full">
            <SocialDock />
          </motion.div>
        </div>

        <motion.a
          href="#about"
          aria-label={copy.a11y.scrollToAbout}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2, duration: 0.6 }}
          className="band-muted absolute bottom-7 left-1/2 flex -translate-x-1/2 items-center gap-2 text-xs uppercase tracking-[0.2em]"
        >
          {copy.hero.scroll}
          <ArrowDown className="h-4 w-4 animate-bounce" aria-hidden="true" />
        </motion.a>
      </HeroStage>
    </section>
  );
}
