import { ArrowUp } from "lucide-react";
import { getSiteCopy } from "@/lib/queries/copy";
import { fill } from "@/lib/copy/format";
import { emailLink, navLinks, socialLinks, whatsappLink } from "@/lib/copy/links";
import type { FooterLayout } from "@/lib/section-layouts";
import type { NavSectionId } from "@/lib/sections";
import { FooterCentered, FooterIndex, FooterWordmark, type FooterData } from "@/components/layout/FooterLayouts";

interface FooterProps {
  /**
   * Set by the template (src/lib/section-layouts.ts). "plain" is the classic footer, "band" the
   * original template footer painted with the template's band colours; the others are the
   * template-specific arrangements in FooterLayouts.tsx.
   */
  layout?: FooterLayout;
  /** The sections the page shows, in order. Left out, the footer lists the classic five links. */
  sections?: readonly NavSectionId[];
}

export async function Footer({ layout = "plain", sections }: FooterProps) {
  const copy = await getSiteCopy();
  const year = new Date().getFullYear();
  const links = navLinks(copy, sections);
  const tagline = fill(copy.footer.tagline, { year });
  const rights = fill(copy.footer.rights, { year });
  // The channels listed in a template footer, in reading order. A blank link is left out.
  const whatsapp = whatsappLink(copy);
  const channels = [
    ...socialLinks(copy).map((link) => ({ label: link.label, href: link.href })),
    ...(whatsapp ? [{ label: copy.contact.whatsappLabel, href: whatsapp }] : []),
  ];

  if (layout === "wordmark" || layout === "centered" || layout === "index") {
    const data: FooterData = {
      brand: copy.brand.name,
      tagline,
      rights,
      backToTop: copy.footer.backToTop,
      sectionsLabel: copy.footer.sections,
      contactLabel: copy.footer.contact,
      navigation: links,
      email: { label: copy.contact.email, href: emailLink(copy) },
      channels,
    };
    if (layout === "wordmark") return <FooterWordmark data={data} />;
    if (layout === "centered") return <FooterCentered data={data} />;
    return <FooterIndex data={data} />;
  }

  if (layout === "band") {
    return (
      <footer data-layout="band" className="band relative px-6 pb-10 pt-16 sm:px-8 lg:px-12">
        <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <p className="font-display text-2xl font-bold tracking-tight">{copy.brand.name}</p>
            {tagline && <p className="band-muted mt-3 max-w-xs text-sm leading-relaxed">{tagline}</p>}
          </div>

          <nav aria-label="Footer">
            <p className="band-muted text-xs font-semibold uppercase tracking-widest">{copy.footer.sections}</p>
            <ul className="mt-4 space-y-2.5">
              {links.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="text-sm underline-offset-4 hover:underline">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <p className="band-muted text-xs font-semibold uppercase tracking-widest">{copy.footer.contact}</p>
            <ul className="mt-4 space-y-2.5">
              <li>
                <a href={emailLink(copy)} className="text-sm underline-offset-4 [overflow-wrap:anywhere] hover:underline">
                  {copy.contact.email}
                </a>
              </li>
              {channels.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm underline-offset-4 hover:underline"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-14 flex max-w-6xl flex-col-reverse items-center justify-between gap-4 border-t border-[var(--band-border)] pt-6 sm:flex-row">
          <p className="band-muted text-xs">{rights}</p>
          <a href="#top" className="flex items-center gap-1.5 text-xs font-medium underline-offset-4 hover:underline">
            {copy.footer.backToTop}
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </footer>
    );
  }

  return (
    <footer data-layout="plain" className="border-t border-[var(--color-border)] px-6 py-12 sm:px-8 lg:px-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="font-display text-lg font-semibold">{copy.brand.name}</p>
          {tagline && <p className="mt-1 max-w-xs text-sm text-[var(--color-text-muted)]">{tagline}</p>}
        </div>

        <nav aria-label="Footer" className="flex flex-col gap-2 sm:items-end">
          {links.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>

      <div className="mx-auto mt-10 flex max-w-6xl flex-col-reverse items-center justify-between gap-4 border-t border-[var(--color-border)] pt-6 sm:flex-row">
        <p className="text-xs text-[var(--color-text-subtle)]">{rights}</p>
        <a
          href="#top"
          className="flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
        >
          {copy.footer.backToTop}
          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </footer>
  );
}
