import { cache } from "react";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { skillCategories, skills, type SkillCategory, type Skill } from "@/db/schema";

export interface SkillCategoryWithSkills extends SkillCategory {
  skills: Skill[];
}

/**
 * Published skill categories, each with its published skills attached,
 * both ordered by sortOrder. This is the single query the public Skills
 * section depends on, mirroring the pattern used for Projects. Wrapped in
 * React's cache() so the Skills section and the skills ticker share one
 * query per request.
 */
export const getPublishedSkillCategories = cache(async (): Promise<SkillCategoryWithSkills[]> => {
  const categories = await db
    .select()
    .from(skillCategories)
    .where(eq(skillCategories.status, "PUBLISHED"))
    .orderBy(asc(skillCategories.sortOrder));

  const allSkills = await db
    .select()
    .from(skills)
    .where(and(eq(skills.status, "PUBLISHED")))
    .orderBy(asc(skills.sortOrder));

  return categories.map((category) => ({
    ...category,
    skills: allSkills.filter((skill) => skill.categoryId === category.id),
  }));
});

/**
 * Names of every skill in the CMS, most advanced first, for quick-add
 * suggestions in the project form's technology tags.
 */
export async function getSkillSuggestions(): Promise<string[]> {
  const rows = await db.select({ name: skills.name, level: skills.level }).from(skills).orderBy(desc(skills.level), asc(skills.name));
  return [...new Set(rows.map((row) => row.name))];
}
