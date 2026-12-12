import { getPublishedProjects } from "@/lib/queries/projects";
import { getSiteCopy } from "@/lib/queries/copy";
import type { ProjectsLayout } from "@/lib/appearance";
import { cn } from "@/lib/utils";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { GlassCard } from "@/components/ui/GlassCard";
import { Icon } from "@/components/icons/Icon";
import { TiltCard } from "@/components/ui/TiltCard";
import { ProjectCard, type ProjectCardLayout, type ProjectCardLabels } from "@/components/ProjectCard";
import { DepthProjectCard } from "@/components/DepthProjectCard";
import { ProjectsEditorial, ProjectsSpotlight } from "@/components/sections/layouts/ProjectsLayouts";

interface ProjectsProps {
  /** Chosen by the admin in Appearance. */
  layout?: ProjectsLayout;
}

/** Columns a tile occupies on the six-column bento grid (large screens). */
type BentoSpan = 2 | 4 | 6;

/** Two rows repeat forever: a wide tile then a narrow one, then the reverse. */
const BENTO_PATTERN: readonly BentoSpan[] = [4, 2, 2, 4];

/** Full class names, so Tailwind can see them at build time. */
const BENTO_SPAN_CLASS: Record<BentoSpan, string> = {
  2: "lg:col-span-2",
  4: "sm:col-span-2 lg:col-span-4",
  6: "sm:col-span-2 lg:col-span-6",
};

const GRID_CLASS: Record<ProjectsLayout, string> = {
  grid: "grid grid-cols-1 gap-6 sm:grid-cols-2",
  list: "flex flex-col gap-6",
  bento: "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-6",
  depth: "grid grid-cols-1 gap-8 sm:grid-cols-2",
  spotlight: "grid grid-cols-1 gap-6",
  editorial: "grid grid-cols-1 gap-6",
};

/** A tile that would leave a hole in the last row takes the whole row instead. */
function bentoSpans(count: number): BentoSpan[] {
  const spans = Array.from(
    { length: count },
    (_, index) => BENTO_PATTERN[index % BENTO_PATTERN.length],
  );
  const remainder = count % BENTO_PATTERN.length;
  if (count > 0 && (remainder === 1 || remainder === 3)) spans[count - 1] = 6;
  return spans;
}

export async function Projects({ layout = "grid" }: ProjectsProps) {
  const [projects, { projects: copy, a11y }] = await Promise.all([getPublishedProjects(), getSiteCopy()]);
  const labels: ProjectCardLabels = {
    featured: copy.featured,
    live: copy.live,
    source: copy.source,
    technologies: a11y.technologies,
    previewAlt: a11y.projectPreview,
  };
  const spans = bentoSpans(projects.length);
  // These two arrangements are not a grid of cards; with nothing to show, the grid below carries the empty state.
  const alternative = projects.length > 0 && (layout === "spotlight" || layout === "editorial");

  return (
    <section id="projects" className="px-6 py-24 sm:px-8 lg:px-12">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow={copy.eyebrow}
            title={copy.title}
            highlight={copy.highlight}
            description={copy.description}
          />
        </Reveal>

        {alternative && layout === "editorial" && <ProjectsEditorial projects={projects} labels={labels} title={copy.title} />}
        {alternative && layout === "spotlight" && <ProjectsSpotlight projects={projects} labels={labels} title={copy.title} />}

        {!alternative && (
          <div className={cn("mt-12", GRID_CLASS[layout])}>
            {projects.length === 0 && (
              <GlassCard className="col-span-full flex flex-col items-center gap-4 border-dashed py-14 text-center">
                <Icon name="layers" size="feature" className="text-[var(--color-primary)]" />
                <p className="max-w-md text-base text-[var(--color-text-muted)]">{copy.empty}</p>
              </GlassCard>
            )}
            {projects.map((project, index) => {
              const span = spans[index];
              const cardLayout: ProjectCardLayout =
                layout === "list" || (layout === "bento" && span >= 4)
                  ? "row"
                  : "stack";
              return (
                <Reveal
                  key={project.slug}
                  delay={index * 0.05}
                  className={cn(layout === "bento" && BENTO_SPAN_CLASS[span])}
                >
                  {layout === "depth" ? (
                    <DepthProjectCard project={project} labels={labels} />
                  ) : (
                    <TiltCard className="h-full">
                      <ProjectCard project={project} layout={cardLayout} labels={labels} />
                    </TiltCard>
                  )}
                </Reveal>
              );
            })}
          </div>
        )}
      </Container>
    </section>
  );
}
