import { ChevronDown } from "lucide-react";
import type { SectionItem } from "@/db/schema";
import { Reveal } from "@/components/ui/Reveal";
import { GlassCard } from "@/components/ui/GlassCard";
import { cn } from "@/lib/utils";
import { ordinal, Paragraphs } from "@/components/sections/layouts/ItemParts";

interface FaqLayoutProps {
  items: readonly SectionItem[];
}

/**
 * Questions that open one at a time. Built on the native details element with a
 * shared name, so the browser itself keeps one open, handles the keyboard and
 * announces the state: no script is needed and it works before hydration.
 */
export function FaqAccordion({ items }: FaqLayoutProps) {
  return (
    <div className="mt-12 border-b border-[var(--color-border-strong)]">
      {items.map((item, index) => (
        <Reveal key={item.id} delay={index * 0.04} className="border-t border-[var(--color-border-strong)]">
          <details name="faq-accordion" className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-left font-display text-lg font-semibold tracking-tight text-[var(--color-text)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-primary)] sm:text-xl [&::-webkit-details-marker]:hidden">
              <span>{item.title}</span>
              <ChevronDown
                className="h-5 w-5 shrink-0 text-[var(--color-link)] transition-transform duration-[var(--tpl-hover-duration)] group-open:rotate-180 motion-reduce:transition-none"
                aria-hidden="true"
              />
            </summary>
            <div className="max-w-3xl space-y-3 pb-7 text-[15px] leading-relaxed text-[var(--color-text-muted)] sm:text-base">
              <Paragraphs text={item.body} />
            </div>
          </details>
        </Reveal>
      ))}
    </div>
  );
}

/** Every question with its answer open, in one stack. The section heading sits beside it (see Faq.tsx). */
export function FaqStack({ items }: FaqLayoutProps) {
  return (
    <ol className="border-b border-[var(--color-border-strong)]">
      {items.map((item, index) => (
        <Reveal key={item.id} as="li" delay={index * 0.04} className="border-t border-[var(--color-border-strong)]">
          <div className="grid grid-cols-[2.5rem_1fr] gap-x-4 py-7 sm:grid-cols-[3.5rem_1fr]">
            <span aria-hidden="true" className="pt-1 text-sm font-medium text-[var(--color-link)]">
              {ordinal(index)}
            </span>
            <div>
              <h3 className="font-display text-lg font-[weight:var(--display-weight)] tracking-tight text-[var(--color-text)] sm:text-xl">{item.title}</h3>
              <div className="mt-3 max-w-2xl space-y-3 text-[15px] leading-relaxed text-[var(--color-text-muted)]">
                <Paragraphs text={item.body} />
              </div>
            </div>
          </div>
        </Reveal>
      ))}
    </ol>
  );
}

/** Two columns of cards, each a question over its answer. */
export function FaqGrid({ items }: FaqLayoutProps) {
  return (
    <ul className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2">
      {items.map((item, index) => (
        <Reveal key={item.id} as="li" delay={index * 0.05} className="h-full">
          <GlassCard as="div" interactive className={cn("flex h-full flex-col")}>
            <h3 className="font-display text-lg font-semibold tracking-tight text-[var(--color-text)]">{item.title}</h3>
            <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-[var(--color-text-muted)]">
              <Paragraphs text={item.body} />
            </div>
          </GlassCard>
        </Reveal>
      ))}
    </ul>
  );
}
