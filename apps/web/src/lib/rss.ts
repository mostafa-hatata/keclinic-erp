import { blogLocale } from "@/lib/site";
import { getDict } from "@/content";
import { categories, posts } from "@/content/blog";
import { href, SITE_URL, type Locale } from "./site";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** RSS 2.0 feed of the blog in one language. */
export function rss(l: Locale) {
  const bl = blogLocale(l);
  const d = getDict(l);
  const self = `${SITE_URL}${href(l, "/blog/rss.xml")}`;
  const items = posts
    .map((p) => {
      const url = `${SITE_URL}${href(l, `/blog/${p.slug}`)}`;
      return `<item><title>${esc(p[bl].title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><pubDate>${new Date(`${p.date}T08:00:00Z`).toUTCString()}</pubDate><category>${esc(categories[p.category][bl].name)}</category><description>${esc(p[bl].description)}</description></item>`;
    })
    .join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${esc(d.blog.meta.title)}</title><link>${SITE_URL}${href(l, "/blog")}</link><description>${esc(d.blog.meta.description)}</description><language>${l}</language><atom:link href="${self}" rel="self" type="application/rss+xml"/>${items}</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
