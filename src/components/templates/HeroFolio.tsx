"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, Check, Mail } from "lucide-react";
import { useCopy } from "@/components/CopyProvider";
import { fill } from "@/lib/copy/format";
import { emailLink } from "@/lib/copy/links";
import { Button } from "@/components/ui/Button";
import {
  HeroStage,
  ShowcaseImage,
  useHeroMotion,
} from "@/components/templates/HeroBits";
import type { TemplateHeroProps } from "@/components/templates/types";

/** Dark rounded chip with a slight tilt, the look of the floating tool panels in the reference. */
const CHIP =
  "rounded-[var(--radius-lg)] bg-[var(--band-cta-bg)] text-[var(--band-cta-fg)] shadow-[var(--shadow-md)]";

/**
 * Folio: cream paper and folder tabs. A thin header row, the name stacked in
 * wide heavy type, and a blue folder drawn in CSS with the showcase project
 * peeking out of it. A dark chip with the edition year and e-mail leans in
 * below the folder on the left, a second one listing the skill categories sits
 * on its top right corner. Both stay clear of the folder's own text.
 */
export function HeroFolio({ profile, insights }: TemplateHeroProps) {
  const { item } = useHeroMotion();
  const copy = useCopy();
  const year = new Date().getFullYear();
  const nameWords = profile.name.split(/\s+/).filter(Boolean);
  const showcase = insights.showcase;
  const menu = insights.categoryTitles.slice(0, 3);

  return (
    <section
      id="top"
      className="relative overflow-hidden px-6 pb-20 pt-24 sm:px-8 lg:px-12"
    >
      <HeroStage className="mx-auto max-w-6xl">
        <motion.div
          variants={item}
          className="flex items-center justify-between gap-4 border-b border-[var(--color-border-strong)] pb-3 text-[0.7rem] font-semibold uppercase tracking-[0.14em] sm:text-xs"
        >
          <span>{copy.hero.portfolioWord}</span>
          <span className="hidden truncate sm:block">{profile.role}</span>
          <span>{year}</span>
        </motion.div>

        <div className="mt-10 grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <h1 className="font-display text-[clamp(2rem,5.5vw,5rem)] leading-[0.95] text-[var(--color-text)] [overflow-wrap:anywhere]">
              {nameWords.map((word) => (
                <motion.span key={word} variants={item} className="block">
                  {word}
                </motion.span>
              ))}
            </h1>
            <motion.p
              variants={item}
              data-fb="folio-tag"
              className="mt-7 max-w-sm text-sm font-bold uppercase leading-snug tracking-wide text-[var(--color-text)]"
            >
              {profile.tagline}
            </motion.p>
            <motion.div
              variants={item}
              data-fb="folio-cta"
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <Button href="#projects" size="lg">
                {copy.hero.primaryCta}
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button href="#contact" variant="secondary" size="lg">
                {copy.hero.secondaryCta}
              </Button>
            </motion.div>
          </div>

          <motion.div
            variants={item}
            className="relative mx-auto w-full max-w-md pb-10 pt-10"
          >
            {/* Folder back with its tab, the paper sliding out of it, then the folder front. */}
            <div
              aria-hidden="true"
              className="absolute left-0 top-4 h-8 w-36 rounded-t-[var(--radius-lg)] bg-[var(--color-accent)]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-10 bottom-10 rounded-[var(--radius-xl)] rounded-tl-none bg-[var(--color-accent)]"
            />
            <div className="relative mx-6 -rotate-2 overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-md)]">
              <div className="aspect-[16/10] w-full">
                {showcase?.thumbnailUrl ? (
                  <ShowcaseImage
                    src={showcase.thumbnailUrl}
                    alt={fill(copy.a11y.projectPreview, { title: showcase.title })}
                    className="object-top"
                  />
                ) : (
                  <p className="font-display flex h-full items-center justify-center px-6 text-center text-2xl text-[var(--color-text)]">
                    {showcase?.title ?? profile.name}
                  </p>
                )}
              </div>
            </div>
            <div className="relative -mt-14 rounded-[var(--radius-xl)] bg-[var(--color-primary)] px-6 pb-6 pt-16 text-[var(--color-on-primary)] shadow-[var(--shadow-glass)]">
              <p className="font-display text-xl" data-fb="folio-brand">
                {showcase ? showcase.title : profile.role}
              </p>
              {/* Full strength: on this fill white at 90% opacity falls under the 4.5:1 AA ratio for small text. */}
              {showcase && (
                <p className="mt-1 text-sm" data-fb="folio-role">
                  {showcase.role} · {showcase.year}
                </p>
              )}
            </div>

            <div
              className={`${CHIP} absolute -bottom-3 -left-2 -rotate-4 px-4 py-3 sm:-left-8`}
            >
              <p className="text-sm font-semibold">{fill(copy.hero.edition, { year })}</p>
              <a
                href={emailLink(copy)}
                aria-label={`${copy.hero.sayHello}: ${copy.contact.email}`}
                className="mt-2 flex items-center gap-2 text-xs underline-offset-4 hover:underline"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                {copy.hero.sayHello}
              </a>
            </div>

            {menu.length > 0 && (
              <ul
                aria-label={copy.a11y.skillCategories}
                className={`${CHIP} absolute -right-2 -top-6 rotate-3 space-y-2 px-4 py-3 sm:-right-6`}
              >
                {menu.map((title, index) => (
                  <li key={title}>
                    <a
                      href="#skills"
                      className="flex items-center gap-2 text-sm underline-offset-4 hover:underline"
                    >
                      {index === 0 ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <span className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {title}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        </div>
      </HeroStage>
    </section>
  );
}
