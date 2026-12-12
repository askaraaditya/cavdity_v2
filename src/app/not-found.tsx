import { Button } from "@/components/ui/Button";
import { getSiteCopy } from "@/lib/queries/copy";

export default async function NotFound() {
  const { notFound } = await getSiteCopy();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      {notFound.code && (
        <p className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-link">{notFound.code}</p>
      )}
      <h1 className="mt-4 font-display text-3xl font-semibold sm:text-4xl">{notFound.title}</h1>
      <p className="mt-3 max-w-md text-[var(--color-text-muted)]">{notFound.body}</p>
      <Button href="/" className="mt-8">
        {notFound.button}
      </Button>
    </main>
  );
}
