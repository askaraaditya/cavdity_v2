export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { projects } from "@/db/schema";
import { ProjectForm } from "@/components/admin/ProjectForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { getSkillSuggestions } from "@/lib/queries/skills";

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const rows = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  const project = rows[0];
  const suggestions = await getSkillSuggestions();

  if (!project) {
    notFound();
  }

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Edit project"
        description={project.title}
        breadcrumbs={[{ label: "Projects", href: "/admin/projects" }, { label: project.title }]}
      />
      <ProjectForm project={project} tagSuggestions={suggestions} />
    </div>
  );
}
