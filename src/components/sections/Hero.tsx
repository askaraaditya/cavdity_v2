"use client";

import { motion, type Variants } from "framer-motion";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import type { PublicProfile } from "@/lib/queries/profile";
import type { HeroLayout } from "@/lib/appearance";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { SplitWords } from "@/components/ui/SplitWords";
import { SocialDock } from "@/components/SocialDock";
import { ProfilePhoto } from "@/components/ProfilePhoto";
import { containerSizes } from "@/components/ui/Container";
import { useMotionSettings } from "@/components/MotionProvider";
import { useCopy } from "@/components/CopyProvider";
import { Emphasis } from "@/components/ui/Emphasis";

interface HeroProps {
  profile: PublicProfile;
  /** Chosen by the admin in Appearance. */
  layout?: HeroLayout;
}

/** Parent of the headline words: only staggers them, shows no motion of its own. */
function headlineVariants(stagger: number): Variants {
  return { hidden: {}, show: { transition: { staggerChildren: stagger } } };
}

/**
 * Homepage hero in three arrangements. Every layout shows the same content
 * (name, role, intro, calls to action, social dock and portrait) and the
 * same orchestrated entrance: blocks rise in turn and the headline arrives
 * word by word. Only the composition differs.
 */
export function Hero({ profile, layout = "split" }: HeroProps) {
  const { preset } = useMotionSettings();
  const copy = useCopy();

  const container: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
  };
  const item: Variants = {
    hidden: preset.reveal.hidden ?? {},
    show: {
      ...(preset.reveal.show as object),
      transition: preset.revealTransition,
    },
  };
  const words = headlineVariants(preset.wordStagger);

  const photo = (
    <ProfilePhoto
      name={profile.name}
      avatarUrl={profile.avatarUrl}
      alt={profile.avatarAlt}
    />
  );

  const intro = (
    <>
      {profile.tagline}
      {copy.hero.intro && (
        <>
          {" "}
          <Emphasis
            text={copy.hero.intro}
            phrase={copy.brand.name}
            className="font-medium text-[var(--color-text)]"
          />
        </>
      )}
    </>
  );

  const actions = (justify: string) => (
    <motion.div
      variants={item}
      className={cn(
        "mt-10 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-4",
        justify,
      )}
    >
      <Button href="#projects" size="lg" className="w-full sm:w-auto">
        {copy.hero.primaryCta}
        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
      </Button>
      <Button
        href="#contact"
        variant="secondary"
        size="lg"
        className="w-full sm:w-auto"
      >
        {copy.hero.secondaryCta}
      </Button>
    </motion.div>
  );

  const gradientRole =
    "bg-gradient-to-r from-link to-link-2 bg-clip-text text-transparent";

  return (
    <section
      id="top"
      className="relative overflow-hidden px-6 pt-20 pb-24 sm:px-8 sm:pt-28 lg:px-12"
    >
      {/* Ambient gradient behind the hero copy. Themes that paint their own background fade it out. */}
      <div
        aria-hidden="true"
        className="hero-glow pointer-events-none absolute inset-x-0 -top-40 -z-10 flex justify-center blur-3xl"
      >
        <div className="h-[420px] w-[720px] rounded-full bg-gradient-to-br from-primary/25 via-accent/15 to-transparent" />
      </div>

      <motion.div variants={container} initial="hidden" animate="show">
        {layout === "split" && (
          <div
            className={`mx-auto grid ${containerSizes.content} grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-16`}
          >
            {/* Photo first on phones (small, left-aligned above the name), right column on desktop. */}
            <motion.div
              variants={item}
              className="order-first w-36 justify-self-start sm:w-48 lg:order-last lg:w-full lg:max-w-sm lg:justify-self-end"
            >
              {photo}
            </motion.div>

            <div className="flex min-w-0 flex-col items-start">
              <motion.h1
                variants={words}
                className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-[var(--color-text)] sm:text-6xl xl:text-7xl [overflow-wrap:anywhere]"
              >
                <SplitWords text={profile.name} />
                <span className={cn("mt-2 block", gradientRole)}>
                  <SplitWords text={profile.role} />
                </span>
              </motion.h1>

              <motion.p
                variants={item}
                data-fb="classic-intro"
                className="mt-6 max-w-xl text-lg leading-relaxed text-[var(--color-text-muted)] sm:text-xl [overflow-wrap:anywhere]"
              >
                {intro}
              </motion.p>

              {actions("")}

              <motion.div variants={item} className="mt-16 w-fit max-w-full">
                <SocialDock />
              </motion.div>
            </div>
          </div>
        )}

        {layout === "centered" && (
          <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
            <motion.div variants={item} className="w-32 sm:w-40">
              {photo}
            </motion.div>

            <motion.h1
              variants={words}
              className="mt-10 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-[var(--color-text)] sm:text-6xl [overflow-wrap:anywhere]"
            >
              <SplitWords text={profile.name} />
              <span className={cn("mt-2 block", gradientRole)}>
                <SplitWords text={profile.role} />
              </span>
            </motion.h1>

            <motion.p
              variants={item}
              data-fb="classic-intro"
              className="mt-6 max-w-xl text-lg leading-relaxed text-[var(--color-text-muted)] sm:text-xl [overflow-wrap:anywhere]"
            >
              {intro}
            </motion.p>

            {actions("sm:justify-center")}

            <motion.div variants={item} className="mt-14 w-fit max-w-full">
              <SocialDock />
            </motion.div>
          </div>
        )}

        {layout === "statement" && (
          <div className={`mx-auto ${containerSizes.content}`}>
            <motion.h1
              variants={words}
              className="font-display font-semibold tracking-tight text-[var(--color-text)]"
            >
              <span className="block text-[clamp(2.75rem,11vw,8.5rem)] leading-[0.95] [overflow-wrap:anywhere]">
                <SplitWords text={profile.name} />
              </span>
              <span
                className={cn(
                  "mt-4 block text-[clamp(1.5rem,4.2vw,3rem)] leading-[1.1] [overflow-wrap:anywhere]",
                  gradientRole,
                )}
              >
                <SplitWords text={profile.role} />
              </span>
            </motion.h1>

            <div className="mt-12 grid grid-cols-1 items-center gap-8 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:gap-12">
              <motion.div variants={item} className="w-28 sm:w-36">
                {photo}
              </motion.div>
              <motion.p
                variants={item}
                className="max-w-xl text-lg leading-relaxed text-[var(--color-text-muted)] sm:text-xl [overflow-wrap:anywhere]"
              >
                {intro}
              </motion.p>
              {/* actions() carries a top margin for the stacked layouts; reset it in this row. */}
              <div className="[&>div]:mt-0">
                {actions("lg:flex-col lg:items-stretch")}
              </div>
            </div>

            <motion.div variants={item} className="mt-14 w-fit max-w-full">
              <SocialDock />
            </motion.div>
          </div>
        )}
      </motion.div>

      <motion.a
        href="#about"
        aria-label={copy.a11y.scrollToAbout}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.9, duration: 0.6 }}
        className="mx-auto mt-20 flex w-fit items-center gap-2 text-sm text-[var(--color-text-subtle)] hover:text-[var(--color-text)]"
      >
        {copy.hero.scroll}
        <ArrowDown className="h-4 w-4 animate-bounce" aria-hidden="true" />
      </motion.a>
    </section>
  );
}
