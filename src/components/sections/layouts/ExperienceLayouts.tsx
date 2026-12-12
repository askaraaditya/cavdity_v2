import type { TimelineEntryRow } from "@/db/schema";
import { Reveal } from "@/components/ui/Reveal";

/**
 * The two arrangements of Experience besides the side-by-side cards. Both give
 * every column (experience, education) its own block, one under the other,
 * and both use the same entries the admin keeps on /admin/experience.
 */

export interface ExperienceColumn {
  id: string;
  heading: string;
  entries: TimelineEntryRow[];
}

const COLUMN_HEADING =
  "text-sm font-semibold uppercase tracking-[0.14em] text-[var(--color-text-subtle)]";

function Highlights({ points }: { points: string[] }) {
  if (points.length === 0) return null;
  return (
    <ul className="mt-4 space-y-2">
      {points.map((point, index) => (
        <li key={`${index}-${point}`} className="flex gap-2 text-sm text-[var(--color-text-muted)]">
          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary" aria-hidden="true" />
          <span className="[overflow-wrap:anywhere]">{point}</span>
        </li>
      ))}
    </ul>
  );
}

/** Ruled rows: the period, the role and the detail sit in three columns. */
export function ExperienceLedger({ columns }: { columns: ExperienceColumn[] }) {
  return (
    <div className="mt-12 space-y-14">
      {columns.map((column) => (
        <div key={column.id}>
          <h3 className={`border-b border-[var(--color-border-strong)] pb-3 ${COLUMN_HEADING}`}>{column.heading}</h3>
          <ol className="divide-y divide-[var(--color-border)]">
            {column.entries.map((entry, index) => (
              <Reveal
                as="li"
                key={entry.id}
                delay={index * 0.04}
                className="grid grid-cols-1 gap-3 py-8 md:grid-cols-[10rem_minmax(0,1fr)_minmax(0,1.4fr)] md:gap-8"
              >
                <p className="text-sm font-medium text-link">{entry.period}</p>
                <div>
                  <h4 className="font-display text-lg font-semibold text-[var(--color-text)] [overflow-wrap:anywhere]">{entry.title}</h4>
                  <p className="mt-0.5 text-sm text-[var(--color-text-subtle)] [overflow-wrap:anywhere]">{entry.organization}</p>
                </div>
                <div>
                  {entry.description && (
                    <p className="text-sm leading-relaxed text-[var(--color-text-muted)] [overflow-wrap:anywhere]">{entry.description}</p>
                  )}
                  <Highlights points={entry.highlights} />
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

/** Numbered markers on a vertical rail. The numbers are drawn by the stylesheet. */
export function ExperienceRail({ columns }: { columns: ExperienceColumn[] }) {
  return (
    <div className="mt-12 space-y-16">
      {columns.map((column) => (
        <div key={column.id}>
          <h3 className={`mb-8 ${COLUMN_HEADING}`}>{column.heading}</h3>
          <ol className="exp-rail">
            {column.entries.map((entry, index) => (
              <Reveal as="li" key={entry.id} delay={index * 0.04}>
                <p className="text-sm font-medium text-link">{entry.period}</p>
                <h4 className="mt-1 font-display text-xl font-semibold text-[var(--color-text)] [overflow-wrap:anywhere]">{entry.title}</h4>
                <p className="mt-0.5 text-sm text-[var(--color-text-subtle)] [overflow-wrap:anywhere]">{entry.organization}</p>
                {entry.description && (
                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--color-text-muted)] [overflow-wrap:anywhere]">{entry.description}</p>
                )}
                <Highlights points={entry.highlights} />
              </Reveal>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

/* --------------------------------------------------------------------------
   The four arrangements that belong to the third batch of templates. Same
   entries, same highlights; the template tokens paint them.
   -------------------------------------------------------------------------- */

/** Literal class names, so Tailwind and the stylesheet both see them. */
const LEVEL_TILES = ["arc-card-1", "arc-card-2", "arc-card-3", "arc-card-4", "arc-card-5"] as const;
const LANE_PILLS = ["lin-pill-1", "lin-pill-3", "lin-pill-4", "lin-pill-7", "lin-pill-5", "lin-pill-6"] as const;

function cycle<T>(items: readonly T[], index: number): T {
  return items[index % items.length] as T;
}

/** The highlights as small rounded chips instead of bullets. */
function Chips({ points }: { points: string[] }) {
  if (points.length === 0) return null;
  return (
    <ul className="mt-4 flex flex-wrap gap-2">
      {points.map((point, index) => (
        <li
          key={`${index}-${point}`}
          className="rounded-[var(--radius-full)] border border-[var(--color-border-strong)] px-3 py-1 text-xs font-medium text-[var(--color-text-muted)] [overflow-wrap:anywhere]"
        >
          {point}
        </li>
      ))}
    </ul>
  );
}

/** Stacked cards. A gradient tile on the left counts the entries like levels; the period leads the card. */
export function ExperienceLevels({ columns }: { columns: ExperienceColumn[] }) {
  return (
    <div className="mt-12 space-y-14">
      {columns.map((column) => (
        <div key={column.id}>
          <h3 className={`mb-6 ${COLUMN_HEADING}`}>{column.heading}</h3>
          <ol className="exp-levels space-y-4">
            {column.entries.map((entry, index) => (
              <Reveal as="li" key={entry.id} delay={index * 0.05} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 sm:gap-5">
                <span className={`exp-level-tile ${cycle(LEVEL_TILES, index)}`} aria-hidden="true" />
                <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-xs)] sm:p-6">
                  <p className="text-sm font-semibold text-link">{entry.period}</p>
                  <h4 className="mt-1 font-display text-xl font-[weight:var(--display-weight)] text-[var(--color-text)] [overflow-wrap:anywhere]">{entry.title}</h4>
                  <p className="mt-0.5 text-sm text-[var(--color-text-subtle)] [overflow-wrap:anywhere]">{entry.organization}</p>
                  {entry.description && (
                    <p className="mt-3 text-sm leading-relaxed text-[var(--color-text-muted)] [overflow-wrap:anywhere]">{entry.description}</p>
                  )}
                  <Chips points={entry.highlights} />
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

/** Full-width pastel lanes. The period rides in a white chip; the title, detail and highlights share the lane. */
export function ExperienceLanes({ columns }: { columns: ExperienceColumn[] }) {
  return (
    <div className="mt-12 space-y-14">
      {columns.map((column) => (
        <div key={column.id}>
          <h3 className={`mb-6 ${COLUMN_HEADING}`}>{column.heading}</h3>
          <ol className="space-y-3">
            {column.entries.map((entry, index) => (
              <Reveal
                as="li"
                key={entry.id}
                delay={index * 0.05}
                className={`${cycle(LANE_PILLS, index)} lin-ink grid grid-cols-1 items-start gap-4 rounded-[var(--radius-xl)] px-6 py-6 sm:px-9 md:grid-cols-[11rem_minmax(0,1fr)_minmax(0,1.3fr)] md:gap-8`}
              >
                <p className="lin-chip w-fit rounded-[var(--radius-full)] px-4 py-1.5 text-sm font-medium">{entry.period}</p>
                <div>
                  <h4 className="font-display text-xl font-[weight:var(--display-weight)] [overflow-wrap:anywhere]">{entry.title}</h4>
                  <p className="mt-0.5 text-sm text-[var(--color-text-muted)] [overflow-wrap:anywhere]">{entry.organization}</p>
                </div>
                <div>
                  {entry.description && (
                    <p className="text-sm leading-relaxed text-[var(--color-text-muted)] [overflow-wrap:anywhere]">{entry.description}</p>
                  )}
                  <Highlights points={entry.highlights} />
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

/** A dashed route down the page with a ring for every stop. The period stands on one side, the entry on the other. */
export function ExperienceRoute({ columns }: { columns: ExperienceColumn[] }) {
  return (
    <div className="mt-12 space-y-16">
      {columns.map((column) => (
        <div key={column.id}>
          <h3 className={`mb-8 ${COLUMN_HEADING}`}>{column.heading}</h3>
          <ol className="exp-route">
            {column.entries.map((entry, index) => (
              <Reveal as="li" key={entry.id} delay={index * 0.05}>
                <p className="exp-route-period text-sm font-semibold text-link">{entry.period}</p>
                <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-xs)] sm:p-6">
                  <h4 className="font-display text-lg font-[weight:var(--display-weight)] text-[var(--color-text)] [overflow-wrap:anywhere]">{entry.title}</h4>
                  <p className="mt-0.5 text-sm text-[var(--color-text-subtle)] [overflow-wrap:anywhere]">{entry.organization}</p>
                  {entry.description && (
                    <p className="mt-3 text-sm leading-relaxed text-[var(--color-text-muted)] [overflow-wrap:anywhere]">{entry.description}</p>
                  )}
                  <Highlights points={entry.highlights} />
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

/** Open entries between dotted rules. The period is set in the italic serif; each highlight starts with a short dash. */
export function ExperienceJournal({ columns }: { columns: ExperienceColumn[] }) {
  return (
    <div className="mt-12 space-y-16">
      {columns.map((column) => (
        <div key={column.id}>
          <h3 className={`border-b border-dotted border-[var(--color-border-strong)] pb-3 ${COLUMN_HEADING}`}>{column.heading}</h3>
          <ol className="divide-y divide-dotted divide-[var(--color-border-strong)]">
            {column.entries.map((entry, index) => (
              <Reveal as="li" key={entry.id} delay={index * 0.04} className="grid grid-cols-1 gap-3 py-9 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-10">
                <p className="font-accent text-3xl leading-none text-link">{entry.period}</p>
                <div>
                  <h4 className="font-display text-xl font-[weight:var(--display-weight)] text-[var(--color-text)] [overflow-wrap:anywhere]">{entry.title}</h4>
                  <p className="font-accent mt-1 text-xl text-[var(--color-text-subtle)] [overflow-wrap:anywhere]">{entry.organization}</p>
                  {entry.description && (
                    <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--color-text-muted)] [overflow-wrap:anywhere]">{entry.description}</p>
                  )}
                  {entry.highlights.length > 0 && (
                    <ul className="mt-4 space-y-2">
                      {entry.highlights.map((point, pointIndex) => (
                        <li key={`${pointIndex}-${point}`} className="flex items-baseline gap-3 text-sm text-[var(--color-text-muted)]">
                          <span className="h-px w-4 shrink-0 translate-y-[-0.25em] bg-[var(--color-link)]" aria-hidden="true" />
                          <span className="[overflow-wrap:anywhere]">{point}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}
