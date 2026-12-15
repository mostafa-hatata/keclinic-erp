import Link from "next/link";
import { Rss } from "lucide-react";
import type { Dict } from "@/content/ar";
import { categories, categoryKeys, posts as allPosts, postsIn, type CategoryKey } from "@/content/blog";
import { blog } from "@/lib/schema";
import { href, type Locale, blogLocale } from "@/lib/site";
import { cn } from "@/lib/cn";
import { PageHero } from "@/components/site/page-hero";
import { Shell } from "@/components/site/shell";
import { CtaBand } from "@/components/site/cta-band";
import { PostCard } from "./post-card";

/** /blog and /blog/category/<key>: hero with category chips, a featured article, then the list. */
export function BlogIndex({ d, category }: { d: Dict; category?: CategoryKey }) {
  const l = d.locale as Locale;
  const bl = blogLocale(l);
  const b = d.blog;
  const list = category ? postsIn(category) : allPosts;
  const featured = category ? undefined : list.find((p) => p.featured) ?? list[0];
  const rest = featured ? list.filter((p) => p !== featured) : list;
  const path = category ? `/blog/category/${category}` : "/blog";
  const cat = category ? categories[category][bl] : undefined;
  const crumbs = [{ name: b.eyebrow, path: "/blog" }, ...(cat ? [{ name: cat.name, path }] : [])];
  const chip = "rounded-full border px-4 py-2 text-sm transition";
  return (
    <Shell d={d} path={path} crumbs={crumbs} ld={[blog(l, cat ? cat.name : b.title, cat ? cat.description : b.sub, path)]}>
      <PageHero eyebrow={cat ? b.eyebrow : b.eyebrow} title={cat ? cat.name : b.title} sub={cat ? cat.description : b.sub}>
        <nav aria-label={b.eyebrow} className="mx-auto mt-10 flex max-w-3xl flex-wrap justify-center gap-2">
          <Link href={href(l, "/blog")} aria-current={!category ? "page" : undefined} className={cn(chip, !category ? "border-brand-300 bg-brand-400 text-ink" : "border-white/10 bg-white/5 text-white/75 hover:bg-white/10 hover:text-white")}>
            {b.all} <span className="opacity-60">({allPosts.length})</span>
          </Link>
          {categoryKeys.map((k) => (
            <Link key={k} href={href(l, `/blog/category/${k}`)} aria-current={category === k ? "page" : undefined} className={cn(chip, category === k ? "border-brand-300 bg-brand-400 text-ink" : "border-white/10 bg-white/5 text-white/75 hover:bg-white/10 hover:text-white")}>
              {categories[k][bl].name} <span className="opacity-60">({postsIn(k).length})</span>
            </Link>
          ))}
        </nav>
      </PageHero>
      <section className="container-x py-16 sm:py-20">
        {featured && (
          <div className="mb-10">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-brand-700">{b.featured}</p>
            <PostCard p={featured} d={d} big level={2} />
          </div>
        )}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((p) => (
            <PostCard key={p.slug} p={p} d={d} level={2} />
          ))}
        </div>
        <a href={href(l, "/blog/rss.xml")} className="mt-10 inline-flex items-center gap-2 text-sm text-muted hover:text-ink">
          <Rss className="size-4" />
          {b.rss}
        </a>
      </section>
      <CtaBand d={d} title={b.ctaTitle} sub={b.ctaSub} />
    </Shell>
  );
}
