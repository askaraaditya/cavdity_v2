import { auth } from "@/auth";
import { getAssetForServing } from "@/lib/queries/assets";
import { sanitizeSvg } from "@/lib/assets/svg-sanitize";

/**
 * Serves one asset from the Asset Manager: GET /api/assets/<slug>.
 *
 * Only PUBLISHED assets are public. A DRAFT is sent to a signed-in admin (so the
 * editor can preview it) and is never cached. An SVG is cleaned again before it
 * is sent, so even a row that was changed in the database cannot carry script out
 * of here. The headers make the file inert on its own: `nosniff` stops the
 * browser guessing another type, and the policy forbids every fetch and every
 * script, whether the file is shown in an <img> or opened in a tab.
 */

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const SAFE_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  "Cross-Origin-Resource-Policy": "same-origin",
} as const;

function notFound(): Response {
  return new Response("Not found", { status: 404, headers: { ...SAFE_HEADERS, "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" } });
}

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }): Promise<Response> {
  const { slug } = await context.params;
  if (!SLUG.test(slug) || slug.length > 48) return notFound();

  const asset = await getAssetForServing(slug);
  if (!asset) return notFound();

  const isDraft = asset.status !== "PUBLISHED";
  if (isDraft) {
    const session = await auth();
    if (!session?.user) return notFound();
  }

  const etag = `W/"${asset.updatedAt.getTime().toString(36)}"`;
  const cache = isDraft ? "private, no-store" : "public, max-age=300, stale-while-revalidate=86400";
  if (!isDraft && request.headers.get("if-none-match") === etag) {
    return new Response(null, { status: 304, headers: { ...SAFE_HEADERS, ETag: etag, "Cache-Control": cache } });
  }

  const headers = { ...SAFE_HEADERS, "Cache-Control": cache, ...(isDraft ? {} : { ETag: etag }) };

  if (asset.kind === "SVG") {
    const cleaned = asset.markup ? sanitizeSvg(asset.markup) : null;
    if (!cleaned?.ok) return notFound();
    return new Response(cleaned.markup, {
      status: 200,
      headers: { ...headers, "Content-Type": "image/svg+xml; charset=utf-8", "Content-Disposition": `inline; filename="${slug}.svg"` },
    });
  }

  if (!asset.data) return notFound();
  return new Response(Buffer.from(asset.data), {
    status: 200,
    headers: { ...headers, "Content-Type": "image/png", "Content-Disposition": `inline; filename="${slug}.png"` },
  });
}
