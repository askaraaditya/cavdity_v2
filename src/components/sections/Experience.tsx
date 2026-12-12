import type { TimelineEntryRow } from "@/db/schema";
import { getPublishedTimeline } from "@/lib/queries/timeline";
import { getSiteCopy } from "@/lib/queries/copy";
import { cn } from "@/lib/utils";
import type { ExperienceLayout } from "@/lib/section-layouts";
import {
  ExperienceJournal,
  ExperienceLanes,
  ExperienceLedger,
  ExperienceLevels,
  ExperienceRail,
  ExperienceRoute,
} from "@/components/sections/layouts/ExperienceLayouts";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Container } from "@/components/ui/Container";
import { GlassCard } from "@/components/ui/GlassCard";
import { Reveal } from "@/components/ui/Reveal";

function TimelineList({ entries }: { entries: TimelineEntryRow[] }) {
  return (
    <ol className="space-y-6">
      {entries.map((entry, index) => (
        <Reveal as="li" key={entry.id} delay={index * 0.05}>
          <GlassCard>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h3 className="font-display text-lg font-semibold text-[var(--color-text)] [overflow-wrap:anywhere]">
                {entry.title}
              </h3>
              <span className="text-sm font-medium text-link">
                {entry.period}
              </span>
            </div>
            <p className="mt-0.5 text-sm text-[var(--color-text-subtle)]">
              {entry.organization}
            </p>
            {entry.description && (
              <p className="mt-4 text-sm leading-relaxed text-[var(--color-text-muted)] [overflow-wrap:anywhere]">
                {entry.description}
              </p>
            )}
            {entry.highlights.length > 0 && (
              <ul className="mt-4 space-y-2">
                {entry.highlights.map((point, pointIndex) => (
                  <li
                    key={`${pointIndex}-${point}`}
                    className="flex gap-2 text-sm text-[var(--color-text-muted)]"
                  >
                    <span
                      className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary"
                      aria-hidden="true"
                    />
                    <span className="[overflow-wrap:anywhere]">{point}</span>
                  </li>
                ))}
              </ul>
            )}
          </GlassCard>
        </Reveal>
      ))}
    </ol>
  );
}

/**
 * Experience and education from the timeline the admin keeps on
 * /admin/experience. A column with nothing published is left out, and the
 * whole section disappears when both are empty, like the testimonials.
 */
export async function Experience({ layout = "columns" }: { layout?: ExperienceLayout }) {
  const [{ experience, education }, { experience: copy }] = await Promise.all([getPublishedTimeline(), getSiteCopy()]);

  const columns = [
    { id: "experience", heading: copy.experienceHeading, entries: experience },
    { id: "education", heading: copy.educationHeading, entries: education },
  ].filter((column) => column.entries.length > 0);

  if (columns.length === 0) return null;

  return (
    <section id="experience" data-layout={layout} className="px-6 py-24 sm:px-8 lg:px-12">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow={copy.eyebrow}
            title={copy.title}
            highlight={copy.highlight}
            description={copy.description}
          />
        </Reveal>

        {layout === "ledger" && <ExperienceLedger columns={columns} />}
        {layout === "rail" && <ExperienceRail columns={columns} />}
        {layout === "levels" && <ExperienceLevels columns={columns} />}
        {layout === "lanes" && <ExperienceLanes columns={columns} />}
        {layout === "route" && <ExperienceRoute columns={columns} />}
        {layout === "journal" && <ExperienceJournal columns={columns} />}
        {layout === "columns" && (
          <div className={cn("mt-12 grid grid-cols-1 gap-10", columns.length > 1 && "lg:grid-cols-2")}>
            {columns.map((column) => (
              <div key={column.id}>
                <h3 className="mb-5 text-sm font-semibold uppercase tracking-[0.14em] text-[var(--color-text-subtle)]">
                  {column.heading}
                </h3>
                <TimelineList entries={column.entries} />
              </div>
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}
