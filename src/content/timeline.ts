/**
 * The experience and education the site started with. They are only the
 * seed: `npm run db:seed` copies them into the timeline_entries table the
 * first time, and from then on the admin edits them on /admin/experience.
 */
export interface TimelineEntry {
  id: string;
  title: string;
  organization: string;
  period: string;
  description: string;
  highlights: string[];
  /**
   * Seed it as a draft: it is a starting point the owner still has to fill in,
   * so visitors never see it until it is edited and published on /admin/experience.
   */
  draft?: true;
}

export const experience: TimelineEntry[] = [
  {
    id: "exp-cavdity",
    title: "Founder & Lead Engineer",
    organization: "Cavdity Visual",
    period: "2023 to Present",
    description:
      "Running an independent design and engineering practice, delivering websites, brand systems and internal tools for small businesses and creators.",
    highlights: [
      "Shipped end-to-end web products from brand identity through to deployed frontend and backend.",
      "Built a reusable component and design-token system used across every client project.",
      "Managed client communication, scoping and delivery independently.",
    ],
  },
  {
    id: "exp-freelance",
    title: "Freelance Web Developer",
    organization: "Independent",
    period: "2022 to 2023",
    description:
      "Built websites and small internal tools for local businesses, focusing on performance and clear, maintainable code.",
    highlights: [
      "Delivered responsive marketing sites optimized for Core Web Vitals.",
      "Integrated forms, analytics and basic content editing for non-technical clients.",
    ],
  },
];

export const education: TimelineEntry[] = [
  {
    id: "edu-current",
    title: "Informatics / Software Engineering",
    organization: "Your Institution Name",
    draft: true,
    period: "2022 to Present",
    description:
      "Coursework in software engineering, databases, and embedded systems, alongside independent project work in web development.",
    highlights: [
      "Coursework: Data Structures, Databases, Networks, Embedded Systems.",
      "Independent study in modern frontend architecture and design systems.",
    ],
  },
];
