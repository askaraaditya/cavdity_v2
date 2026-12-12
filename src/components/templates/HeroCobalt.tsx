"use client";

import { motion } from "framer-motion";
import { MessageCircle } from "lucide-react";
import { useCopy } from "@/components/CopyProvider";
import { fill } from "@/lib/copy/format";
import { whatsappLink } from "@/lib/copy/links";
import { Button } from "@/components/ui/Button";
import { SplitWords } from "@/components/ui/SplitWords";
import { ProfilePhoto } from "@/components/ProfilePhoto";
import { HeroStage, useHeroMotion } from "@/components/templates/HeroBits";
import { splitRole } from "@/components/templates/hero-data";
import type { TemplateHeroProps } from "@/components/templates/types";

/** Resting tilt of each pill in the pile. Full class names so Tailwind can see them. */
const PILL_TILTS = [
  "-rotate-6",
  "rotate-3",
  "-rotate-2",
  "rotate-6",
  "-rotate-3",
  "rotate-2",
] as const;

/**
 * Cobalt: white and cobalt. A headline that sets an italic serif phrase against
 * heavy caps, the portrait between two short notes with a chat pill pinned to
 * it, and below that a cobalt band holding a loose pile of white pills, one per
 * strongest skill. The band is decoration (the Skills section has the details),
 * so it is hidden from assistive technology.
 */
export function HeroCobalt({ profile, insights }: TemplateHeroProps) {
  const { item, words } = useHeroMotion();
  const copy = useCopy();
  const role = splitRole(profile.role);
  const whatsapp = whatsappLink(copy);
  const second = role.joiner ? `${role.joiner} ${role.tail}` : profile.name;
  const focus = insights.categoryTitles.slice(0, 3).join(", ");

  return (
    <section id="top" className="relative overflow-hidden">
      <HeroStage className="mx-auto max-w-6xl px-6 pt-14 sm:px-8 sm:pt-20 lg:px-12">
        <motion.h1
          variants={words}
          className="font-display text-center text-[clamp(2.25rem,7.4vw,5.75rem)] leading-[1] text-[var(--color-text)] [overflow-wrap:anywhere]"
        >
          <span className="block normal-case">
            <span className="font-accent mr-3 text-[1.15em] font-normal">
              {copy.hero.cobaltGreeting}
            </span>
            <span className="font-accent text-[1.15em] font-normal">
              <SplitWords text={role.lead.toLowerCase()} />
            </span>
          </span>
          <span className="mt-1 block text-link">
            <SplitWords text={second} />
          </span>
        </motion.h1>

        <div className="mt-10 grid items-end gap-8 md:grid-cols-[1fr_minmax(0,20rem)_1fr]">
          <motion.p
            variants={item}
            data-fb="cobalt-tag"
            className="order-2 max-w-xs text-sm font-semibold uppercase leading-relaxed tracking-wide text-[var(--color-text)] md:order-none"
          >
            {profile.tagline}
          </motion.p>

          <motion.div
            variants={item}
            className="relative mx-auto w-full max-w-[20rem]"
          >
            <ProfilePhoto
              name={profile.name}
              avatarUrl={profile.avatarUrl}
              alt={profile.avatarAlt}
            />
            {whatsapp && (
              <Button
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute -bottom-5 left-1/2 -translate-x-1/2"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                {copy.hero.chat}
              </Button>
            )}
          </motion.div>

          <motion.p
            variants={item}
            data-fb="cobalt-note"
            className="order-3 max-w-xs text-sm leading-relaxed text-[var(--color-text-muted)] md:ml-auto md:text-right"
          >
            {focus ? fill(copy.hero.focusedOn, { focus }) : profile.role}
          </motion.p>
        </div>
      </HeroStage>

      {insights.topSkills.length > 0 && (
        <div
          aria-hidden="true"
          className="band mt-16 px-6 pb-16 pt-16 sm:px-8 sm:pt-20"
        >
          <div className="mx-auto max-w-6xl">
            <p className="font-display text-[clamp(2rem,6vw,4.5rem)] leading-none">
              {copy.hero.toolsLead}{" "}
              <span className="font-accent normal-case text-[var(--band-highlight)] text-[1.15em] font-normal">
                {copy.hero.toolsAccent}
              </span>
            </p>
            <ul className="mx-auto mt-12 flex max-w-3xl flex-wrap justify-center gap-3">
              {insights.topSkills.map((skill, index) => (
                <li
                  key={skill.name}
                  className={`font-accent rounded-full bg-[var(--band-surface)] px-6 py-2.5 text-xl text-[var(--band-on-surface)] sm:text-2xl ${PILL_TILTS[index % PILL_TILTS.length]}`}
                >
                  {skill.name}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
