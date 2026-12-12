import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HomeComposition } from "@/components/HomeComposition";
import { getResolvedAppearance } from "@/lib/queries/appearance";
import { parsePreviewPart, parsePreviewTemplate } from "@/lib/preview-route";

// Per request, like the home page: it draws the live content of the database.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Template preview",
  robots: { index: false, follow: false },
};

interface PreviewPageProps {
  params: Promise<{ template: string }>;
  searchParams: Promise<{ part?: string | string[] }>;
}

/**
 * One template of the Template Manager drawn with the real content: the whole
 * page, or one part of it (?part=hero, about, contact ...). The template comes
 * from the URL through the proxy and the appearance resolver, and the route is
 * admin-only; an unknown template or a request that did not pass the proxy is a 404.
 */
export default async function TemplatePreviewPage({ params, searchParams }: PreviewPageProps) {
  const [{ template: rawTemplate }, query] = await Promise.all([params, searchParams]);
  const template = parsePreviewTemplate(rawTemplate);
  if (!template) notFound();

  const { appearance } = await getResolvedAppearance();
  if (appearance.template !== template) notFound();

  const part = parsePreviewPart(Array.isArray(query.part) ? query.part[0] : query.part);
  return <HomeComposition appearance={appearance} previewing={false} focus={part === "page" ? undefined : part} />;
}
