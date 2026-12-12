import type { SiteCopy } from "@/lib/copy/registry";
import { mailtoHref, whatsappHref } from "@/lib/copy/format";
import type { NavSectionId } from "@/lib/sections";

export interface NavLink {
  label: string;
  href: string;
}

/** The five links every template has always had, used when the page does not say which sections it shows. */
const DEFAULT_SECTIONS: readonly NavSectionId[] = ["about", "skills", "experience", "projects"];

/**
 * The menu in page order: one link per section the page shows, then Contact.
 * The anchors are fixed, the words come from the copy. Without a list of
 * sections the menu is the classic five links.
 */
export function navLinks(copy: SiteCopy, sections: readonly NavSectionId[] = DEFAULT_SECTIONS): NavLink[] {
  return [
    ...sections.map((id) => ({ label: copy.nav[id], href: `#${id}` })),
    { label: copy.nav.contact, href: "#contact" },
  ];
}

/** The WhatsApp chat link built from the number, or null if the number has no digits. */
export function whatsappLink(copy: SiteCopy): string | null {
  return whatsappHref(copy.contact.whatsapp);
}

export function emailLink(copy: SiteCopy): string {
  return mailtoHref(copy.contact.email);
}

export interface SocialLink {
  id: "github" | "linkedin" | "instagram";
  label: string;
  href: string;
}

/** The profile links that are filled in. A blank link is simply not shown. */
export function socialLinks(copy: SiteCopy): SocialLink[] {
  const candidates: SocialLink[] = [
    { id: "github", label: "GitHub", href: copy.social.github },
    { id: "linkedin", label: "LinkedIn", href: copy.social.linkedin },
    { id: "instagram", label: "Instagram", href: copy.social.instagram },
  ];
  return candidates.filter((link) => link.href !== "");
}
