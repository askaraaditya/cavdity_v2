import type { Option, Template, Theme } from "@/lib/appearance";

/**
 * Scroll behaviour. Three independent choices, each with an "auto" value that
 * means "whatever the active template does":
 *
 *   effect     how content enters as it scrolls into view (twelve characters)
 *   indicator  how the reading progress is shown (bar, side rail or ring)
 *   depth      parallax and the line that draws itself while scrolling
 *
 * Every template has its own defaults, so switching template changes how the
 * page moves as well as how it looks. The admin can override each one.
 * This file is free of React and of the database so the admin form, the
 * server action, the layout and the tests all read the same lists.
 */

/** The concrete entrance effects. The CSS for each lives in src/app/scroll.css. */
export const SCROLL_EFFECT_NAMES = [
  "rise",
  "zoom",
  "stamp",
  "slide",
  "pop",
  "wipe",
  "snap",
  "drift",
  "curtain",
  "tilt",
  "slice",
  "swing",
] as const;
export type ScrollEffectName = (typeof SCROLL_EFFECT_NAMES)[number];

export const SCROLL_INDICATOR_NAMES = ["bar", "rail", "ring"] as const;
export type ScrollIndicatorName = (typeof SCROLL_INDICATOR_NAMES)[number];

function list<T extends string>(items: readonly Option<T>[]): readonly Option<T>[] {
  return items;
}

export const SCROLL_EFFECT_OPTIONS = list([
  { value: "auto", label: "Template's own", description: "Each template moves in its own character. Recommended." },
  { value: "rise", label: "Rise", description: "Fades in while lifting a little." },
  { value: "zoom", label: "Zoom", description: "Grows gently into place." },
  { value: "stamp", label: "Stamp", description: "Drops in slightly turned and settles with a bounce." },
  { value: "slide", label: "Slide", description: "Comes in from the sides, alternating left and right." },
  { value: "pop", label: "Pop", description: "Springs up from small with a little overshoot." },
  { value: "wipe", label: "Wipe", description: "Unveiled from the left, like a curtain." },
  { value: "snap", label: "Snap", description: "A quick sideways snap that overshoots and settles." },
  { value: "drift", label: "Drift", description: "A long, slow float up. Calm and editorial." },
  { value: "curtain", label: "Curtain", description: "Unveiled from the bottom upwards." },
  { value: "tilt", label: "Tilt", description: "Turns up like a page being lifted." },
  { value: "slice", label: "Slice", description: "A sharp diagonal cut reveals it." },
  { value: "swing", label: "Swing", description: "Swings up from a corner." },
] as const);

export const SCROLL_INDICATOR_OPTIONS = list([
  { value: "auto", label: "Template's own", description: "The style that suits the template." },
  { value: "bar", label: "Bar", description: "A thin line along the top edge." },
  { value: "rail", label: "Side rail", description: "A slim vertical line on the right edge." },
  { value: "ring", label: "Ring", description: "A progress ring around a back-to-top button." },
] as const);

export type ScrollEffect = (typeof SCROLL_EFFECT_OPTIONS)[number]["value"];
export type ScrollIndicator = (typeof SCROLL_INDICATOR_OPTIONS)[number]["value"];

function valuesOf<T extends string>(items: readonly Option<T>[]): [T, ...T[]] {
  const [first, ...rest] = items.map((option) => option.value);
  return [first as T, ...(rest as T[])];
}

export const SCROLL_EFFECT_VALUES = valuesOf(SCROLL_EFFECT_OPTIONS);
export const SCROLL_INDICATOR_VALUES = valuesOf(SCROLL_INDICATOR_OPTIONS);

interface TemplateScroll {
  effect: ScrollEffectName;
  indicator: ScrollIndicatorName;
}

/** What each template does when the admin leaves the choice on "auto". */
export const TEMPLATE_SCROLL: Record<Exclude<Template, "classic">, TemplateScroll> = {
  canopy: { effect: "zoom", indicator: "bar" },
  sendapp: { effect: "stamp", indicator: "ring" },
  pipe: { effect: "slide", indicator: "bar" },
  sketch: { effect: "pop", indicator: "rail" },
  cape: { effect: "wipe", indicator: "bar" },
  voltage: { effect: "snap", indicator: "rail" },
  atelier: { effect: "drift", indicator: "ring" },
  cobalt: { effect: "curtain", indicator: "ring" },
  crimson: { effect: "slice", indicator: "bar" },
  folio: { effect: "tilt", indicator: "rail" },
  ember: { effect: "swing", indicator: "ring" },
  float: { effect: "drift", indicator: "bar" },
  showcase: { effect: "slice", indicator: "rail" },
  arcade: { effect: "pop", indicator: "ring" },
  lineup: { effect: "slide", indicator: "rail" },
  glacier: { effect: "rise", indicator: "ring" },
  meadow: { effect: "drift", indicator: "rail" },
  voyage: { effect: "curtain", indicator: "bar" },
};

/** Classic has no template, so its character follows the theme, as the entrance presets always did. */
const CLASSIC_EFFECT: Record<Theme, ScrollEffectName> = {
  default: "rise",
  brutal: "stamp",
  aurora: "zoom",
  editorial: "drift",
};

export interface ScrollChoices {
  template: Template;
  theme: Theme;
  scrollEffect: ScrollEffect;
  scrollIndicator: ScrollIndicator;
  scrollDepth: boolean;
}

export interface ResolvedScroll {
  effect: ScrollEffectName;
  indicator: ScrollIndicatorName;
  depth: boolean;
}

/** Turns the saved choices into the concrete effect, indicator and depth the page renders. */
export function resolveScroll(choices: ScrollChoices): ResolvedScroll {
  const own = choices.template === "classic" ? null : TEMPLATE_SCROLL[choices.template];
  const effect = choices.scrollEffect === "auto" ? (own?.effect ?? CLASSIC_EFFECT[choices.theme]) : choices.scrollEffect;
  const indicator = choices.scrollIndicator === "auto" ? (own?.indicator ?? "bar") : choices.scrollIndicator;
  return { effect, indicator, depth: choices.scrollDepth };
}
