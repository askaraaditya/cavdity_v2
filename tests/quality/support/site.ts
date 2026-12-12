import postgres from "postgres";
import type { Template, Theme } from "../../../src/lib/appearance";
import { recommendedFor, type Mode } from "./templates";

/**
 * The gate shows a template by writing it to the site settings, the same row the admin edits, and puts the row back at the
 * end. The connection string comes from the environment (DATABASE_URL, from .env.local); nothing is read from or written to a file.
 */
let connection: postgres.Sql | undefined;

function database(): postgres.Sql {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set: the quality gate switches the template in the site settings.");
  connection ??= postgres(url, { max: 1 });
  return connection;
}

export interface SiteSnapshot {
  template: string;
  /** The theme is only written when a snapshot or a call names one, so a run that never changes it leaves it as it was. */
  theme?: string;
  colorMode: string;
  showModeToggle: boolean;
  navStyle: string;
  projectsLayout: string;
  skillsLayout: string;
  testimonialsLayout: string;
  showMarquee: boolean;
  showStats: boolean;
  showCta: boolean;
  sectionConfig: Record<string, unknown>;
}

export async function snapshotSite(): Promise<SiteSnapshot | null> {
  const rows = await database()<
    {
      template: string;
      theme: string;
      color_mode: string;
      show_mode_toggle: boolean;
      nav_style: string;
      projects_layout: string;
      skills_layout: string;
      testimonials_layout: string;
      show_marquee: boolean;
      show_stats: boolean;
      show_cta: boolean;
      section_config: Record<string, unknown>;
    }[]
  >`select template, theme, color_mode, show_mode_toggle, nav_style, projects_layout, skills_layout, testimonials_layout,
           show_marquee, show_stats, show_cta, section_config from site_settings where id = 1`;
  const row = rows[0];
  if (!row) return null;
  return {
    template: row.template,
    theme: row.theme,
    colorMode: row.color_mode,
    showModeToggle: row.show_mode_toggle,
    navStyle: row.nav_style,
    projectsLayout: row.projects_layout,
    skillsLayout: row.skills_layout,
    testimonialsLayout: row.testimonials_layout,
    showMarquee: row.show_marquee,
    showStats: row.show_stats,
    showCta: row.show_cta,
    sectionConfig: row.section_config,
  };
}

async function writeSite(values: SiteSnapshot): Promise<void> {
  const sql = database();
  await sql`insert into site_settings (id) values (1) on conflict do nothing`;
  await sql`update site_settings set
    template = ${values.template}, color_mode = ${values.colorMode}, show_mode_toggle = ${values.showModeToggle},
    nav_style = ${values.navStyle}, projects_layout = ${values.projectsLayout}, skills_layout = ${values.skillsLayout},
    testimonials_layout = ${values.testimonialsLayout}, show_marquee = ${values.showMarquee}, show_stats = ${values.showStats},
    show_cta = ${values.showCta}, section_config = ${sql.json(values.sectionConfig as postgres.JSONValue)}
    where id = 1`;
  if (values.theme !== undefined) await sql`update site_settings set theme = ${values.theme} where id = 1`;
}

/** Shows a template in a colour mode with the layout choices it is recommended with, as the admin's "apply recommended" does. */
export async function showTemplate(template: Template, mode: Mode, theme?: Theme): Promise<void> {
  const recommended = recommendedFor(template);
  await writeSite({
    template,
    theme,
    colorMode: mode,
    showModeToggle: true,
    navStyle: recommended.navStyle,
    projectsLayout: recommended.projectsLayout,
    skillsLayout: recommended.skillsLayout,
    testimonialsLayout: recommended.testimonialsLayout,
    showMarquee: recommended.showMarquee,
    showStats: recommended.showStats,
    showCta: recommended.showCta,
    sectionConfig: {},
  });
}

export async function restoreSite(snapshot: SiteSnapshot): Promise<void> {
  await writeSite(snapshot);
}

export async function closeDatabase(): Promise<void> {
  await connection?.end({ timeout: 5 });
  connection = undefined;
}
