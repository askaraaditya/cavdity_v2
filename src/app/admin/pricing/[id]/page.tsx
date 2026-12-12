import { SectionItemEditor } from "@/components/admin/SectionItemEditor";

export default async function EditPricingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SectionItemEditor kind="PRICING" id={id} />;
}
