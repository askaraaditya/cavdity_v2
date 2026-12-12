import type { HeroLayout, Template } from "@/lib/appearance";
import type { PublicProfile } from "@/lib/queries/profile";
import type { SiteInsights } from "@/lib/queries/insights";
import { Hero } from "@/components/sections/Hero";
import { HeroCanopy } from "@/components/templates/HeroCanopy";
import { HeroSendapp } from "@/components/templates/HeroSendapp";
import { HeroPipe } from "@/components/templates/HeroPipe";
import { HeroSketch } from "@/components/templates/HeroSketch";
import { HeroCape } from "@/components/templates/HeroCape";
import { HeroVoltage } from "@/components/templates/HeroVoltage";
import { HeroAtelier } from "@/components/templates/HeroAtelier";
import { HeroCobalt } from "@/components/templates/HeroCobalt";
import { HeroCrimson } from "@/components/templates/HeroCrimson";
import { HeroFolio } from "@/components/templates/HeroFolio";
import { HeroEmber } from "@/components/templates/HeroEmber";
import { HeroFloat } from "@/components/templates/HeroFloat";
import { HeroShowcase } from "@/components/templates/HeroShowcase";
import { HeroArcade } from "@/components/templates/HeroArcade";
import { HeroLineup } from "@/components/templates/HeroLineup";
import { HeroGlacier } from "@/components/templates/HeroGlacier";
import { HeroMeadow } from "@/components/templates/HeroMeadow";
import { HeroVoyage } from "@/components/templates/HeroVoyage";

interface TemplateHeroSwitchProps {
  template: Template;
  profile: PublicProfile;
  insights: SiteInsights;
  /** Only the classic hero has layouts; each template owns its composition. */
  classicLayout: HeroLayout;
}

/** Picks the hero for the active template. "classic" keeps the original three-layout hero untouched. */
export function TemplateHero({
  template,
  profile,
  insights,
  classicLayout,
}: TemplateHeroSwitchProps) {
  switch (template) {
    case "canopy":
      return <HeroCanopy profile={profile} insights={insights} />;
    case "sendapp":
      return <HeroSendapp profile={profile} insights={insights} />;
    case "pipe":
      return <HeroPipe profile={profile} insights={insights} />;
    case "sketch":
      return <HeroSketch profile={profile} insights={insights} />;
    case "cape":
      return <HeroCape profile={profile} insights={insights} />;
    case "voltage":
      return <HeroVoltage profile={profile} insights={insights} />;
    case "atelier":
      return <HeroAtelier profile={profile} insights={insights} />;
    case "cobalt":
      return <HeroCobalt profile={profile} insights={insights} />;
    case "crimson":
      return <HeroCrimson profile={profile} insights={insights} />;
    case "folio":
      return <HeroFolio profile={profile} insights={insights} />;
    case "ember":
      return <HeroEmber profile={profile} insights={insights} />;
    case "float":
      return <HeroFloat profile={profile} insights={insights} />;
    case "showcase":
      return <HeroShowcase profile={profile} insights={insights} />;
    case "arcade":
      return <HeroArcade profile={profile} insights={insights} />;
    case "lineup":
      return <HeroLineup profile={profile} insights={insights} />;
    case "glacier":
      return <HeroGlacier profile={profile} insights={insights} />;
    case "meadow":
      return <HeroMeadow profile={profile} insights={insights} />;
    case "voyage":
      return <HeroVoyage profile={profile} insights={insights} />;
    default:
      return <Hero profile={profile} layout={classicLayout} />;
  }
}
