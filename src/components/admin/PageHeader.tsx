import Link from "next/link";
import { ChevronRight } from "lucide-react";

export interface Breadcrumb {
  label: string;
  /** Omit on the current page. */
  href?: string;
}

interface PageHeaderProps {
  title: string;
  description?: React.ReactNode;
  /** Trail below "Admin", ending with the current page. */
  breadcrumbs?: readonly Breadcrumb[];
  /** Buttons shown beside the title (stacked under it on phones). */
  actions?: React.ReactNode;
}

/**
 * The top of every admin page: breadcrumb trail, title, intro line and
 * page-level actions. One component so every page lines up the same way.
 */
export function PageHeader({ title, description, breadcrumbs, actions }: PageHeaderProps) {
  const trail: readonly Breadcrumb[] = [{ label: "Admin", href: "/admin" }, ...(breadcrumbs ?? [])];

  return (
    <header className="mb-6">
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-3">
          <ol className="flex flex-wrap items-center gap-1 text-xs text-[var(--color-text-subtle)]">
            {trail.map((crumb, index) => {
              const last = index === trail.length - 1;
              return (
                <li key={`${crumb.label}-${index}`} className="flex items-center gap-1">
                  {crumb.href && !last ? (
                    <Link href={crumb.href} className="rounded-[var(--radius-sm)] hover:text-[var(--color-text)] hover:underline">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span aria-current={last ? "page" : undefined} className={last ? "text-[var(--color-text-muted)]" : undefined}>
                      {crumb.label}
                    </span>
                  )}
                  {!last && <ChevronRight className="h-3 w-3" aria-hidden="true" />}
                </li>
              );
            })}
          </ol>
        </nav>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-semibold">{title}</h1>
          {description && <p className="mt-1 text-sm text-[var(--color-text-muted)]">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
