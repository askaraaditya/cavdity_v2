import type { CopyGroup } from "@/lib/copy/types";

/**
 * Words in the first screen. Every template draws its own hero, so a few of
 * these are used by one template only; the hint says which. Name, role,
 * tagline and photo are edited on the Profile page.
 */
export const HERO_GROUP = {
  id: "hero",
  label: "Hero (first screen)",
  description:
    "The intro paragraph, the buttons and the small labels of the first screen. Your name, role, tagline and photo come from the Profile page. These words are used by every template unless a hint says otherwise.",
  fields: [
    {
      key: "hero.intro",
      label: "Intro paragraph",
      hint: "Shown after your tagline from the Profile page. Leave blank to show the tagline alone. Your brand name is set in bold. The Cobalt and Folio heroes show the tagline only.",
      default: "I run {brand}, a small practice building web products end to end, from brand system to shipped code.",
      kind: "text",
      max: 400,
      tokens: ["brand", "name", "role"],
      optional: true,
    },
    { key: "hero.primaryCta", label: "Main button", hint: "Goes to the projects. The Cobalt hero has no buttons of this kind; it has the chat button below.", default: "View projects", kind: "line", max: 40 },
    { key: "hero.secondaryCta", label: "Second button", hint: "Goes to the contact section. The Cobalt hero has no buttons of this kind; it has the chat button below.", default: "Start a project", kind: "line", max: 40 },
    { key: "hero.scroll", label: "Scroll cue", hint: "The small word with an arrow at the bottom of the Classic and Cape heroes.", default: "Scroll", kind: "line", max: 24 },

    { key: "hero.projectsLabel", label: "Project count label", hint: "Canopy and Pipe, above the number of published projects.", default: "Published projects", kind: "line", max: 40 },
    { key: "hero.skillsLine", label: "Skill count line", hint: "Pipe and Atelier. {count} becomes the number of published skills.", default: "{count} skills in the toolkit", kind: "line", max: 60, tokens: ["count"] },
    { key: "hero.projectCaption", label: "Project caption (several)", hint: "Atelier, under the project number when there are two or more.", default: "published projects", kind: "line", max: 40 },
    { key: "hero.projectCaptionOne", label: "Project caption (one)", hint: "Atelier, under the project number when there is exactly one.", default: "published project", kind: "line", max: 40 },
    { key: "hero.strongestSkills", label: "Strongest skills title", hint: "Pipe, on the chart card, and Showcase, above its list of strongest skills.", default: "Strongest skills", kind: "line", max: 40 },
    { key: "hero.toolkit", label: "Toolkit title", hint: "Pipe and Canopy, above the row of your top skills, and Float, above the list beside the folders.", default: "Core toolkit", kind: "line", max: 40 },
    { key: "hero.latestWork", label: "Latest work label", hint: "Ember, on the small project card.", default: "Latest work", kind: "line", max: 40 },

    { key: "hero.figureProjects", label: "Figure: projects", hint: "Crimson, Ember and Showcase, under the project number.", default: "Projects", kind: "line", max: 30 },
    { key: "hero.figureSkills", label: "Figure: skills", hint: "Crimson, Ember and Showcase, under the skill number.", default: "Skills", kind: "line", max: 30 },
    { key: "hero.figureTestimonials", label: "Figure: testimonials", hint: "Crimson, Ember and Showcase, under the testimonial number.", default: "Testimonials", kind: "line", max: 30 },

    { key: "hero.portfolioWord", label: "Portfolio word", hint: "Crimson (the huge word behind the photo), Folio (top left of the header) and Float (the large headline).", default: "Portfolio", kind: "line", max: 24 },
    { key: "hero.crimsonGreeting", label: "Greeting above the name", hint: "Crimson.", default: "Hello, I'm", kind: "line", max: 30 },
    { key: "hero.cobaltGreeting", label: "Headline opening", hint: "Cobalt. Followed by the first words of your role.", default: "I'm", kind: "line", max: 20 },
    { key: "hero.chat", label: "Chat button", hint: "Cobalt, the pill pinned to the photo. Opens WhatsApp.", default: "Let's chat", kind: "line", max: 30 },
    { key: "hero.focusedOn", label: "Focus line", hint: "Cobalt. {focus} becomes your first skill categories.", default: "Focused on {focus}.", kind: "line", max: 80, tokens: ["focus"] },
    { key: "hero.toolsLead", label: "Tools heading", hint: "Cobalt, the big line on the blue band under the hero.", default: "Every tool", kind: "line", max: 40 },
    { key: "hero.toolsAccent", label: "Tools heading (italic part)", hint: "Cobalt, set in the italic serif after the tools heading.", default: "in one place", kind: "line", max: 40 },
    { key: "hero.edition", label: "Edition label", hint: "Folio (the dark chip), Float and Showcase. {year} becomes the current year.", default: "Edition {year}", kind: "line", max: 40, tokens: ["year"] },
    { key: "hero.sayHello", label: "E-mail link label", hint: "Folio, under the edition. Opens an e-mail to you.", default: "Say hello", kind: "line", max: 30 },

    { key: "hero.profileLabel", label: "Profile card label", hint: "Glacier, the small word above the left card under the headline.", default: "Profile", kind: "line", max: 30 },
    { key: "hero.knowMore", label: "Work link label", hint: "Voyage, the link on the notched card at the corner of the sky. Goes to the projects.", default: "See the work", kind: "line", max: 30 },

    { key: "hero.cardTitle", label: "Contact card title", hint: "Sendapp, the card on the right.", default: "Start a project", kind: "line", max: 40 },
    { key: "hero.cardHint", label: "Contact card text", hint: "Sendapp, under the card title.", default: "Pick the channel that suits you.", kind: "text", max: 120 },
    { key: "hero.cardButton", label: "Contact card button", hint: "Sendapp, the button at the bottom of the card.", default: "Send a message", kind: "line", max: 40 },
  ],
} as const satisfies CopyGroup;
