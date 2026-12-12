import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Removes the "X-Powered-By: Next.js" response header — minor
  // information disclosure (tells an attacker what framework to target
  // known CVEs for), no functional reason to keep it.
  poweredByHeader: false,

  experimental: {
    serverActions: {
      // Server Actions always accept requests whose Origin matches the
      // Host (or X-Forwarded-Host). allowedOrigins only ADDS extra trusted
      // origins, so these localhost entries are for local development
      // tooling and must never be trusted in production: verified that
      // with them present, a request carrying "Origin: http://localhost:3000"
      // could invoke an authenticated delete action in a production build.
      allowedOrigins:
        process.env.NODE_ENV === "production"
          ? undefined
          : ["localhost:3100", "localhost:3000"],
    },
  },

  async headers() {
    return [
      {
        // Applies to every route, including /admin.
        source: "/:path*",
        headers: [
          {
            // Clickjacking protection. Verified this was a real, exploitable
            // gap before adding this: a third-party origin could load
            // /admin/login inside an iframe with the real login form intact
            // (confirmed via a live cross-origin iframe test), which is the
            // precondition for a clickjacking attack (overlay invisible
            // buttons on top of the real login form). DENY blocks framing
            // entirely; this site has no legitimate reason to be embedded.
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            // Modern equivalent of X-Frame-Options, takes precedence in
            // browsers that support it; kept alongside X-Frame-Options for
            // older browsers that don't.
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none';",
          },
          {
            // Prevents the browser from trying to guess ("sniff") a
            // different MIME type than what the server declared, which
            // can be abused to execute a file as a script when it was
            // served as e.g. a text/plain upload.
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            // Limits how much of the current page's URL is sent as a
            // Referer header to other origins (e.g. when a visitor clicks
            // an external link out of the site).
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            // Tells browsers to use https only for this host for a year, so a
            // sign-in cannot be downgraded to http by someone on the network.
            // Browsers ignore it over plain http, so local development is
            // unaffected. Subdomains and the preload list are deliberately not
            // included: those are commitments for the whole domain, not this site.
            key: "Strict-Transport-Security",
            value: "max-age=31536000",
          },
          {
            // The site uses none of these browser features, so a script that
            // ends up on a page cannot ask for them either.
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
          },
        ],
      },
      {
        // The Template Manager's previews are shown inside the admin (an iframe of the same
        // origin), so they may be framed by this site and by nobody else. They are admin-only
        // (see src/proxy.ts) and are kept out of search results.
        source: "/preview/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self';" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      {
        // Files from the Asset Manager. A header from here overrides the same
        // key above (the last matching rule wins), and without this rule the
        // blanket policy above would replace the one the route sends. This
        // policy makes a served SVG or PNG inert even if it is opened in its
        // own tab: no fetch, no script, an opaque origin, and still no framing.
        source: "/api/assets/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "default-src 'none'; style-src 'unsafe-inline'; sandbox; frame-ancestors 'none';",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
