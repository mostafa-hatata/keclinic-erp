import { Marked, type Tokens } from "marked";
import { categories, categoryKeys, partners } from "./categories";
import { allPosts } from "./registry";
import type { CategoryKey, Post } from "./types";

export { categories, categoryKeys, partners };
export type { CategoryKey, Post };

type L = "ar" | "en";

const byDate = (a: Post, b: Post) => (b.updated ?? b.date).localeCompare(a.updated ?? a.date) || a.slug.localeCompare(b.slug);

export const posts: Post[] = [...allPosts].sort(byDate);

// Catch mistakes at build time rather than on the live site.
{
  const seen = new Set<string>();
  for (const p of posts) {
    if (seen.has(p.slug)) throw new Error(`Duplicate blog slug: ${p.slug}`);
    seen.add(p.slug);
    if (!/^[a-z0-9-]+$/.test(p.slug)) throw new Error(`Blog slug must be lowercase latin with dashes: ${p.slug}`);
    if (!categories[p.category]) throw new Error(`Unknown category ${p.category} in ${p.slug}`);
  }
}

export const getPost = (slug: string) => posts.find((p) => p.slug === slug);
export const postsIn = (c: CategoryKey) => posts.filter((p) => p.category === c);

/** Same category first, then shared partner, then the rest; never the post itself. */
export function relatedPosts(p: Post, n = 3) {
  const score = (x: Post) => (x.category === p.category ? 2 : 0) + (x.partner && x.partner === p.partner ? 1 : 0);
  return posts.filter((x) => x.slug !== p.slug).sort((a, b) => score(b) - score(a) || byDate(a, b)).slice(0, n);
}

/** Reading time from word count: Arabic reads a bit slower than English. */
export function readingMinutes(body: string, l: L) {
  const words = body.replace(/[#>*|`_\-[\]()]/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(2, Math.round(words / (l === "ar" ? 140 : 200)));
}

/** Heading id that keeps Arabic letters, so anchors stay readable in both languages. */
export function headingId(text: string) {
  return text
    .toLowerCase()
    .replace(/[*_`]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");
}

export type TocItem = { id: string; text: string };

/** Renders a post body to HTML (headings get ids; external links open in a new tab) and lists its H2s. */
export function renderBody(md: string, siteUrl: string): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];
  const m = new Marked({ gfm: true });
  m.use({
    renderer: {
      heading(this: { parser: { parseInline: (t: Tokens.Generic[]) => string } }, { tokens, depth, text }: Tokens.Heading) {
        const plain = text.replace(/\*\*/g, "");
        const id = headingId(plain);
        if (depth === 2) toc.push({ id, text: plain });
        return `<h${depth} id="${id}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
      },
      link(this: { parser: { parseInline: (t: Tokens.Generic[]) => string } }, { href, title, tokens }: Tokens.Link) {
        const inner = this.parser.parseInline(tokens);
        const external = /^https?:\/\//.test(href) && !href.startsWith(siteUrl);
        const t = title ? ` title="${title}"` : "";
        return external ? `<a href="${href}"${t} target="_blank" rel="noopener">${inner}</a>` : `<a href="${href}"${t}>${inner}</a>`;
      },
      table(this: { parser: { parseInline: (t: Tokens.Generic[]) => string } }, token: Tokens.Table) {
        const cell = (c: Tokens.TableCell, tag: "th" | "td") => `<${tag}>${this.parser.parseInline(c.tokens)}</${tag}>`;
        const head = `<tr>${token.header.map((c) => cell(c, "th")).join("")}</tr>`;
        const rows = token.rows.map((r) => `<tr>${r.map((c) => cell(c, "td")).join("")}</tr>`).join("");
        return `<div class="table-wrap"><table><thead>${head}</thead><tbody>${rows}</tbody></table></div>\n`;
      },
    },
  });
  const html = m.parse(md, { async: false }) as string;
  return { html, toc };
}
