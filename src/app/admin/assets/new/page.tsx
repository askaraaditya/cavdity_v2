export const dynamic = "force-dynamic";

import { AssetCreateForm } from "@/components/admin/AssetCreateForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { allowedAssetHosts } from "@/lib/assets/hosts";

export default function NewAssetPage() {
  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Add an asset"
        description="Upload, paste or import an SVG or PNG. It is checked first, and only the cleaned result is stored."
        breadcrumbs={[{ label: "Assets", href: "/admin/assets" }, { label: "Add" }]}
      />
      <AssetCreateForm allowedHosts={allowedAssetHosts()} />
    </div>
  );
}
