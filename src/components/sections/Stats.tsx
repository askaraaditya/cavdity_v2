import type { SiteInsights } from "@/lib/queries/insights";
import { getSiteCopy } from "@/lib/queries/copy";
import { Container } from "@/components/ui/Container";
import { CountUp } from "@/components/ui/CountUp";
import { Reveal } from "@/components/ui/Reveal";
import { GlassCard } from "@/components/ui/GlassCard";

interface StatsProps {
  insights: SiteInsights;
}

/** Fewer than this many real figures and the strip would look empty, so it is left out. */
const MIN_FIGURES = 2;

/**
 * A strip of figures that come straight from the CMS: published projects,
 * skills, skill categories and testimonials. The numbers are counted, never
 * typed in, so they can never drift from the page below them; only their
 * captions are editable. A figure that is zero is dropped, and the whole strip
 * hides itself when fewer than two remain.
 */
export async function Stats({ insights }: StatsProps) {
  const copy = await getSiteCopy();
  const figures = [
    { value: insights.projectCount, label: copy.stats.projects },
    { value: insights.skillCount, label: copy.stats.skills },
    { value: insights.categoryCount, label: copy.stats.categories },
    { value: insights.testimonialCount, label: copy.stats.testimonials },
  ].filter((figure) => figure.value > 0);

  if (figures.length < MIN_FIGURES) return null;

  return (
    <section
      aria-label={copy.a11y.numbers}
      className="px-6 pb-8 pt-4 sm:px-8 lg:px-12"
    >
      <Container>
        {/* A list, not a definition list: each card is a wrapper around the figure and its caption, which a <dl> does not allow between its pairs and the list. */}
        <ul role="list" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {figures.map((figure, index) => (
            <Reveal as="li" key={figure.label} delay={index * 0.05}>
              <GlassCard className="h-full p-5 text-center sm:p-6">
                <p className="font-display text-4xl font-bold tracking-tight text-[var(--color-text)] sm:text-5xl">
                  <CountUp value={String(figure.value)} />
                </p>
                <p className="mt-2 text-sm text-[var(--color-text-muted)]">
                  {figure.label}
                </p>
              </GlassCard>
            </Reveal>
          ))}
        </ul>
      </Container>
    </section>
  );
}
