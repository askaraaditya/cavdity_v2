import Link from "next/link";
import { TEMPLATE_OPTIONS } from "@/lib/appearance";
import { SLOT_KIND_LABELS, slotStatus, type ReferenceSlot } from "@/lib/template-registry";
import { TemplateThumb } from "@/components/admin/TemplateThumb";
import { BuildStatusBadge } from "@/components/admin/manager/BuildStatusBadge";

/**
 * One page of the reference PDF. A page that became a template shows that
 * template's thumbnail and opens its manager page; a page that did not shows
 * what it is and says so (NOT STARTED, or "Not a template" for a photograph).
 */
export function TemplateSlotCard({ slot, mode }: { slot: ReferenceSlot; mode: "light" | "dark" }) {
  const status = slotStatus(slot);
  const template = slot.template;
  const name = template ? (TEMPLATE_OPTIONS.find((option) => option.value === template)?.label ?? template) : null;

  const heading = (
    <span className="flex items-center justify-between gap-2">
      <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-text-subtle)]">
        Page {slot.page} · {SLOT_KIND_LABELS[slot.kind]}
      </span>
      {status ? <BuildStatusBadge status={status} /> : <span className="text-[0.6875rem] font-medium text-[var(--color-text-subtle)]">Not a template</span>}
    </span>
  );

  if (!template || !name) {
    return (
      <li className="flex min-h-40 flex-col gap-3 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-strong)] p-4">
        {heading}
        <p className="text-sm text-[var(--color-text-muted)]">{slot.shows}</p>
        <p className="mt-auto text-xs text-[var(--color-text-subtle)]">
          {slot.kind === "photo" ? "A photograph carries no design. It belongs in the profile photo or the media library." : "No template has been built from this page."}
        </p>
      </li>
    );
  }

  return (
    <li className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      {heading}
      <TemplateThumb template={template} mode={mode} />
      <div>
        <p className="font-display text-lg font-semibold text-[var(--color-text)]">{name}</p>
        <p className="text-sm text-[var(--color-text-muted)]">{slot.shows}</p>
      </div>
      <Link
        href={`/admin/templates/${template}`}
        className="mt-auto inline-flex h-10 items-center justify-center rounded-[var(--radius-full)] border border-[var(--color-border-strong)] px-4 text-sm font-medium text-[var(--color-text)] transition-colors hover:bg-[var(--color-border)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-link)]"
      >
        Open {name}
        <span className="sr-only">, page {slot.page}</span>
      </Link>
    </li>
  );
}
