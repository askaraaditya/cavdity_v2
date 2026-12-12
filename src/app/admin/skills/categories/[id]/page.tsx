import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { skillCategories } from "@/db/schema";
import { SkillCategoryForm } from "@/components/admin/SkillCategoryForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { AssetChoicesProvider } from "@/components/admin/AssetChoicesProvider";
import { listAssetChoices } from "@/lib/queries/assets";

export default async function EditSkillCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const rows = await db.select().from(skillCategories).where(eq(skillCategories.id, id)).limit(1);
  const category = rows[0];
  const assetChoices = await listAssetChoices();

  if (!category) {
    notFound();
  }

  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Edit category"
        description={category.title}
        breadcrumbs={[{ label: "Skills", href: "/admin/skills" }, { label: category.title }]}
      />
      <AssetChoicesProvider choices={assetChoices}>
        <SkillCategoryForm category={category} />
      </AssetChoicesProvider>
    </div>
  );
}
