import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, Clock3, ExternalLink } from "lucide-react";
import type { Dict } from "@/content/ar";
import { categories, partners, readingMinutes, relatedPosts, renderBody, type Post } from "@/content/blog";
import { article, faqPage } from "@/lib/schema";
import { formatDate } from "@/lib/format";
import { appLinks, DEMO_URL, href, SITE_URL, waLink, type Locale, blogLocale } from "@/lib/site";
import { Faq } from "@/components/site/faq";
import { Shell } from "@/components/site/shell";
import { PostCard } from "./post-card";

/** One article: breadcrumbs, title and meta, table of contents, body, FAQ, sister-product box, CTA, related. */
export function PostPage({ d, p }: { d: Dict; p: Post }) {
  const l = d.locale as Locale;
  const bl = blogLocale(l);
  const b = d.blog;
  const c = p[bl];
  const cat = categories[p.category][bl];
  const partner = p.partner ? partners[p.partner] : undefined;
  const path = `/blog/${p.slug}`;
  const { html, toc } = renderBody(c.body, SITE_URL);
  const minutes = readingMinutes(c.body, bl);
  const words = c.body.split(/\s+/).filter(Boolean).length;
  const Arrow = d.dir === "rtl" ? ArrowLeft : ArrowRight;
  const ld = [
    article({ l, path, title: c.title, description: c.description, date: p.date, updated: p.updated, section: cat.name, words, mentions: partner ? [{ name: partner.name, url: partner.url }] : undefined }),
    ...(c.faq?.length ? [faqPage(c.faq)] : []),
  ];
  return (
    <Shell d={d} path={path} crumbs={[{ name: b.eyebrow, path: "/blog" }, { name: cat.name, path: `/blog/category/${p.category}` }, { name: c.title, path }]} ld={ld}>
      <header className="relative overflow-hidden bg-ink pb-14 pt-32 text-white sm:pt-36">
        <div aria-hidden className="grid-bg mask-radial absolute inset-0" />
        <div aria-hidden className="absolute -top-40 start-1/2 h-[26rem] w-[40rem] -translate-x-1/2 rounded-full bg-brand-500/15 blur-3xl rtl:translate-x-1/2" />
        <div className="container-x relative max-w-3xl">
          <nav aria-label="breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-white/50">
            <Link href={href(l, "/")} className="hover:text-white">{b.home}</Link>
            <span aria-hidden>/</span>
            <Link href={href(l, "/blog")} className="hover:text-white">{b.eyebrow}</Link>
            <span aria-hidden>/</span>
            <Link href={href(l, `/blog/category/${p.category}`)} className="hover:text-white">{cat.name}</Link>
          </nav>
          <h1 className="mt-5 text-3xl font-semibold leading-tight tracking-tight text-balance sm:text-4xl lg:text-[2.6rem]">{c.title}</h1>
          <p className="mt-4 text-base leading-relaxed text-white/60 sm:text-lg">{c.description}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-white/55">
            <span>{b.by}</span>
            <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-3.5" />{b.published} <time dateTime={p.date}>{formatDate(p.date, l)}</time></span>
            {p.updated && p.updated !== p.date && (
              <span>{b.updated} <time dateTime={p.updated}>{formatDate(p.updated, l)}</time></span>
            )}
            <span className="inline-flex items-center gap-1.5"><Clock3 className="size-3.5" />{b.minRead(minutes)}</span>
          </div>
        </div>
      </header>

      <div className="container-x grid gap-10 py-14 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-14">
        <div className="min-w-0 max-w-3xl">
          {toc.length > 2 && (
            <details className="card mb-8 p-5 lg:hidden" open>
              <summary className="cursor-pointer text-sm font-semibold">{b.toc}</summary>
              <ol className="mt-3 space-y-1.5 text-sm">
                {toc.map((t) => <li key={t.id}><a href={`#${t.id}`} className="text-muted hover:text-ink">{t.text}</a></li>)}
              </ol>
            </details>
          )}
          <article className="prose-kc" dangerouslySetInnerHTML={{ __html: html }} />

          {c.faq && c.faq.length > 0 && (
            <section className="mt-14">
              <h2 className="mb-5 text-2xl font-semibold tracking-tight" id="faq">{b.faq}</h2>
              <Faq items={c.faq} />
            </section>
          )}

          {partner && (
            <aside className="mt-12 overflow-hidden rounded-3xl border border-line bg-white">
              <div className={`h-1.5 bg-gradient-to-r ${partner.tone}`} />
              <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
                <span className={`grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-sm font-bold text-white ${partner.tone}`} dir="ltr">{partner.name.slice(0, 2).toUpperCase()}</span>
                <div className="flex-1">
                  <p className="text-xs font-medium text-muted">{b.partner(partner.name)}</p>
                  <p className="mt-1 text-sm leading-relaxed">{partner[bl]}</p>
                </div>
                <a href={partner.url} target="_blank" rel="noopener" className="btn-outline shrink-0">
                  {b.partnerCta(partner.name)}
                  <ExternalLink className="size-4" />
                </a>
              </div>
            </aside>
          )}

          <aside className="mt-8 rounded-3xl bg-ink p-8 text-white">
            <p className="text-xl font-semibold">{b.ctaTitle}</p>
            <p className="mt-1 text-sm text-white/60">{b.ctaSub}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href={appLinks.signUp} className="btn-brand">{d.common.startFree}<Arrow className="size-4" /></a>
              <a href={DEMO_URL} target="_blank" rel="noopener" className="btn-ghost-dark">{d.common.bookDemo}</a>
              <a href={waLink(d.common.waHello)} target="_blank" rel="noopener" className="btn-ghost-dark">{d.common.whatsapp}</a>
            </div>
          </aside>
        </div>

        {toc.length > 2 && (
          <nav aria-label={b.toc} className="hidden lg:block">
            <div className="sticky top-28">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">{b.toc}</p>
              <ol className="mt-3 space-y-2 border-s border-line text-sm">
                {toc.map((t) => (
                  <li key={t.id}><a href={`#${t.id}`} className="-ms-px block border-s border-transparent ps-3 text-muted transition hover:border-brand-500 hover:text-ink">{t.text}</a></li>
                ))}
                {c.faq?.length ? <li><a href="#faq" className="-ms-px block border-s border-transparent ps-3 text-muted transition hover:border-brand-500 hover:text-ink">{b.faq}</a></li> : null}
              </ol>
            </div>
          </nav>
        )}
      </div>

      <section className="border-t border-line bg-white py-16">
        <div className="container-x">
          <h2 className="text-2xl font-semibold tracking-tight">{b.related}</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {relatedPosts(p).map((r) => <PostCard key={r.slug} p={r} d={d} />)}
          </div>
        </div>
      </section>
    </Shell>
  );
}
