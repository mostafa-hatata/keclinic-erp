import { ExternalLink, MessageCircle } from "lucide-react";
import type { Dict } from "@/content/ar";
import { integrationCategories, siteIntegrations } from "@/content/integrations";
import { waLink, type Locale } from "@/lib/site";
import { cn } from "@/lib/cn";
import { BlurFade } from "@/components/magic/blur-fade";
import { CtaBand } from "@/components/site/cta-band";
import { PageHero } from "@/components/site/page-hero";
import { Shell } from "@/components/site/shell";

const tone = { available: "bg-emerald-100 text-emerald-700", building: "bg-amber-100 text-amber-800", soon: "bg-violet-100 text-violet-700" } as const;

/** /integrations: only integrations that work today, by category. Anything not live yet stays in the data and is not shown. */
export function IntegrationsPage({ d }: { d: Dict }) {
  const l = d.locale as Locale;
  const t = d.integrationsPage;
  return (
    <Shell d={d} path="/integrations" crumbs={[{ name: t.eyebrow, path: "/integrations" }]}>
      <PageHero eyebrow={t.eyebrow} title={t.title} sub={t.sub} />
      <div className="container-x space-y-16 py-20">
        {integrationCategories.map((c) => {
          const list = siteIntegrations.filter((i) => i.category === c && i.status === "available").sort((a, b) => Number(!!b.family) - Number(!!a.family));
          if (list.length === 0) return null;
          return (
            <section key={c}>
              <h2 className="text-2xl font-semibold tracking-tight">{t.categories[c]}</h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((i, n) => (
                  <BlurFade key={i.key} delay={(n % 3) * 0.04}>
                    <div className={cn("card flex h-full flex-col p-6", i.family && "ring-1 ring-brand-200")}>
                      <div className="flex items-center gap-3">
                        <span className={cn("grid size-11 place-items-center rounded-xl text-xs font-bold", i.tone)} dir="ltr">{i.mono}</span>
                        <div>
                          <p className="font-semibold" dir="ltr">{i.name}</p>
                          <p className="text-xs text-muted">{i.markets.map((m) => t.markets[m]).join(" · ")}</p>
                        </div>
                        <span className={cn("ms-auto rounded-full px-2.5 py-0.5 text-[11px] font-semibold", tone[i.status])}>{t.status[i.status]}</span>
                      </div>
                      <p className="mt-4 text-sm leading-relaxed text-muted">{i[l]}</p>
                      <div className="mt-auto flex items-center justify-between pt-5 text-xs">
                        {i.family ? <span className="rounded-full bg-brand-50 px-2.5 py-0.5 font-medium text-brand-800">{t.family}</span> : <span />}
                        {i.site && (
                          <a href={i.site} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-muted hover:text-ink">
                            {t.visit}<ExternalLink className="size-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </BlurFade>
                ))}
              </div>
            </section>
          );
        })}
        <div className="card flex flex-col items-start gap-4 p-8 sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="text-lg font-semibold">{t.request}</p>
            <p className="mt-1 text-sm text-muted">{t.requestBody}</p>
          </div>
          <a href={waLink(t.request)} target="_blank" rel="noopener" className="btn-dark"><MessageCircle className="size-4" />{t.requestCta}</a>
        </div>
      </div>
      <CtaBand d={d} />
    </Shell>
  );
}
