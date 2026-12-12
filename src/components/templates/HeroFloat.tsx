"use client";

import { useId } from "react";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import { SplitWords } from "@/components/ui/SplitWords";
import { HeroStage, HeroIntro, HeroActions, useHeroMotion } from "@/components/templates/HeroBits";
import { useCopy } from "@/components/CopyProvider";
import { fill } from "@/lib/copy/format";
import type { TemplateHeroProps } from "@/components/templates/types";

/** How many folders the pile shows, and how many index pills sit under the shelf. */
const FOLDER_YEARS = 3;
const INDEX_PILLS = 4;

/**
 * The pile of glossy folders on a shelf. Pure decoration (aria-hidden), drawn in
 * the template's own decorative tokens so it follows light and dark mode. The
 * years on the tabs count back from the current year, and the card leaning out
 * of the front folder lists the owner's real skill categories.
 */
function FolderPile({ year, listTitle, lines }: { year: number; listTitle: string; lines: string[] }) {
  const gradientId = useId();
  const years = Array.from({ length: FOLDER_YEARS }, (_, index) => year - index);

  return (
    <div aria-hidden="true" className="relative mx-auto mt-10 w-full max-w-3xl sm:mt-14">
      <div className="absolute left-[31%] top-0 z-10 w-[26%] min-w-[7rem] -rotate-6 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 shadow-[var(--shadow-md)] sm:p-4">
        <p className="text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-[var(--color-text)] sm:text-xs">
          {listTitle}
        </p>
        <ul className="mt-2 space-y-1.5">
          {lines.map((line) => (
            <li key={line} className="truncate border-b border-[var(--color-border)] pb-1 text-[0.625rem] text-[var(--color-text-muted)] sm:text-xs">
              {line}
            </li>
          ))}
        </ul>
      </div>

      <svg viewBox="0 0 720 250" className="relative block h-auto w-full" fill="none" focusable="false">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* back folders, from left to right */}
        <path d="M30 250V120a22 22 0 0 1 22-22h92l26 28h120V250Z" fill="var(--deco-coral)" />
        <path d="M130 250V104a22 22 0 0 1 22-22h92l26 28h110V250Z" fill="var(--deco-yellow)" />
        <path d="M470 250V112a22 22 0 0 1 22-22h96l22 26h92a22 22 0 0 1 22 22v112Z" fill="var(--color-border-strong)" fillOpacity="0.28" />
        <path d="M560 250V150a22 22 0 0 1 22-22h86a22 22 0 0 1 22 22v100Z" fill="var(--color-accent)" fillOpacity="0.55" />
        {/* the front folder */}
        <path d="M250 250V112a24 24 0 0 1 24-24h82l26 30h112a24 24 0 0 1 24 24v108Z" fill="var(--deco-pink)" />
        <path d="M250 250V112a24 24 0 0 1 24-24h82l26 30h112a24 24 0 0 1 24 24v108Z" fill={`url(#${gradientId})`} />
        <g fill="var(--deco-ink)" fillOpacity="0.55" fontFamily="var(--font-heading)" fontWeight="600">
          <text x="318" y="204" fontSize="34" textAnchor="middle">
            {years[0]}
          </text>
          <text x="86" y="206" fontSize="18" textAnchor="middle" fillOpacity="0.7">
            {years[2]}
          </text>
          <text x="610" y="190" fontSize="17" textAnchor="middle" fillOpacity="0.8">
            {years[1]}
          </text>
        </g>
      </svg>
    </div>
  );
}

/**
 * Float (PDF page 32): a small meta row, an oversized light "Portfolio" word,
 * one quiet subtitle and a pile of folders standing on a shelf. Below the
 * shelf, the skill categories read like the contents page of the source.
 * Nothing here is coloured except the folders.
 */
export function HeroFloat({ profile, insights }: TemplateHeroProps) {
  const { item, words } = useHeroMotion();
  const copy = useCopy();
  const year = new Date().getFullYear();
  const categories = insights.categoryTitles.slice(0, INDEX_PILLS);
  const listLines = insights.topSkills.slice(0, 3).map((skill) => skill.name);

  return (
    <section id="top" className="relative overflow-hidden px-6 pb-0 pt-10 sm:px-8 sm:pt-14 lg:px-12">
      <HeroStage className="relative mx-auto max-w-[75rem]">
        <motion.div variants={item} className="flex items-center justify-between gap-4 text-xs text-[var(--color-text-muted)]">
          <span className="truncate font-medium text-[var(--color-text)]">{profile.name}</span>
          <span className="hidden rounded-full bg-[var(--color-bg-elevated)] px-4 py-1 uppercase tracking-[0.14em] sm:inline-block">
            {fill(copy.hero.edition, { year })}
          </span>
          <Plus className="h-4 w-4 shrink-0 text-[var(--color-text)]" aria-hidden="true" strokeWidth={1.5} />
        </motion.div>

        <div className="mt-14 text-center sm:mt-20">
          <motion.h1
            variants={words}
            className="font-display text-6xl leading-[0.95] text-[var(--color-text)] sm:text-7xl lg:text-8xl [overflow-wrap:anywhere]"
          >
            <span className="sr-only">{profile.name}: </span>
            <SplitWords text={copy.hero.portfolioWord} />
          </motion.h1>
          <motion.p variants={item} className="mt-5 text-sm tracking-wide text-[var(--color-text-muted)] sm:text-base">
            {profile.role}
          </motion.p>
          <HeroIntro profile={profile} className="mx-auto mt-5 max-w-xl text-[var(--color-text-muted)]" />
          <HeroActions className="mt-8 justify-center" />
        </div>

        <motion.div variants={item}>
          <FolderPile year={year} listTitle={copy.hero.toolkit} lines={listLines} />
        </motion.div>
      </HeroStage>

      {/* The shelf the folders stand on, edge to edge like the source. */}
      <div aria-hidden="true" className="-mx-6 h-3 bg-[var(--color-bg-elevated)] sm:-mx-8 sm:h-4 lg:-mx-12" />

      {categories.length > 0 && (
        <div className="py-10 sm:py-14">
          <ul data-fb="float-chips" className="mx-auto flex max-w-[75rem] flex-wrap items-center justify-center gap-x-3 gap-y-3">
            {categories.map((title, index) => (
              <li key={title} className="flex items-center gap-3">
                {index > 0 && (
                  <span aria-hidden="true" className="text-[var(--color-text-subtle)]">
                    -
                  </span>
                )}
                <span className="rounded-full bg-[var(--color-bg-elevated)] px-4 py-1.5 text-xs uppercase tracking-[0.14em] text-[var(--color-text-muted)] sm:text-sm">
                  {title}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
