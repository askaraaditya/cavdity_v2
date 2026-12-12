import { HomeComposition } from "@/components/HomeComposition";
import { getResolvedAppearance } from "@/lib/queries/appearance";

// The page reads live data from the database. Rendering it dynamically
// (per-request) avoids two problems: the production build no longer needs a
// reachable database at build time, and a project published from /admin
// appears immediately instead of waiting on cache revalidation.
export const dynamic = "force-dynamic";

export default async function Home() {
  const { appearance, previewing } = await getResolvedAppearance();
  return <HomeComposition appearance={appearance} previewing={previewing} />;
}
