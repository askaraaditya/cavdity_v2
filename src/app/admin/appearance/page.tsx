import { Container } from "@/components/ui/Container";
import { AppearanceForm } from "@/components/admin/AppearanceForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { getResolvedAppearance, getSavedAppearance } from "@/lib/queries/appearance";

export const dynamic = "force-dynamic";

export default async function AdminAppearancePage() {
  const [saved, resolved] = await Promise.all([getSavedAppearance(), getResolvedAppearance()]);

  return (
    <Container size="form" className="max-w-6xl">
      <PageHeader
        title="Appearance"
        description="Choose how the public site looks and moves: theme, component style, layouts and animation. Visitors see exactly what you save here. They get no style switcher of their own."
        breadcrumbs={[{ label: "Appearance" }]}
      />
      <AppearanceForm initial={resolved.appearance} saved={saved} resumedPreview={resolved.previewing} />
    </Container>
  );
}
