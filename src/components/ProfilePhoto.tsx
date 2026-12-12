"use client";

import { motion } from "framer-motion";

/** How far the portrait drifts up and down, in px, and how long one cycle takes, in seconds. */
const FLOAT_DISTANCE = 10;
const FLOAT_DURATION = 6;

interface ProfilePhotoProps {
  name: string;
  /** Null shows an initials monogram instead of a photo. */
  avatarUrl: string | null;
  alt: string;
}

/** "Mohamad Aditya Subagja" becomes "MS": first and last word only. */
function initialsOf(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

/**
 * Portrait frame for the hero. The frame has a fixed 4:5 ratio and the
 * image fills it with object-cover, anchored to the top so faces stay in
 * view: whatever ratio the source photo has, it is cropped, never
 * stretched. The slow float is a transform animation, so it runs on touch
 * devices too, and MotionProvider switches it off for visitors who prefer
 * reduced motion or when the admin turned animation off. The frame's
 * border, radius and shadow follow the active component variant.
 */
export function ProfilePhoto({ name, avatarUrl, alt }: ProfilePhotoProps) {
  return (
    <motion.div
      animate={{ y: [0, -FLOAT_DISTANCE, 0] }}
      transition={{ duration: FLOAT_DURATION, repeat: Infinity, ease: "easeInOut" }}
      className="relative"
    >
      <div
        aria-hidden="true"
        className="hero-glow absolute -inset-3 -z-10 rounded-[var(--radius-xl)] bg-gradient-to-br from-primary/35 via-accent/20 to-transparent blur-2xl"
      />
      <div className="ui-photo-frame relative aspect-[4/5] overflow-hidden bg-[var(--color-bg-elevated)]">
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- remote Cloudinary/https URL managed from the CMS
          <img
            src={avatarUrl}
            alt={alt}
            width={960}
            height={1200}
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover object-top"
          />
        ) : (
          <div
            role="img"
            aria-label={alt}
            className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-primary/15 to-accent/15 font-display text-5xl font-semibold text-link sm:text-6xl"
          >
            {initialsOf(name)}
          </div>
        )}
      </div>
    </motion.div>
  );
}
