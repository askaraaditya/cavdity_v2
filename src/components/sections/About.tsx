import { getSiteCopy } from "@/lib/queries/copy";
import { getPublicProfile } from "@/lib/queries/profile";
import type { AboutLayout } from "@/lib/section-layouts";
import {
  AboutDuo,
  AboutEditorial,
  AboutGiant,
  AboutLetter,
  AboutPlayer,
  AboutProfile,
  AboutStatement,
  AboutTicket,
  type AboutData,
} from "@/components/sections/layouts/AboutLayouts";
import { splitParagraphs } from "@/lib/copy/format";
import { cn } from "@/lib/utils";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Container } from "@/components/ui/Container";
import { Emphasis } from "@/components/ui/Emphasis";
import { GlassCard } from "@/components/ui/GlassCard";
import { Reveal } from "@/components/ui/Reveal";
import { CountUp } from "@/components/ui/CountUp";

/** The arrangements that show the portrait or the name, so they need the profile. */
const PROFILE_LAYOUTS: readonly AboutLayout[] = ["profile", "player", "duo", "letter", "ticket"];

interface AboutProps {
  /** Set by the template (src/lib/section-layouts.ts). `standard` is the original arrangement. */
  layout?: AboutLayout;
}

export async function About({ layout = "standard" }: AboutProps) {
  const { about, brand } = await getSiteCopy();

  const paragraphs = splitParagraphs(about.body);
  // A figure without a caption is hidden, so a blank caption removes it from the card.
  const stats = [
    { value: about.stat1Value, label: about.stat1Label },
    { value: about.stat2Value, label: about.stat2Label },
    { value: about.stat3Value, label: about.stat3Label },
    { value: about.stat4Value, label: about.stat4Label },
  ].filter((stat) => stat.label !== "");
  const twoColumns = paragraphs.length > 0 && stats.length > 0;

  if (layout !== "standard") {
    const data: AboutData = {
      eyebrow: about.eyebrow,
      title: about.title,
      highlight: about.highlight,
      description: about.description,
      brandName: brand.name,
      paragraphs,
      stats,
    };
    const profile = PROFILE_LAYOUTS.includes(layout) ? await getPublicProfile() : null;
    return (
      <section id="about" data-layout={layout} className="px-6 py-24 sm:px-8 lg:px-12">
        <Container>
          {layout === "editorial" && <AboutEditorial data={data} />}
          {layout === "statement" && <AboutStatement data={data} />}
          {layout === "profile" && profile && <AboutProfile data={data} profile={profile} />}
          {layout === "giant" && <AboutGiant data={data} />}
          {layout === "player" && profile && <AboutPlayer data={data} profile={profile} />}
          {layout === "duo" && profile && <AboutDuo data={data} profile={profile} />}
          {layout === "letter" && profile && <AboutLetter data={data} profile={profile} />}
          {layout === "ticket" && profile && <AboutTicket data={data} profile={profile} />}
        </Container>
      </section>
    );
  }

  return (
    <section id="about" data-layout="standard" className="px-6 py-24 sm:px-8 lg:px-12">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow={about.eyebrow}
            title={about.title}
            highlight={about.highlight}
            description={about.description}
          />
        </Reveal>

        {(paragraphs.length > 0 || stats.length > 0) && (
          <div className={cn("mt-12 grid grid-cols-1 gap-10", twoColumns && "lg:grid-cols-[1.2fr_1fr]")}>
            {paragraphs.length > 0 && (
              <Reveal
                delay={0.05}
                className="max-w-3xl space-y-5 text-base leading-relaxed text-[var(--color-text-muted)] sm:text-lg"
              >
                {paragraphs.map((paragraph) => (
                  <p key={paragraph} className="whitespace-pre-line [overflow-wrap:anywhere]">
                    <Emphasis text={paragraph} phrase={brand.name} className="font-medium text-[var(--color-text)]" />
                  </p>
                ))}
              </Reveal>
            )}

            {stats.length > 0 && (
              <Reveal delay={0.1}>
                <GlassCard className="grid grid-cols-2 gap-6">
                  {stats.map((stat) => (
                    <div key={stat.label}>
                      <p className="font-display text-3xl font-semibold text-link sm:text-4xl">
                        <CountUp value={stat.value} />
                      </p>
                      <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </GlassCard>
              </Reveal>
            )}
          </div>
        )}
      </Container>
    </section>
  );
}
