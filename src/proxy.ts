import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { PREVIEW_MODE_HEADER, PREVIEW_TEMPLATE_HEADER } from "@/lib/preview-route";

/**
 * Runs on every request matched by `config.matcher` below. Any route under
 * /admin except /admin/login requires a valid session; anonymous visitors
 * are bounced to the login page with a `callbackUrl` so they land back
 * where they were headed after signing in.
 *
 * `auth` is the full one from src/auth.ts, which checks the device's row in
 * `admin_sessions`: a device signed out from the Security page is refused here
 * too, not only inside a page or action. This file runs on the Node.js runtime
 * (Next.js 16 proxy), so reading the database is allowed.
 *
 * /preview/<template> (the Template Manager's previews) needs the same
 * session. For a signed-in admin the proxy writes the template and colour
 * mode of the URL into two request headers; on every other matched route it
 * removes them, so a header sent by a client never reaches the page.
 */
export default auth((request) => {
  const { pathname } = request.nextUrl;
  const isLoginPage = pathname === "/admin/login";
  const isPreview = pathname.startsWith("/preview/");
  const isLoggedIn = !!request.auth;

  if (isPreview) {
    if (!isLoggedIn) {
      const loginUrl = new URL("/admin/login", request.nextUrl.origin);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
    const headers = new Headers(request.headers);
    headers.set(PREVIEW_TEMPLATE_HEADER, pathname.split("/")[2] ?? "");
    const mode = request.nextUrl.searchParams.get("mode");
    if (mode) headers.set(PREVIEW_MODE_HEADER, mode);
    else headers.delete(PREVIEW_MODE_HEADER);
    return NextResponse.next({ request: { headers } });
  }

  const cleaned = new Headers(request.headers);
  cleaned.delete(PREVIEW_TEMPLATE_HEADER);
  cleaned.delete(PREVIEW_MODE_HEADER);

  if (!isLoggedIn && !isLoginPage) {
    const loginUrl = new URL("/admin/login", request.nextUrl.origin);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isLoggedIn && isLoginPage) {
    return NextResponse.redirect(new URL("/admin", request.nextUrl.origin));
  }

  return NextResponse.next({ request: { headers: cleaned } });
});

export const config = {
  matcher: ["/admin", "/admin/:path*", "/preview/:path*"],
};
