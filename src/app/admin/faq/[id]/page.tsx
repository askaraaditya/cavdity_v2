import { SectionItemEditor } from "@/components/admin/SectionItemEditor";

export default async function EditFaqPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SectionItemEditor kind="FAQ" id={id} />;
}
