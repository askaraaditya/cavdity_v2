"use client";

import * as React from "react";
import { motion, type Variants } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useMotionSettings } from "@/components/MotionProvider";
import { Emphasis } from "@/components/ui/Emphasis";
import { useCopy } from "@/components/CopyProvider";
import type { PublicProfile } from "@/lib/queries/profile";
import { cn } from "@/lib/utils";

/**
 * The orchestrated entrance every template hero shares: blocks rise in turn
 * and headline words arrive one by one, in the character of the active
 * template (see src/lib/motion.ts). Returns the variants plus a `Stage`
 * wrapper that runs them.
 */
export function useHeroMotion() {
  const { preset } = useMotionSettings();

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
  const words: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: preset.wordStagger } },
  };

  return { container, item, words };
}

interface StageProps {
  className?: string;
  children: React.ReactNode;
}

/** Runs the hidden to show orchestration for everything inside it. */
export function HeroStage({ className, children }: StageProps) {
  const { container } = useHeroMotion();
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * The intro line shared by every template: the profile tagline, then the editable intro sentence.
 * `fb` names the element's own fallback face ("glacier-intro"); see ROLE_FALLBACKS in scripts/font-registry.mjs.
 */
export function HeroIntro({
  profile,
  className,
  fb,
}: {
  profile: PublicProfile;
  className?: string;
  fb?: string;
}) {
  const { item } = useHeroMotion();
  const copy = useCopy();
  return (
    <motion.p
      variants={item}
      data-fb={fb}
      className={cn(
        "text-base leading-relaxed sm:text-lg [overflow-wrap:anywhere]",
        className,
      )}
    >
      {profile.tagline}
      {copy.hero.intro && (
        <>
          {" "}
          <Emphasis text={copy.hero.intro} phrase={copy.brand.name} />
        </>
      )}
    </motion.p>
  );
}

interface HeroActionsProps {
  className?: string;
  /** Extra classes for the secondary button, for bands where it sits on a dark surface. */
  secondaryClassName?: string;
  primaryClassName?: string;
  /** The element's own fallback face, named by its hook ("folio-cta"); see ROLE_FALLBACKS in scripts/font-registry.mjs. */
  fb?: string;
}

/** The two calls to action every hero carries. Their look comes from the template's button tokens. */
export function HeroActions({
  className,
  primaryClassName,
  secondaryClassName,
  fb,
}: HeroActionsProps) {
  const { item } = useHeroMotion();
  const copy = useCopy();
  return (
    <motion.div
      variants={item}
      data-fb={fb}
      className={cn(
        "flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-4",
        className,
      )}
    >
      <Button
        href="#projects"
        size="lg"
        className={cn("w-full sm:w-auto", primaryClassName)}
      >
        {copy.hero.primaryCta}
        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
      </Button>
      <Button
        href="#contact"
        variant="secondary"
        size="lg"
        className={cn("w-full sm:w-auto", secondaryClassName)}
      >
        {copy.hero.secondaryCta}
      </Button>
    </motion.div>
  );
}

/** Project picture or, when none was uploaded, a quiet typographic panel. Remote CMS image, so a plain img. */
export function ShowcaseImage({
  src,
  alt,
  className,
}: {
  src: string | null;
  alt: string;
  className?: string;
}) {
  if (!src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- remote Cloudinary URL managed from the CMS
    <img
      src={src}
      alt={alt}
      loading="eager"
      decoding="async"
      className={cn("h-full w-full object-cover", className)}
    />
  );
}
