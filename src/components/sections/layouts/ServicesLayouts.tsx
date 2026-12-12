import type { SectionItem } from "@/db/schema";
import { Reveal } from "@/components/ui/Reveal";
import { GlassCard } from "@/components/ui/GlassCard";
import { cn } from "@/lib/utils";
import type { ItemIcons } from "@/components/sections/section-icons";
import { ItemIcon, ordinal, Paragraphs, PointsList } from "@/components/sections/layouts/ItemParts";

interface ServicesLayoutProps {
  items: readonly SectionItem[];
  icons: ItemIcons;
  /** Read aloud before the list of what a service includes. */
  pointsLabel: string;
}

/** Featured services are drawn first; the rest keep the admin's order. */
function featuredFirst(items: readonly SectionItem[]): SectionItem[] {
  return [...items.filter((item) => item.highlighted), ...items.filter((item) => !item.highlighted)];
}

/** Cards in a grid, each with an icon tile. A featured card carries the primary colour on its border. */
export function ServicesCards({ items, icons, pointsLabel }: ServicesLayoutProps) {
  return (
    <ul className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {featuredFirst(items).map((item, index) => (
        <Reveal key={item.id} as="li" delay={index * 0.05} className="h-full">
          <GlassCard
            as="div"
            interactive
            className={cn("flex h-full flex-col", item.highlighted && "border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]")}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--chip-bg)] text-[var(--color-link)]">
              {icons(item.id, "md") ?? <span className="font-display text-sm font-semibold">{ordinal(index)}</span>}
            </span>
            <h3 className="mt-5 font-display text-xl font-semibold tracking-tight text-[var(--color-text)]">{item.title}</h3>
            {item.meta && <p className="mt-1 text-sm font-medium text-[var(--color-link)]">{item.meta}</p>}
            <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-[var(--color-text-muted)]">
              <Paragraphs text={item.body} />
            </div>
            <PointsList points={item.points} label={pointsLabel} className="mt-5" />
          </GlassCard>
        </Reveal>
      ))}
    </ul>
  );
}

/** Wide ruled rows: the number on the left, the name large and light, the description and inclusions on the right. */
export function ServicesRows({ items, icons, pointsLabel }: ServicesLayoutProps) {
  return (
    <ul className="mt-12 border-b border-[var(--color-border-strong)]">
      {featuredFirst(items).map((item, index) => (
        <Reveal key={item.id} as="li" delay={index * 0.04} className="border-t border-[var(--color-border-strong)]">
          <div className="grid grid-cols-1 gap-x-10 gap-y-4 py-8 md:grid-cols-[6rem_1.1fr_1fr] md:py-10">
            <span
              className={cn(
                "inline-flex h-10 w-fit items-center gap-2 rounded-[var(--radius-full)] px-4 text-sm font-medium text-[var(--lin-pill-ink)]",
                `lin-pill-${(index % 7) + 1}`,
              )}
            >
              {ordinal(index)}
            </span>
            <div>
              <h3 className="flex items-center gap-3 font-display text-3xl font-[weight:var(--display-weight)] leading-tight tracking-tight text-[var(--color-text)] sm:text-4xl">
                <ItemIcon icons={icons} id={item.id} size="lg" className="[&>svg]:h-7 [&>svg]:w-7" />
                <span>{item.title}</span>
              </h3>
              {item.meta && <p className="mt-2 text-sm text-[var(--color-text-muted)]">{item.meta}</p>}
            </div>
            <div>
              <div className="space-y-3 text-base leading-relaxed text-[var(--color-text-muted)]">
                <Paragraphs text={item.body} />
              </div>
              <PointsList points={item.points} label={pointsLabel} className="mt-4" />
            </div>
          </div>
        </Reveal>
      ))}
    </ul>
  );
}

/** Rotation of each card in the hand, repeated when there are more than five. */
const FAN_TILT = ["lg:-rotate-6", "lg:-rotate-3", "lg:rotate-0", "lg:rotate-3", "lg:rotate-6"] as const;
/** The cards at the edges sit a little lower than the one in the middle. */
const FAN_DROP = ["lg:translate-y-6", "lg:translate-y-2", "lg:translate-y-0", "lg:translate-y-2", "lg:translate-y-6"] as const;

/** A hand of coloured cards. On a wide screen they overlap and tilt; the featured one is raised in front. */
export function ServicesFan({ items, icons, pointsLabel }: ServicesLayoutProps) {
  return (
    <ul className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:flex lg:flex-wrap lg:justify-center lg:gap-y-10">
      {items.map((item, index) => (
        <li
          key={item.id}
          className={cn(
            "group relative lg:-mx-3 lg:w-64 lg:transition-transform lg:duration-[var(--tpl-hover-duration)] lg:ease-[var(--tpl-motion-ease)] motion-reduce:lg:transition-none",
            FAN_TILT[index % FAN_TILT.length],
            FAN_DROP[index % FAN_DROP.length],
            item.highlighted ? "z-10 lg:-translate-y-4 lg:scale-105" : "lg:hover:z-20 lg:hover:-translate-y-4 lg:hover:rotate-0",
          )}
        >
          <Reveal delay={index * 0.06} className="h-full">
            <div className={cn("flex h-full min-h-72 flex-col rounded-[var(--radius-xl)] p-6 shadow-[var(--shadow-md)]", `arc-card-${(index % 5) + 1}`)}>
              <span className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-md)] bg-black/15">
                {icons(item.id, "md") ?? <span className="font-display text-sm font-extrabold">{ordinal(index)}</span>}
              </span>
              <h3 className="mt-5 font-display text-xl font-extrabold leading-tight tracking-tight">{item.title}</h3>
              {item.meta && <p className="mt-1 text-sm font-semibold opacity-90">{item.meta}</p>}
              <div className="mt-3 space-y-2 text-sm leading-relaxed opacity-95">
                <Paragraphs text={item.body} />
              </div>
              {item.points.length > 0 && (
                <ul aria-label={pointsLabel} className="mt-4 space-y-1.5 border-t border-current/25 pt-4 text-sm font-medium">
                  {item.points.map((point, pointIndex) => (
                    <li key={pointIndex}>{point}</li>
                  ))}
                </ul>
              )}
            </div>
          </Reveal>
        </li>
      ))}
    </ul>
  );
}

/** Open columns separated by thin rules, with the number set in the accent serif. */
export function ServicesColumns({ items, icons, pointsLabel }: ServicesLayoutProps) {
  return (
    <ul className="mt-14 grid grid-cols-1 gap-x-10 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
      {featuredFirst(items).map((item, index) => (
        <Reveal key={item.id} as="li" delay={index * 0.05} className="border-l border-[var(--color-border-strong)] pl-6">
          <p className="font-accent text-4xl italic leading-none text-[var(--color-link)]">{ordinal(index)}</p>
          <h3 className="mt-5 flex items-center gap-2.5 font-display text-xl font-semibold tracking-tight text-[var(--color-text)]">
            <ItemIcon icons={icons} id={item.id} className="text-[var(--color-link-2)]" />
            <span>{item.title}</span>
          </h3>
          {item.meta && <p className="mt-1 text-sm text-[var(--color-text-subtle)]">{item.meta}</p>}
          <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-[var(--color-text-muted)]">
            <Paragraphs text={item.body} />
          </div>
          {item.points.length > 0 && (
            <ul aria-label={pointsLabel} className="mt-4 space-y-1.5 text-sm text-[var(--color-text-muted)]">
              {item.points.map((point, pointIndex) => (
                <li key={pointIndex} className="flex gap-2">
                  <span aria-hidden="true" className="text-[var(--color-link)]">
                    &ndash;
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          )}
        </Reveal>
      ))}
    </ul>
  );
}
