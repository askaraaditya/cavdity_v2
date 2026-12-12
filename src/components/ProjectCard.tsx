import { ArrowUpRight } from "lucide-react";
import { FaGithub } from "react-icons/fa";
import type { Project } from "@/db/schema";
import { GlassCard } from "@/components/ui/GlassCard";
import { fill } from "@/lib/copy/format";
import { cn } from "@/lib/utils";

/**
 * "stack": media on top, text below (grid tiles, small bento tiles).
 * "row": media beside the text from the md breakpoint up (list rows and the
 * large bento tiles). On phones both fall back to the stacked arrangement.
 */
export type ProjectCardLayout = "stack" | "row";

/** The words a project card shows besides the project's own fields. They come from the editable copy. */
export interface ProjectCardLabels {
  featured: string;
  live: string;
  source: string;
  /** Screen-reader name of the technology list. */
  technologies: string;
  /** Picture description with a {title} placeholder. */
  previewAlt: string;
}

interface ProjectCardProps {
  project: Project;
  layout?: ProjectCardLayout;
  labels: ProjectCardLabels;
}

export function ProjectCard({ project, layout = "stack", labels }: ProjectCardProps) {
  const hasMedia = Boolean(project.videoUrl || project.thumbnailUrl);
  const isRow = layout === "row";

  return (
    <GlassCard
      as="article"
      interactive
      // overflow-clip, not hidden: a hidden overflow makes a scroll container, which would freeze the image's parallax timeline.
      className={cn("flex h-full flex-col overflow-clip p-0 sm:p-0", isRow && "md:flex-row")}
    >
      {hasMedia && (
        <div
          className={cn(
            "relative aspect-video shrink-0 overflow-clip bg-[var(--color-bg-elevated)]",
            isRow && "md:aspect-auto md:min-h-72 md:w-[42%]",
          )}
        >
          {project.videoUrl ? (
            <video
              src={project.videoUrl}
              poster={project.thumbnailUrl ?? undefined}
              controls
              playsInline
              preload="metadata"
              className="absolute inset-0 h-full w-full object-contain"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- remote Cloudinary URL
            <img
              src={project.thumbnailUrl!}
              alt={fill(labels.previewAlt, { title: project.title })}
              data-parallax="frame"
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-[0.1em] text-[var(--color-text-subtle)]">
              {project.role} · {project.year}
            </p>
            <h3 className="mt-1.5 font-display text-xl font-semibold text-[var(--color-text)] [overflow-wrap:anywhere]">
              {project.title}
            </h3>
          </div>
          {project.featured && (
            <span className="ui-chip shrink-0 bg-primary/10 px-3 py-1 text-xs font-semibold text-link">{labels.featured}</span>
          )}
        </div>

        <p className="mt-4 flex-1 text-sm leading-relaxed text-[var(--color-text-muted)] [overflow-wrap:anywhere]">
          {project.description}
        </p>

        <ul className="mt-5 flex flex-wrap gap-2" aria-label={labels.technologies}>
          {project.tags.map((tag) => (
            <li key={tag} className="ui-chip px-3 py-1 text-xs font-medium text-[var(--color-text-muted)]">
              {tag}
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--color-border)] pt-4">
          {project.liveUrl && (
            <a
              href={project.liveUrl}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-link hover:underline"
            >
              {labels.live}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
          {project.repoUrl && (
            <a
              href={project.repoUrl}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
            >
              <FaGithub className="h-4 w-4" aria-hidden="true" />
              {labels.source}
            </a>
          )}
        </div>
      </div>
    </GlassCard>
  );
}
