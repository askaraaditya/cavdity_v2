import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { sectionItems } from "@/db/schema";
import { Container } from "@/components/ui/Container";
import { AssetChoicesProvider } from "@/components/admin/AssetChoicesProvider";
import { PageHeader } from "@/components/admin/PageHeader";
import { SectionItemForm } from "@/components/admin/SectionItemForm";
import { listAssetChoices } from "@/lib/queries/assets";
import { SECTION_ADMIN, type SectionKindName } from "@/lib/section-admin";

/** The "new" and "edit" pages of an optional section; `id` present means edit. */
export async function SectionItemEditor({ kind, id }: { kind: SectionKindName; id?: string }) {
  const config = SECTION_ADMIN[kind];
  const assetChoices = await listAssetChoices();

  let item;
  if (id !== undefined) {
    // A malformed id is a missing page, never a database error.
    if (!z.uuid().safeParse(id).success) notFound();
    const rows = await db
      .select()
      .from(sectionItems)
      .where(and(eq(sectionItems.id, id), eq(sectionItems.kind, kind)))
      .limit(1);
    item = rows[0];
    if (!item) notFound();
  }

  return (
    <Container size="form">
      <PageHeader
        title={item ? `Edit ${config.singular}` : `New ${config.singular}`}
        description={item ? item.title : `It appears in the ${config.plural} section once its status is Published.`}
        breadcrumbs={[{ label: config.plural, href: `/admin/${config.path}` }, { label: item ? item.title : `New ${config.singular}` }]}
      />
      <AssetChoicesProvider choices={assetChoices}>
        <SectionItemForm kind={kind} item={item} />
      </AssetChoicesProvider>
    </Container>
  );
}
