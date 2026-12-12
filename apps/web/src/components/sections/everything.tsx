import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Dict } from "@/content/ar";
import { changelog } from "@/content/changelog";
import { featureCopy } from "@/content/features";
import { hasPage, href, type Locale, blogLocale } from "@/lib/site";
import { cn } from "@/lib/cn";
import { BlurFade } from "@/components/magic/blur-fade";
import { SectionHeading } from "@/components/site/section";
import { featureIcons } from "@/components/site/feature-icons";
import { formatDate } from "@/lib/format";

/** Home: every module from content/features.ts, then the latest changelog entries. */
export function Everything({ d }: { d: Dict }) {
  const l = d.locale as Locale;
  const bl = blogLocale(l);
  const e = d.everything;
  const Arrow = d.dir === "rtl" ? ArrowLeft : ArrowRight;
  const list = featureCopy(l);
  return (
    <section className="bg-canvas py-24 sm:py-28">
      <div className="container-x">
        <SectionHeading eyebrow={e.eyebrow} title={e.title(list.length)} sub={e.sub} />
        <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((f, i) => {
            const Icon = featureIcons[f.id];
            return (
              <BlurFade key={f.id} delay={(i % 3) * 0.04}>
                <Link href={href(l, `/features/${f.id}`)} className="card group flex h-full items-start gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
                  <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", f.status === "soon" ? "bg-violet-50 text-violet-700" : "bg-brand-100 text-brand-800")}>
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{f.eyebrow}</span>
                      {f.isNew ? <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">{d.common.new}</span> : null}
                    </span>
                    <span className="mt-1 block text-sm leading-relaxed text-muted">{f.title}</span>
                  </span>
                </Link>
              </BlurFade>
            );
          })}
        </div>
        {!hasPage(l, "/changelog") ? (
          <div className="mt-10 flex justify-center">
            <Link href={href(l, "/features")} className="btn-dark">{e.cta}</Link>
          </div>
        ) : (
        <div className="mt-10 grid gap-4 lg:grid-cols-[1fr_2fr]">
          <div>
            <h3 className="text-xl font-semibold tracking-tight">{e.latest}</h3>
            <Link href={href(l, "/changelog")} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800">
              {e.allUpdates}
              <Arrow className="size-4" />
            </Link>
            <Link href={href(l, "/features")} className="btn-dark mt-6 flex w-fit">{e.cta}</Link>
          </div>
          <ol className="grid gap-3 sm:grid-cols-3">
            {changelog.slice(0, 3).map((c) => (
              <li key={c[bl].title} className="card p-5">
                <time dateTime={c.date} className="text-xs text-muted">{formatDate(c.date, l)}</time>
                <p className="mt-1 font-semibold">{c[bl].title}</p>
                <p className="mt-1 line-clamp-3 text-sm text-muted">{c[bl].body}</p>
              </li>
            ))}
          </ol>
        </div>
        )}
      </div>
    </section>
  );
}
