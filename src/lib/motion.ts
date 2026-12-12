import type { Easing, Transition, Variants } from "framer-motion";
import type { MotionLevel, Template, Theme } from "@/lib/appearance";

/**
 * Motion presets. Each theme has its own entrance character so switching
 * theme changes how the page moves, not only how it looks:
 *   default    soft fade and lift
 *   brutal     a quick spring that overshoots and settles, like a stamp
 *   aurora     slow fade, rise and gentle scale-in
 *   editorial  slow, long fade with very little travel
 * "subtle" shrinks every one of them to a short opacity-led movement, and
 * "off" renders content in place with no animation. All of it is
 * transform/opacity (and a small blur), so it runs on touch devices and is
 * additionally disabled for visitors who prefer reduced motion.
 *
 * Presets never animate `filter`. A filter left on an element (even
 * blur(0px)) makes it a backdrop root, which silently stops descendant
 * glass cards from blurring what is behind them, and it stops
 * `background-clip: text` gradients on descendants from painting.
 */
export interface MotionPreset {
  /** Section content entering the viewport. */
  reveal: Variants;
  revealTransition: Transition;
  /** One word of the hero headline. */
  word: Variants;
  wordTransition: Transition;
  /** Delay between words, in seconds. */
  wordStagger: number;
  /** Pointer-driven 3D tilt on project cards (fine pointers only). */
  tilt: boolean;
}

const easeOutExpo: Easing = [0.16, 1, 0.3, 1];
const easeEditorial: Easing = [0.22, 1, 0.36, 1];
const easeSharp: Easing = [0.7, 0, 0.2, 1];

const SPRING_STAMP: Transition = { type: "spring", stiffness: 420, damping: 24, mass: 0.9 };
/** Quicker and cleaner than the stamp: a pop with a little overshoot and no rotation. */
const SPRING_POP: Transition = { type: "spring", stiffness: 380, damping: 26, mass: 0.8 };
/** Arcade: the cards spring up with a clear overshoot, matching --tpl-motion-ease of that template. */
const easeArcade: Easing = [0.34, 1.3, 0.64, 1];

const OFF: MotionPreset = {
  reveal: { hidden: {}, show: {} },
  revealTransition: { duration: 0 },
  word: { hidden: {}, show: {} },
  wordTransition: { duration: 0 },
  wordStagger: 0,
  tilt: false,
};

const SUBTLE: MotionPreset = {
  reveal: { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } },
  revealTransition: { duration: 0.35, ease: easeOutExpo },
  word: { hidden: { opacity: 0, y: "0.2em" }, show: { opacity: 1, y: 0 } },
  wordTransition: { duration: 0.35, ease: easeOutExpo },
  wordStagger: 0.03,
  tilt: false,
};

const FULL: Record<Theme, MotionPreset> = {
  default: {
    reveal: { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } },
    revealTransition: { duration: 0.5, ease: easeOutExpo },
    word: { hidden: { opacity: 0, y: "0.6em" }, show: { opacity: 1, y: 0 } },
    wordTransition: { duration: 0.6, ease: easeOutExpo },
    wordStagger: 0.06,
    tilt: true,
  },
  brutal: {
    reveal: { hidden: { opacity: 0, y: 36, rotate: -1.5 }, show: { opacity: 1, y: 0, rotate: 0 } },
    revealTransition: SPRING_STAMP,
    word: { hidden: { opacity: 0, y: "0.8em", rotate: -4 }, show: { opacity: 1, y: 0, rotate: 0 } },
    wordTransition: SPRING_STAMP,
    wordStagger: 0.07,
    tilt: false,
  },
  aurora: {
    reveal: {
      hidden: { opacity: 0, y: 24, scale: 0.96 },
      show: { opacity: 1, y: 0, scale: 1 },
    },
    revealTransition: { duration: 0.9, ease: easeOutExpo },
    word: {
      hidden: { opacity: 0, y: "0.4em", scale: 0.94 },
      show: { opacity: 1, y: 0, scale: 1 },
    },
    wordTransition: { duration: 0.8, ease: easeOutExpo },
    wordStagger: 0.08,
    tilt: true,
  },
  editorial: {
    reveal: { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } },
    revealTransition: { duration: 1, ease: easeEditorial },
    word: { hidden: { opacity: 0, y: "0.4em" }, show: { opacity: 1, y: 0 } },
    wordTransition: { duration: 1, ease: easeEditorial },
    wordStagger: 0.09,
    tilt: false,
  },
};

/** Each template moves in the character of its design. Same rules as above: opacity and transform only. */
const TEMPLATE_FULL: Record<Exclude<Template, "classic">, MotionPreset> = {
  canopy: {
    reveal: { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } },
    revealTransition: { duration: 0.55, ease: easeOutExpo },
    word: { hidden: { opacity: 0, y: "0.5em" }, show: { opacity: 1, y: 0 } },
    wordTransition: { duration: 0.55, ease: easeOutExpo },
    wordStagger: 0.05,
    tilt: false,
  },
  sendapp: {
    reveal: { hidden: { opacity: 0, y: 30, rotate: -1 }, show: { opacity: 1, y: 0, rotate: 0 } },
    revealTransition: SPRING_STAMP,
    word: { hidden: { opacity: 0, y: "0.7em", rotate: -3 }, show: { opacity: 1, y: 0, rotate: 0 } },
    wordTransition: SPRING_STAMP,
    wordStagger: 0.06,
    tilt: false,
  },
  pipe: {
    reveal: { hidden: { opacity: 0, y: 28, scale: 0.98 }, show: { opacity: 1, y: 0, scale: 1 } },
    revealTransition: { duration: 0.7, ease: easeOutExpo },
    word: { hidden: { opacity: 0, y: "0.5em" }, show: { opacity: 1, y: 0 } },
    wordTransition: { duration: 0.65, ease: easeOutExpo },
    wordStagger: 0.06,
    tilt: true,
  },
  sketch: {
    reveal: { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } },
    revealTransition: { duration: 0.8, ease: easeEditorial },
    word: { hidden: { opacity: 0, y: "0.4em" }, show: { opacity: 1, y: 0 } },
    wordTransition: { duration: 0.8, ease: easeEditorial },
    wordStagger: 0.06,
    tilt: false,
  },
  cape: {
    reveal: { hidden: { opacity: 0, y: 24, scale: 0.97 }, show: { opacity: 1, y: 0, scale: 1 } },
    revealTransition: { duration: 0.9, ease: easeOutExpo },
    word: { hidden: { opacity: 0, y: "0.4em", scale: 0.96 }, show: { opacity: 1, y: 0, scale: 1 } },
    wordTransition: { duration: 0.8, ease: easeOutExpo },
    wordStagger: 0.07,
    tilt: true,
  },
  voltage: {
    reveal: { hidden: { opacity: 0, y: 32, scale: 0.96 }, show: { opacity: 1, y: 0, scale: 1 } },
    revealTransition: SPRING_POP,
    word: { hidden: { opacity: 0, y: "0.6em", scale: 0.92 }, show: { opacity: 1, y: 0, scale: 1 } },
    wordTransition: SPRING_POP,
    wordStagger: 0.05,
    tilt: false,
  },
  atelier: {
    reveal: { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } },
    revealTransition: { duration: 1, ease: easeEditorial },
    word: { hidden: { opacity: 0, y: "0.3em" }, show: { opacity: 1, y: 0 } },
    wordTransition: { duration: 1, ease: easeEditorial },
    wordStagger: 0.08,
    tilt: true,
  },
  cobalt: {
    reveal: { hidden: { opacity: 0, y: 22 }, show: { opacity: 1, y: 0 } },
    revealTransition: { duration: 0.6, ease: easeOutExpo },
    word: { hidden: { opacity: 0, y: "0.55em" }, show: { opacity: 1, y: 0 } },
    wordTransition: { duration: 0.6, ease: easeOutExpo },
    wordStagger: 0.06,
    tilt: false,
  },
  crimson: {
    reveal: { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0 } },
    revealTransition: { duration: 0.5, ease: easeSharp },
    word: { hidden: { opacity: 0, y: "0.35em" }, show: { opacity: 1, y: 0 } },
    wordTransition: { duration: 0.5, ease: easeSharp },
    wordStagger: 0.045,
    tilt: false,
  },
  folio: {
    reveal: { hidden: { opacity: 0, y: 20, rotate: -0.6 }, show: { opacity: 1, y: 0, rotate: 0 } },
    revealTransition: { duration: 0.65, ease: easeOutExpo },
    word: { hidden: { opacity: 0, y: "0.5em" }, show: { opacity: 1, y: 0 } },
    wordTransition: { duration: 0.65, ease: easeOutExpo },
    wordStagger: 0.06,
    tilt: false,
  },
  ember: {
    reveal: { hidden: { opacity: 0, y: 24, scale: 0.98 }, show: { opacity: 1, y: 0, scale: 1 } },
    revealTransition: { duration: 0.8, ease: easeOutExpo },
    word: { hidden: { opacity: 0, y: "0.45em" }, show: { opacity: 1, y: 0 } },
    wordTransition: { duration: 0.75, ease: easeOutExpo },
    wordStagger: 0.06,
    tilt: true,
  },
  float: {
    reveal: { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } },
    revealTransition: { duration: 0.45, ease: easeOutExpo },
    word: { hidden: { opacity: 0, y: "0.3em" }, show: { opacity: 1, y: 0 } },
    wordTransition: { duration: 0.5, ease: easeOutExpo },
    wordStagger: 0.04,
    tilt: false,
  },
  showcase: {
    reveal: { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0 } },
    revealTransition: { duration: 0.5, ease: easeSharp },
    word: { hidden: { opacity: 0, y: "0.35em" }, show: { opacity: 1, y: 0 } },
    wordTransition: { duration: 0.5, ease: easeSharp },
    wordStagger: 0.045,
    tilt: false,
  },
  arcade: {
    reveal: { hidden: { opacity: 0, y: 28, scale: 0.96 }, show: { opacity: 1, y: 0, scale: 1 } },
    revealTransition: { duration: 0.48, ease: easeArcade },
    word: { hidden: { opacity: 0, y: "0.5em", scale: 0.94 }, show: { opacity: 1, y: 0, scale: 1 } },
    wordTransition: { duration: 0.48, ease: easeArcade },
    wordStagger: 0.06,
    tilt: true,
  },
  lineup: {
    reveal: { hidden: { opacity: 0, x: -24 }, show: { opacity: 1, x: 0 } },
    revealTransition: { duration: 0.65, ease: easeOutExpo },
    word: { hidden: { opacity: 0, y: "0.35em" }, show: { opacity: 1, y: 0 } },
    wordTransition: { duration: 0.65, ease: easeOutExpo },
    wordStagger: 0.08,
    tilt: false,
  },
  glacier: {
    reveal: { hidden: { opacity: 0, y: 22 }, show: { opacity: 1, y: 0 } },
    revealTransition: { duration: 0.7, ease: easeEditorial },
    word: { hidden: { opacity: 0, y: "0.45em" }, show: { opacity: 1, y: 0 } },
    wordTransition: { duration: 0.7, ease: easeEditorial },
    wordStagger: 0.07,
    tilt: false,
  },
  meadow: {
    reveal: { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } },
    revealTransition: { duration: 0.7, ease: easeEditorial },
    word: { hidden: { opacity: 0, y: "0.3em" }, show: { opacity: 1, y: 0 } },
    wordTransition: { duration: 0.7, ease: easeEditorial },
    wordStagger: 0.09,
    tilt: false,
  },
  voyage: {
    reveal: { hidden: { opacity: 0, y: 26, scale: 0.98 }, show: { opacity: 1, y: 0, scale: 1 } },
    revealTransition: { duration: 0.6, ease: easeOutExpo },
    word: { hidden: { opacity: 0, y: "0.5em" }, show: { opacity: 1, y: 0 } },
    wordTransition: { duration: 0.6, ease: easeOutExpo },
    wordStagger: 0.06,
    tilt: true,
  },
};

export function getMotionPreset(theme: Theme, level: MotionLevel, template: Template = "classic"): MotionPreset {
  if (level === "off") return OFF;
  if (level === "subtle") return SUBTLE;
  return template === "classic" ? FULL[theme] : TEMPLATE_FULL[template];
}
