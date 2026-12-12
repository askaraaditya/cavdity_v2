import type { SectionItem } from "@/db/schema";
import { getSiteCopy } from "@/lib/queries/copy";
import { fill } from "@/lib/copy/format";
import type { ProcessLayout } from "@/lib/section-layouts";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { Container } from "@/components/ui/Container";
import { loadItemIcons } from "@/components/sections/section-icons";
import { ProcessGantt, ProcessRail, ProcessSteps } from "@/components/sections/layouts/ProcessLayouts";

interface ProcessProps {
  items: readonly SectionItem[];
  layout: ProcessLayout;
}

/** How a project runs. The steps and their order come from the Process page of the admin. */
export async function Process({ items, layout }: ProcessProps) {
  if (items.length === 0) return null;
  const [{ process: copy }, icons] = await Promise.all([getSiteCopy(), loadItemIcons(items)]);
  const shared = {
    items,
    icons,
    stepLabel: (index: number) => fill(copy.stepLabel, { n: String(index + 1) }),
    deliverablesLabel: copy.deliverablesLabel,
  };

  return (
    <section id="process" className="px-6 py-20 sm:px-8 md:py-[calc(var(--tpl-section-gap)/1.35)] lg:px-12">
      <Container>
        <Reveal>
          <SectionHeading eyebrow={copy.eyebrow} title={copy.title} highlight={copy.highlight} description={copy.description} />
        </Reveal>
        {layout === "steps" && <ProcessSteps {...shared} />}
        {layout === "gantt" && <ProcessGantt {...shared} />}
        {layout === "rail" && <ProcessRail {...shared} />}
      </Container>
    </section>
  );
}
