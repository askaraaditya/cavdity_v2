import { siteConfig } from "@/lib/site-config";
import type { CopyGroup } from "@/lib/copy/types";

export const FOOTER_GROUP = {
  id: "footer",
  label: "Footer",
  description: "The footer text. The year is filled in automatically.",
  fields: [
    { key: "footer.tagline", label: "Footer line", hint: "{tagline} becomes the tagline from the Profile page.", default: "{tagline}", kind: "text", max: 240, tokens: ["tagline"], optional: true },
    { key: "footer.sections", label: "Sections heading", hint: "Above the page links in the template footer.", default: "Sections", kind: "line", max: 30 },
    { key: "footer.contact", label: "Contact heading", hint: "Above the e-mail and social links in the template footer.", default: "Get in touch", kind: "line", max: 30 },
    { key: "footer.rights", label: "Copyright line", hint: "{year} becomes the current year and {name} the name from the Profile page.", default: "© {year} {name}. All rights reserved.", kind: "line", max: 120, tokens: ["year", "name"] },
    { key: "footer.backToTop", label: "Back to top link", default: "Back to top", kind: "line", max: 30 },
  ],
} as const satisfies CopyGroup;

export const PAGES_GROUP = {
  id: "pages",
  label: "Error pages",
  description: "What visitors read when a page is missing or something breaks.",
  fields: [
    { key: "notFound.code", label: "404: code", default: "404", kind: "line", max: 12, optional: true },
    { key: "notFound.title", label: "404: heading", default: "This page doesn't exist.", kind: "line", max: 120 },
    { key: "notFound.body", label: "404: text", default: "The link you followed may be broken, or the page may have moved.", kind: "text", max: 240 },
    { key: "notFound.button", label: "404: button", default: "Back to home", kind: "line", max: 40 },
    { key: "error.title", label: "Error: heading", default: "Something went wrong.", kind: "line", max: 120 },
    { key: "error.body", label: "Error: text", default: "An unexpected error occurred while rendering this page. You can try again below.", kind: "text", max: 240 },
    { key: "error.button", label: "Error: button", default: "Try again", kind: "line", max: 40 },
  ],
} as const satisfies CopyGroup;

/** Read aloud by screen readers; nothing here is drawn on screen except the skip link when it is focused. */
export const A11Y_GROUP = {
  id: "a11y",
  label: "Screen reader labels",
  description: "Text that screen readers announce. Translate these if you translate the rest of the site.",
  fields: [
    { key: "a11y.skip", label: "Skip link", hint: "The first link on the page, visible when focused with the keyboard.", default: "Skip to content", kind: "line", max: 60 },
    { key: "a11y.menuOpen", label: "Open menu button", default: "Open menu", kind: "line", max: 40 },
    { key: "a11y.menuClose", label: "Close menu button", default: "Close menu", kind: "line", max: 40 },
    { key: "a11y.scrollToAbout", label: "Scroll arrow", default: "Scroll to About section", kind: "line", max: 60 },
    { key: "a11y.socialLinks", label: "Social links group", default: "Social links", kind: "line", max: 40 },
    { key: "a11y.pageSections", label: "Page sections menu", default: "Page sections", kind: "line", max: 40 },
    { key: "a11y.reactions", label: "Reactions group", default: "React to this page", kind: "line", max: 60 },
    { key: "a11y.gallery", label: "Gallery list", default: "Project gallery", kind: "line", max: 40 },
    { key: "a11y.technologies", label: "Technologies list", default: "Technologies used", kind: "line", max: 40 },
    { key: "a11y.projectPreview", label: "Project picture description", hint: "{title} becomes the project title.", default: "Preview of {title}", kind: "line", max: 80, tokens: ["title"] },
    { key: "a11y.skillList", label: "Skill list of a category", hint: "{category} becomes the category title.", default: "{category} skills", kind: "line", max: 80, tokens: ["category"] },
    { key: "a11y.skillCategories", label: "Skill categories tabs", default: "Skill categories", kind: "line", max: 40 },
    { key: "a11y.numbers", label: "Numbers band", default: "Portfolio in numbers", kind: "line", max: 60 },
    { key: "a11y.loading", label: "Loading indicator", default: "Loading", kind: "line", max: 30 },
  ],
} as const satisfies CopyGroup;

export const SEO_GROUP = {
  id: "seo",
  label: "Search engines and sharing",
  description:
    "What Google shows for the site and what a link preview looks like when it is shared. {name}, {role} and {brand} come from the Profile page and the brand name.",
  fields: [
    { key: "seo.title", label: "Page title", hint: "Shown in the browser tab and as the headline in search results. About 60 characters is ideal.", default: "{name} | {role}", kind: "line", max: 120, tokens: ["name", "role", "brand"] },
    { key: "seo.description", label: "Description", hint: "The grey text under the title in search results. About 155 characters is ideal.", default: siteConfig.description, kind: "text", max: 320 },
    { key: "seo.keywords", label: "Keywords", hint: "Separated by commas.", default: siteConfig.keywords.join(", "), kind: "text", max: 600, optional: true },
    { key: "seo.imageAlt", label: "Share picture description", hint: "Describes the preview picture for people who cannot see it.", default: "{name}", kind: "line", max: 120, tokens: ["name", "brand"] },
    { key: "seo.language", label: "Page language", hint: "A language code such as en or id. It tells browsers and search engines which language the site is written in.", default: "en", kind: "language", max: 12 },
    { key: "seo.locale", label: "Share locale", hint: "Language and country for link previews, such as en_US or id_ID.", default: siteConfig.locale, kind: "locale", max: 12 },
  ],
} as const satisfies CopyGroup;
