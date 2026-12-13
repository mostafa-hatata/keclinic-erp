import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

/** Only the public pages are meant for search engines; the app itself also sends noindex. */
export default function robots(): MetadataRoute.Robots {
  const base = env.appUrl.replace(/\/$/, "");
  return {
    rules: [{ userAgent: "*", allow: ["/ar/clinic", "/en/clinic", "/ru/clinic", "/de/clinic", "/site/"], disallow: ["/api/", "/book/", "/p/", "/s/"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
