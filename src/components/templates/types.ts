import type { PublicProfile } from "@/lib/queries/profile";
import type { SiteInsights } from "@/lib/queries/insights";

/** What every template hero receives: the owner's profile and the real numbers behind the site. */
export interface TemplateHeroProps {
  profile: PublicProfile;
  insights: SiteInsights;
}
