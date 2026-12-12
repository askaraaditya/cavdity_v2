export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { GlassCard } from "@/components/ui/GlassCard";
import { AssetGraphic } from "@/components/icons/AssetGraphic";
import { AssetDeleteButton } from "@/components/admin/AssetDeleteButton";
import { AssetDetailsForm } from "@/components/admin/AssetDetailsForm";
import { AssetReplaceForm } from "@/components/admin/AssetReplaceForm";
import { AssetSurfaces } from "@/components/admin/AssetSurfaces";
import { AssetVersions, type AssetVersionRow } from "@/components/admin/AssetVersions";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { allowedAssetHosts } from "@/lib/assets/hosts";
import { isAssetCategory } from "@/lib/assets/meta";
import { getAsset, getAssetUsage, getAssetVersions } from "@/lib/queries/assets";
import { SECTION_KIND_LABEL, SECTION_KIND_PATH } from "@/lib/section-admin";

const DATE = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

function formatSize(bytes: number): string {
  return bytes < 1024 ? `${bytes} bytes` : `${(bytes / 1024).toFixed(1)} KB`;
}

export default async function EditAssetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const asset = await getAsset(id);
  if (!asset) notFound();

  const [session, versions, usage] = await Promise.all([auth(), getAssetVersions(asset.id), getAssetUsage(asset.slug)]);
  const canDelete = session?.user?.role === "SUPER_ADMIN";
  const usedBy = usage.skills.length + usage.categories.length + usage.sections.length;

  const versionRows: AssetVersionRow[] = versions.map((entry) => ({
    id: entry.id,
    version: entry.version,
    note: entry.note,
    savedAt: DATE.format(entry.createdAt),
    size: formatSize(entry.byteLength),
    dimensions: `${entry.width} × ${entry.height} px`,
  }));

  return (
    <div className="max-w-3xl space-y-5">
      <PageHeader
        title={asset.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={asset.status} />
            <span>
              {asset.kind}, {asset.width} × {asset.height} px, {formatSize(asset.byteLength)}. Address: <code className="text-xs">asset:{asset.slug}</code>
            </span>
          </span>
        }
        breadcrumbs={[{ label: "Assets", href: "/admin/assets" }, { label: asset.name }]}
      />

      <GlassCard className="space-y-4">
        <h2 className="font-display text-lg font-semibold">Preview</h2>
        <AssetSurfaces draw={(size) => <AssetGraphic asset={asset} size={size} />} />
        {asset.status === "DRAFT" && (
          <p className="text-xs text-[var(--color-text-muted)]">This is a draft. Visitors do not see it until the status is Published.</p>
        )}
      </GlassCard>

      <GlassCard className="space-y-4">
        <h2 className="font-display text-lg font-semibold">Details</h2>
        <AssetDetailsForm
          id={asset.id}
          defaults={{
            name: asset.name,
            category: isAssetCategory(asset.category) ? asset.category : "other",
            tags: asset.tags.join(", "),
            license: asset.license,
            sourceNote: asset.sourceNote,
            status: asset.status,
          }}
        />
      </GlassCard>

      <GlassCard className="space-y-3">
        <h2 className="font-display text-lg font-semibold">Where it is used</h2>
        {usedBy === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)]">
            Nothing uses this file yet. Open a skill or a skill category in{" "}
            <Link href="/admin/skills" className="font-medium text-link hover:underline">
              Skills
            </Link>{" "}
            and choose it under Icon.
          </p>
        ) : (
          <ul className="space-y-1 text-sm">
            {usage.categories.map((category) => (
              <li key={category.id}>
                Category:{" "}
                <Link href={`/admin/skills/categories/${category.id}`} className="font-medium text-link hover:underline">
                  {category.title}
                </Link>
              </li>
            ))}
            {usage.skills.map((skill) => (
              <li key={skill.id}>
                Skill: <span className="font-medium">{skill.name}</span>
              </li>
            ))}
            {usage.sections.map((entry) => (
              <li key={entry.id}>
                {SECTION_KIND_LABEL[entry.kind]}:{" "}
                <Link href={`/admin/${SECTION_KIND_PATH[entry.kind]}/${entry.id}`} className="font-medium text-link hover:underline">
                  {entry.title}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </GlassCard>

      <GlassCard className="space-y-4">
        <h2 className="font-display text-lg font-semibold">Replace the picture</h2>
        <p className="text-sm text-[var(--color-text-muted)]">
          Everything that uses this file shows the new picture. The current one is kept under Versions.
        </p>
        <AssetReplaceForm id={asset.id} kind={asset.kind} allowedHosts={allowedAssetHosts()} />
      </GlassCard>

      <GlassCard className="space-y-3">
        <h2 className="font-display text-lg font-semibold">Versions</h2>
        <AssetVersions assetId={asset.id} versions={versionRows} />
      </GlassCard>

      {canDelete && (
        <GlassCard className="space-y-3">
          <h2 className="font-display text-lg font-semibold">Delete</h2>
          <AssetDeleteButton id={asset.id} name={asset.name} usedBy={usedBy} />
        </GlassCard>
      )}
    </div>
  );
}
