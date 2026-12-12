import type { SectionItem } from "@/db/schema";
import { getSiteCopy } from "@/lib/queries/copy";
import type { PricingLayout } from "@/lib/section-layouts";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { Container } from "@/components/ui/Container";
import { PricingCards, PricingList, PricingPasses } from "@/components/sections/layouts/PricingLayouts";

interface PricingProps {
  items: readonly SectionItem[];
  layout: PricingLayout;
}

/** The plans. The items, their prices and their order come from the Pricing page of the admin. */
export async function Pricing({ items, layout }: PricingProps) {
  if (items.length === 0) return null;
  const { pricing: copy } = await getSiteCopy();
  const shared = { items, recommendedLabel: copy.recommended, pointsLabel: copy.pointsLabel };

  return (
    <section id="pricing" className="px-6 py-20 sm:px-8 md:py-[calc(var(--tpl-section-gap)/1.35)] lg:px-12">
      <Container>
        <Reveal>
          <SectionHeading eyebrow={copy.eyebrow} title={copy.title} highlight={copy.highlight} description={copy.description} />
        </Reveal>
        {layout === "cards" && <PricingCards {...shared} />}
        {layout === "passes" && <PricingPasses {...shared} />}
        {layout === "list" && <PricingList {...shared} />}
        {copy.note && <p className="mt-8 max-w-2xl text-sm leading-relaxed text-[var(--color-text-subtle)]">{copy.note}</p>}
      </Container>
    </section>
  );
}
