import { SectionItemEditor } from "@/components/admin/SectionItemEditor";

export default async function EditServicesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SectionItemEditor kind="SERVICE" id={id} />;
}
