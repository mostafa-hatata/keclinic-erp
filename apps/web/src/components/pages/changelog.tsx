import Link from "next/link";
import type { Dict } from "@/content/ar";
import { changelog } from "@/content/changelog";
import { featureCopy } from "@/content/features";
import { formatDate } from "@/lib/format";
import { href, type Locale, blogLocale } from "@/lib/site";
import { featureIcons } from "@/components/site/feature-icons";
import { CtaBand } from "@/components/site/cta-band";
import { PageHero } from "@/components/site/page-hero";
import { Shell } from "@/components/site/shell";
import { Check } from "lucide-react";

/** /changelog: every release from content/changelog.ts, newest first, linked to its /features sections. */
export function ChangelogPage({ d }: { d: Dict }) {
  const l = d.locale as Locale;
  const bl = blogLocale(l);
  const c = d.changelog;
  const names = Object.fromEntries(featureCopy(l).map((f) => [f.id, f.eyebrow]));
  return (
    <Shell d={d} path="/changelog" crumbs={[{ name: c.eyebrow, path: "/changelog" }]}>
      <PageHero eyebrow={c.eyebrow} title={c.title} sub={c.sub} />
      <section className="container-x max-w-3xl py-16 sm:py-20">
        <ol className="relative space-y-10 border-s border-line ps-8">
          {changelog.map((e) => (
            <li key={e.date + e.en.title} className="relative">
              <span aria-hidden className="absolute -start-[2.4rem] top-1.5 size-3 rounded-full bg-brand-500 ring-4 ring-brand-100" />
              <time dateTime={e.date} className="text-xs font-medium text-muted">{formatDate(e.date, l)}</time>
              <h2 className="mt-1 text-xl font-semibold tracking-tight">{e[bl].title}</h2>
              <p className="mt-2 leading-relaxed text-muted">{e[bl].body}</p>
              {e[bl].points && (
                <ul className="mt-3 space-y-1.5 text-sm">
                  {e[bl].points!.map((pt) => (
                    <li key={pt} className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />{pt}</li>
                  ))}
                </ul>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                {e.features.map((id) => {
                  const Icon = featureIcons[id];
                  return (
                    <Link key={id} href={href(l, `/features/${id}`)} className="chip hover:border-brand-300 hover:bg-brand-50">
                      <Icon className="size-3.5" />
                      {names[id]}
                    </Link>
                  );
                })}
              </div>
            </li>
          ))}
        </ol>
      </section>
      <CtaBand d={d} />
    </Shell>
  );
}
