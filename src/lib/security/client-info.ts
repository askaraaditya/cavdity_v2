/**
 * What the sign-in code needs to know about the browser that is asking: where it
 * connects from (for rate limits) and which device it is (for the session list).
 * Pure so the same reading is used by the server action and by the Auth.js
 * `authorize` callback, which receives a plain `Request`.
 */

export interface ClientInfo {
  ip: string;
  userAgent: string | null;
}

/** First address of `x-forwarded-for`, which the host's proxy sets; "unknown" when absent. */
export function readClientInfo(headers: Pick<Headers, "get">): ClientInfo {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return {
    ip: forwarded ? forwarded.slice(0, 64) : "unknown",
    userAgent: headers.get("user-agent"),
  };
}
