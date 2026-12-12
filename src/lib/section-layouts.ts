import type { Template } from "@/lib/appearance";

/**
 * How each template arranges the sections under its hero.
 *
 * A template used to change the palette, type and shape of the page while every
 * section below the hero kept one shared structure. Each section now comes in
 * several arrangements (editorial columns, a profile card, a ledger of rows, a
 * framed contact panel, a giant wordmark footer and so on), and every template
 * names the arrangement that belongs to its own design here. The content is the
 * same data in all of them; only how it is laid out changes, so switching
 * template never loses a word.
 *
 * `standard`, `columns`, `split`, `plain` and `band` are the arrangements the
 * site shipped with. They stay as they were.
 */

export const ABOUT_LAYOUTS = ["standard", "editorial", "profile", "statement", "player", "giant", "duo", "letter", "ticket"] as const;
export type AboutLayout = (typeof ABOUT_LAYOUTS)[number];

export const EXPERIENCE_LAYOUTS = ["columns", "ledger", "rail", "levels", "lanes", "route", "journal"] as const;
export type ExperienceLayout = (typeof EXPERIENCE_LAYOUTS)[number];

export const CONTACT_LAYOUTS = ["split", "invitation", "frame", "pills", "postcard", "boarding"] as const;
export type ContactLayout = (typeof CONTACT_LAYOUTS)[number];

export const FOOTER_LAYOUTS = ["plain", "band", "wordmark", "centered", "index"] as const;
export type FooterLayout = (typeof FOOTER_LAYOUTS)[number];

/** Whether a footer arrangement sits on the page or on the template's coloured surface. */
export const FOOTER_SURFACE: Record<FooterLayout, "plain" | "band"> = {
  plain: "plain",
  band: "band",
  wordmark: "plain",
  centered: "band",
  index: "band",
};

export interface TemplateLayouts {
  about: AboutLayout;
  experience: ExperienceLayout;
  contact: ContactLayout;
  footer: FooterLayout;
}

export const TEMPLATE_LAYOUTS: Record<Template, TemplateLayouts> = {
  classic: { about: "standard", experience: "columns", contact: "split", footer: "plain" },
  canopy: { about: "editorial", experience: "ledger", contact: "invitation", footer: "centered" },
  sendapp: { about: "profile", experience: "rail", contact: "frame", footer: "band" },
  pipe: { about: "standard", experience: "rail", contact: "split", footer: "index" },
  sketch: { about: "profile", experience: "columns", contact: "split", footer: "wordmark" },
  cape: { about: "statement", experience: "rail", contact: "invitation", footer: "wordmark" },
  voltage: { about: "statement", experience: "ledger", contact: "frame", footer: "index" },
  atelier: { about: "editorial", experience: "columns", contact: "invitation", footer: "plain" },
  cobalt: { about: "profile", experience: "ledger", contact: "split", footer: "band" },
  crimson: { about: "editorial", experience: "rail", contact: "frame", footer: "index" },
  folio: { about: "standard", experience: "ledger", contact: "frame", footer: "band" },
  ember: { about: "profile", experience: "columns", contact: "invitation", footer: "centered" },
  float: { about: "editorial", experience: "rail", contact: "split", footer: "wordmark" },
  showcase: { about: "statement", experience: "ledger", contact: "split", footer: "index" },
  arcade: { about: "player", experience: "levels", contact: "frame", footer: "index" },
  lineup: { about: "giant", experience: "lanes", contact: "pills", footer: "band" },
  glacier: { about: "duo", experience: "columns", contact: "invitation", footer: "centered" },
  meadow: { about: "letter", experience: "journal", contact: "postcard", footer: "wordmark" },
  voyage: { about: "ticket", experience: "route", contact: "boarding", footer: "band" },
};

/** Words for the admin, so the Templates page can say what each template does below its hero. */
export const LAYOUT_LABELS = {
  about: {
    standard: "Two columns with a stats card",
    editorial: "Sticky heading beside a lead paragraph, figures between thin rules",
    profile: "Portrait card with facts beside the story",
    statement: "One oversized paragraph with figures in a row",
    player: "A dark player card with the figures as collectible tiles beside the story",
    giant: "Giant figures on coloured pills above the story",
    duo: "Two cards side by side: the story, and the portrait with the figures",
    letter: "A narrow letter in italic serif, signed with the name, figures as footnotes",
    ticket: "A boarding pass: story and portrait above the tear line, figures below it",
  },
  experience: {
    columns: "Experience and education side by side as cards",
    ledger: "Ruled rows: period, role and detail in three columns",
    rail: "Numbered markers on a vertical rail",
    levels: "Stacked cards, each with a gradient level tile and the highlights as chips",
    lanes: "Full-width coloured pill lanes with the period in a white chip",
    route: "A dashed route with a ring per stop, the period on one side",
    journal: "Open entries with the period in italic serif between dotted rules",
  },
  contact: {
    split: "Channels on the left, form on the right",
    invitation: "A large centred invitation with the email as the headline",
    frame: "One framed panel with a title bar, channels beside the form",
    pills: "Channels as coloured pills beside the form on a white card",
    postcard: "A postcard: the form on one side, ruled address lines and a stamp on the other",
    boarding: "A boarding pass: channels as labelled fields above the tear line, the form below",
  },
  footer: {
    plain: "Plain footer with a rule",
    band: "Coloured footer in three columns",
    wordmark: "Oversized name across the page",
    centered: "Centred stack on the coloured surface",
    index: "Numbered index of the sections",
  },
} as const satisfies {
  about: Record<AboutLayout, string>;
  experience: Record<ExperienceLayout, string>;
  contact: Record<ContactLayout, string>;
  footer: Record<FooterLayout, string>;
};

/**
 * The optional sections (Services, Pricing, Process, FAQ).
 *
 * They exist only for the templates that have a designed arrangement for them
 * (see TEMPLATE_SECTIONS in sections.ts). The earlier templates are not listed
 * here and stay exactly as they were. Each arrangement is a different
 * structure, not a recolour: the template's tokens then paint it.
 */
export const SERVICES_LAYOUTS = ["cards", "rows", "fan", "columns"] as const;
export type ServicesLayout = (typeof SERVICES_LAYOUTS)[number];

export const PRICING_LAYOUTS = ["cards", "passes", "list"] as const;
export type PricingLayout = (typeof PRICING_LAYOUTS)[number];

export const PROCESS_LAYOUTS = ["steps", "gantt", "rail"] as const;
export type ProcessLayout = (typeof PROCESS_LAYOUTS)[number];

export const FAQ_LAYOUTS = ["accordion", "split", "grid"] as const;
export type FaqLayout = (typeof FAQ_LAYOUTS)[number];

export interface TemplateExtraLayouts {
  services: ServicesLayout;
  pricing: PricingLayout;
  process: ProcessLayout;
  faq: FaqLayout;
}

/** Only the third batch of templates has these sections; a template missing here does not offer them. */
export const TEMPLATE_EXTRA_LAYOUTS: Partial<Record<Template, TemplateExtraLayouts>> = {
  arcade: { services: "fan", pricing: "passes", process: "rail", faq: "grid" },
  lineup: { services: "rows", pricing: "list", process: "gantt", faq: "split" },
  glacier: { services: "cards", pricing: "cards", process: "steps", faq: "accordion" },
  meadow: { services: "columns", pricing: "list", process: "rail", faq: "accordion" },
  voyage: { services: "cards", pricing: "passes", process: "steps", faq: "split" },
};

export const EXTRA_LAYOUT_LABELS = {
  services: {
    cards: "Cards in a grid, each with an icon",
    rows: "Wide rows with the number on the left",
    fan: "A hand of cards, the highlighted one in front",
    columns: "Open columns separated by thin rules",
  },
  pricing: {
    cards: "Plan cards side by side, the recommended one raised",
    passes: "Ticket-style passes with a tear line",
    list: "One ruled list of plans with the price on the right",
  },
  process: {
    steps: "Numbered steps in a row",
    gantt: "Bars on a week grid, one lane per step",
    rail: "A vertical rail with a marker per step",
  },
  faq: {
    accordion: "Questions that open one at a time",
    split: "The heading beside a stack of open answers",
    grid: "Two columns of question and answer cards",
  },
} as const satisfies {
  services: Record<ServicesLayout, string>;
  pricing: Record<PricingLayout, string>;
  process: Record<ProcessLayout, string>;
  faq: Record<FaqLayout, string>;
};
