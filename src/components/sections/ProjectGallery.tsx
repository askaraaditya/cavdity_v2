import { getPublishedProjects } from "@/lib/queries/projects";
import { getSiteCopy } from "@/lib/queries/copy";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { DraggableGallery, type GalleryItem } from "@/components/DraggableGallery";

/** The stage has room for six cards before they start to overlap too much. */
const MAX_CARDS = 6;
/** A gallery of one picture is not a gallery. */
const MIN_CARDS = 2;

/** Where a card goes: the live site, else the source, else the project list on this page. */
function destination(liveUrl: string | null, repoUrl: string | null): Pick<GalleryItem, "href" | "external"> {
  const target = liveUrl ?? repoUrl;
  return target ? { href: target, external: true } : { href: "#projects", external: false };
}

/**
 * Thumbnails of the admin's published projects as drag-around cards. It
 * reads the same projects as the Projects section, so nothing here is typed
 * in by hand: publish a project with a thumbnail and it joins the gallery.
 * With fewer than two thumbnails the section leaves itself out.
 */
export async function ProjectGallery() {
  const [projects, { gallery: copy }] = await Promise.all([getPublishedProjects(), getSiteCopy()]);
  const items: GalleryItem[] = projects
    .filter((project) => Boolean(project.thumbnailUrl))
    .slice(0, MAX_CARDS)
    .map((project) => ({
      id: project.id,
      title: project.title,
      caption: `${project.role} · ${project.year}`,
      imageUrl: project.thumbnailUrl ?? "",
      ...destination(project.liveUrl, project.repoUrl),
    }));

  if (items.length < MIN_CARDS) return null;

  return (
    <section id="gallery" className="px-6 py-24 sm:px-8 lg:px-12">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow={copy.eyebrow}
            title={copy.title}
            highlight={copy.highlight}
            description={copy.description}
          />
        </Reveal>
        <div className="mt-12">
          <DraggableGallery items={items} />
        </div>
      </Container>
    </section>
  );
}
