"use client";

import { motion } from "framer-motion";
import { SplitWords } from "@/components/ui/SplitWords";
import { CountUp } from "@/components/ui/CountUp";
import { useCopy } from "@/components/CopyProvider";
import { fill } from "@/lib/copy/format";
import { SocialDock } from "@/components/SocialDock";
import { ProfilePhoto } from "@/components/ProfilePhoto";
import {
  HeroActions,
  HeroIntro,
  HeroStage,
  ShowcaseImage,
  useHeroMotion,
} from "@/components/templates/HeroBits";
import { initialsOf, splitRole } from "@/components/templates/hero-data";
import type { TemplateHeroProps } from "@/components/templates/types";

/** Three small plus marks, a nod to the registration marks of a technical drawing. */
function Plus({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
    >
      <path d="M8 0V16M0 8H16" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * Canopy: minimalism and flat design. A centred headline with one highlighted
 * pill, two calls to action, a row of three product cards (portrait with a
 * live count, the toolkit as a diagram, the showcase project in a window)
 * and a quiet line of the core skills. Everything shown is read from the CMS.
 */
export function HeroCanopy({ profile, insights }: TemplateHeroProps) {
  const { item, words } = useHeroMotion();
  const copy = useCopy();
  const role = splitRole(profile.role);
  const diagramSkills = insights.topSkills.slice(0, 3);
  const extraSkills = Math.max(0, insights.skillCount - diagramSkills.length);

  return (
    <section
      id="top"
      className="relative overflow-hidden px-6 pb-16 pt-16 sm:px-8 sm:pt-24 lg:px-12"
    >
      <Plus className="absolute left-[12%] top-28 hidden text-[var(--deco-pink)] lg:block" />
      <Plus className="absolute right-[10%] top-44 hidden text-[var(--deco-pink)] lg:block" />
      <Plus className="absolute left-[6%] top-80 hidden text-[var(--deco-pink)] lg:block" />

      <HeroStage className="mx-auto max-w-6xl">
        <div className="flex flex-col items-center text-center">
          <motion.h1
            variants={words}
            className="font-display max-w-4xl text-balance text-4xl font-bold leading-[1.1] text-[var(--color-text)] sm:text-5xl md:text-6xl lg:text-7xl [overflow-wrap:anywhere]"
          >
            <span className="block">
              <SplitWords text={profile.name} />
            </span>
            <span className="mt-3 block">
              <span className="title-highlight">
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

          <HeroIntro
            profile={profile}
            className="mt-6 max-w-2xl text-[var(--color-text-muted)]"
          />
          <HeroActions className="mt-8 justify-center" />
        </div>

        <motion.div
          variants={item}
          className="mt-14 flex flex-col items-center justify-center gap-4 lg:flex-row lg:items-stretch lg:gap-6"
        >
          {/* Portrait with the live project count */}
          <div className="relative w-full max-w-[280px]">
            <ProfilePhoto
              name={profile.name}
              avatarUrl={profile.avatarUrl}
              alt={profile.avatarAlt}
            />
            {insights.projectCount > 0 && (
              <div className="glass absolute left-3 top-3 rounded-[var(--radius-md)] px-3 py-2 text-left shadow-[var(--shadow-sm)]">
                <p className="text-xs font-medium text-link">
                  {copy.hero.projectsLabel}
                </p>
                <p className="font-display text-2xl font-bold text-[var(--color-text)]">
                  <CountUp value={String(insights.projectCount)} />
                </p>
              </div>
            )}
          </div>

          {/* The toolkit as a diagram */}
          {diagramSkills.length > 0 && (
            <div className="glass flex w-full max-w-[240px] flex-col justify-between rounded-[var(--radius-xl)] p-6 text-left">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-4 border-primary/25 bg-primary/10 font-display text-lg font-bold text-link">
                {initialsOf(profile.name)}
              </div>
              <ul className="my-5 space-y-3" aria-label={copy.hero.strongestSkills}>
                {diagramSkills.map((skill) => (
                  <li
                    key={skill.name}
                    className="flex items-center gap-2 text-sm text-[var(--color-text)]"
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full bg-primary"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1 truncate">
                      {skill.name}
                    </span>
                    <span className="text-xs text-[var(--color-text-subtle)]">
                      {skill.level}%
                    </span>
                  </li>
                ))}
              </ul>
              {extraSkills > 0 && (
                <p className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-primary/50 text-sm font-semibold text-link">
                  +{extraSkills}
                </p>
              )}
            </div>
          )}

          {/* The showcase project in a window */}
          {insights.showcase && (
            <div className="glass w-full max-w-[420px] overflow-hidden rounded-[var(--radius-xl)] text-left">
              <div
                className="flex items-center gap-2 bg-primary px-4 py-2"
                aria-hidden="true"
              >
                <span className="h-3 w-3 rounded-full bg-[var(--color-on-primary)]/30" />
                <span className="h-3 w-3 rounded-full bg-[var(--color-on-primary)]/30" />
                <span className="h-3 w-3 rounded-full bg-[var(--color-on-primary)]/30" />
              </div>
              {insights.showcase.thumbnailUrl && (
                <div className="aspect-video bg-[var(--color-bg-elevated)]">
                  <ShowcaseImage
                    src={insights.showcase.thumbnailUrl}
                    alt={fill(copy.a11y.projectPreview, { title: insights.showcase.title })}
                  />
                </div>
              )}
              <div className="p-4">
                <p className="text-xs font-medium text-[var(--color-text-subtle)]">
                  {insights.showcase.role} · {insights.showcase.year}
                </p>
                <p className="font-display mt-1 text-lg font-bold text-[var(--color-text)] [overflow-wrap:anywhere]">
                  {insights.showcase.title}
                </p>
                <ul
                  data-fb="canopy-chips"
                  className="mt-3 flex flex-wrap gap-1.5"
                  aria-label={copy.a11y.technologies}
                >
                  {insights.showcase.tags.slice(0, 4).map((tag) => (
                    <li
                      key={tag}
                      className="ui-chip px-2.5 py-0.5 text-xs text-[var(--color-text-muted)]"
                    >
                      {tag}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </motion.div>

        {insights.topSkills.length > 0 && (
          <motion.div
            variants={item}
            className="mt-12 border-t border-[var(--color-border)] pt-8"
          >
            <ul
              aria-label={copy.hero.toolkit}
              className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 sm:gap-x-12"
            >
              {insights.topSkills.map((skill) => (
                <li
                  key={skill.name}
                  className="font-display text-lg font-bold text-[var(--color-text)] opacity-70 transition-opacity hover:opacity-100"
                >
                  {skill.name}
                </li>
              ))}
            </ul>
          </motion.div>
        )}

        <motion.div variants={item} className="mx-auto mt-12 w-fit max-w-full">
          <SocialDock />
        </motion.div>
      </HeroStage>
    </section>
  );
}
