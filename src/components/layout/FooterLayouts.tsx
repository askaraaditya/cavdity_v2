import { ArrowUp, ArrowUpRight } from "lucide-react";

/**
 * The three footers besides the plain and the three-column band footer. They
 * show the same words as the others, taken from the editable copy by Footer.
 */

export interface FooterLink {
  label: string;
  href: string;
}

export interface FooterData {
  brand: string;
  tagline: string;
  rights: string;
  backToTop: string;
  sectionsLabel: string;
  contactLabel: string;
  navigation: FooterLink[];
  email: FooterLink;
  /** Profile links and WhatsApp, opened in a new tab. */
  channels: FooterLink[];
}

const LINK = "underline-offset-4 hover:underline";

function BackToTop({ label, className }: { label: string; className?: string }) {
  return (
    <a href="#top" className={`flex items-center gap-1.5 text-xs font-medium ${LINK} ${className ?? ""}`}>
      {label}
      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
    </a>
  );
}

/** The name of the site across the whole width, under a row of links. On the page surface. */
export function FooterWordmark({ data }: { data: FooterData }) {
  return (
    <footer data-layout="wordmark" className="border-t border-[var(--color-border)] px-6 pb-8 pt-16 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {data.navigation.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)]">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          {/* The e-mail address, then each profile link and WhatsApp the admin filled in. */}
          <ul aria-label={data.contactLabel} className="flex flex-wrap gap-x-6 gap-y-2 sm:justify-end">
            <li>
              <a href={data.email.href} className={`text-sm font-medium text-[var(--color-text)] [overflow-wrap:anywhere] ${LINK}`}>
                {data.email.label}
              </a>
            </li>
            {data.channels.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`text-sm font-medium text-[var(--color-text)] ${LINK}`}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <p className="footer-wordmark mt-14 text-[var(--color-text)]">{data.brand}</p>

        <div className="mt-10 flex flex-col-reverse items-center justify-between gap-4 border-t border-[var(--color-border)] pt-6 sm:flex-row">
          <p className="text-xs text-[var(--color-text-subtle)]">{data.rights}</p>
          <BackToTop label={data.backToTop} className="text-[var(--color-text-muted)] hover:text-[var(--color-text)]" />
        </div>
      </div>
    </footer>
  );
}

/** Everything in one centred stack, on the template's coloured surface. */
export function FooterCentered({ data }: { data: FooterData }) {
  const reachable = [data.email, ...data.channels];
  return (
    <footer data-layout="centered" className="band relative px-6 pb-10 pt-16 sm:px-8 lg:px-12">
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-8 text-center">
        <div>
          <p className="font-display text-3xl font-bold tracking-tight">{data.brand}</p>
          {data.tagline && <p className="band-muted mx-auto mt-3 max-w-md text-sm leading-relaxed">{data.tagline}</p>}
        </div>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            {data.navigation.map((item) => (
              <li key={item.href}>
                <a href={item.href} className={`text-sm ${LINK}`}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          {reachable.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                {...(link === data.email ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                className={`band-muted text-sm [overflow-wrap:anywhere] ${LINK}`}
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="mx-auto mt-12 flex max-w-3xl flex-col items-center gap-3 border-t border-[var(--band-border)] pt-6 text-center">
        <p className="band-muted text-xs">{data.rights}</p>
        <BackToTop label={data.backToTop} />
      </div>
    </footer>
  );
}

/** The sections as a large numbered index, with the contact details in a column beside it. */
export function FooterIndex({ data }: { data: FooterData }) {
  return (
    <footer data-layout="index" className="band relative px-6 pb-10 pt-16 sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-6xl gap-14 md:grid-cols-[1.3fr_1fr]">
        <nav aria-label="Footer">
          <p className="band-muted text-xs font-semibold uppercase tracking-widest">{data.sectionsLabel}</p>
          <ol className="mt-4">
            {data.navigation.map((item, index) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="group flex items-baseline gap-5 border-b border-[var(--band-border)] py-4 font-display text-2xl font-semibold tracking-tight sm:text-3xl"
                >
                  <span className="band-muted w-8 shrink-0 font-sans text-sm font-medium tabular-nums">{String(index + 1).padStart(2, "0")}</span>
                  <span className="min-w-0 [overflow-wrap:anywhere] group-hover:underline group-hover:underline-offset-4">{item.label}</span>
                  <ArrowUpRight className="ms-auto h-5 w-5 shrink-0" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="space-y-10">
          <div>
            <p className="font-display text-2xl font-bold tracking-tight">{data.brand}</p>
            {data.tagline && <p className="band-muted mt-3 max-w-xs text-sm leading-relaxed">{data.tagline}</p>}
          </div>
          <div>
            <p className="band-muted text-xs font-semibold uppercase tracking-widest">{data.contactLabel}</p>
            <ul className="mt-4 space-y-2.5">
              <li>
                <a href={data.email.href} className={`text-sm [overflow-wrap:anywhere] ${LINK}`}>
                  {data.email.label}
                </a>
              </li>
              {data.channels.map((link) => (
                <li key={link.label}>
                  <a href={link.href} target="_blank" rel="noopener noreferrer" className={`text-sm ${LINK}`}>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-14 flex max-w-6xl flex-col-reverse items-center justify-between gap-4 border-t border-[var(--band-border)] pt-6 sm:flex-row">
        <p className="band-muted text-xs">{data.rights}</p>
        <BackToTop label={data.backToTop} />
      </div>
    </footer>
  );
}
