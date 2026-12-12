import type { SectionItem } from "@/db/schema";
import { Reveal } from "@/components/ui/Reveal";
import { cn } from "@/lib/utils";
import type { ItemIcons } from "@/components/sections/section-icons";
import { ItemIcon, ordinal, Paragraphs, PointsList } from "@/components/sections/layouts/ItemParts";

interface ProcessLayoutProps {
  items: readonly SectionItem[];
  icons: ItemIcons;
  /** The step label with its number filled in, for example "Step 3". */
  stepLabel: (index: number) => string;
  /** Read aloud before the deliverables of a step. */
  deliverablesLabel: string;
}

/** Numbered steps in a row, joined by a line. They wrap into rows on a narrower screen. */
export function ProcessSteps({ items, icons, stepLabel, deliverablesLabel }: ProcessLayoutProps) {
  return (
    <ol className="mt-14 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))]">
      {items.map((item, index) => (
        <Reveal key={item.id} as="li" delay={index * 0.06} className="relative">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] font-display text-base font-semibold text-[var(--color-on-primary)]">
              {ordinal(index)}
            </span>
            <span aria-hidden="true" className="hidden h-px flex-1 bg-[var(--color-border-strong)] lg:block" />
          </div>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-link)]">
            {stepLabel(index)}
            {item.meta && <span className="text-[var(--color-text-subtle)]">{` · ${item.meta}`}</span>}
          </p>
          <h3 className="mt-2 flex items-center gap-2.5 font-display text-xl font-semibold tracking-tight text-[var(--color-text)]">
            <ItemIcon icons={icons} id={item.id} />
            <span>{item.title}</span>
          </h3>
          <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-[var(--color-text-muted)]">
            <Paragraphs text={item.body} />
          </div>
          <PointsList points={item.points} label={deliverablesLabel} className="mt-4" />
        </Reveal>
      ))}
    </ol>
  );
}

/** A vertical rail with a marker per step, the text beside it. */
export function ProcessRail({ items, icons, stepLabel, deliverablesLabel }: ProcessLayoutProps) {
  return (
    <ol className="relative mt-14 space-y-12 border-l-2 border-[var(--color-border-strong)] pl-8 sm:pl-12">
      {items.map((item, index) => (
        <Reveal key={item.id} as="li" delay={index * 0.05} className="relative">
          <span
            aria-hidden="true"
            className="absolute -left-[calc(2rem+1px+0.875rem)] top-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[var(--color-primary)] bg-[var(--color-bg)] text-[0.6875rem] font-bold text-[var(--color-primary)] sm:-left-[calc(3rem+1px+0.875rem)]"
          >
            {index + 1}
          </span>
          <div className="grid gap-x-10 gap-y-3 md:grid-cols-[1fr_1fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-link)]">
                {stepLabel(index)}
                {item.meta && <span className="text-[var(--color-text-subtle)]">{` · ${item.meta}`}</span>}
              </p>
              <h3 className="mt-2 flex items-center gap-2.5 font-display text-2xl font-semibold tracking-tight text-[var(--color-text)]">
                <ItemIcon icons={icons} id={item.id} />
                <span>{item.title}</span>
              </h3>
            </div>
            <div>
              <div className="space-y-3 text-[15px] leading-relaxed text-[var(--color-text-muted)]">
                <Paragraphs text={item.body} />
              </div>
              <PointsList points={item.points} label={deliverablesLabel} className="mt-4" />
            </div>
          </div>
        </Reveal>
      ))}
    </ol>
  );
}

/** Most weeks the grid of the Gantt view draws; longer plans are drawn as if they ended here. */
const GANTT_MAX_WEEKS = 12;

/** The grid classes for a bar, written out in full so the stylesheet generator sees every one of them. */
const COL_START: Record<number, string> = {
  1: "col-start-1", 2: "col-start-2", 3: "col-start-3", 4: "col-start-4", 5: "col-start-5", 6: "col-start-6",
  7: "col-start-7", 8: "col-start-8", 9: "col-start-9", 10: "col-start-10", 11: "col-start-11", 12: "col-start-12",
};
const COL_SPAN: Record<number, string> = {
  1: "col-span-1", 2: "col-span-2", 3: "col-span-3", 4: "col-span-4", 5: "col-span-5", 6: "col-span-6",
  7: "col-span-7", 8: "col-span-8", 9: "col-span-9", 10: "col-span-10", 11: "col-span-11", 12: "col-span-12",
};
const GANTT_COLUMNS: Record<number, string> = {
  1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4", 5: "grid-cols-5", 6: "grid-cols-6",
  7: "grid-cols-7", 8: "grid-cols-8", 9: "grid-cols-9", 10: "grid-cols-10", 11: "grid-cols-11", 12: "grid-cols-12",
};
const BAR_FILLS = ["lin-bar-1", "lin-bar-2", "lin-bar-3", "lin-bar-4"] as const;

interface WeekSpan {
  start: number;
  span: number;
}

/**
 * Where a step sits on the week grid. A timing the admin wrote as "Week 2",
 * "Weeks 2-4", "Week 2 to 4" or "3 weeks" is read as such; anything else (or
 * nothing) is placed as one week right after the previous step, so the chart
 * always draws something sensible from whatever was typed.
 */
export function weekSpans(timings: ReadonlyArray<string | null>): WeekSpan[] {
  const spans: WeekSpan[] = [];
  let cursor = 1;
  for (const timing of timings) {
    const text = (timing ?? "").toLowerCase();
    const range = text.match(/(?:weeks?|wk|minggu)\s*(\d{1,2})\s*(?:-|–|to|sampai)\s*(\d{1,2})/);
    const single = text.match(/(?:weeks?|wk|minggu)\s*(\d{1,2})/);
    const length = text.match(/(\d{1,2})\s*(?:weeks?|wk|minggu)/);
    let start = cursor;
    let span = 1;
    if (range) {
      start = Number(range[1]);
      span = Math.max(1, Number(range[2]) - start + 1);
    } else if (single) {
      start = Number(single[1]);
    } else if (length) {
      span = Number(length[1]);
    }
    start = Math.min(Math.max(1, start), GANTT_MAX_WEEKS);
    span = Math.min(span, GANTT_MAX_WEEKS - start + 1);
    spans.push({ start, span });
    cursor = Math.min(start + span, GANTT_MAX_WEEKS);
  }
  return spans;
}

/** Bars on a week grid, one lane per step. On a narrow screen the lanes become a plain list with the timing beside the name. */
export function ProcessGantt({ items, icons, stepLabel, deliverablesLabel }: ProcessLayoutProps) {
  const spans = weekSpans(items.map((item) => item.meta));
  const weeks = Math.max(4, ...spans.map((entry) => entry.start + entry.span - 1));
  const columns = GANTT_COLUMNS[Math.min(weeks, GANTT_MAX_WEEKS)];
  const weekNumbers = Array.from({ length: Math.min(weeks, GANTT_MAX_WEEKS) }, (_, index) => index + 1);

  return (
    <div className="mt-12">
      <div aria-hidden="true" className="hidden grid-cols-[minmax(12rem,0.8fr)_2fr] gap-x-8 border-b border-[var(--color-border-strong)] pb-3 md:grid">
        <span />
        <div className={cn("grid text-xs font-medium text-[var(--color-text-subtle)]", columns)}>
          {weekNumbers.map((week) => (
            <span key={week} className="border-l border-[var(--color-border)] pl-2">
              {week}
            </span>
          ))}
        </div>
      </div>
      <ol>
        {items.map((item, index) => {
          const placement = spans[index] ?? { start: 1, span: 1 };
          return (
            <Reveal key={item.id} as="li" delay={index * 0.05} className="border-b border-[var(--color-border)]">
              <div className="grid grid-cols-1 gap-x-8 gap-y-3 py-6 md:grid-cols-[minmax(12rem,0.8fr)_2fr] md:items-center">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-link)]">
                    {stepLabel(index)}
                    {item.meta && <span className="text-[var(--color-text-subtle)]">{` · ${item.meta}`}</span>}
                  </p>
                  <h3 className="mt-1 flex items-center gap-2.5 font-display text-xl font-[weight:var(--display-weight)] tracking-tight text-[var(--color-text)]">
                    <ItemIcon icons={icons} id={item.id} />
                    <span>{item.title}</span>
                  </h3>
                </div>
                <div className={cn("hidden md:grid", columns)} aria-hidden="true">
                  <div
                    className={cn(
                      "flex h-11 items-center rounded-[var(--radius-full)] px-4 text-sm font-medium text-[var(--lin-pill-ink)]",
                      COL_START[placement.start],
                      COL_SPAN[placement.span],
                      BAR_FILLS[index % BAR_FILLS.length],
                    )}
                  >
                    <span className="truncate">{item.title}</span>
                  </div>
                </div>
              </div>
              {(item.body || item.points.length > 0) && (
                <div className="grid gap-x-8 gap-y-2 pb-6 md:grid-cols-[minmax(12rem,0.8fr)_2fr]">
                  <span aria-hidden="true" className="hidden md:block" />
                  <div>
                    <div className="space-y-2 text-[15px] leading-relaxed text-[var(--color-text-muted)]">
                      <Paragraphs text={item.body} />
                    </div>
                    <PointsList points={item.points} label={deliverablesLabel} className="mt-3" />
                  </div>
                </div>
              )}
            </Reveal>
          );
        })}
      </ol>
    </div>
  );
}
