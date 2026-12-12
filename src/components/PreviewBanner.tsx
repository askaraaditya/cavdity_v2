import Link from "next/link";
import { Eye } from "lucide-react";
import { endAppearancePreview } from "@/lib/actions/appearance";

/**
 * Shown only to a signed-in admin who is looking at an UNSAVED appearance
 * (see getResolvedAppearance). It carries its own admin-scope tokens so it
 * looks the same whichever look is being previewed. Visitors never receive
 * this markup.
 */
export function PreviewBanner() {
  return (
    <div
      data-scope="admin"
      data-theme="default"
      data-components="glass"
      data-accent="blue"
      role="region"
      aria-label="Appearance preview"
      className="theme-scope fixed inset-x-3 bottom-3 z-[80] mx-auto flex max-w-xl flex-wrap items-center justify-between gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)] shadow-[var(--shadow-glass)]"
    >
      <p className="flex items-center gap-2 font-medium">
        <Eye className="h-4 w-4 shrink-0 text-link" aria-hidden="true" />
        Previewing unsaved appearance. Visitors still see the saved look.
      </p>
      <div className="flex items-center gap-2">
        <Link href="/admin/appearance" className="ui-btn-secondary rounded-full px-4 py-2 text-sm">
          Back to editor
        </Link>
        <form action={endAppearancePreview}>
          <button type="submit" className="ui-btn-primary rounded-full px-4 py-2 text-sm">
            Exit preview
          </button>
        </form>
      </div>
    </div>
  );
}
