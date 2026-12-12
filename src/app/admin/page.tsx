export const dynamic = "force-dynamic";

import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  Database,
  FileEdit,
  FolderKanban,
  ImageUp,
  Mail,
  Palette,
  Quote,
  Star,
} from "lucide-react";
import { desc } from "drizzle-orm";
import { db } from "@/db/client";
import { projects, testimonials, skills } from "@/db/schema";
import { auth } from "@/auth";
import { ADMIN_ACTIONS } from "@/lib/admin-nav";
import { isCloudinaryConfigured } from "@/lib/env";
import { APPEARANCE_PRESETS, type Appearance } from "@/lib/appearance";
import { getSavedAppearance } from "@/lib/queries/appearance";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/admin/PageHeader";
import { Badge, StatusBadge } from "@/components/admin/StatusBadge";
import { EmptyState } from "@/components/admin/EmptyState";

const RECENT_PROJECT_COUNT = 5;

/** The preset the saved appearance matches exactly, if any. */
function matchingPresetLabel(appearance: Appearance): string | null {
  const match = APPEARANCE_PRESETS.find((preset) =>
    (Object.keys(preset.appearance) as (keyof Appearance)[]).every((key) => preset.appearance[key] === appearance[key]),
  );
  return match?.label ?? null;
}

/** Whether a set of environment variables is configured. Only ever reports yes or no, never a value. */
function isConfigured(...names: string[]): boolean {
  return names.every((name) => Boolean(process.env[name]));
}

export default async function AdminOverviewPage() {
  const session = await auth();
  const [allProjects, allTestimonials, allSkills, recentProjects, appearance] = await Promise.all([
    db.select().from(projects),
    db.select().from(testimonials),
    db.select().from(skills),
    db.select().from(projects).orderBy(desc(projects.updatedAt)).limit(RECENT_PROJECT_COUNT),
    getSavedAppearance(),
  ]);

  const published = allProjects.filter((p) => p.status === "PUBLISHED").length;
  const drafts = allProjects.filter((p) => p.status === "DRAFT").length;
  const featured = allProjects.filter((p) => p.featured).length;

  const publishedTestimonials = allTestimonials.filter((t) => t.status === "PUBLISHED");
  const averageRating =
    publishedTestimonials.length > 0
      ? (publishedTestimonials.reduce((sum, t) => sum + t.rating, 0) / publishedTestimonials.length).toFixed(1)
      : "N/A";

  const stats = [
    { label: "Total projects", value: allProjects.length, icon: FolderKanban, href: "/admin/projects" },
    { label: "Published", value: published, icon: CheckCircle2, href: "/admin/projects" },
    { label: "Drafts", value: drafts, icon: FileEdit, href: "/admin/projects" },
    { label: "Featured", value: featured, icon: ArrowUpRight, href: "/admin/projects" },
    { label: "Testimonials", value: allTestimonials.length, icon: Quote, href: "/admin/testimonials" },
    { label: "Avg. rating (published)", value: averageRating, icon: Star, href: "/admin/testimonials" },
  ];

  const systemStatus = [
    {
      label: "Database",
      icon: Database,
      ok: true,
      detail: `Connected, ${allSkills.length} skill${allSkills.length === 1 ? "" : "s"} loaded`,
    },
    {
      label: "Photo and video uploads",
      icon: ImageUp,
      ok: isCloudinaryConfigured(),
      detail: isCloudinaryConfigured()
        ? "Cloudinary is configured"
        : "Cloudinary is not configured, so uploads will fail",
    },
    {
      label: "Contact form email",
      icon: Mail,
      ok: isConfigured("RESEND_API_KEY", "CONTACT_TO_EMAIL"),
      detail: isConfigured("RESEND_API_KEY", "CONTACT_TO_EMAIL")
        ? "Resend is configured"
        : "Resend is not configured, so messages cannot be delivered",
    },
  ];

  const presetLabel = matchingPresetLabel(appearance);

  return (
    <Container size="form">
      <PageHeader
        title="Overview"
        description={`Signed in as ${session?.user?.email} · ${session?.user?.role}`}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link key={stat.label} href={stat.href} className="group block rounded-[var(--radius-xl)]">
              <GlassCard interactive className="h-full p-5">
                <Icon className="h-5 w-5 text-link" aria-hidden="true" />
                <p className="mt-3 font-display text-2xl font-semibold">{stat.value}</p>
                <p className="mt-1 text-xs text-[var(--color-text-subtle)]">{stat.label}</p>
              </GlassCard>
            </Link>
          );
        })}
      </div>

      <section aria-labelledby="quick-actions-heading" className="mt-8">
        <h2 id="quick-actions-heading" className="text-sm font-semibold">
          Quick actions
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {ADMIN_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <Button
                key={action.href}
                href={action.href}
                variant="secondary"
                size="sm"
                {...(action.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {action.label}
              </Button>
            );
          })}
          <Button href="/admin/appearance" variant="secondary" size="sm">
            <Palette className="h-4 w-4" aria-hidden="true" />
            Change appearance
          </Button>
        </div>
      </section>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section aria-labelledby="recent-heading">
          <div className="flex items-center justify-between">
            <h2 id="recent-heading" className="text-sm font-semibold">
              Recently updated projects
            </h2>
            <Link href="/admin/projects" className="text-sm font-medium text-link hover:underline">
              All projects
            </Link>
          </div>
          {recentProjects.length === 0 ? (
            <div className="mt-3">
              <EmptyState
                icon={FolderKanban}
                title="No projects yet"
                description="Your latest edits will show up here."
                action={
                  <Button href="/admin/projects/new" size="sm">
                    New project
                  </Button>
                }
              />
            </div>
          ) : (
            <ul className="mt-3 space-y-2">
              {recentProjects.map((project) => (
                <li key={project.id}>
                  <Link
                    href={`/admin/projects/${project.id}`}
                    className="glass flex items-center justify-between gap-3 rounded-[var(--radius-lg)] px-4 py-3 transition-colors hover:border-[var(--color-border-strong)]"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-[var(--color-text)]">{project.title}</span>
                      <span className="block text-xs text-[var(--color-text-subtle)]">
                        Updated {project.updatedAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      {project.featured && <Badge tone="brand">Featured</Badge>}
                      <StatusBadge status={project.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <section aria-labelledby="look-heading">
            <h2 id="look-heading" className="text-sm font-semibold">
              Current public look
            </h2>
            <GlassCard className="mt-3 p-5">
              <p className="font-display text-lg font-semibold">{presetLabel ?? "Custom"}</p>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                {(
                  [
                    ["Theme", appearance.theme],
                    ["Components", appearance.components],
                    ["Accent", appearance.accent],
                    ["Mode", appearance.colorMode],
                    ["Hero", appearance.heroLayout],
                    ["Projects", appearance.projectsLayout],
                    ["Skills", appearance.skillsLayout],
                    ["Navigation", appearance.navStyle],
                  ] as const
                ).map(([term, value]) => (
                  <div key={term}>
                    <dt className="text-xs text-[var(--color-text-subtle)]">{term}</dt>
                    <dd className="capitalize text-[var(--color-text)]">{value}</dd>
                  </div>
                ))}
              </dl>
              <Link href="/admin/appearance" className="mt-4 inline-block text-sm font-medium text-link hover:underline">
                Edit appearance →
              </Link>
            </GlassCard>
          </section>

          <section aria-labelledby="status-heading">
            <h2 id="status-heading" className="text-sm font-semibold">
              System status
            </h2>
            <ul className="mt-3 space-y-2">
              {systemStatus.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.label} className="glass flex items-start gap-3 rounded-[var(--radius-lg)] px-4 py-3">
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-text-subtle)]" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{item.label}</p>
                      <p className="text-xs text-[var(--color-text-muted)]">{item.detail}</p>
                    </div>
                    {item.ok ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-label="Working" />
                    ) : (
                      <CircleAlert className="h-4 w-4 shrink-0 text-danger" aria-label="Needs attention" />
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>

      <p className="mt-8 text-xs text-[var(--color-text-subtle)]">
        Note: this overview shows real counts from the database. Visitor/traffic analytics aren&apos;t shown here
        because no analytics provider is connected yet. Wiring one up (e.g. Vercel Analytics or Plausible) is a
        separate, small addition once you&apos;re ready for it.
      </p>
    </Container>
  );
}
