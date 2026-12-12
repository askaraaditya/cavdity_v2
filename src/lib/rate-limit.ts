/**
 * In-memory sliding-window rate limiter, keyed by an arbitrary string
 * (typically an IP address). Shared by /api/contact and the admin login
 * action instead of each maintaining its own copy.
 *
 * This is intentionally simple and single-instance: state is not shared
 * across serverless regions/instances, and resets on server restart. For
 * a multi-instance deploy, replace the Map with a shared store (e.g.
 * Upstash Redis) behind the same `check()` interface.
 *
 * Previous versions of this logic (duplicated in two files) never
 * evicted entries for keys that stopped making requests, so the Map grew
 * by one entry per unique IP ever seen, for the lifetime of the process.
 * This version caps the map size and sweeps stale entries when the cap
 * is hit, so memory use stays bounded.
 */

interface RateLimiterOptions {
  windowMs: number;
  max: number;
  /** Hard cap on tracked keys before a sweep is forced. */
  maxTrackedKeys?: number;
}

export function createRateLimiter({ windowMs, max, maxTrackedKeys = 5000 }: RateLimiterOptions) {
  const hits = new Map<string, number[]>();

  function sweep(now: number) {
    for (const [key, timestamps] of hits) {
      const fresh = timestamps.filter((t) => now - t < windowMs);
      if (fresh.length === 0) {
        hits.delete(key);
      } else {
        hits.set(key, fresh);
      }
    }
  }

  return {
    /** Returns true if `key` has exceeded the allowed rate. */
    check(key: string): boolean {
      const now = Date.now();

      if (hits.size > maxTrackedKeys) {
        sweep(now);
      }

      const timestamps = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
      timestamps.push(now);
      hits.set(key, timestamps);

      return timestamps.length > max;
    },
  };
}
