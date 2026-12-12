import { lookup as dnsLookup } from "node:dns/promises";
import { request as httpsRequest } from "node:https";
import { isIP } from "node:net";
import { ASSET_LIMITS } from "@/lib/assets/limits";

/**
 * Fetches one SVG or PNG file from an address the admin pasted, safely.
 *
 * An address that a person types is the classic way to make a server call
 * somewhere it should not (its own database, a cloud metadata service, another
 * machine on the same network). So the fetch is closed in from every side:
 *
 *   - https only, no login in the address, port 443 only
 *   - the host must be on a list (the icon libraries and CDNs below, plus the
 *     hosts the owner adds in ASSET_CDN_HOSTS); a bare IP address is never allowed
 *   - the name is resolved here and EVERY address must be public; the connection
 *     is then made to that exact address, so the name cannot change in between
 *   - redirects are followed by hand, a few at most, and each hop passes the
 *     same checks again
 *   - the size is capped while the body streams in, and the wait is capped
 *   - only image and text types are accepted; the body still goes through the
 *     SVG sanitiser or the PNG validator before anything is stored
 */

/** Hosts an admin may import from without any setting. Exact names only. */
export const DEFAULT_ASSET_HOSTS: readonly string[] = [
  "svgl.app",
  "thesvg.org",
  "www.thesvg.org",
  "bookofshapes.com",
  "www.bookofshapes.com",
  "cdn.simpleicons.org",
  "cdn.jsdelivr.net",
  "unpkg.com",
  "raw.githubusercontent.com",
];

const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 8000;
const MAX_URL_LENGTH = 2048;
const ACCEPTED_TYPES = new Set(["image/svg+xml", "image/png", "text/plain", "text/xml", "application/xml", "application/octet-stream"]);

export type RemoteResult =
  | { ok: true; bytes: Uint8Array; contentType: string; finalUrl: string }
  | { ok: false; message: string };

export interface ResolvedAddress {
  address: string;
  family: 4 | 6;
}

/** The two things that touch the network, so tests can stand in for them. */
export interface RemoteDeps {
  resolve(host: string): Promise<ResolvedAddress[]>;
  get(url: URL, pinned: ResolvedAddress, signal: AbortSignal): Promise<{ status: number; headers: Record<string, string | string[] | undefined>; body: AsyncIterable<Uint8Array> }>;
}

// ---- addresses --------------------------------------------------------------

function ipv4Parts(address: string): number[] | null {
  const parts = address.split(".").map(Number);
  return parts.length === 4 && parts.every((part) => Number.isInteger(part) && part >= 0 && part <= 255) ? parts : null;
}

/** True only for an address that belongs to the public internet. */
export function isPublicAddress(address: string): boolean {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
  const text = mapped?.[1] ?? address;
  if (isIP(text) === 4) {
    const parts = ipv4Parts(text);
    if (!parts) return false;
    const [a = 0, b = 0, c = 0] = parts;
    if (a === 0 || a === 10 || a === 127) return false; // this network, private, loopback
    if (a === 100 && b >= 64 && b <= 127) return false; // carrier-grade NAT
    if (a === 169 && b === 254) return false; // link local, cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return false; // private
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return false; // protocol assignments, documentation
    if (a === 192 && b === 168) return false; // private
    if (a === 198 && (b === 18 || b === 19)) return false; // benchmarking
    if (a === 198 && b === 51 && c === 100) return false; // documentation
    if (a === 203 && b === 0 && c === 113) return false; // documentation
    if (a >= 224) return false; // multicast, reserved, broadcast
    return true;
  }
  if (isIP(text) === 6) {
    const lower = text.toLowerCase();
    if (lower === "::" || lower === "::1") return false;
    if (/^f[cd]/.test(lower)) return false; // unique local
    if (/^fe[89ab]/.test(lower)) return false; // link local
    if (/^ff/.test(lower)) return false; // multicast
    if (lower.startsWith("2001:db8")) return false; // documentation
    if (/^(?:64:ff9b|2002):/.test(lower)) return false; // translation and 6to4 can wrap a private address
    return true;
  }
  return false;
}

// ---- the address of the file -------------------------------------------------

export function validateRemoteUrl(input: string, extraHosts: readonly string[] = []): { ok: true; url: URL } | { ok: false; message: string } {
  const trimmed = input.trim();
  if (trimmed === "" || trimmed.length > MAX_URL_LENGTH) return { ok: false, message: "Enter the address of an SVG or PNG file." };
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return { ok: false, message: "That is not a web address." };
  }
  if (url.protocol !== "https:") return { ok: false, message: "Only https addresses can be imported." };
  if (url.username !== "" || url.password !== "") return { ok: false, message: "An address with a login in it cannot be imported." };
  if (url.port !== "" && url.port !== "443") return { ok: false, message: "Only the standard https port can be used." };
  const host = url.hostname.toLowerCase();
  if (isIP(host) !== 0 || host.startsWith("[")) return { ok: false, message: "An IP address cannot be imported. Use the library's own address." };
  const allowed = new Set([...DEFAULT_ASSET_HOSTS, ...extraHosts]);
  if (!allowed.has(host)) {
    return { ok: false, message: `${host} is not on the list of hosts files can be imported from. Download the file and upload it instead, or ask the owner to add the host to ASSET_CDN_HOSTS.` };
  }
  return { ok: true, url };
}

// ---- the real network --------------------------------------------------------

export const NETWORK: RemoteDeps = {
  async resolve(host) {
    const records = await dnsLookup(host, { all: true, verbatim: true });
    return records.filter((record): record is ResolvedAddress => record.family === 4 || record.family === 6);
  },
  get(url, pinned, signal) {
    return new Promise((resolve, reject) => {
      const req = httpsRequest(
        url,
        {
          method: "GET",
          signal,
          headers: { accept: "image/svg+xml,image/png,text/plain;q=0.5", "user-agent": "portfolio-asset-import/1" },
          // The connection goes to the address checked above, whatever the name says now.
          lookup: (_host, options, callback) => {
            if (options && typeof options === "object" && "all" in options && options.all) callback(null, [{ address: pinned.address, family: pinned.family }]);
            else (callback as (error: Error | null, address: string, family: number) => void)(null, pinned.address, pinned.family);
          },
        },
        (response) => {
          resolve({ status: response.statusCode ?? 0, headers: response.headers, body: response });
        },
      );
      req.on("error", reject);
      req.end();
    });
  },
};

function headerText(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

async function readCapped(body: AsyncIterable<Uint8Array>, limit: number): Promise<Uint8Array | null> {
  const parts: Uint8Array[] = [];
  let total = 0;
  for await (const chunk of body) {
    total += chunk.length;
    if (total > limit) return null;
    parts.push(chunk);
  }
  const bytes = new Uint8Array(total);
  let at = 0;
  for (const part of parts) {
    bytes.set(part, at);
    at += part.length;
  }
  return bytes;
}

export async function fetchRemoteAsset(input: string, extraHosts: readonly string[] = [], deps: RemoteDeps = NETWORK): Promise<RemoteResult> {
  const checked = validateRemoteUrl(input, extraHosts);
  if (!checked.ok) return checked;

  const limit = Math.max(ASSET_LIMITS.sourceBytes, ASSET_LIMITS.pngBytes);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    let url = checked.url;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
      const addresses = await deps.resolve(url.hostname);
      const first = addresses[0];
      if (!first || addresses.some((record) => !isPublicAddress(record.address))) {
        return { ok: false, message: `${url.hostname} does not point at a public address, so it was not contacted.` };
      }
      const response = await deps.get(url, first, controller.signal);

      if (response.status >= 300 && response.status < 400) {
        const location = headerText(response.headers.location);
        if (!location) return { ok: false, message: "The server redirected without saying where." };
        const next = validateRemoteUrl(new URL(location, url).toString(), extraHosts);
        if (!next.ok) return { ok: false, message: `The file moved to an address that cannot be used. ${next.message}` };
        url = next.url;
        continue;
      }
      if (response.status !== 200) return { ok: false, message: `The server answered ${response.status}, not a file.` };

      const contentType = headerText(response.headers["content-type"]).split(";")[0]?.trim().toLowerCase() ?? "";
      if (!ACCEPTED_TYPES.has(contentType)) return { ok: false, message: `The server sent ${contentType || "an unknown type"}, not an SVG or PNG file.` };
      const declared = Number(headerText(response.headers["content-length"]));
      if (Number.isFinite(declared) && declared > limit) return { ok: false, message: "The file is too large." };
      const bytes = await readCapped(response.body, limit);
      if (!bytes) return { ok: false, message: "The file is too large." };
      if (bytes.length === 0) return { ok: false, message: "The file is empty." };
      return { ok: true, bytes, contentType, finalUrl: url.toString() };
    }
    return { ok: false, message: "The address redirected too many times." };
  } catch (error) {
    if (controller.signal.aborted) return { ok: false, message: "The server took too long to answer." };
    return { ok: false, message: error instanceof Error && error.name === "TypeError" ? "That is not a usable address." : "The file could not be fetched." };
  } finally {
    clearTimeout(timer);
  }
}
