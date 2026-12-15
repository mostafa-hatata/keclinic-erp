import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Dict } from "@/content/ar";
import { changelog } from "@/content/changelog";
import { featureCopy } from "@/content/features";
import { hasPage, href, type Locale, blogLocale, intlTag } from "@/lib/site";
import { featureGroups, featurePages } from "@/content/feature-pages";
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
        {/* Grouped like the Features menu so a doctor can scan four headings instead of a wall of cards. */}
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          {featureGroups.map((g, gi) => {
            const items = list.filter((f) => featurePages[f.id].group === g.key);
            const gc = g[l];
            return (
              <BlurFade key={g.key} delay={(gi % 2) * 0.06} className="h-full">
                <div className="card h-full p-6">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-lg font-semibold">{gc.name}</h3>
                    <span className="text-xs font-medium text-muted">{new Intl.NumberFormat(intlTag(l)).format(items.length)}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted">{gc.body}</p>
                  <ul className="mt-5 grid gap-1 sm:grid-cols-2">
                    {items.map((f) => {
                      const Icon = featureIcons[f.id];
                      return (
                        <li key={f.id}>
                          <Link href={href(l, `/features/${f.id}`)} title={f.title} className="group flex items-center gap-2.5 rounded-xl px-2 py-2 text-sm font-medium transition hover:bg-brand-50">
                            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-100 text-brand-800 transition group-hover:bg-brand-600 group-hover:text-white"><Icon className="size-4" /></span>
                            <span className="min-w-0">{f.eyebrow}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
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
