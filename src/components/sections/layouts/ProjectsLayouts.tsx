import { ArrowUpRight } from "lucide-react";
import { FaGithub } from "react-icons/fa";
import type { Project } from "@/db/schema";
import { fill } from "@/lib/copy/format";
import { Reveal } from "@/components/ui/Reveal";
import { TiltCard } from "@/components/ui/TiltCard";
import { ProjectCard, type ProjectCardLabels } from "@/components/ProjectCard";

/**
 * Two arrangements of the project list besides grid, list, bento and depth.
 * Both show the same projects with the same labels and the same links.
 */

interface ProjectsLayoutProps {
  projects: Project[];
  labels: ProjectCardLabels;
  /** The section title, used as the name of the scrolling strip. */
  title: string;
}

function ProjectMedia({ project, labels }: { project: Project; labels: ProjectCardLabels }) {
  if (project.videoUrl) {
    return (
      <video
        src={project.videoUrl}
        poster={project.thumbnailUrl ?? undefined}
        controls
        playsInline
        preload="metadata"
        className="absolute inset-0 h-full w-full object-contain"
      />
    );
  }
  if (!project.thumbnailUrl) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- remote Cloudinary URL
    <img
      src={project.thumbnailUrl}
      alt={fill(labels.previewAlt, { title: project.title })}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}

/** Numbered rows with hairlines: number, the story, then a small picture. No cards. */
export function ProjectsEditorial({ projects, labels }: ProjectsLayoutProps) {
  return (
    <ol className="mt-12 divide-y divide-[var(--color-border)] border-y border-[var(--color-border-strong)]">
      {projects.map((project, index) => {
        const hasMedia = Boolean(project.videoUrl || project.thumbnailUrl);
        return (
          <Reveal as="li" key={project.slug} delay={index * 0.04}>
            <article className="project-row grid grid-cols-1 gap-5 py-8 md:grid-cols-[3.5rem_minmax(0,1fr)_15rem] md:gap-8 md:px-2">
              <p className="font-display text-sm font-semibold tabular-nums text-[var(--color-text-subtle)]" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </p>
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-[0.1em] text-[var(--color-text-subtle)]">
                  {project.role} · {project.year}
                  {project.featured && <span className="ms-3 text-link">{labels.featured}</span>}
                </p>
                <h3 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[var(--color-text)] [overflow-wrap:anywhere]">
                  {project.title}
                </h3>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--color-text-muted)] [overflow-wrap:anywhere]">{project.description}</p>
                <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1" aria-label={labels.technologies}>
                  {project.tags.map((tag) => (
                    <li key={tag} className="text-xs font-medium text-[var(--color-text-muted)]">
                      {tag}
                    </li>
                  ))}
                </ul>
                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
                  {project.liveUrl && (
                    <a href={project.liveUrl} className="inline-flex items-center gap-1.5 text-sm font-medium text-link hover:underline">
                      {labels.live}
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                  {project.repoUrl && (
                    <a href={project.repoUrl} className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)]">
                      <FaGithub className="h-4 w-4" aria-hidden="true" />
                      {labels.source}
                    </a>
                  )}
                </div>
              </div>
              {hasMedia && (
                <div className="relative aspect-video overflow-clip rounded-[var(--radius-lg)] bg-[var(--color-bg-elevated)] md:self-start">
                  <ProjectMedia project={project} labels={labels} />
                </div>
              )}
            </article>
          </Reveal>
        );
      })}
    </ol>
  );
}

/** The first project across the full width, the rest in a strip that scrolls sideways. */
export function ProjectsSpotlight({ projects, labels, title }: ProjectsLayoutProps) {
  const [first, ...rest] = projects;
  if (!first) return null;
  return (
    <div className="mt-12 space-y-8">
      <Reveal>
        <TiltCard className="h-full">
          <ProjectCard project={first} layout="row" labels={labels} />
        </TiltCard>
      </Reveal>
      {rest.length > 0 && (
        // Focusable so a keyboard user can scroll the strip with the arrow keys.
        <ul tabIndex={0} aria-label={title} className="flex snap-x snap-mandatory gap-6 overflow-x-auto pb-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-link)]">
          {rest.map((project) => (
            <li key={project.slug} className="w-[85vw] max-w-sm shrink-0 snap-start">
              <ProjectCard project={project} layout="stack" labels={labels} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
