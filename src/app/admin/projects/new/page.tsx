import { ProjectForm } from "@/components/admin/ProjectForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { getSkillSuggestions } from "@/lib/queries/skills";

export default async function NewProjectPage() {
  const suggestions = await getSkillSuggestions();
  return (
    <div className="max-w-3xl">
      <PageHeader
        title="New project"
        description="This will appear in the Projects section once its status is set to Published."
        breadcrumbs={[{ label: "Projects", href: "/admin/projects" }, { label: "New project" }]}
      />
      <ProjectForm tagSuggestions={suggestions} />
    </div>
  );
}
