import { ArrowUpRight } from "lucide-react";
import type { getSiteCopy } from "@/lib/queries/copy";
import { emailLink, socialLinks, whatsappLink } from "@/lib/copy/links";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { ContactForm } from "@/components/ContactForm";
import { ReactionBar } from "@/components/ReactionBar";

/**
 * The two arrangements of Contact besides the split one. They show the same
 * channels the admin keeps in the copy (email, WhatsApp, profile links), the
 * same form and the same reaction bar.
 */

type SiteCopy = Awaited<ReturnType<typeof getSiteCopy>>;

interface Channel {
  key: string;
  label: string;
  value: string;
  href: string;
  /** Opens in a new tab. The email link does not. */
  external: boolean;
}

/** Email first, then WhatsApp, then each profile link that is filled in. */
function channelsOf(copy: SiteCopy): Channel[] {
  const whatsapp = whatsappLink(copy);
  return [
    { key: "email", label: copy.contact.emailLabel, value: copy.contact.email, href: emailLink(copy), external: false },
    ...(whatsapp ? [{ key: "whatsapp", label: copy.contact.whatsappLabel, value: copy.contact.whatsapp, href: whatsapp, external: true }] : []),
    ...socialLinks(copy).map((link) => ({ key: link.id, label: link.label, value: link.label, href: link.href, external: true })),
  ];
}

function Reaction({ copy }: { copy: SiteCopy }) {
  return (
    <div>
      {copy.contact.reactionPrompt && (
        <p className="mb-3 text-sm font-medium text-[var(--color-text-muted)]">{copy.contact.reactionPrompt}</p>
      )}
      <ReactionBar targetId="contact-page" />
    </div>
  );
}

/** A large centred invitation: the email is the headline, the form sits beneath a rule. */
export function ContactInvitation({ copy }: { copy: SiteCopy }) {
  const { contact } = copy;
  const channels = channelsOf(copy).filter((channel) => channel.key !== "email");
  return (
    <div className="mx-auto max-w-4xl text-center">
      <Reveal>
        <SectionHeading align="center" eyebrow={contact.eyebrow} title={contact.title} highlight={contact.highlight} description={contact.description} className="mx-auto" />
      </Reveal>
      <Reveal delay={0.05}>
        <a href={emailLink(copy)} className="contact-invitation-email mt-10 inline-block text-[var(--color-text)] transition-colors hover:text-link">
          {contact.email}
        </a>
      </Reveal>
      {channels.length > 0 && (
        <Reveal delay={0.1}>
          <ul className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-3">
            {channels.map((channel) => (
              <li key={channel.key}>
                <a
                  href={channel.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-base font-medium text-[var(--color-text-muted)] underline-offset-4 hover:text-[var(--color-text)] hover:underline"
                >
                  {channel.label}
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </Reveal>
      )}
      <Reveal delay={0.15} className="mx-auto mt-14 max-w-xl border-t border-[var(--color-border-strong)] pt-10 text-left">
        <ContactForm />
        <div className="mt-10">
          <Reaction copy={copy} />
        </div>
      </Reveal>
    </div>
  );
}

/** One framed panel with a title bar. The heading and the channels sit beside the form. */
export function ContactFrame({ copy }: { copy: SiteCopy }) {
  const { contact } = copy;
  const channels = channelsOf(copy);
  return (
    <Reveal>
      <div className="contact-frame">
        <div className="contact-frame-bar" aria-hidden="true">
          <span className="contact-frame-dot" />
          <span className="contact-frame-dot" />
          <span className="contact-frame-dot" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <div className="space-y-8 border-b-2 border-[var(--color-border-strong)] p-6 sm:p-10 lg:border-b-0 lg:border-e-2">
            <SectionHeading eyebrow={contact.eyebrow} title={contact.title} highlight={contact.highlight} description={contact.description} />
            <ul className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
              {channels.map((channel) => (
                <li key={channel.key}>
                  <a
                    href={channel.href}
                    {...(channel.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="flex items-center justify-between gap-4 py-4 text-[var(--color-text)] transition-colors hover:text-link"
                  >
                    <span className="min-w-0">
                      <span className="block text-xs font-medium uppercase tracking-[0.1em] text-[var(--color-text-subtle)]">{channel.label}</span>
                      <span className="block text-base font-medium [overflow-wrap:anywhere]">{channel.value}</span>
                    </span>
                    <ArrowUpRight className="h-5 w-5 shrink-0" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
            <Reaction copy={copy} />
          </div>
          <div className="p-6 sm:p-10">
            <ContactForm />
          </div>
        </div>
      </div>
    </Reveal>
  );
}

/* --------------------------------------------------------------------------
   The three arrangements that belong to the third batch of templates. Same
   channels, same form, same reaction bar; the template tokens paint them.
   -------------------------------------------------------------------------- */

/** Literal class names, so Tailwind and the stylesheet both see them. */
const CHANNEL_PILLS = ["lin-pill-1", "lin-pill-3", "lin-pill-4", "lin-pill-7", "lin-pill-5", "lin-pill-6"] as const;

function cycle<T>(items: readonly T[], index: number): T {
  return items[index % items.length] as T;
}

function externalProps(channel: Channel): { target?: string; rel?: string } {
  return channel.external ? { target: "_blank", rel: "noopener noreferrer" } : {};
}

/** Each channel is a coloured pill; the form waits on a white card beside them. */
export function ContactPills({ copy }: { copy: SiteCopy }) {
  const { contact } = copy;
  const channels = channelsOf(copy);
  return (
    <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-14">
      <div className="space-y-8">
        <Reveal>
          <SectionHeading eyebrow={contact.eyebrow} title={contact.title} highlight={contact.highlight} description={contact.description} />
        </Reveal>
        <ul className="space-y-3">
          {channels.map((channel, index) => (
            <Reveal as="li" key={channel.key} delay={index * 0.05}>
              <a
                href={channel.href}
                {...externalProps(channel)}
                className={`${cycle(CHANNEL_PILLS, index)} lin-ink flex items-center justify-between gap-4 rounded-[var(--radius-full)] px-6 py-4 transition-transform duration-[var(--tpl-hover-duration)] hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0`}
              >
                <span className="min-w-0">
                  <span className="block text-xs font-medium uppercase tracking-[0.1em]">{channel.label}</span>
                  <span className="block text-base font-medium [overflow-wrap:anywhere]">{channel.value}</span>
                </span>
                <ArrowUpRight className="h-5 w-5 shrink-0" aria-hidden="true" />
              </a>
            </Reveal>
          ))}
        </ul>
        <Reveal delay={0.1}>
          <Reaction copy={copy} />
        </Reveal>
      </div>
      <Reveal delay={0.05}>
        <div className="band-panel p-6 sm:p-10">
          <ContactForm />
        </div>
      </Reveal>
    </div>
  );
}

/**
 * A postcard. The form fills the writing side; the address side has a stamp and one ruled line per channel.
 * The card takes the band's own surface and text colours (band-panel), like every card on a coloured section.
 */
export function ContactPostcard({ copy }: { copy: SiteCopy }) {
  const { contact } = copy;
  const channels = channelsOf(copy);
  return (
    <Reveal>
      <div className="band-panel overflow-clip border border-[var(--band-border)]">
        <div className="postcard-stripe" aria-hidden="true" />
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="p-6 sm:p-10">
            <ContactForm />
          </div>
          <div className="border-t border-dashed border-[var(--color-border-strong)] p-6 sm:p-10 lg:border-s lg:border-t-0">
            <div className="flex items-start justify-between gap-6">
              <SectionHeading eyebrow={contact.eyebrow} title={contact.title} highlight={contact.highlight} description={contact.description} />
              <span className="postcard-stamp" aria-hidden="true" />
            </div>
            <ul className="mt-8">
              {channels.map((channel) => (
                <li key={channel.key} className="border-b border-dashed border-[var(--color-border-strong)]">
                  <a
                    href={channel.href}
                    {...externalProps(channel)}
                    className="flex items-baseline justify-between gap-4 py-3 text-[var(--color-text)] transition-colors hover:text-link"
                  >
                    <span className="text-sm text-[var(--color-text-subtle)]">{channel.label}</span>
                    <span className="font-accent text-xl [overflow-wrap:anywhere]">{channel.value}</span>
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <Reaction copy={copy} />
            </div>
          </div>
        </div>
      </div>
    </Reveal>
  );
}

/** A boarding pass. The channels are labelled fields above the tear line; the form is the stub below it. */
export function ContactBoarding({ copy }: { copy: SiteCopy }) {
  const { contact } = copy;
  const channels = channelsOf(copy);
  return (
    <Reveal>
      <div className="pass pass-band band-ink">
        <div className="pass-top p-7 sm:p-10">
          <SectionHeading eyebrow={contact.eyebrow} title={contact.title} highlight={contact.highlight} description={contact.description} />
          <ul className="mt-8 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {channels.map((channel) => (
              <li key={channel.key} className="border-t border-[var(--color-border-strong)] pt-3">
                <a
                  href={channel.href}
                  {...externalProps(channel)}
                  className="block text-[var(--color-text)] transition-colors hover:text-link"
                >
                  <span className="block text-xs font-medium uppercase tracking-[0.1em] text-[var(--color-text-subtle)]">{channel.label}</span>
                  <span className="mt-1 flex items-center justify-between gap-3 text-lg font-medium [overflow-wrap:anywhere]">
                    {channel.value}
                    <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="pass-bottom p-7 sm:p-10">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <ContactForm />
            <div className="self-end">
              <Reaction copy={copy} />
            </div>
          </div>
        </div>
      </div>
    </Reveal>
  );
}
