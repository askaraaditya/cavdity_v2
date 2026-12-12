"use client";

import { motion } from "framer-motion";
import { Mail, MessageCircle } from "lucide-react";
import { useCopy } from "@/components/CopyProvider";
import { emailLink, whatsappLink } from "@/lib/copy/links";
import { Button } from "@/components/ui/Button";
import { SocialDock } from "@/components/SocialDock";
import {
  HeroActions,
  HeroIntro,
  HeroStage,
  useHeroMotion,
} from "@/components/templates/HeroBits";
import { Flower, StarBurst } from "@/components/templates/HeroDecor";
import { splitRole } from "@/components/templates/hero-data";
import type { TemplateHeroProps } from "@/components/templates/types";

/** Outlined pastel pill: the signature of this template, used for each line of the headline. */
const PILL =
  "inline-block rounded-full border-2 border-[var(--color-border-strong)] bg-[var(--deco-pink)] px-5 py-1.5 text-[var(--deco-ink)] sm:px-6 sm:py-2 [overflow-wrap:anywhere]";

/**
 * Sendapp: playful neo-brutalism. The role is split into outlined pills with a
 * coral connector between them, ornaments float around the copy, and the
 * right column is a "start a project" card whose rows are the real contact
 * channels (WhatsApp and email) from the site configuration.
 */
export function HeroSendapp({ profile }: TemplateHeroProps) {
  const { item } = useHeroMotion();
  const copy = useCopy();
  const role = splitRole(profile.role);
  const whatsapp = whatsappLink(copy);

  return (
    <section
      id="top"
      className="relative overflow-hidden px-6 pb-20 pt-14 sm:px-8 sm:pt-20 lg:px-12"
    >
      {/* Plum glow in the top corner, as on the original poster */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 h-[26rem] w-[26rem] bg-[radial-gradient(circle_at_top_right,var(--color-primary),transparent_68%)] opacity-70"
      />
      <Flower
        size={40}
        className="absolute bottom-16 left-10 hidden text-[var(--deco-coral)] lg:block"
      />

      <HeroStage className="relative mx-auto max-w-6xl">
        <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-2">
          <div className="relative">
            <Flower
              size={28}
              className="absolute -top-8 left-40 text-[var(--deco-coral)]"
            />

            <h1 className="font-display space-y-3 text-[var(--color-text)]">
              <motion.span variants={item} className="block">
                <span
                  data-fb="sendapp-pill1"
                  className={`${PILL} text-3xl font-bold sm:text-4xl md:text-5xl`}
                >
                  {role.lead}
                </span>
              </motion.span>

              {role.joiner && (
                <motion.span
                  variants={item}
                  className="flex items-center gap-3 pl-6 sm:pl-8"
                >
                  <span
                    aria-hidden="true"
                    className="h-9 w-9 shrink-0 rounded-full bg-gradient-to-br from-[var(--deco-yellow)] to-[var(--deco-coral)] sm:h-10 sm:w-10"
                  />
                  <span className="inline-block rounded-full bg-[var(--deco-coral)] px-5 py-1 text-2xl font-bold italic text-[var(--deco-ink)] sm:text-3xl md:text-4xl">
                    {role.joiner}
                  </span>
                  <StarBurst size={24} className="text-[var(--deco-yellow)]" />
                </motion.span>
              )}

              {role.tail && (
                <motion.span
                  variants={item}
                  className="flex items-center gap-3"
                >
                  <span
                    data-fb="sendapp-pill2"
                    className={`${PILL} text-3xl font-bold sm:text-4xl md:text-5xl`}
                  >
                    {role.tail}
                  </span>
                  <StarBurst
                    size={20}
                    className="text-[var(--color-primary)]"
                  />
                </motion.span>
              )}

              <motion.span
                variants={item}
                data-fb="sendapp-name"
                className="block pt-4 text-2xl font-bold sm:text-3xl [overflow-wrap:anywhere]"
              >
                {profile.name}
              </motion.span>
            </h1>

            <HeroIntro
              profile={profile}
              className="mt-6 max-w-md text-[var(--color-text-muted)]"
            />
            <HeroActions className="mt-8" />
            <motion.div variants={item} className="mt-10 w-fit max-w-full">
              <SocialDock />
            </motion.div>
          </div>

          <div className="relative flex justify-center lg:justify-end">
            <div
              aria-hidden="true"
              className="absolute right-0 top-16 h-64 w-64 rounded-full bg-[var(--deco-pink)] opacity-70"
            />
            <motion.div
              variants={item}
              className="glass relative w-full max-w-[340px] overflow-hidden rounded-[var(--radius-xl)]"
            >
              <div className="p-5 pb-4">
                <p className="font-display text-2xl font-bold text-[var(--color-text)]">
                  {copy.hero.cardTitle}
                </p>
                <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                  {copy.hero.cardHint}
                </p>
              </div>
              {whatsapp && (
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 border-t-2 border-[var(--color-border-strong)] px-5 py-4 transition-colors hover:bg-[var(--color-border)]"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--deco-pink)] text-[var(--deco-ink)]">
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-[var(--color-text)]">
                      {copy.contact.whatsappLabel}
                    </span>
                    <span className="block truncate text-sm text-[var(--color-text-muted)]">
                      {copy.contact.whatsapp}
                    </span>
                  </span>
                </a>
              )}
              <a
                href={emailLink(copy)}
                className="flex items-center gap-3 border-t-2 border-[var(--color-border-strong)] px-5 py-4 transition-colors hover:bg-[var(--color-border)]"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--deco-coral)] text-[var(--deco-ink)]">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-[var(--color-text)]">
                    {copy.contact.emailLabel}
                  </span>
                  <span className="block truncate text-sm text-[var(--color-text-muted)]">
                    {copy.contact.email}
                  </span>
                </span>
              </a>
              <div className="border-t-2 border-[var(--color-border-strong)] p-5">
                <Button href="#contact" className="w-full">
                  {copy.hero.cardButton}
                </Button>
              </div>
            </motion.div>
          </div>
        </div>
      </HeroStage>
    </section>
  );
}
