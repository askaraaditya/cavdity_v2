"use client";

import * as React from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { FaGithub } from "react-icons/fa";
import type { Project } from "@/db/schema";
import { useMotionSettings } from "@/components/MotionProvider";
import { fill } from "@/lib/copy/format";
import type { ProjectCardLabels } from "@/components/ProjectCard";

/** Largest tilt in degrees. Bigger than TiltCard's because here the layers inside make the depth visible. */
const MAX_TILT_DEGREES = 9;
const TILT_SPRING = { stiffness: 180, damping: 20, mass: 0.7 } as const;
const PERSPECTIVE_PX = 1000;

interface DepthProjectCardProps {
  project: Project;
  labels: ProjectCardLabels;
}

/**
 * A project card whose picture, title and tags sit at different distances
 * from the card, so tilting it with a mouse separates them in 3D. The
 * surface (glass, solid, outline...) comes from the active tokens and lives
 * on its own sibling layer: a backdrop-filter on a 3D parent would flatten
 * everything inside it. Touch and pen input, keyboard users and anyone with
 * motion switched off or reduced get the same card, flat and fully usable.
 */
export function DepthProjectCard({ project, labels }: DepthProjectCardProps) {
  const { level } = useMotionSettings();
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [MAX_TILT_DEGREES, -MAX_TILT_DEGREES]), TILT_SPRING);
  const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-MAX_TILT_DEGREES, MAX_TILT_DEGREES]), TILT_SPRING);
  const tilts = level !== "off";
  const hasMedia = Boolean(project.videoUrl || project.thumbnailUrl);

  function handlePointerMove(event: React.PointerEvent<HTMLElement>) {
    if (!tilts || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((event.clientY - rect.top) / rect.height - 0.5);
  }

  function reset() {
    pointerX.set(0);
    pointerY.set(0);
  }

  return (
    <motion.article
      style={{ rotateX, rotateY, transformPerspective: PERSPECTIVE_PX }}
      onPointerMove={handlePointerMove}
      onPointerLeave={reset}
      onPointerCancel={reset}
      className="relative h-full [transform-style:preserve-3d]"
    >
      <div aria-hidden="true" className="glass absolute inset-0 rounded-[var(--radius-xl)]" />

      <div className="relative flex h-full flex-col gap-5 p-5 [transform-style:preserve-3d] sm:p-6">
        {hasMedia && (
          <div className="relative aspect-video overflow-clip rounded-[var(--radius-lg)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-md)] [transform:translateZ(46px)]">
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
                loading="lazy"
                decoding="async"
                data-parallax="frame"
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
          </div>
        )}

        <div className="[transform:translateZ(34px)]">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-[var(--color-text-subtle)]">
            {project.role} · {project.year}
          </p>
          <h3 className="mt-1.5 font-display text-xl font-semibold text-[var(--color-text)] [overflow-wrap:anywhere]">
            {project.title}
          </h3>
        </div>

        <p className="flex-1 text-sm leading-relaxed text-[var(--color-text-muted)] [overflow-wrap:anywhere]">
          {project.description}
        </p>

        <ul className="flex flex-wrap gap-2 [transform:translateZ(22px)]" aria-label={labels.technologies}>
          {project.tags.map((tag) => (
            <li key={tag} className="ui-chip px-3 py-1 text-xs font-medium text-[var(--color-text-muted)]">
              {tag}
            </li>
          ))}
        </ul>

        {(project.liveUrl || project.repoUrl) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--color-border)] pt-4">
            {project.liveUrl && (
              <a href={project.liveUrl} className="inline-flex items-center gap-1.5 text-sm font-medium text-link hover:underline">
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
        )}
      </div>
    </motion.article>
  );
}
