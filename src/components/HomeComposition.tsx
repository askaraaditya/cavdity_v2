import type { ReactNode } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { NavbarDock } from "@/components/layout/NavbarDock";
import { Footer } from "@/components/layout/Footer";
import { About } from "@/components/sections/About";
import { Services } from "@/components/sections/Services";
import { Skills } from "@/components/sections/Skills";
import { Experience } from "@/components/sections/Experience";
import { Process } from "@/components/sections/Process";
import { Projects } from "@/components/sections/Projects";
import { ProjectGallery } from "@/components/sections/ProjectGallery";
import { Pricing } from "@/components/sections/Pricing";
import { Testimonials } from "@/components/sections/Testimonials";
import { Faq } from "@/components/sections/Faq";
import { Contact } from "@/components/sections/Contact";
import { Stats } from "@/components/sections/Stats";
import { CtaBand } from "@/components/sections/CtaBand";
import { TemplateHero } from "@/components/templates/TemplateHero";
import { ScrollProgress } from "@/components/ScrollProgress";
import { SkillsMarquee } from "@/components/SkillsMarquee";
import { PreviewBanner } from "@/components/PreviewBanner";
import { LiveSync } from "@/components/LiveSync";
import { ScrollTrail } from "@/components/ui/svg-follow-scroll";
import { getPublicProfile } from "@/lib/queries/profile";
import { getSiteInsights } from "@/lib/queries/insights";
import { getContentVersion } from "@/lib/queries/version";
import { countItems, getPublishedSectionItems, getStoredSectionConfig } from "@/lib/queries/sections";
import { TEMPLATE_BAND_HERO, sectionSkinAttributes, type Appearance } from "@/lib/appearance";
import { TEMPLATE_EXTRA_LAYOUTS, TEMPLATE_LAYOUTS } from "@/lib/section-layouts";
import { composeSections, navSectionIds, type SectionId } from "@/lib/sections";
import { resolveScroll } from "@/lib/scroll";

/** Height reserved under the footer so the bottom dock never covers its last line. */
const DOCK_CLEARANCE = "h-24";

/** One part of the page, for the section previews of the Template Manager. */
export type HomeFocus = "hero" | SectionId | "contact" | "footer";

interface HomeCompositionProps {
  appearance: Appearance;
  /** True for an admin looking at an unsaved appearance: shows the banner that says so. */
  previewing: boolean;
  /** Draw only this part of the page, without the menu. Left out, the whole page is drawn. */
  focus?: HomeFocus;
}

/**
 * The home page, assembled from the appearance it is given: the hero, the
 * sections the template supports in the order the admin arranged them, the
 * contact block and the footer. The public page and the template previews of
 * the admin both come through here, so a preview is the real page and never a
 * drawing of it.
 */
export async function HomeComposition({ appearance, previewing, focus }: HomeCompositionProps) {
  const [profile, insights, contentVersion, groups, storedConfig] = await Promise.all([
    getPublicProfile(),
    getSiteInsights(),
    getContentVersion(),
    getPublishedSectionItems(),
    getStoredSectionConfig(),
  ]);

  const { template } = appearance;
  const layouts = TEMPLATE_LAYOUTS[template];
  const extra = TEMPLATE_EXTRA_LAYOUTS[template];
  const docked = appearance.navStyle === "dock";
  const scroll = resolveScroll(appearance);
  const visible = composeSections({
    template,
    stored: storedConfig,
    galleryOn: appearance.showGallery,
    itemCounts: countItems(groups),
  });
  const menuSections = navSectionIds(visible);

  const hero = (
    <TemplateHero template={template} profile={profile} insights={insights} classicLayout={appearance.heroLayout} />
  );

  function section(id: SectionId): ReactNode {
    switch (id) {
      case "about":
        return <About key={id} layout={layouts.about} />;
      case "services":
        return extra ? <Services key={id} items={groups.services} layout={extra.services} /> : null;
      case "skills":
        return <Skills key={id} layout={appearance.skillsLayout} />;
      case "experience":
        return <Experience key={id} layout={layouts.experience} />;
      case "process":
        return extra ? <Process key={id} items={groups.process} layout={extra.process} /> : null;
      case "projects":
        return <Projects key={id} layout={appearance.projectsLayout} />;
      case "gallery":
        return <ProjectGallery key={id} />;
      case "pricing":
        return extra ? <Pricing key={id} items={groups.pricing} layout={extra.pricing} /> : null;
      case "testimonials":
        return <Testimonials key={id} layout={appearance.testimonialsLayout} />;
      case "faq":
        return extra ? <Faq key={id} items={groups.faq} layout={extra.faq} /> : null;
    }
  }

  if (focus) {
    return (
      <>
        <main id="main-content" tabIndex={-1} className="focus:outline-none" {...sectionSkinAttributes(template)}>
          {focus === "hero" && hero}
          {focus === "contact" && <Contact layout={layouts.contact} />}
          {focus !== "hero" && focus !== "contact" && focus !== "footer" && section(focus)}
        </main>
        {focus === "footer" && <Footer layout={layouts.footer} sections={menuSections} />}
      </>
    );
  }

  return (
    <>
      <LiveSync version={contentVersion} />
      {appearance.showScrollProgress && <ScrollProgress indicator={scroll.indicator} docked={docked} />}
      {docked ? (
        <NavbarDock showModeToggle={appearance.showModeToggle} sections={menuSections} />
      ) : (
        <Navbar
          navStyle={appearance.navStyle}
          showModeToggle={appearance.showModeToggle}
          solid={TEMPLATE_BAND_HERO[template]}
          sections={menuSections}
        />
      )}
      {/* tabIndex lets the back-to-top ring hand keyboard focus here once it hides. */}
      <main id="main-content" tabIndex={-1} className="focus:outline-none" {...sectionSkinAttributes(template)}>
        {hero}
        {appearance.showStats && <Stats insights={insights} />}
        {appearance.showMarquee && <SkillsMarquee />}
        <ScrollTrail enabled={scroll.depth}>{visible.map((id) => section(id))}</ScrollTrail>
        <Contact layout={layouts.contact} />
        {appearance.showCta && <CtaBand insights={insights} />}
      </main>
      <Footer layout={layouts.footer} sections={menuSections} />
      {docked && <div aria-hidden="true" className={DOCK_CLEARANCE} />}
      {previewing && <PreviewBanner />}
    </>
  );
}
