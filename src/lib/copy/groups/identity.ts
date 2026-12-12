import { siteConfig } from "@/lib/site-config";
import type { CopyGroup } from "@/lib/copy/types";

/** Brand name, contact channels and social links: the facts that appear in many places at once. */
export const BRAND_GROUP = {
  id: "brand",
  label: "Brand and contact",
  description: "The brand name and the ways people can reach you. They are reused in the menu, hero, footer, contact section and search results.",
  fields: [
    { key: "brand.name", label: "Brand name", hint: "Shown in the menu, the footer, the intro and the browser tab.", default: siteConfig.brand, kind: "line", max: 60 },
    { key: "contact.email", label: "E-mail address", hint: "Shown in the contact section and footer. The mail link is built from it.", default: siteConfig.contact.email, kind: "email", max: 254 },
    { key: "contact.whatsapp", label: "WhatsApp number", hint: "With the country code, for example +62 812 3456 7890. The chat link is built from it.", default: siteConfig.contact.whatsapp, kind: "phone", max: 30 },
    { key: "social.github", label: "GitHub link", hint: "Leave blank to hide the icon.", default: siteConfig.social.github, kind: "url", max: 2048, optional: true },
    { key: "social.linkedin", label: "LinkedIn link", hint: "Leave blank to hide the icon.", default: siteConfig.social.linkedin, kind: "url", max: 2048, optional: true },
    { key: "social.instagram", label: "Instagram link", hint: "Leave blank to hide the icon.", default: siteConfig.social.instagramPersonal, kind: "url", max: 2048, optional: true },
    { key: "social.instagramBrand", label: "Brand Instagram link", hint: "Not shown on the page. Search engines read it as another profile of yours.", default: siteConfig.social.instagramBrand, kind: "url", max: 2048, optional: true },
  ],
} as const satisfies CopyGroup;

/** The menu, in the order of the page. */
export const NAV_GROUP = {
  id: "nav",
  label: "Menu",
  description: "The links at the top of the page (or in the bottom dock) and the button next to them.",
  fields: [
    { key: "nav.about", label: "About link", default: "About", kind: "line", max: 24 },
    { key: "nav.skills", label: "Skills link", default: "Skills", kind: "line", max: 24 },
    { key: "nav.experience", label: "Experience link", default: "Experience", kind: "line", max: 24 },
    { key: "nav.projects", label: "Projects link", default: "Projects", kind: "line", max: 24 },
    { key: "nav.services", label: "Services link", hint: "Shown only on templates that have a Services section, once a service is published.", default: "Services", kind: "line", max: 24 },
    { key: "nav.process", label: "Process link", hint: "Shown only while the Process section is on.", default: "Process", kind: "line", max: 24 },
    { key: "nav.pricing", label: "Pricing link", hint: "Shown only while the Pricing section is on.", default: "Pricing", kind: "line", max: 24 },
    { key: "nav.faq", label: "FAQ link", hint: "Shown only while the FAQ section is on.", default: "FAQ", kind: "line", max: 24 },
    { key: "nav.contact", label: "Contact link", default: "Contact", kind: "line", max: 24 },
    { key: "nav.cta", label: "Menu button", hint: "The button at the right end of the menu. It goes to the contact section.", default: "Let's talk", kind: "line", max: 30 },
  ],
} as const satisfies CopyGroup;
