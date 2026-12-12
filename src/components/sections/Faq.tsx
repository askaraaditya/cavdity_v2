import type { SectionItem } from "@/db/schema";
import { getSiteCopy } from "@/lib/queries/copy";
import type { FaqLayout } from "@/lib/section-layouts";
import { faqPageSchema, safeJson } from "@/lib/seo/json-ld";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { Container } from "@/components/ui/Container";
import { FaqAccordion, FaqGrid, FaqStack } from "@/components/sections/layouts/FaqLayouts";

interface FaqProps {
  items: readonly SectionItem[];
  layout: FaqLayout;
}

/** The questions. They are also described to search engines as a FAQPage, with exactly the text drawn here. */
export async function Faq({ items, layout }: FaqProps) {
  if (items.length === 0) return null;
  const { faq: copy } = await getSiteCopy();
  const heading = <SectionHeading eyebrow={copy.eyebrow} title={copy.title} highlight={copy.highlight} description={copy.description} />;
  const schema = faqPageSchema(items.map((item) => ({ question: item.title, answer: item.body })));

  return (
    <section id="faq" className="px-6 py-20 sm:px-8 md:py-[calc(var(--tpl-section-gap)/1.35)] lg:px-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(schema) }} />
      <Container>
        {layout === "split" ? (
          <div className="grid grid-cols-1 gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.7fr]">
            <Reveal className="lg:sticky lg:top-28 lg:self-start">{heading}</Reveal>
            <FaqStack items={items} />
          </div>
        ) : (
          <>
            <Reveal>{heading}</Reveal>
            {layout === "accordion" && <FaqAccordion items={items} />}
            {layout === "grid" && <FaqGrid items={items} />}
          </>
        )}
      </Container>
    </section>
  );
}
