import type { SiteInsights } from "@/lib/queries/insights";

/** The role split around its first joiner: "Software Engineer & Visual Designer" becomes lead + "&" + tail. */
export interface RoleParts {
  lead: string;
  joiner: string | null;
  tail: string;
}

const ROLE_JOINER = /^(.+?)\s+(&|and|\+|\/)\s+(.+)$/i;

/**
 * Template headlines treat the first part of the role as the one to
 * emphasise (a pill, an outline, an italic). A role without a joiner is all
 * lead. Works on whatever the admin typed in the profile.
 */
export function splitRole(role: string): RoleParts {
  const match = ROLE_JOINER.exec(role.trim());
  if (!match) return { lead: role.trim(), joiner: null, tail: "" };
  return { lead: match[1], joiner: match[2], tail: match[3] };
}

/** "Mohamad Aditya Subagja" becomes "MS": first and last word only. */
export function initialsOf(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

/** Skill categories first, then the strongest skills, without repeats. Feeds ribbons, rings and pill piles. */
export function showcaseWords(insights: SiteInsights): string[] {
  const seen = new Set<string>();
  const words: string[] = [];
  for (const word of [
    ...insights.categoryTitles,
    ...insights.topSkills.map((skill) => skill.name),
  ]) {
    const key = word.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    words.push(word);
  }
  return words;
}

/** The captions of the three figures a hero may show, taken from the editable copy. */
export interface FigureLabels {
  projects: string;
  skills: string;
  testimonials: string;
}

/** The real figures a hero may show (zero means "not yet", so it is left out), as label and value pairs. */
export function heroFigures(
  insights: SiteInsights,
  labels: FigureLabels,
): { label: string; value: number }[] {
  return [
    { label: labels.projects, value: insights.projectCount },
    { label: labels.skills, value: insights.skillCount },
    { label: labels.testimonials, value: insights.testimonialCount },
  ].filter((figure) => figure.value > 0);
}
