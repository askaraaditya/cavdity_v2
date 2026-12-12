import Link from "next/link";
import type { Template } from "@/lib/appearance";
import { TEMPLATE_OPTIONS } from "@/lib/appearance";
import { templateStatus, TEMPLATE_SOURCE } from "@/lib/template-registry";
import { TemplateThumb } from "@/components/admin/TemplateThumb";
import { BuildStatusBadge } from "@/components/admin/manager/BuildStatusBadge";

/**
 * A template that did not come from a page of the reference PDF (the original
 * look and the earlier set). It sits in the manager beside the PDF slots so
 * every template on the site can be opened, previewed and applied from one place.
 */
export function TemplateOriginCard({ template, mode }: { template: Template; mode: "light" | "dark" }) {
  const option = TEMPLATE_OPTIONS.find((item) => item.value === template);
  const name = option?.label ?? template;
  return (
    <li className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <span className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-text-subtle)]">{TEMPLATE_SOURCE[template].origin}</span>
        <BuildStatusBadge status={templateStatus(template)} />
      </span>
      <TemplateThumb template={template} mode={mode} />
      <div>
        <p className="font-display text-lg font-semibold text-[var(--color-text)]">{name}</p>
        {option && <p className="text-sm text-[var(--color-text-muted)]">{option.description}</p>}
      </div>
      <Link
        href={`/admin/templates/${template}`}
        className="mt-auto inline-flex h-10 items-center justify-center rounded-[var(--radius-full)] border border-[var(--color-border-strong)] px-4 text-sm font-medium text-[var(--color-text)] transition-colors hover:bg-[var(--color-border)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-link)]"
      >
        Open {name}
      </Link>
    </li>
  );
}
