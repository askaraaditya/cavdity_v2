import { DEFAULT_ASSET_HOSTS } from "@/lib/assets/remote";
import { getExtraAssetHosts } from "@/lib/env";

/**
 * The hosts an address import may use: the built-in icon libraries and CDNs,
 * then the ones the owner added in ASSET_CDN_HOSTS. Shown to the admin so the
 * refusal of any other address is never a surprise.
 */
export function allowedAssetHosts(): string[] {
  return [...new Set([...DEFAULT_ASSET_HOSTS, ...getExtraAssetHosts()])].sort();
}
