import type { SectionItem } from "@/db/schema";
import { getSiteCopy } from "@/lib/queries/copy";
import type { ServicesLayout } from "@/lib/section-layouts";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { Container } from "@/components/ui/Container";
import { loadItemIcons } from "@/components/sections/section-icons";
import { ServicesCards, ServicesColumns, ServicesFan, ServicesRows } from "@/components/sections/layouts/ServicesLayouts";

interface ServicesProps {
  items: readonly SectionItem[];
  layout: ServicesLayout;
}

/** What is offered. The items and their order come from the Services page of the admin. */
export async function Services({ items, layout }: ServicesProps) {
  if (items.length === 0) return null;
  const [{ services: copy }, icons] = await Promise.all([getSiteCopy(), loadItemIcons(items)]);
  const shared = { items, icons, pointsLabel: copy.pointsLabel };

  return (
    <section id="services" className="px-6 py-20 sm:px-8 md:py-[calc(var(--tpl-section-gap)/1.35)] lg:px-12">
      <Container>
        <Reveal>
          <SectionHeading eyebrow={copy.eyebrow} title={copy.title} highlight={copy.highlight} description={copy.description} />
        </Reveal>
        {layout === "cards" && <ServicesCards {...shared} />}
        {layout === "rows" && <ServicesRows {...shared} />}
        {layout === "fan" && <ServicesFan {...shared} />}
        {layout === "columns" && <ServicesColumns {...shared} />}
      </Container>
    </section>
  );
}
