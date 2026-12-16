import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { DIRECTORY_PATH } from "@/lib/directory/paths";
import { isLocale } from "@/lib/locale";

/** Serve this request in `lang` (the page reads the lang cookie), and optionally remember it for the patient. */
function withLang(req: NextRequest, lang: string, remember: boolean) {
  const headers = new Headers(req.headers);
  const others = (req.headers.get("cookie") ?? "")
    .split(";")
    .map((c) => c.trim())
    .filter((c) => c && !c.startsWith("lang="));
  headers.set("cookie", [...others, `lang=${lang}`].join("; "));
  const res = NextResponse.next({ request: { headers } });
  if (remember) res.cookies.set("lang", lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return res;
}

const PUBLIC = ["/clinics", "/sitemap.xml", "/sign-in", "/sign-up", "/api/auth", "/api/health", "/api/v1", "/api/integrations", "/api/payments", "/pay", "/suspended", "/book", "/p", "/s", "/site", "/r", "/f", "/go", "/v", "/lab"];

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
  const dirLang = DIRECTORY_PATH.exec(pathname)?.[1];
  const isPublic = !!dirLang || PUBLIC.some((p) => pathname === p || pathname.startsWith(p + "/"));

  if (!isPublic && !getSessionCookie(req)) {
    const url = req.nextUrl.clone();
    url.pathname = "/sign-in";
    url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  // the directory's language comes from its URL; a patient who goes on to book keeps it (?lang= on /book)
  if (dirLang) return withLang(req, dirLang, false);
  const askedLang = req.nextUrl.searchParams.get("lang");
  if (askedLang && isLocale(askedLang) && pathname.startsWith("/book/")) return withLang(req, askedLang, true);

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
