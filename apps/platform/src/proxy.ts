import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

const PUBLIC = ["/sign-in", "/sign-up", "/api/auth", "/api/health", "/api/v1", "/api/integrations", "/api/payments", "/pay", "/suspended", "/book", "/p", "/s", "/site", "/r", "/f", "/go", "/v"];

/**
 * Host routing + optimistic auth check (the real check happens in requireClinic).
 *  - admin.<domain>/x  -> served from /admin/x
 *  - app.<domain>/admin -> 404 in production, so the admin area only lives on its own host
 */
export function proxy(req: NextRequest) {
  const host = (req.headers.get("host") ?? "").split(":")[0]!.toLowerCase();
  const adminHost = (process.env.ADMIN_HOST ?? "admin.localhost").toLowerCase();
  const isAdminHost = host === adminHost;
  const { pathname, search } = req.nextUrl;
  const isPublic = PUBLIC.some((p) => pathname === p || pathname.startsWith(p + "/"));

  if (!isPublic && !getSessionCookie(req)) {
    const url = req.nextUrl.clone();
    url.pathname = "/sign-in";
    url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  if (isAdminHost) {
    if (isPublic || pathname.startsWith("/admin")) return NextResponse.next();
    const url = req.nextUrl.clone();
    url.pathname = `/admin${pathname === "/" ? "" : pathname}`;
    return NextResponse.rewrite(url);
  }

  if (pathname.startsWith("/admin") && process.env.NODE_ENV === "production") {
    return new NextResponse("Not found", { status: 404 });
  }
  return NextResponse.next();
}

export const config = {
  // tutorials/: the how-to videos are public files (the page /tutorials still needs a session)
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|tutorials/).*)"],
};
