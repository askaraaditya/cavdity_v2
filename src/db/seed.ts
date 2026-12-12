import { config } from "dotenv";
config({ path: ".env.local" });

import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import * as schema from "./schema";
import { skillCategories as staticSkillCategories } from "../content/skills";
import { experience as staticExperience, education as staticEducation } from "../content/timeline";
import { checkPassword } from "../lib/security/password-policy";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set — see .env.example.");
  }

  const client = postgres(connectionString, { max: 1, prepare: false });
  const db = drizzle(client, { schema });

  const seedName = process.env.ADMIN_SEED_NAME;
  const seedEmail = process.env.ADMIN_SEED_EMAIL;
  const seedPassword = process.env.ADMIN_SEED_PASSWORD;

  if (!seedName || !seedEmail || !seedPassword) {
    throw new Error(
      "ADMIN_SEED_NAME, ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD must be set in .env.local to seed the first admin user."
    );
  }

  const existing = await db.select().from(schema.users).where(eq(schema.users.email, seedEmail)).limit(1);

  if (existing.length === 0) {
    // The first account is held to the same rules as a password changed later.
    const passwordProblem = checkPassword(seedPassword, { email: seedEmail, name: seedName });
    if (passwordProblem) {
      throw new Error(`ADMIN_SEED_PASSWORD was not accepted: ${passwordProblem}`);
    }
    const passwordHash = await bcrypt.hash(seedPassword, 12);
    await db.insert(schema.users).values({
      name: seedName,
      email: seedEmail,
      passwordHash,
      role: "SUPER_ADMIN",
    });
    console.log(`Created Super Admin user: ${seedEmail}`);
  } else {
    console.log(`Admin user ${seedEmail} already exists, skipping.`);
  }

  // The four projects below are placeholders to look at while building the site, not the owner's work. They are
  // only inserted when SEED_EXAMPLE_PROJECTS=true, so a real deployment starts with no projects until the owner adds some.
  const existingProjects = await db.select().from(schema.projects).limit(1);
  if (process.env.SEED_EXAMPLE_PROJECTS !== "true") {
    console.log("Example projects not seeded (set SEED_EXAMPLE_PROJECTS=true to add them for development).");
  } else if (existingProjects.length === 0) {
    await db.insert(schema.projects).values([
      {
        title: "Cavdity Visual: Brand System",
        slug: "cavdity-visual-brand-system",
        role: "Designer & Frontend Engineer",
        year: "2025",
        description:
          "A complete brand identity and design token system built for reuse across web and print: color, type, spacing and motion rules documented as a living style guide.",
        tags: ["Design System", "Figma", "Next.js", "Tailwind CSS"],
        featured: true,
        status: "PUBLISHED",
        sortOrder: 0,
      },
      {
        title: "Realtime Instrumentation Dashboard",
        slug: "realtime-instrumentation-dashboard",
        role: "Fullstack Engineer",
        year: "2024",
        description:
          "A monitoring dashboard for PLC and IoT sensor data, streaming live readings over MQTT into a responsive chart-driven interface with threshold alerts.",
        tags: ["React", "Node.js", "MQTT", "IoT", "PostgreSQL"],
        featured: true,
        status: "PUBLISHED",
        sortOrder: 1,
      },
      {
        title: "Headless Portfolio CMS",
        slug: "portfolio-cms-platform",
        role: "Fullstack Engineer",
        year: "2024",
        description:
          "An editable content layer for this portfolio: typed content models, an admin surface for editing projects and skills, and image handling with automatic optimization.",
        tags: ["Next.js", "TypeScript", "Drizzle", "PostgreSQL"],
        featured: false,
        status: "PUBLISHED",
        sortOrder: 2,
      },
      {
        title: "Workshop Automation Toolkit",
        slug: "automation-scripts-toolkit",
        role: "Embedded / Automation Engineer",
        year: "2023",
        description:
          "A set of Arduino and Python scripts that automate repetitive instrumentation calibration tasks, cutting manual setup time significantly.",
        tags: ["Arduino", "Python", "C++"],
        featured: false,
        status: "PUBLISHED",
        sortOrder: 3,
      },
    ]);
    console.log("Seeded 4 example projects.");
  } else {
    console.log("Projects table already has data — skipping project seed.");
  }

  const existingCategories = await db.select().from(schema.skillCategories).limit(1);
  if (existingCategories.length === 0) {
    for (let i = 0; i < staticSkillCategories.length; i++) {
      const category = staticSkillCategories[i];
      const [inserted] = await db
        .insert(schema.skillCategories)
        .values({
          title: category.title,
          description: category.description,
          status: "PUBLISHED",
          sortOrder: i,
        })
        .returning();

      await db.insert(schema.skills).values(
        category.skills.map((skill, skillIndex) => ({
          categoryId: inserted.id,
          name: skill.name,
          level: skill.level,
          status: "PUBLISHED" as const,
          sortOrder: skillIndex,
        }))
      );
    }
    console.log(`Seeded ${staticSkillCategories.length} skill categories from the existing static content.`);
  } else {
    console.log("Skill categories already have data, skipping skills seed.");
  }

  const existingTimeline = await db.select().from(schema.timelineEntries).limit(1);
  if (existingTimeline.length === 0) {
    const entries = [
      ...staticExperience.map((entry) => ({ ...entry, kind: "EXPERIENCE" as const })),
      ...staticEducation.map((entry) => ({ ...entry, kind: "EDUCATION" as const })),
    ];
    // sortOrder counts within each kind, so the two columns order independently.
    const positions: Record<"EXPERIENCE" | "EDUCATION", number> = { EXPERIENCE: 0, EDUCATION: 0 };
    await db.insert(schema.timelineEntries).values(
      entries.map((entry) => ({
        kind: entry.kind,
        title: entry.title,
        organization: entry.organization,
        period: entry.period,
        description: entry.description,
        highlights: entry.highlights,
        status: entry.draft ? ("DRAFT" as const) : ("PUBLISHED" as const),
        sortOrder: positions[entry.kind]++,
      })),
    );
    console.log(`Seeded ${entries.length} timeline entries from the existing static content.`);
  } else {
    console.log("Timeline already has data, skipping timeline seed.");
  }

  await client.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
