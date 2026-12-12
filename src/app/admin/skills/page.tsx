import Link from "next/link";
import { Plus, Sparkles } from "lucide-react";
import { asc } from "drizzle-orm";
import { db } from "@/db/client";
import { skillCategories, skills } from "@/db/schema";
import { auth } from "@/auth";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { SkillRow } from "@/components/admin/SkillRow";
import { AddSkillForm } from "@/components/admin/AddSkillForm";
import { InlineDeleteButton } from "@/components/admin/InlineDeleteButton";
import { deleteSkillCategory } from "@/lib/actions/skills";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/admin/PageHeader";
import { EmptyState } from "@/components/admin/EmptyState";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { AssetChoicesProvider } from "@/components/admin/AssetChoicesProvider";
import { listAssetChoices } from "@/lib/queries/assets";

export default async function AdminSkillsPage() {
  const session = await auth();
  const canDelete = session?.user?.role === "SUPER_ADMIN";
  const categories = await db.select().from(skillCategories).orderBy(asc(skillCategories.sortOrder));
  const allSkills = await db.select().from(skills).orderBy(asc(skills.sortOrder));
  const assetChoices = await listAssetChoices();

  const newCategoryButton = (
    <Button href="/admin/skills/categories/new" size="sm" className="w-fit">
      <Plus className="h-4 w-4" aria-hidden="true" />
      New category
    </Button>
  );

  return (
    <Container size="form">
      <AssetChoicesProvider choices={assetChoices}>
        <PageHeader
          title="Skills"
          description={`${categories.length} categor${categories.length === 1 ? "y" : "ies"}, ${allSkills.length} skill${
            allSkills.length === 1 ? "" : "s"
          } total.`}
          breadcrumbs={[{ label: "Skills" }]}
          actions={newCategoryButton}
        />

        <div className="space-y-5">
          {categories.length === 0 && (
            <EmptyState
              icon={Sparkles}
              title="No skill categories yet"
              description="Group your skills into categories, then add each skill with its level."
              action={newCategoryButton}
            />
          )}

          {categories.map((category) => {
            const categorySkills = allSkills.filter((skill) => skill.categoryId === category.id);
            return (
              <GlassCard key={category.id}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg font-semibold text-[var(--color-text)] break-words">{category.title}</h2>
                      <StatusBadge status={category.status} />
                    </div>
                    <p className="mt-0.5 text-sm text-[var(--color-text-muted)]">{category.description}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-4">
                    <Link
                      href={`/admin/skills/categories/${category.id}`}
                      className="text-sm font-medium text-link hover:underline"
                    >
                      Edit
                    </Link>
                    {canDelete && (
                      <InlineDeleteButton
                        action={deleteSkillCategory}
                        id={category.id}
                        label={category.title}
                        confirmMessage={`Delete "${category.title}" and all its skills?`}
                      />
                    )}
                  </div>
                </div>

                <div className="mt-4 space-y-1 border-t border-[var(--color-border)] pt-3">
                  {categorySkills.length === 0 ? (
                    <p className="py-2 text-sm text-[var(--color-text-subtle)]">No skills in this category yet.</p>
                  ) : (
                    categorySkills.map((skill) => <SkillRow key={skill.id} skill={skill} canDelete={canDelete} />)
                  )}
                </div>

                <AddSkillForm categoryId={category.id} />
              </GlassCard>
            );
          })}
        </div>
      </AssetChoicesProvider>
    </Container>
  );
}
