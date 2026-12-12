/**
 * The one place that reads deployment settings from the environment.
 *
 * Every function reads `process.env` when it is called, never when the module
 * loads, so a changed `.env.local` (or a changed variable on the host) is picked
 * up by the next request after the server restarts, with no code change. The
 * functions only ever report what is configured; nothing here logs or returns
 * a secret to a visitor.
 */

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

/** Cloudinary cloud names are lower-case letters, digits, hyphens and underscores. */
const CLOUD_NAME_PATTERN = /^[a-z0-9][a-z0-9_-]{0,62}$/i;
const API_KEY_PATTERN = /^\d{6,30}$/;

/**
 * `CLOUDINARY_URL` is the single value Cloudinary's dashboard hands out
 * (`cloudinary://<api key>:<api secret>@<cloud name>`). It wins when set; the three
 * separate variables remain supported so an existing setup keeps working.
 */
function fromCloudinaryUrl(value: string): CloudinaryConfig | null {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "cloudinary:") return null;
  const apiKey = decodeURIComponent(url.username);
  const apiSecret = decodeURIComponent(url.password);
  const cloudName = url.hostname;
  if (!API_KEY_PATTERN.test(apiKey) || !apiSecret || !CLOUD_NAME_PATTERN.test(cloudName)) return null;
  return { cloudName, apiKey, apiSecret };
}

/** The Cloudinary credentials in use, or null when none are set or the value is malformed. */
export function getCloudinaryConfig(): CloudinaryConfig | null {
  const combined = process.env.CLOUDINARY_URL?.trim();
  if (combined) return fromCloudinaryUrl(combined);

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

export function isCloudinaryConfigured(): boolean {
  return getCloudinaryConfig() !== null;
}

/** Hosts that never count as the public address of the site. */
const LOCAL_HOST_PATTERN = /^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)(:\d+)?$/i;

function toOrigin(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withProtocol);
    if (LOCAL_HOST_PATTERN.test(url.host)) return null;
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * The public address of the site, used for canonical links, the sitemap, the
 * share image and structured data. First match wins:
 *   1. NEXT_PUBLIC_SITE_URL or SITE_URL (set it when you add a custom domain)
 *   2. AUTH_URL or NEXTAUTH_URL, unless it points at localhost
 *   3. VERCEL_PROJECT_PRODUCTION_URL, which Vercel sets on its own
 *   4. the address in src/lib/site-config.ts
 */
export function getSiteUrl(fallback: string): string {
  return (
    toOrigin(process.env.NEXT_PUBLIC_SITE_URL) ??
    toOrigin(process.env.SITE_URL) ??
    toOrigin(process.env.AUTH_URL) ??
    toOrigin(process.env.NEXTAUTH_URL) ??
    toOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL) ??
    fallback.replace(/\/+$/, "")
  );
}

/**
 * Extra hosts the Asset Manager may import files from, on top of the built-in
 * list in src/lib/assets/remote.ts. Comma separated, host names only.
 */
export function getExtraAssetHosts(): string[] {
  return (process.env.ASSET_CDN_HOSTS ?? "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter((host) => /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(host));
}

/**
 * The secret that signs admin sessions and seals the stored two-step secrets.
 * `AUTH_SECRET`, or `NEXTAUTH_SECRET` under its older name. Null when neither is set.
 */
export function getAuthSecret(): string | null {
  const value = (process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET)?.trim();
  return value ? value : null;
}

/** The address the admin is served from, as configured (`AUTH_URL` or `NEXTAUTH_URL`), or null. */
export function getAuthUrl(): string | null {
  const value = (process.env.AUTH_URL ?? process.env.NEXTAUTH_URL)?.trim();
  return value ? value : null;
}
