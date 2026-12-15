import Link from "next/link";
import { BriefcaseMedical, Crosshair, Megaphone, MessageCircle } from "lucide-react";
import type { Dict } from "@/content/ar";
import { categories, partners, readingMinutes, type CategoryKey, type Post } from "@/content/blog";
import { formatDate } from "@/lib/format";
import { href, type Locale, blogLocale } from "@/lib/site";
import { cn } from "@/lib/cn";

const art: Record<CategoryKey, { icon: typeof Megaphone; glow: string }> = {
  "clinic-management": { icon: BriefcaseMedical, glow: "bg-brand-500/35" },
  whatsapp: { icon: MessageCircle, glow: "bg-emerald-500/35" },
  "ad-tracking": { icon: Crosshair, glow: "bg-indigo-500/40" },
  "clinic-marketing": { icon: Megaphone, glow: "bg-fuchsia-500/35" },
};

/** Light-weight cover drawn in CSS (no image to download): category colour, icon and sister brand. */
function Cover({ p, l, big }: { p: Post; l: Locale; big: boolean }) {
  const a = art[p.category];
  const Icon = a.icon;
  const partner = p.partner ? partners[p.partner] : undefined;
  const bl = blogLocale(l);
  return (
    <div aria-hidden className={cn("relative overflow-hidden bg-ink text-white", big ? "aspect-[16/9] lg:aspect-auto lg:w-2/5" : "aspect-[16/7]")}>
      <div className="grid-bg absolute inset-0 opacity-70" />
      <div className={cn("absolute -end-10 -top-16 size-56 rounded-full blur-3xl", a.glow)} />
      <div className="relative flex h-full flex-col justify-between p-5">
        <span className="grid size-11 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/15 backdrop-blur"><Icon className="size-5.5 text-brand-200" /></span>
        <span className="flex items-center justify-between gap-3 text-xs text-white/60">
          <span>{categories[p.category][bl].name}</span>
          {partner && <span dir="ltr" className="rounded-full bg-white/10 px-2.5 py-0.5 font-medium text-white/85">× {partner.name}</span>}
        </span>
      </div>
    </div>
  );
}

/** `level` 2 where the cards sit right under the page h1 (blog index), 3 under a section heading. */
export function PostCard({ p, d, big = false, level = 3 }: { p: Post; d: Dict; big?: boolean; level?: 2 | 3 }) {
  const l = d.locale as Locale;
  const H = level === 2 ? "h2" : "h3";
  const bl = blogLocale(l);
  const c = p[bl];
  return (
    <article className={cn("card group relative flex h-full flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg", big && "lg:flex-row")}>
      <Cover p={p} l={l} big={big} />
      <div className={cn("flex flex-1 flex-col p-5", big && "lg:justify-center lg:p-10")}>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <Link href={href(l, `/blog/category/${p.category}`)} className="relative z-10 rounded-full bg-brand-50 px-2.5 py-0.5 font-medium text-brand-800 hover:bg-brand-100">{categories[p.category][bl].name}</Link>
          <time dateTime={p.date}>{formatDate(p.date, l)}</time>
          <span aria-hidden>·</span>
          <span>{d.blog.minRead(readingMinutes(c.body, bl))}</span>
        </div>
        <H className={cn("mt-3 font-semibold leading-snug tracking-tight", big ? "text-2xl sm:text-3xl" : "text-lg")}>
          <Link href={href(l, `/blog/${p.slug}`)} className="after:absolute after:inset-0">{c.title}</Link>
        </H>
        <p className={cn("mt-2 text-sm leading-relaxed text-muted", !big && "line-clamp-3")}>{c.description}</p>
        {big && <span className="btn-brand mt-6 w-fit">{d.blog.read}</span>}
      </div>
    </article>
  );
}
