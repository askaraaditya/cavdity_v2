/**
 * Factory defaults and deployment facts.
 *
 * Nothing a visitor reads is taken from here directly any more. The words,
 * contact details and links below are only what a brand-new site starts with:
 * the registry in src/lib/copy turns them into the default of each editable
 * text, and the admin changes any of them on /admin/content (or /admin/profile
 * for the name, role and tagline) without touching source code. `url` is the
 * exception: it belongs to the deployment, not to the content.
 */
export const siteConfig = {
  name: "Mohamad Aditya Subagja",
  brand: "Cavdity Visual",
  role: "Software Engineer & Visual Designer",
  tagline: "I build fast, accessible products and design the visuals that carry them.",
  url: "https://cavdity.dev",
  locale: "en_US",
  description:
    "Portfolio of Mohamad Aditya Subagja (Cavdity Visual): software engineer and visual designer building fast, accessible, production-grade web products.",
  keywords: [
    "Mohamad Aditya Subagja",
    "Cavdity Visual",
    "Software Engineer Portfolio",
    "Frontend Engineer",
    "Fullstack Developer",
    "React Developer",
    "Next.js Developer",
    "UI UX Designer",
  ],
  contact: {
    email: "mhmdadity27@gmail.com",
    whatsapp: "+62895413221603",
  },
  social: {
    // Blank on purpose: a link to github.com itself would send visitors to the wrong place. The icon stays hidden until the admin adds the profile URL on /admin/content.
    github: "",
    linkedin: "https://www.linkedin.com/in/mohamad-aditya-subagja",
    instagramPersonal: "https://instagram.com/mhmdadityyy",
    instagramBrand: "https://instagram.com/Cavdity.designgraphic",
  },
} as const;

export type SiteConfig = typeof siteConfig;
