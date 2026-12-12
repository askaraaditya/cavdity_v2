import { cache } from "react";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { projects, type Project } from "@/db/schema";

/**
 * Published projects in display order. This is the single query the
 * public Projects section depends on — the admin CRUD writes to the same
 * table, so publishing a project in /admin makes it appear here with no
 * further wiring.
 */
export const getPublishedProjects = cache(async (): Promise<Project[]> => {
  const rows = await db
    .select()
    .from(projects)
    .where(and(eq(projects.status, "PUBLISHED")))
    .orderBy(asc(projects.sortOrder));
  return rows.map(withoutDeadLinks);
});

/**
 * A project saved with a bare "#" as its address (the example projects of an
 * older install did this) would draw a link that goes nowhere and that a
 * screen reader still announces. It is read as "no link" so the buttons only
 * appear for addresses that lead somewhere.
 */
function withoutDeadLinks(project: Project): Project {
  const usable = (url: string | null): string | null => (url === null || url.trim() === "#" ? null : url);
  return { ...project, liveUrl: usable(project.liveUrl), repoUrl: usable(project.repoUrl) };
}
