import { Mail, MessageCircle } from "lucide-react";
import { getSiteCopy } from "@/lib/queries/copy";
import { emailLink, whatsappLink } from "@/lib/copy/links";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Container } from "@/components/ui/Container";
import { GlassCard } from "@/components/ui/GlassCard";
import { Reveal } from "@/components/ui/Reveal";
import { ContactForm } from "@/components/ContactForm";
import { ReactionBar } from "@/components/ReactionBar";
import type { ContactLayout } from "@/lib/section-layouts";
import {
  ContactBoarding,
  ContactFrame,
  ContactInvitation,
  ContactPills,
  ContactPostcard,
} from "@/components/sections/layouts/ContactLayouts";

export async function Contact({ layout = "split" }: { layout?: ContactLayout }) {
  const copy = await getSiteCopy();
  const { contact } = copy;
  const whatsapp = whatsappLink(copy);

  if (layout !== "split") {
    return (
      <section id="contact" data-layout={layout} className="px-6 py-24 sm:px-8 lg:px-12">
        <Container>
          {layout === "invitation" && <ContactInvitation copy={copy} />}
          {layout === "frame" && <ContactFrame copy={copy} />}
          {layout === "pills" && <ContactPills copy={copy} />}
          {layout === "postcard" && <ContactPostcard copy={copy} />}
          {layout === "boarding" && <ContactBoarding copy={copy} />}
        </Container>
      </section>
    );
  }

  return (
    <section id="contact" data-layout="split" className="px-6 py-24 sm:px-8 lg:px-12">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow={contact.eyebrow}
            title={contact.title}
            highlight={contact.highlight}
            description={contact.description}
          />
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.4fr]">
          <Reveal className="space-y-4">
            <GlassCard>
              {whatsapp && (
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-4 rounded-[var(--radius-lg)] p-2 transition-colors hover:bg-[var(--color-border)]"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-link">
                    <MessageCircle className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-medium text-[var(--color-text)]">
                      {contact.whatsappLabel}
                    </span>
                    <span className="block text-sm text-[var(--color-text-muted)]">
                      {contact.whatsapp}
                    </span>
                  </span>
                </a>
              )}
              <a
                href={emailLink(copy)}
                className="mt-2 flex items-center gap-4 rounded-[var(--radius-lg)] p-2 transition-colors hover:bg-[var(--color-border)]"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-link">
                  <Mail className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-medium text-[var(--color-text)]">
                    {contact.emailLabel}
                  </span>
                  <span className="block text-sm text-[var(--color-text-muted)] [overflow-wrap:anywhere]">
                    {contact.email}
                  </span>
                </span>
              </a>
            </GlassCard>

            <div>
              {contact.reactionPrompt && (
                <p className="mb-3 text-sm font-medium text-[var(--color-text-muted)]">
                  {contact.reactionPrompt}
                </p>
              )}
              <ReactionBar targetId="contact-page" />
            </div>
          </Reveal>

          <Reveal delay={0.05}>
            <GlassCard>
              <ContactForm />
            </GlassCard>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
