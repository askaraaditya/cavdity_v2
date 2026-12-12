import type { Metadata } from "next";
import { siteConfig } from "@/lib/site-config";
import { getSiteUrl } from "@/lib/env";
import { ThemeProvider } from "@/components/ThemeProvider";
import { MotionProvider } from "@/components/MotionProvider";
import { CopyProvider } from "@/components/CopyProvider";
import { getResolvedAppearance } from "@/lib/queries/appearance";
import { resolveScroll } from "@/lib/scroll";
import { getSiteCopy } from "@/lib/queries/copy";
import { getPublicProfile, type PublicProfile } from "@/lib/queries/profile";
import { splitKeywords } from "@/lib/copy/format";
import { safeJson } from "@/lib/seo/json-ld";
import type { SiteCopy } from "@/lib/copy/registry";
// Self-hosted via Fontsource rather than next/font/google: identical
// output (subset, woff2, font-display: swap) but with no build-time
// dependency on Google's font CDN being reachable.
// Every theme's faces are declared here, but a browser only downloads a
// face when the active theme's font stack actually uses it.
import "@fontsource-variable/inter";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "@fontsource/space-grotesk/latin-400.css";
import "@fontsource/space-grotesk/latin-500.css";
import "@fontsource/space-grotesk/latin-700.css";
import "@fontsource-variable/bricolage-grotesque/wght.css";
import "@fontsource-variable/instrument-sans";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
// Faces used only by the Voltage/Folio (Archivo, wide), Ember (Plus Jakarta Sans) and Crimson (Barlow Condensed, Anton, Yellowtail) templates.
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/anton/latin-400.css";
// Yellowtail is the brush script of the greeting on Crimson (the signature-style "Hello, I'm" of its source page).
import "@fontsource/yellowtail/latin-400.css";
// Float (Manrope Light) and Showcase (Oswald Bold) are matched to the pages they were built from.
import "@fontsource-variable/manrope";
import "@fontsource/oswald/latin-500.css";
import "@fontsource/oswald/latin-700.css";
// Arcade (Montserrat), Lineup (Albert Sans), Glacier (Inter Tight), Meadow (Geist, with Instrument Serif for its italic accent) and Voyage (DM Sans) are the nearest open matches to the pages they were built from.
import "@fontsource-variable/montserrat/wght.css";
import "@fontsource-variable/albert-sans/wght.css";
import "@fontsource-variable/inter-tight/wght.css";
import "@fontsource-variable/geist/wght.css";
import "@fontsource-variable/dm-sans/wght.css";
// Fallback faces sized like the web fonts above, so the page does not shift when a web font arrives (npm run fonts).
import "./font-fallbacks.css";
// Faces made for the Cobalt template only (npm run fonts); no other template names them.
import "./font-fallbacks-cobalt.css";
// Faces made for the Arcade template only (npm run fonts); no other template names them.
import "./font-fallbacks-arcade.css";
// Faces made for the Glacier and Voltage templates only (npm run fonts); no other template names them.
import "./font-fallbacks-glacier.css";
import "./font-fallbacks-voltage.css";
// Faces of single hero elements, named by their data-fb attribute (npm run fonts); the rest of the page keeps the shared faces.
import "./font-fallbacks-roles.css";
// The few web fonts that load with font-display: optional, for the templates listed in src/lib/fonts/optional-faces.json (npm run fonts).
import "./font-optional.css";
import "./globals.css";
// Loaded after globals.css on purpose: a template block wins ties on source order.
import "./templates.css";
import "./templates-extra.css";
import "./templates-v2.css";
import "./templates-v3.css";
import "./template-sections.css";
import "./section-layouts.css";
import "./template-skins-v3.css";
import "./scroll.css";
import "./icons.css";
import { FontWarmup } from "@/components/FontWarmup";
import { FontPreload } from "@/components/FontPreload";

/** The public address of the site: from the environment when set, else src/lib/site-config.ts (see src/lib/env.ts). */
function siteUrl(): string {
  return getSiteUrl(siteConfig.url);
}

/** Page title, description and share preview, all from the copy the admin edits on /admin/content. */
export async function generateMetadata(): Promise<Metadata> {
  const [copy, profile] = await Promise.all([getSiteCopy(), getPublicProfile()]);
  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: copy.seo.title,
      template: `%s | ${copy.brand.name}`,
    },
    description: copy.seo.description,
    keywords: splitKeywords(copy.seo.keywords),
    authors: [{ name: profile.name, url: siteUrl() }],
    creator: profile.name,
    openGraph: {
      type: "website",
      locale: copy.seo.locale,
      url: siteUrl(),
      title: copy.seo.title,
      description: copy.seo.description,
      siteName: copy.brand.name,
    },
    twitter: {
      card: "summary_large_image",
      title: copy.seo.title,
      description: copy.seo.description,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large" },
    },
    alternates: {
      canonical: siteUrl(),
    },
  };
}

function structuredData(copy: SiteCopy, profile: PublicProfile) {
  const profiles = [copy.social.github, copy.social.linkedin, copy.social.instagram, copy.social.instagramBrand].filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${siteUrl()}/#person`,
        name: profile.name,
        jobTitle: profile.role,
        url: siteUrl(),
        email: copy.contact.email,
        sameAs: profiles,
        worksFor: {
          "@type": "Organization",
          name: copy.brand.name,
        },
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl()}/#website`,
        url: siteUrl(),
        name: copy.brand.name,
        description: copy.seo.description,
        inLanguage: copy.seo.language,
        publisher: { "@id": `${siteUrl()}/#person` },
      },
    ],
  };
}

// The look of every page depends on the appearance the admin saved (and, for
// a signed-in admin, an unsaved preview in a cookie), so layouts render per
// request. A save calls revalidatePath("/", "layout") as well.
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [{ appearance }, copy, profile] = await Promise.all([getResolvedAppearance(), getSiteCopy(), getPublicProfile()]);
  const scroll = resolveScroll(appearance);

  return (
    <html
      lang={copy.seo.language}
      data-theme={appearance.theme}
      // "classic" sets no template attribute at all, so the original look is untouched.
      data-template={appearance.template === "classic" ? undefined : appearance.template}
      data-components={appearance.components}
      data-accent={appearance.accent}
      data-motion={appearance.motion}
      // The entrance effect and depth switch scroll.css reads (parallax and the self-drawing line).
      data-scroll-effect={scroll.effect}
      data-scroll-depth={scroll.depth ? "on" : "off"}
      // globals.css enables smooth in-page scrolling; this lets Next.js switch it off for the
      // instant jump to the top that a route change should have (Next.js 16 upgrade guide).
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <FontPreload template={appearance.template} theme={appearance.theme} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJson(structuredData(copy, profile)) }}
        />
      </head>
      <body className="antialiased">
        <FontWarmup />
        <ThemeProvider defaultMode={appearance.colorMode} lockMode={!appearance.showModeToggle}>
          <MotionProvider level={appearance.motion} theme={appearance.theme} template={appearance.template}>
            <CopyProvider copy={copy}>{children}</CopyProvider>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
