import type { SectionItem } from "@/db/schema";

/**
 * How the admin talks about each optional section. The four sections share
 * one form and one list; this table says what each field is called for each
 * of them and which fields it uses at all, so a Pricing plan is never asked
 * for a "question" and a FAQ entry is never asked for a price.
 */
export type SectionKindName = SectionItem["kind"];

export interface SectionAdminConfig {
  /** The admin route: /admin/<path>. */
  path: "services" | "pricing" | "process" | "faq";
  /** The page title and the sidebar label. */
  plural: string;
  singular: string;
  /** One sentence under the page title. */
  intro: string;
  /** The words used for the first and the longest text field. */
  titleLabel: string;
  titleHint?: string;
  bodyLabel: string;
  bodyHint?: string;
  bodyRequired: boolean;
  /** The short extra line (a price, a timing). Null hides the field. */
  meta: { label: string; hint: string; placeholder: string } | null;
  /** The list of lines. Null hides the field. */
  points: { label: string; hint: string } | null;
  /** The call-to-action link. */
  cta: boolean;
  icon: boolean;
  /** Null hides the switch. */
  highlight: { label: string; hint: string } | null;
  emptyTitle: string;
  emptyDescription: string;
}

export const SECTION_ADMIN: Record<SectionKindName, SectionAdminConfig> = {
  SERVICE: {
    path: "services",
    plural: "Services",
    singular: "service",
    intro: "What you offer. Templates that have a Services section show the published ones, in this order.",
    titleLabel: "Service name",
    bodyLabel: "Description",
    bodyHint: "Two or three sentences on what the client gets.",
    bodyRequired: false,
    meta: { label: "Starting from or timing", hint: "Shown small under the name, for example From $900 or 2 weeks.", placeholder: "From $900" },
    points: { label: "What is included", hint: "One per line. Up to 12." },
    cta: false,
    icon: true,
    highlight: { label: "Feature this service", hint: "A featured service is shown first and larger where the template makes one stand out." },
    emptyTitle: "No services yet",
    emptyDescription: "Add what you offer. Published services appear in the Services section of templates that have one.",
  },
  PRICING: {
    path: "pricing",
    plural: "Pricing",
    singular: "plan",
    intro: "Your plans and what each includes. Written exactly as you want a visitor to read them.",
    titleLabel: "Plan name",
    bodyLabel: "Who it is for",
    bodyHint: "One or two sentences.",
    bodyRequired: false,
    meta: { label: "Price", hint: "Written as it should appear, for example $900, Rp 5.000.000 or Let's talk.", placeholder: "$900" },
    points: { label: "Included", hint: "One per line. Up to 12." },
    cta: true,
    icon: false,
    highlight: { label: "Recommended plan", hint: "Raised and marked in templates that draw plans as cards or passes." },
    emptyTitle: "No plans yet",
    emptyDescription: "Add your first plan. Published plans appear in the Pricing section of templates that have one.",
  },
  PROCESS: {
    path: "process",
    plural: "Process",
    singular: "step",
    intro: "How a project runs, step by step. The order here is the order visitors read.",
    titleLabel: "Step name",
    bodyLabel: "What happens",
    bodyHint: "One or two sentences.",
    bodyRequired: false,
    meta: { label: "Timing", hint: "For example Week 1 or Days 1 to 3.", placeholder: "Week 1" },
    points: { label: "Deliverables", hint: "One per line. Up to 12." },
    cta: false,
    icon: true,
    highlight: null,
    emptyTitle: "No steps yet",
    emptyDescription: "Add the steps of your process. Published steps appear in the Process section of templates that have one.",
  },
  FAQ: {
    path: "faq",
    plural: "FAQ",
    singular: "question",
    intro: "Questions clients ask before they hire you. Published answers are also described to search engines.",
    titleLabel: "Question",
    bodyLabel: "Answer",
    bodyHint: "Plain text. Separate paragraphs with a blank line.",
    bodyRequired: true,
    meta: null,
    points: null,
    cta: false,
    icon: false,
    highlight: null,
    emptyTitle: "No questions yet",
    emptyDescription: "Add the questions you get most. Published ones appear in the FAQ section of templates that have one.",
  },
};

/** Lookups for places that have a kind and need the word or the route (for example the asset usage list). */
export const SECTION_KIND_LABEL: Record<SectionKindName, string> = {
  SERVICE: "Service",
  PRICING: "Plan",
  PROCESS: "Step",
  FAQ: "Question",
};

export const SECTION_KIND_PATH: Record<SectionKindName, SectionAdminConfig["path"]> = {
  SERVICE: "services",
  PRICING: "pricing",
  PROCESS: "process",
  FAQ: "faq",
};
