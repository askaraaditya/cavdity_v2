export const dynamic = "force-dynamic";

import Link from "next/link";
import { FolderKanban, Plus } from "lucide-react";
import { desc } from "drizzle-orm";
import { db } from "@/db/client";
import { projects } from "@/db/schema";
import { auth } from "@/auth";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { InlineDeleteButton } from "@/components/admin/InlineDeleteButton";
import { FilterableList, type FilterableItem } from "@/components/admin/FilterableList";
import { PageHeader } from "@/components/admin/PageHeader";
import { EmptyState } from "@/components/admin/EmptyState";
import { Badge, StatusBadge } from "@/components/admin/StatusBadge";
import { deleteProject } from "@/lib/actions/projects";

export default async function AdminProjectsPage() {
  const session = await auth();
  const canDelete = session?.user?.role === "SUPER_ADMIN";
  const allProjects = await db.select().from(projects).orderBy(desc(projects.updatedAt));

  const newProjectButton = (
    <Button href="/admin/projects/new" size="sm" className="w-fit">
      <Plus className="h-4 w-4" aria-hidden="true" />
      New project
    </Button>
  );

  const items: FilterableItem[] = allProjects.map((project) => ({
    id: project.id,
    searchText: [project.title, project.slug, project.role, project.year, ...project.tags].join(" "),
    sortKey: project.title,
    status: project.status,
    node: (
      <GlassCard className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        {project.thumbnailUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- remote Cloudinary URL
          <img
            src={project.thumbnailUrl}
            alt=""
            className="aspect-video w-full shrink-0 rounded-[var(--radius-md)] object-cover sm:w-32"
          />
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-medium text-[var(--color-text)] break-words">{project.title}</p>
              <StatusBadge status={project.status} />
              {project.featured && <Badge tone="brand">Featured</Badge>}
            </div>
            <p className="mt-0.5 truncate text-sm text-[var(--color-text-subtle)]">
              /{project.slug} · {project.year}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-4">
            <Link href={`/admin/projects/${project.id}`} className="text-sm font-medium text-link hover:underline">
              Edit
            </Link>
            {canDelete && <InlineDeleteButton action={deleteProject} id={project.id} label={project.title} />}
          </div>
        </div>
      </GlassCard>
    ),
  }));

  return (
    <Container size="form">
      <PageHeader
        title="Projects"
        description={`${allProjects.length} project${allProjects.length === 1 ? "" : "s"} total.`}
        breadcrumbs={[{ label: "Projects" }]}
        actions={newProjectButton}
      />

      {allProjects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          description="Create your first project. It appears on the homepage once it is published."
          action={newProjectButton}
        />
      ) : (
        <FilterableList
          items={items}
          noun="project"
          searchLabel="Search projects"
          searchPlaceholder="Search by title, slug, role, year or tag"
        />
      )}
    </Container>
  );
}
