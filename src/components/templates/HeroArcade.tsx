"use client";

import { motion } from "framer-motion";
import { SplitWords } from "@/components/ui/SplitWords";
import { HeroStage, HeroIntro, HeroActions, ShowcaseImage, useHeroMotion } from "@/components/templates/HeroBits";
import { useCopy } from "@/components/CopyProvider";
import { BAND_PRIMARY, BAND_SECONDARY } from "@/components/templates/band-styles";
import type { TemplateHeroProps } from "@/components/templates/types";
import type { ShowcaseProject } from "@/lib/queries/insights";
import { cn } from "@/lib/utils";

/** Fill classes of the five card colours, in the order of the source: purple, red, cyan, green, amber. */
const CARD_FILLS = ["arc-card-1", "arc-card-2", "arc-card-3", "arc-card-4", "arc-card-5"] as const;

/**
 * How each card of the fan is turned and lowered, for every possible number
 * of cards (1 to 5). The middle card stands straight and tallest; the others
 * lean away from it, like the hand of cards in the source.
 */
const FAN_POSES: Record<number, readonly string[]> = {
  1: ["w-[15rem] sm:w-[17rem]"],
  2: ["-rotate-[5deg] translate-y-3 w-[11rem] sm:w-[15rem]", "rotate-[5deg] translate-y-3 w-[11rem] sm:w-[15rem]"],
  3: [
    "-rotate-[6deg] translate-y-6 w-[9.5rem] sm:w-[14rem]",
    "w-[11rem] sm:w-[16rem]",
    "rotate-[6deg] translate-y-6 w-[9.5rem] sm:w-[14rem]",
  ],
  4: [
    "-rotate-[8deg] translate-y-8 w-[9rem] sm:w-[13rem]",
    "-rotate-[2deg] w-[10.5rem] sm:w-[15rem]",
    "rotate-[3deg] translate-y-2 w-[10.5rem] sm:w-[14rem]",
    "rotate-[9deg] translate-y-9 w-[9rem] sm:w-[12.5rem]",
  ],
  5: [
    "-rotate-[10deg] translate-y-12 w-[11rem] hidden sm:block sm:w-[12.5rem]",
    "-rotate-[5deg] translate-y-5 w-[9.5rem] sm:w-[14rem]",
    "w-[11rem] sm:w-[16rem]",
    "rotate-[5deg] translate-y-5 w-[9.5rem] sm:w-[14rem]",
    "rotate-[10deg] translate-y-12 w-[11rem] hidden sm:block sm:w-[12.5rem]",
  ],
};

/** The pill in the corner of a card, like the rating chip of the source: here it carries the project year. */
function YearPill({ year }: { year: string }) {
  if (!year) return null;
  return (
    <span className="shrink-0 whitespace-nowrap rounded-full bg-[color-mix(in_oklab,currentColor_14%,transparent)] px-2.5 py-1 text-xs font-bold tabular-nums">
      {year}
    </span>
  );
}

function ProjectCard({ project, pose, fillClass }: { project: ShowcaseProject; pose: string; fillClass: string }) {
  return (
    <div
      className={cn(
        "relative aspect-[3/4.2] shrink-0 overflow-hidden rounded-[var(--radius-xl)] p-4 shadow-[var(--shadow-glass)]",
        "transition-transform duration-[var(--tpl-hover-duration)] ease-[var(--tpl-motion-ease)] hover:-translate-y-3 motion-reduce:transition-none",
        fillClass,
        pose,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-display text-base leading-tight sm:text-xl">{project.title}</p>
          <p className="mt-0.5 truncate text-xs opacity-80 sm:text-sm">{project.role}</p>
        </div>
        <YearPill year={project.year} />
      </div>
      <div className="absolute inset-x-3 bottom-0 top-[30%] overflow-hidden rounded-t-[var(--radius-lg)] bg-[color-mix(in_oklab,currentColor_10%,transparent)]">
        {project.thumbnailUrl ? (
          <ShowcaseImage src={project.thumbnailUrl} alt="" />
        ) : (
          <span aria-hidden="true" className="flex h-full items-center justify-center font-display text-7xl opacity-60 sm:text-8xl">
            {project.title.charAt(0).toUpperCase()}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Arcade (PDF page 19): a dark screen with a faint perspective floor, one
 * centred bold headline and a fan of colourful cards rising from the bottom
 * edge. The cards are the owner's first published projects (picture, title,
 * role, year). With no project yet, one card shows the owner instead.
 */
export function HeroArcade({ profile, insights }: TemplateHeroProps) {
  const { item, words } = useHeroMotion();
  const copy = useCopy();
  const cards = insights.latest.slice(0, CARD_FILLS.length);
  const poses = FAN_POSES[Math.max(1, cards.length)];
  const fallback: ShowcaseProject = { title: profile.name, role: profile.role, year: "", tags: [], thumbnailUrl: profile.avatarUrl };

  return (
    <section id="top" className="band relative overflow-hidden px-6 pt-[calc(var(--tpl-nav-height)+3rem)] sm:px-8 lg:px-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 top-1/3 overflow-hidden">
        <div className="arc-grid absolute inset-x-[-20%] top-0 h-[140%]" />
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[image:var(--tpl-gradient-hero)]" />

      <HeroStage className="relative mx-auto flex max-w-[var(--tpl-container)] flex-col items-center text-center">
        <motion.h1
          variants={words}
          className="font-display text-4xl leading-[1.06] tracking-[-0.02em] text-[var(--band-text)] sm:text-5xl lg:text-[3.25rem] [overflow-wrap:anywhere]"
        >
          <span className="block">
            <SplitWords text={profile.name} />
          </span>
          <span className="block text-[var(--band-highlight)]">
            <SplitWords text={profile.role} />
          </span>
        </motion.h1>
        <HeroIntro profile={profile} className="band-muted mt-6 max-w-xl text-sm sm:text-base" />
        <HeroActions className="mt-8 justify-center" primaryClassName={BAND_PRIMARY} secondaryClassName={BAND_SECONDARY} />

        <ul className="relative -mb-10 mt-14 flex w-full items-end justify-center sm:-mb-16 sm:mt-16 [&>li]:-mx-2 sm:[&>li]:-mx-1" aria-label={copy.hero.figureProjects}>
          {(cards.length > 0 ? cards : [fallback]).map((project, index) => (
            <motion.li key={`${project.title}-${index}`} variants={item} className="list-none">
              <ProjectCard project={project} pose={poses[index] ?? ""} fillClass={CARD_FILLS[index % CARD_FILLS.length]} />
            </motion.li>
          ))}
        </ul>
      </HeroStage>
    </section>
  );
}
