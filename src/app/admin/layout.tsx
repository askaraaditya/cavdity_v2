import type { Metadata } from "next";
import { auth } from "@/auth";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { ToastProvider } from "@/components/admin/ToastProvider";
import { AdminSessionProvider } from "@/components/admin/AdminSessionProvider";

// Applies to every /admin/* route (child pages can override, but none
// currently need to). robots.txt also disallows /admin as a first line
// of defense; this noindex meta tag is the stronger signal for any URL
// a crawler may have already seen before robots.txt was added.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * The admin keeps one fixed look (light/dark follows the visitor's mode,
 * everything else is pinned) so changing the public site's appearance can
 * never restyle, or break the legibility of, the tool that edits it. The
 * attributes re-declare every design token for this subtree.
 */
const ADMIN_SCOPE = {
  "data-scope": "admin",
  "data-theme": "default",
  "data-components": "glass",
  "data-accent": "blue",
} as const;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  // The login page renders its own standalone layout (no sidebar). All
  // other /admin routes are already guaranteed a session by middleware,
  // but this is a second, independent check — defense in depth in case
  // middleware config ever drifts.
  if (!session?.user) {
    return (
      <div {...ADMIN_SCOPE} className="theme-scope min-h-screen">
        {children}
      </div>
    );
  }

  return (
    <div {...ADMIN_SCOPE} className="theme-scope flex min-h-screen flex-col bg-[var(--color-bg)] md:flex-row">
      <AdminSessionProvider>
        <ToastProvider>
          <AdminSidebar userName={session.user.name ?? session.user.email ?? "Admin"} userRole={session.user.role} />
          <main className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">{children}</main>
        </ToastProvider>
      </AdminSessionProvider>
    </div>
  );
}
