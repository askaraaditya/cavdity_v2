import { SkillCategoryForm } from "@/components/admin/SkillCategoryForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { AssetChoicesProvider } from "@/components/admin/AssetChoicesProvider";
import { listAssetChoices } from "@/lib/queries/assets";

export default async function NewSkillCategoryPage() {
  const assetChoices = await listAssetChoices();
  return (
    <div className="max-w-2xl">
      <PageHeader
        title="New skill category"
        description="Publish it, then add skills to it from the Skills page."
        breadcrumbs={[{ label: "Skills", href: "/admin/skills" }, { label: "New category" }]}
      />
      <AssetChoicesProvider choices={assetChoices}>
        <SkillCategoryForm />
      </AssetChoicesProvider>
    </div>
  );
}
