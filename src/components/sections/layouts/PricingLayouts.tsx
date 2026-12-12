import { ArrowUpRight } from "lucide-react";
import type { SectionItem } from "@/db/schema";
import { Reveal } from "@/components/ui/Reveal";
import { GlassCard } from "@/components/ui/GlassCard";
import { linkAttributes } from "@/lib/links";
import { cn } from "@/lib/utils";
import { ItemLink, Paragraphs, PointsList } from "@/components/sections/layouts/ItemParts";

interface PricingLayoutProps {
  items: readonly SectionItem[];
  /** The word on the plan marked as recommended. */
  recommendedLabel: string;
  /** Read aloud before the list of what a plan includes. */
  pointsLabel: string;
}

/** The mark on the recommended plan. */
function RecommendedMark({ label, className }: { label: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-[var(--radius-full)] bg-[var(--color-primary)] px-3 py-1 text-xs font-semibold text-[var(--color-on-primary)]",
        className,
      )}
    >
      {label}
    </span>
  );
}

/** Plan cards side by side. The recommended plan is raised, outlined in the primary colour and marked. */
export function PricingCards({ items, recommendedLabel, pointsLabel }: PricingLayoutProps) {
  return (
    <ul className="mt-12 grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
      {items.map((item, index) => (
        <Reveal key={item.id} as="li" delay={index * 0.05} className="h-full">
          <GlassCard
            as="div"
            className={cn(
              "flex h-full flex-col",
              item.highlighted && "border-[var(--color-primary)] ring-1 ring-[var(--color-primary)] lg:-translate-y-3",
            )}
          >
            {item.highlighted && <RecommendedMark label={recommendedLabel} className="mb-4" />}
            <h3 className="font-display text-lg font-semibold text-[var(--color-text)]">{item.title}</h3>
            {item.meta && (
              <p className="mt-3 font-display text-4xl font-[weight:var(--display-weight)] tracking-tight text-[var(--color-text)]">{item.meta}</p>
            )}
            <div className="mt-3 space-y-2 text-[15px] leading-relaxed text-[var(--color-text-muted)]">
              <Paragraphs text={item.body} />
            </div>
            <PointsList points={item.points} label={pointsLabel} className="mt-6 flex-1" />
            <ItemLink item={item} variant={item.highlighted ? "primary" : "secondary"} className="mt-8 w-full" />
          </GlassCard>
        </Reveal>
      ))}
    </ul>
  );
}

/** Ticket-style passes: the name and price above a tear line, what is included and the link below it. */
export function PricingPasses({ items, recommendedLabel, pointsLabel }: PricingLayoutProps) {
  return (
    <ul className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
      {items.map((item, index) => (
        <Reveal key={item.id} as="li" delay={index * 0.06} className="h-full">
          <div
            className={cn(
              "pass flex h-full flex-col text-[var(--color-text)] transition-transform duration-[var(--tpl-hover-duration)] ease-[var(--tpl-motion-ease)] hover:-translate-y-2 motion-reduce:transition-none",
              item.highlighted ? "pass-featured" : "pass-plain",
            )}
          >
            <div className="pass-top p-6 pb-7">
              {item.highlighted && (
                <span className="mb-3 inline-flex w-fit items-center rounded-[var(--radius-full)] bg-[var(--pass-mark-bg)] px-3 py-1 text-xs font-bold text-[var(--pass-mark-ink)]">
                  {recommendedLabel}
                </span>
              )}
              <h3 className="font-display text-lg font-semibold">{item.title}</h3>
              {item.meta && <p className="mt-2 font-display text-4xl font-[weight:var(--display-weight)] tracking-tight">{item.meta}</p>}
              <div className="mt-3 space-y-2 text-sm leading-relaxed opacity-90">
                <Paragraphs text={item.body} />
              </div>
            </div>
            <div className="pass-bottom flex flex-1 flex-col p-6 pt-7">
              <PointsList points={item.points} label={pointsLabel} inherit className="flex-1" />
              <ItemLink item={item} variant={item.highlighted ? "inverse" : "secondary"} className="mt-6 w-full" />
            </div>
          </div>
        </Reveal>
      ))}
    </ul>
  );
}

/** One ruled list of plans: name and description on the left, inclusions in the middle, price and link on the right. */
export function PricingList({ items, recommendedLabel, pointsLabel }: PricingLayoutProps) {
  return (
    <ul className="mt-12 border-b border-[var(--color-border-strong)]">
      {items.map((item, index) => {
        const link = item.ctaLabel && item.ctaUrl ? linkAttributes(item.ctaUrl) : null;
        return (
          <Reveal key={item.id} as="li" delay={index * 0.04} className="border-t border-[var(--color-border-strong)]">
            <div className="grid grid-cols-1 gap-x-10 gap-y-5 py-8 md:grid-cols-[1.2fr_1fr_auto] md:items-start md:py-10">
              <div>
                <h3 className="flex flex-wrap items-center gap-3 font-display text-2xl font-[weight:var(--display-weight)] tracking-tight text-[var(--color-text)] sm:text-3xl">
                  {item.title}
                  {item.highlighted && <RecommendedMark label={recommendedLabel} />}
                </h3>
                <div className="mt-3 max-w-md space-y-2 text-[15px] leading-relaxed text-[var(--color-text-muted)]">
                  <Paragraphs text={item.body} />
                </div>
              </div>
              <PointsList points={item.points} label={pointsLabel} />
              <div className="flex flex-col gap-3 md:items-end md:text-right">
                {item.meta && <p className="font-display text-3xl font-[weight:var(--display-weight)] tracking-tight text-[var(--color-text)]">{item.meta}</p>}
                {link && item.ctaLabel && (
                  <a
                    href={link.href}
                    target={link.target}
                    rel={link.rel}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-link)] underline-offset-4 hover:underline"
                  >
                    {item.ctaLabel}
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </Reveal>
        );
      })}
    </ul>
  );
}
