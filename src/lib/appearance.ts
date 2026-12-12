import {
  SCROLL_EFFECT_OPTIONS,
  SCROLL_INDICATOR_OPTIONS,
  type ScrollEffect,
  type ScrollIndicator,
} from "@/lib/scroll";

/**
 * Appearance: the single source of truth for every look-and-feel choice an
 * admin can make from /admin/appearance. Visitors never see a switcher;
 * they receive whatever the admin saved.
 *
 * Three independent axes plus a few behaviour switches:
 *   1. Theme       palette, fonts, page background (CSS tokens, data-theme)
 *   2. Components  shape of cards and buttons (CSS tokens, data-components)
 *   3. Layout      how Hero, Projects, Skills and the navigation are arranged
 *
 * On top of those sits the Template: a complete website design (its own
 * palette, fonts, card and button shape, hero and footer) that carries one
 * visual language from the hero to the footer. "classic" means no template,
 * so Theme, Components and Accent stay in charge exactly as before.
 *
 * Each option list below drives three things at once: the admin form, the
 * Zod validation in the server action, and the normaliser that makes sure
 * an unknown value (for example a row written by a newer version of the
 * app) can never break rendering.
 */

export interface Option<T extends string> {
  value: T;
  label: string;
  description: string;
}

function options<T extends string>(list: readonly Option<T>[]): readonly Option<T>[] {
  return list;
}

export const THEME_OPTIONS = options([
  { value: "default", label: "Cavdity", description: "Clean glass surfaces and soft light. The original look." },
  { value: "brutal", label: "Concrete", description: "Neo-brutalism: raw grey, hard borders, loud blocks of colour." },
  { value: "aurora", label: "Aurora", description: "A slow gradient glow behind expressive type." },
  { value: "editorial", label: "Editorial", description: "Serif headlines, quiet colour and thin rules." },
] as const);

export const TEMPLATE_OPTIONS = options([
  { value: "classic", label: "Classic", description: "Your original look, driven by Theme, Components and Accent." },
  { value: "canopy", label: "Canopy", description: "Minimal flat design: white space, a green highlight pill and rounded product cards." },
  { value: "sendapp", label: "Sendapp", description: "Playful neo-brutalism: cream paper, outlined pills, plum and coral." },
  { value: "pipe", label: "Pipe", description: "Gradient bento: a blue hero band with floating cards over a clean page." },
  { value: "sketch", label: "Sketch", description: "Soft light: calm greys, italic accents and gradient-framed previews." },
  { value: "cape", label: "Cape", description: "Dark glass: cinematic black, serif italic accents and frosted panels." },
  { value: "voltage", label: "Voltage", description: "Pop blue and lime: extra-wide caps, blueprint grid and a tilted ribbon of skills." },
  { value: "atelier", label: "Atelier", description: "Warm paper, a high-contrast serif in two lines and frosted floating cards." },
  { value: "cobalt", label: "Cobalt", description: "White and cobalt: heavy caps against an italic serif, with a pile of skill pills." },
  { value: "crimson", label: "Crimson", description: "Near-black and red: tall condensed caps, thin rules and numbered projects. Best in dark mode." },
  { value: "folio", label: "Folio", description: "Cream paper and folder tabs: wide heavy type, a blue folder and dark menu chips." },
  { value: "ember", label: "Ember", description: "Warm white and orange: frosted cards, a ring of text around the portrait and a stats row." },
  { value: "float", label: "Float", description: "Minimalist white: a light oversized word, a pile of glossy folders on a shelf and thin dividers." },
  { value: "showcase", label: "Showcase", description: "Black gallery: a red game-style artwork band with a stats panel and an asymmetric project grid." },
  { value: "arcade", label: "Arcade", description: "Dark screen with a perspective floor, bold type and a fan of colourful project cards." },
  { value: "lineup", label: "Lineup", description: "Electric blue panel, a huge light word, pastel pills and ruled rows on a periwinkle page." },
  { value: "glacier", label: "Glacier", description: "Cool blue gradient: tight bold type, two profile cards and a script accent." },
  { value: "meadow", label: "Meadow", description: "Warm paper, a painted sky with rolling hills, a serif italic accent and quiet black buttons." },
  { value: "voyage", label: "Voyage", description: "Open sky card with a paper plane, rounded sans type and a notched link at the corner." },
] as const);

export const COMPONENT_OPTIONS = options([
  { value: "glass", label: "Glass", description: "Translucent, blurred surfaces with pill buttons." },
  { value: "solid", label: "Solid", description: "Opaque cards, gentle shadow, rounded rectangles." },
  { value: "outline", label: "Outline", description: "Flat surfaces defined by a crisp border." },
  { value: "brutal", label: "Brutal", description: "Thick borders and hard offset shadows that press down." },
  { value: "soft", label: "Soft", description: "Large radii and tinted, diffuse shadows." },
] as const);

export const ACCENT_OPTIONS = options([
  { value: "blue", label: "Blue", description: "Electric blue." },
  { value: "violet", label: "Violet", description: "Deep violet." },
  { value: "emerald", label: "Emerald", description: "Forest green." },
  { value: "amber", label: "Amber", description: "Signal yellow with dark text." },
  { value: "rose", label: "Rose", description: "Crimson rose." },
  { value: "ink", label: "Ink", description: "Black in light mode, white in dark mode." },
] as const);

export const COLOR_MODE_OPTIONS = options([
  { value: "system", label: "System", description: "Follow the visitor's device setting." },
  { value: "light", label: "Light", description: "Always start in light mode." },
  { value: "dark", label: "Dark", description: "Always start in dark mode." },
] as const);

export const HERO_LAYOUT_OPTIONS = options([
  { value: "split", label: "Split", description: "Text on the left, portrait on the right." },
  { value: "centered", label: "Centered", description: "Portrait above centered text." },
  { value: "statement", label: "Statement", description: "Oversized name, portrait tucked beside the intro." },
] as const);

export const PROJECTS_LAYOUT_OPTIONS = options([
  { value: "grid", label: "Grid", description: "Two equal columns." },
  { value: "list", label: "List", description: "One wide row per project." },
  { value: "bento", label: "Bento", description: "Mixed tile sizes with one large feature." },
  { value: "depth", label: "Depth", description: "Cards that tilt in 3D while title and tags float above the image." },
  { value: "spotlight", label: "Spotlight", description: "The first project across the full width, the rest in a strip that scrolls sideways." },
  { value: "editorial", label: "Editorial", description: "Numbered rows with hairlines, the story on the left and a small picture on the right." },
] as const);

export const SKILLS_LAYOUT_OPTIONS = options([
  { value: "bars", label: "Bars", description: "Animated level bars grouped by category." },
  { value: "chips", label: "Chips", description: "Compact tags tinted by level." },
  { value: "deck", label: "Deck", description: "A fanned stack of category cards. Click one to open its skills." },
  { value: "ledger", label: "Ledger", description: "Ruled rows: the category on the left, each skill with its level on the right." },
] as const);

export const TESTIMONIALS_LAYOUT_OPTIONS = options([
  { value: "grid", label: "Grid", description: "Equal cards in three columns." },
  { value: "wall", label: "Wall", description: "A wall of quotes with the featured ones pulled forward." },
  { value: "statement", label: "Statement", description: "One quote set very large, the others in two plain columns." },
] as const);

export const NAV_STYLE_OPTIONS = options([
  { value: "bar", label: "Bar", description: "Full-width bar that gains a surface on scroll." },
  { value: "floating", label: "Floating", description: "A centered pill that floats above the page." },
  { value: "dock", label: "Dock", description: "A bottom dock whose icons grow under the cursor." },
] as const);

export const MOTION_OPTIONS = options([
  { value: "full", label: "Full", description: "Entrance effects, scroll-linked and pointer motion." },
  { value: "subtle", label: "Subtle", description: "Short, small movements only." },
  { value: "off", label: "Off", description: "No animation at all." },
] as const);

type ValuesOf<T extends readonly Option<string>[]> = T[number]["value"];

export type Theme = ValuesOf<typeof THEME_OPTIONS>;
export type Template = ValuesOf<typeof TEMPLATE_OPTIONS>;
export type TestimonialsLayout = ValuesOf<typeof TESTIMONIALS_LAYOUT_OPTIONS>;
export type ComponentStyle = ValuesOf<typeof COMPONENT_OPTIONS>;
export type Accent = ValuesOf<typeof ACCENT_OPTIONS>;
export type ColorMode = ValuesOf<typeof COLOR_MODE_OPTIONS>;
export type HeroLayout = ValuesOf<typeof HERO_LAYOUT_OPTIONS>;
export type ProjectsLayout = ValuesOf<typeof PROJECTS_LAYOUT_OPTIONS>;
export type SkillsLayout = ValuesOf<typeof SKILLS_LAYOUT_OPTIONS>;
export type NavStyle = ValuesOf<typeof NAV_STYLE_OPTIONS>;
export type MotionLevel = ValuesOf<typeof MOTION_OPTIONS>;

/** Tuple of the literal values, in the form z.enum() needs. */
function valuesOf<T extends string>(list: readonly Option<T>[]): [T, ...T[]] {
  const [first, ...rest] = list.map((option) => option.value);
  return [first as T, ...(rest as T[])];
}

export const THEME_VALUES = valuesOf(THEME_OPTIONS);
export const TEMPLATE_VALUES = valuesOf(TEMPLATE_OPTIONS);
export const TESTIMONIALS_LAYOUT_VALUES = valuesOf(TESTIMONIALS_LAYOUT_OPTIONS);
export const COMPONENT_VALUES = valuesOf(COMPONENT_OPTIONS);
export const ACCENT_VALUES = valuesOf(ACCENT_OPTIONS);
export const COLOR_MODE_VALUES = valuesOf(COLOR_MODE_OPTIONS);
export const HERO_LAYOUT_VALUES = valuesOf(HERO_LAYOUT_OPTIONS);
export const PROJECTS_LAYOUT_VALUES = valuesOf(PROJECTS_LAYOUT_OPTIONS);
export const SKILLS_LAYOUT_VALUES = valuesOf(SKILLS_LAYOUT_OPTIONS);
export const NAV_STYLE_VALUES = valuesOf(NAV_STYLE_OPTIONS);
export const MOTION_VALUES = valuesOf(MOTION_OPTIONS);

export interface Appearance {
  theme: Theme;
  colorMode: ColorMode;
  /** Whether visitors get a light/dark button. When false, colorMode is what they see. */
  showModeToggle: boolean;
  accent: Accent;
  components: ComponentStyle;
  heroLayout: HeroLayout;
  projectsLayout: ProjectsLayout;
  skillsLayout: SkillsLayout;
  navStyle: NavStyle;
  motion: MotionLevel;
  showMarquee: boolean;
  showScrollProgress: boolean;
  /** How content enters while scrolling. "auto" is the template's own character (src/lib/scroll.ts). */
  scrollEffect: ScrollEffect;
  /** How reading progress is drawn. "auto" is the template's own. */
  scrollIndicator: ScrollIndicator;
  /** Parallax and the self-drawing line. */
  scrollDepth: boolean;
  /** A complete website design. "classic" leaves Theme, Components and Accent in charge. */
  template: Template;
  testimonialsLayout: TestimonialsLayout;
  /** Optional page blocks. Off by default so an existing site does not change until the admin opts in. */
  showStats: boolean;
  showCta: boolean;
  showGallery: boolean;
}

/** What a fresh install looks like. Matches the site as it was before this feature existed. */
export const DEFAULT_APPEARANCE: Appearance = {
  theme: "default",
  colorMode: "system",
  showModeToggle: true,
  accent: "blue",
  components: "glass",
  heroLayout: "split",
  projectsLayout: "grid",
  skillsLayout: "bars",
  navStyle: "bar",
  motion: "full",
  showMarquee: true,
  showScrollProgress: true,
  scrollEffect: "auto",
  scrollIndicator: "auto",
  scrollDepth: true,
  template: "classic",
  testimonialsLayout: "grid",
  showStats: false,
  showCta: false,
  showGallery: false,
};

function pick<T extends string>(list: readonly Option<T>[], raw: unknown, fallback: T): T {
  return list.some((option) => option.value === raw) ? (raw as T) : fallback;
}

function flag(raw: unknown, fallback: boolean): boolean {
  return typeof raw === "boolean" ? raw : fallback;
}

/**
 * Turns anything (a database row, a cookie, partial input) into a complete,
 * valid Appearance. Unknown or missing values fall back to the default for
 * that field only, so one bad value never resets the rest.
 */
export function normalizeAppearance(raw: Partial<Record<keyof Appearance, unknown>> | null | undefined): Appearance {
  const source = raw ?? {};
  const d = DEFAULT_APPEARANCE;
  return {
    theme: pick(THEME_OPTIONS, source.theme, d.theme),
    colorMode: pick(COLOR_MODE_OPTIONS, source.colorMode, d.colorMode),
    showModeToggle: flag(source.showModeToggle, d.showModeToggle),
    accent: pick(ACCENT_OPTIONS, source.accent, d.accent),
    components: pick(COMPONENT_OPTIONS, source.components, d.components),
    heroLayout: pick(HERO_LAYOUT_OPTIONS, source.heroLayout, d.heroLayout),
    projectsLayout: pick(PROJECTS_LAYOUT_OPTIONS, source.projectsLayout, d.projectsLayout),
    skillsLayout: pick(SKILLS_LAYOUT_OPTIONS, source.skillsLayout, d.skillsLayout),
    navStyle: pick(NAV_STYLE_OPTIONS, source.navStyle, d.navStyle),
    motion: pick(MOTION_OPTIONS, source.motion, d.motion),
    showMarquee: flag(source.showMarquee, d.showMarquee),
    showScrollProgress: flag(source.showScrollProgress, d.showScrollProgress),
    scrollEffect: pick(SCROLL_EFFECT_OPTIONS, source.scrollEffect, d.scrollEffect),
    scrollIndicator: pick(SCROLL_INDICATOR_OPTIONS, source.scrollIndicator, d.scrollIndicator),
    scrollDepth: flag(source.scrollDepth, d.scrollDepth),
    template: pick(TEMPLATE_OPTIONS, source.template, d.template),
    testimonialsLayout: pick(TESTIMONIALS_LAYOUT_OPTIONS, source.testimonialsLayout, d.testimonialsLayout),
    showStats: flag(source.showStats, d.showStats),
    showCta: flag(source.showCta, d.showCta),
    showGallery: flag(source.showGallery, d.showGallery),
  };
}

export interface AppearancePreset {
  id: string;
  label: string;
  description: string;
  appearance: Appearance;
}

/** One-click starting points. Choosing one fills the form; every field stays editable afterwards. */
export const APPEARANCE_PRESETS: readonly AppearancePreset[] = [
  {
    id: "cavdity",
    label: "Cavdity",
    description: "The original glass look with a lively intro.",
    appearance: DEFAULT_APPEARANCE,
  },
  {
    id: "concrete",
    label: "Concrete",
    description: "Raw grey, signal yellow, hard borders and a huge name.",
    appearance: {
      ...DEFAULT_APPEARANCE,
      theme: "brutal",
      colorMode: "light",
      showModeToggle: true,
      accent: "amber",
      components: "brutal",
      heroLayout: "statement",
      projectsLayout: "bento",
      skillsLayout: "chips",
      navStyle: "floating",
      motion: "full",
      showMarquee: true,
      showScrollProgress: true,
    },
  },
  {
    id: "aurora",
    label: "Aurora",
    description: "Dark gradient glow, soft shapes and a floating menu.",
    appearance: {
      ...DEFAULT_APPEARANCE,
      theme: "aurora",
      colorMode: "dark",
      showModeToggle: true,
      accent: "violet",
      components: "soft",
      heroLayout: "centered",
      projectsLayout: "grid",
      skillsLayout: "bars",
      navStyle: "floating",
      motion: "full",
      showMarquee: true,
      showScrollProgress: true,
    },
  },
  {
    id: "editorial",
    label: "Editorial",
    description: "Serif type, thin outlines and a calm pace.",
    appearance: {
      ...DEFAULT_APPEARANCE,
      theme: "editorial",
      colorMode: "light",
      showModeToggle: true,
      accent: "ink",
      components: "outline",
      heroLayout: "statement",
      projectsLayout: "list",
      skillsLayout: "chips",
      navStyle: "bar",
      motion: "subtle",
      showMarquee: false,
      showScrollProgress: true,
    },
  },
];

/** Names of the form fields, shared by the admin form and the server action. */
export const APPEARANCE_FIELDS = [
  "theme",
  "colorMode",
  "showModeToggle",
  "accent",
  "components",
  "heroLayout",
  "projectsLayout",
  "skillsLayout",
  "navStyle",
  "motion",
  "showMarquee",
  "showScrollProgress",
  "scrollEffect",
  "scrollIndicator",
  "scrollDepth",
] as const satisfies readonly (keyof Appearance)[];

/** Fields owned by the Templates page. The Appearance form never writes these. */
export const TEMPLATE_FIELDS = [
  "template",
  "testimonialsLayout",
  "showStats",
  "showCta",
  "showGallery",
] as const satisfies readonly (keyof Appearance)[];

/** Layout choices a template looks best with. Applied on request, never silently. */
export type TemplateRecommendation = Pick<
  Appearance,
  "navStyle" | "projectsLayout" | "skillsLayout" | "testimonialsLayout" | "showMarquee" | "showStats" | "showCta"
>;

export const TEMPLATE_RECOMMENDED: Record<Template, TemplateRecommendation> = {
  classic: {
    navStyle: "bar",
    projectsLayout: "grid",
    skillsLayout: "bars",
    testimonialsLayout: "grid",
    showMarquee: true,
    showStats: false,
    showCta: false,
  },
  canopy: {
    navStyle: "bar",
    projectsLayout: "bento",
    skillsLayout: "chips",
    testimonialsLayout: "grid",
    showMarquee: false,
    showStats: true,
    showCta: true,
  },
  sendapp: {
    navStyle: "bar",
    projectsLayout: "grid",
    skillsLayout: "chips",
    testimonialsLayout: "grid",
    showMarquee: true,
    showStats: true,
    showCta: true,
  },
  pipe: {
    navStyle: "floating",
    projectsLayout: "bento",
    skillsLayout: "bars",
    testimonialsLayout: "wall",
    showMarquee: false,
    showStats: true,
    showCta: true,
  },
  sketch: {
    navStyle: "bar",
    projectsLayout: "grid",
    skillsLayout: "chips",
    testimonialsLayout: "wall",
    showMarquee: false,
    showStats: true,
    showCta: true,
  },
  cape: {
    navStyle: "floating",
    projectsLayout: "grid",
    skillsLayout: "bars",
    testimonialsLayout: "statement",
    showMarquee: true,
    showStats: true,
    showCta: true,
  },
  voltage: {
    navStyle: "bar",
    projectsLayout: "bento",
    skillsLayout: "chips",
    testimonialsLayout: "grid",
    showMarquee: false,
    showStats: true,
    showCta: true,
  },
  atelier: {
    navStyle: "floating",
    projectsLayout: "editorial",
    skillsLayout: "deck",
    testimonialsLayout: "statement",
    showMarquee: false,
    showStats: false,
    showCta: true,
  },
  cobalt: {
    navStyle: "bar",
    projectsLayout: "grid",
    skillsLayout: "chips",
    testimonialsLayout: "wall",
    showMarquee: false,
    showStats: true,
    showCta: true,
  },
  crimson: {
    navStyle: "bar",
    projectsLayout: "editorial",
    skillsLayout: "ledger",
    testimonialsLayout: "grid",
    showMarquee: false,
    showStats: true,
    showCta: true,
  },
  folio: {
    navStyle: "dock",
    projectsLayout: "grid",
    skillsLayout: "deck",
    testimonialsLayout: "grid",
    showMarquee: false,
    showStats: true,
    showCta: true,
  },
  ember: {
    navStyle: "floating",
    projectsLayout: "depth",
    skillsLayout: "bars",
    testimonialsLayout: "wall",
    showMarquee: false,
    showStats: false,
    showCta: true,
  },
  float: {
    navStyle: "bar",
    projectsLayout: "spotlight",
    skillsLayout: "ledger",
    testimonialsLayout: "grid",
    showMarquee: false,
    showStats: false,
    showCta: false,
  },
  showcase: {
    navStyle: "bar",
    projectsLayout: "bento",
    skillsLayout: "chips",
    testimonialsLayout: "wall",
    showMarquee: false,
    showStats: true,
    showCta: true,
  },
  arcade: {
    navStyle: "bar",
    projectsLayout: "depth",
    skillsLayout: "chips",
    testimonialsLayout: "wall",
    showMarquee: false,
    showStats: true,
    showCta: true,
  },
  lineup: {
    navStyle: "bar",
    projectsLayout: "editorial",
    skillsLayout: "ledger",
    testimonialsLayout: "statement",
    showMarquee: false,
    showStats: false,
    showCta: true,
  },
  glacier: {
    navStyle: "floating",
    projectsLayout: "grid",
    skillsLayout: "bars",
    testimonialsLayout: "wall",
    showMarquee: false,
    showStats: true,
    showCta: true,
  },
  meadow: {
    navStyle: "floating",
    projectsLayout: "spotlight",
    skillsLayout: "chips",
    testimonialsLayout: "statement",
    showMarquee: false,
    showStats: false,
    showCta: true,
  },
  voyage: {
    navStyle: "floating",
    projectsLayout: "grid",
    skillsLayout: "chips",
    testimonialsLayout: "grid",
    showMarquee: false,
    showStats: true,
    showCta: true,
  },
};

/** The design language behind each template, in plain words, for the admin picker. */
export const TEMPLATE_STYLE: Record<Template, string> = {
  classic: "Glass, solid, outline, brutal or soft: your own mix",
  canopy: "Minimalism and flat design",
  sendapp: "Neo-brutalism with clay colours",
  pipe: "Gradient and bento",
  sketch: "Soft light with gradient frames",
  cape: "Glassmorphism on dark",
  voltage: "Pop colour, blueprint grid and extra-wide caps",
  atelier: "Editorial serif with frosted glass cards",
  cobalt: "Bold two-font contrast in white and cobalt",
  crimson: "Dark, condensed and sharp-cornered",
  folio: "Paper, folder tabs and wide heavy type",
  ember: "Warm minimal with glass and a text ring",
  float: "Minimalist white space with a pile of floating folders",
  showcase: "Dark artwork gallery with a red game-style stats panel",
  arcade: "Dark game screen with a perspective floor and a fan of colour cards",
  lineup: "Electric blue panel, light oversized type and pastel pills",
  glacier: "Cool blue gradient with tight bold type and a script accent",
  meadow: "Warm paper with a painted landscape and a serif italic accent",
  voyage: "Open sky card, rounded sans type and a paper plane",
};

/**
 * Templates whose hero is a dark or coloured band that reaches the very top of
 * the page. The navigation bar keeps its own surface over them (see Navbar `solid`),
 * because the page's text colour would otherwise sit straight on the band.
 */
export const TEMPLATE_BAND_HERO: Record<Template, boolean> = {
  classic: false,
  canopy: false,
  sendapp: false,
  pipe: true,
  sketch: false,
  cape: true,
  voltage: true,
  atelier: false,
  cobalt: false,
  crimson: true,
  folio: false,
  ember: false,
  float: false,
  showcase: true,
  arcade: true,
  lineup: false,
  glacier: false,
  meadow: false,
  voyage: false,
};

/** The six content sections of the home page that a template can give its own surface. */
export const SKIN_SECTIONS = ["about", "skills", "experience", "projects", "testimonials", "contact"] as const;
export type SkinSection = (typeof SKIN_SECTIONS)[number];

/**
 * What a section sits on. `plain` is the page itself, `tint` is a soft panel in
 * the template's primary colour, `band` is the same coloured surface the hero
 * and footer use, so the hero's look carries down the page instead of stopping
 * at the first screen.
 */
export type SectionSkin = "plain" | "tint" | "band";

/**
 * Which surface each section uses in each template. Classic is absent on
 * purpose: it keeps one continuous page. The stylesheet (`template-sections.css`)
 * reads these as `data-skin-<section>` attributes on `<main>`, so the choice is
 * made here, in typed code, and not scattered through the CSS.
 */
export const TEMPLATE_SECTION_SKIN: Record<Template, Partial<Record<SkinSection, SectionSkin>>> = {
  classic: {},
  canopy: { skills: "tint", contact: "band" },
  sendapp: { skills: "tint", testimonials: "tint", contact: "band" },
  pipe: { skills: "band", projects: "tint", contact: "band" },
  sketch: { skills: "tint", testimonials: "tint", contact: "band" },
  cape: { about: "tint", skills: "band", contact: "band" },
  voltage: { skills: "band", experience: "tint", contact: "band" },
  atelier: { skills: "tint", contact: "band" },
  cobalt: { skills: "band", experience: "tint", contact: "band" },
  crimson: { skills: "band", experience: "tint", contact: "band" },
  folio: { skills: "band", experience: "tint", contact: "band" },
  ember: { skills: "tint", testimonials: "tint", contact: "band" },
  float: { testimonials: "tint" },
  showcase: { about: "tint", skills: "band", testimonials: "tint", contact: "band" },
  arcade: { skills: "band", experience: "tint", contact: "band" },
  lineup: { experience: "tint", contact: "band" },
  glacier: { skills: "tint", contact: "band" },
  meadow: { testimonials: "tint", contact: "band" },
  voyage: { skills: "tint", contact: "band" },
};

export type SectionSkinAttributes = Partial<Record<`data-skin-${SkinSection}`, SectionSkin>>;

/** The `data-skin-*` attributes for `<main>`; empty for Classic. */
export function sectionSkinAttributes(template: Template): SectionSkinAttributes {
  const attributes: SectionSkinAttributes = {};
  for (const section of SKIN_SECTIONS) {
    const skin = TEMPLATE_SECTION_SKIN[template][section];
    if (skin) attributes[`data-skin-${section}`] = skin;
  }
  return attributes;
}
