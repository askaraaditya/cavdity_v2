import { cache } from "react";
import { getPublishedProjects } from "@/lib/queries/projects";
import { getPublishedSkillCategories } from "@/lib/queries/skills";
import { getPublishedTestimonials } from "@/lib/queries/testimonials";

/** A project reduced to what a template hero or the gallery needs. */
export interface ShowcaseProject {
  title: string;
  role: string;
  year: string;
  tags: string[];
  thumbnailUrl: string | null;
}

export interface SiteInsights {
  projectCount: number;
  skillCount: number;
  categoryCount: number;
  /** Published skill category titles, in display order. */
  categoryTitles: string[];
  testimonialCount: number;
  /** The project a template hero puts on display: featured first, then any with a picture, then the first. */
  showcase: ShowcaseProject | null;
  /** The first published projects in the admin's order (at most LATEST_LIMIT), for templates that fan or line up project cards in the hero. */
  latest: ShowcaseProject[];
  /** Most advanced published skills first. */
  topSkills: { name: string; level: number }[];
  /** Published projects that have a picture, for the draggable gallery. */
  gallery: { title: string; src: string }[];
}

const EMPTY: SiteInsights = {
  projectCount: 0,
  skillCount: 0,
  categoryCount: 0,
  categoryTitles: [],
  testimonialCount: 0,
  showcase: null,
  latest: [],
  topSkills: [],
  gallery: [],
};

const TOP_SKILL_LIMIT = 6;
const LATEST_LIMIT = 5;

/**
 * Real numbers and real content for the hero, stats strip and gallery of
 * every template. Nothing here is invented: when the CMS is empty the
 * template simply shows fewer pieces. The three queries it reuses are cached
 * per request, so the sections further down the page do not pay for them
 * again. A read failure degrades to "nothing to show" instead of breaking
 * the page for a decorative block.
 */
export const getSiteInsights = cache(async (): Promise<SiteInsights> => {
  try {
    const [projects, categories, testimonials] = await Promise.all([
      getPublishedProjects(),
      getPublishedSkillCategories(),
      getPublishedTestimonials(),
    ]);
    const skills = categories.flatMap((category) => category.skills);
    const picked = projects.find((p) => p.featured && p.thumbnailUrl) ?? projects.find((p) => p.thumbnailUrl) ?? projects[0];

    return {
      projectCount: projects.length,
      skillCount: skills.length,
      categoryCount: categories.length,
      categoryTitles: categories.map((category) => category.title),
      testimonialCount: testimonials.length,
      showcase: picked
        ? { title: picked.title, role: picked.role, year: picked.year, tags: picked.tags, thumbnailUrl: picked.thumbnailUrl }
        : null,
      latest: projects.slice(0, LATEST_LIMIT).map((p) => ({ title: p.title, role: p.role, year: p.year, tags: p.tags, thumbnailUrl: p.thumbnailUrl })),
      topSkills: [...skills]
        .sort((a, b) => b.level - a.level)
        .slice(0, TOP_SKILL_LIMIT)
        .map((skill) => ({ name: skill.name, level: skill.level })),
      gallery: projects.flatMap((p) => (p.thumbnailUrl ? [{ title: p.title, src: p.thumbnailUrl }] : [])),
    };
  } catch (error) {
    console.error("[getSiteInsights] could not read site content, showing none:", error);
    return EMPTY;
  }
});
