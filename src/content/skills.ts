export interface Skill {
  name: string;
  level: number; // 0-100, used for the progress indicator
}

export interface SkillCategory {
  id: string;
  title: string;
  description: string;
  skills: Skill[];
}

/**
 * Grouped skill data. Add/remove entries here — the Skills section renders
 * this list directly, no component changes needed.
 */
export const skillCategories: SkillCategory[] = [
  {
    id: "frontend",
    title: "Frontend Engineering",
    description: "Interfaces that feel instant and hold up under real usage.",
    skills: [
      { name: "TypeScript", level: 92 },
      { name: "React", level: 94 },
      { name: "Next.js", level: 90 },
      { name: "Tailwind CSS", level: 95 },
      { name: "JavaScript (ES2024)", level: 93 },
      { name: "HTML5 & CSS3", level: 96 },
    ],
  },
  {
    id: "backend",
    title: "Backend & APIs",
    description: "Services and data layers that stay predictable at scale.",
    skills: [
      { name: "Node.js", level: 87 },
      { name: "Express", level: 84 },
      { name: "Python", level: 80 },
      { name: "REST API Design", level: 88 },
      { name: "PostgreSQL", level: 82 },
      { name: "Prisma", level: 78 },
    ],
  },
  {
    id: "systems",
    title: "Systems & Embedded",
    description: "Where software meets hardware.",
    skills: [
      { name: "C / C++", level: 75 },
      { name: "Arduino", level: 83 },
      { name: "IoT & Instrumentation", level: 79 },
      { name: "PLC Programming", level: 70 },
    ],
  },
  {
    id: "design",
    title: "Design & Visual Systems",
    description: "Cavdity Visual: brand and interface design work.",
    skills: [
      { name: "Figma", level: 90 },
      { name: "Design Systems", level: 88 },
      { name: "Motion / Framer Motion", level: 85 },
      { name: "Brand Identity", level: 82 },
    ],
  },
  {
    id: "tooling",
    title: "Tooling & Infrastructure",
    description: "The workflow around the code.",
    skills: [
      { name: "Git & GitHub", level: 92 },
      { name: "Docker", level: 76 },
      { name: "Linux / Bash", level: 80 },
      { name: "CI/CD", level: 75 },
    ],
  },
];
