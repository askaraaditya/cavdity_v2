import { Skeleton } from "@/components/admin/Skeleton";

/** Shown while any admin page is being fetched, so navigation never leaves a blank screen. */
export default function AdminLoading() {
  return (
    <div role="status" aria-busy="true" className="mx-auto max-w-5xl">
      <span className="sr-only">Loading</span>
      <Skeleton className="h-3 w-40" />
      <Skeleton className="mt-4 h-8 w-64" />
      <Skeleton className="mt-3 h-4 w-96 max-w-full" />
      <div className="mt-8 space-y-3">
        {[0, 1, 2].map((row) => (
          <Skeleton key={row} className="h-24 w-full rounded-[var(--radius-xl)]" />
        ))}
      </div>
    </div>
  );
}
