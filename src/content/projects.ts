export interface Project {
  slug: string;
  title: string;
  description: string;
  role: string;
  year: string;
  tags: string[];
  liveUrl?: string;
  repoUrl?: string;
  featured: boolean;
}

/**
 * Replace with real project data, or swap this array for a CMS/database
 * fetch later — every consumer (Projects section, project cards) only
 * depends on this shape.
 */
export const projects: Project[] = [
  {
    slug: "cavdity-visual-brand-system",
    title: "Cavdity Visual: Brand System",
    description:
      "A complete brand identity and design token system built for reuse across web and print: color, type, spacing and motion rules documented as a living style guide.",
    role: "Designer & Frontend Engineer",
    year: "2025",
    tags: ["Design System", "Figma", "Next.js", "Tailwind CSS"],
    liveUrl: "#",
    repoUrl: "#",
    featured: true,
  },
  {
    slug: "realtime-instrumentation-dashboard",
    title: "Realtime Instrumentation Dashboard",
    description:
      "A monitoring dashboard for PLC and IoT sensor data, streaming live readings over MQTT into a responsive chart-driven interface with threshold alerts.",
    role: "Fullstack Engineer",
    year: "2024",
    tags: ["React", "Node.js", "MQTT", "IoT", "PostgreSQL"],
    liveUrl: "#",
    repoUrl: "#",
    featured: true,
  },
  {
    slug: "portfolio-cms-platform",
    title: "Headless Portfolio CMS",
    description:
      "An editable content layer for this portfolio: typed content models, an admin surface for editing projects and skills, and image handling with automatic optimization.",
    role: "Fullstack Engineer",
    year: "2024",
    tags: ["Next.js", "TypeScript", "Prisma", "PostgreSQL"],
    liveUrl: "#",
    repoUrl: "#",
    featured: false,
  },
  {
    slug: "automation-scripts-toolkit",
    title: "Workshop Automation Toolkit",
    description:
      "A set of Arduino and Python scripts that automate repetitive instrumentation calibration tasks, cutting manual setup time significantly.",
    role: "Embedded / Automation Engineer",
    year: "2023",
    tags: ["Arduino", "Python", "C++"],
    repoUrl: "#",
    featured: false,
  },
];
