"use client";

import { Mail, MessageCircle } from "lucide-react";
import { FaGithub, FaLinkedin, FaInstagram } from "react-icons/fa";
import { emailLink, socialLinks, whatsappLink, type SocialLink } from "@/lib/copy/links";
import { Dock, type DockEntry } from "@/components/ui/Dock";
import { useCopy } from "@/components/CopyProvider";

const SOCIAL_ICONS: Record<SocialLink["id"], DockEntry["icon"]> = {
  github: FaGithub,
  linkedin: FaLinkedin,
  instagram: FaInstagram,
};

/**
 * The social links as a magnifying dock. All the behaviour lives in the shared
 * Dock; the links themselves come from the editable contact details, and a link
 * the admin left blank is simply not drawn.
 */
export function SocialDock() {
  const copy = useCopy();
  const whatsapp = whatsappLink(copy);

  const entries: DockEntry[] = [
    ...socialLinks(copy).map((link) => ({ label: link.label, href: link.href, icon: SOCIAL_ICONS[link.id], external: true })),
    ...(whatsapp ? [{ label: copy.contact.whatsappLabel, href: whatsapp, icon: MessageCircle, external: true }] : []),
    { label: copy.contact.emailLabel, href: emailLink(copy), icon: Mail, external: true },
  ];

  return <Dock entries={entries} label={copy.a11y.socialLinks} />;
}
