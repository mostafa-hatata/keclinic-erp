import Link from "next/link";
import { ArrowUpRight, Bell, MessageCirclePlus, Plug } from "lucide-react";
import { MagicCard } from "@/components/ui/magic-card";
import { PageHeader } from "@/components/ui/page-header";
import { integrationsDict } from "@/lib/dict-integrations";
import { getI18n } from "@/lib/i18n";
import { categories, listIntegrations, type IntegrationCategory, type IntegrationStatus, type Market } from "@/lib/integrations";
import { cn } from "@/lib/utils";
import { kechat, kepixel } from "@/server/integrations/config";
import { connectionsFor } from "@/server/integrations/connections";
import { requireClinic } from "@/server/tenant";

export const metadata = { title: "Integrations" };

const SUPPORT = "https://wa.me/201119811153?text=";
const statusTone: Record<IntegrationStatus, string> = {
  available: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  building: "bg-brand-50 text-brand-700 ring-1 ring-brand-200",
  soon: "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200",
};

export default async function IntegrationsPage({ searchParams }: { searchParams: Promise<{ m?: string; c?: string }> }) {
  const [ctx, { locale }, sp] = await Promise.all([requireClinic(), getI18n(), searchParams]);
  const d = integrationsDict[locale];
  const market: Market | "all" = sp.m === "all" ? "all" : sp.m === "EG" || sp.m === "SA" ? sp.m : (ctx.settings.country as Market);
  const category: IntegrationCategory | "all" = categories.includes(sp.c as IntegrationCategory) ? (sp.c as IntegrationCategory) : "all";
  const live = [...(kechat.live ? ["kechat"] : []), ...(kepixel.live ? ["kepixel"] : [])];
  const list = listIntegrations({ market, category, live: [...live, "webhooks"] });
  const connected = new Set((await connectionsFor(ctx.orgId)).filter((c) => c.status === "active").map((c) => c.provider));
  const href = (p: { m?: string; c?: string }) => {
    const q = new URLSearchParams({ m: p.m ?? market, ...(p.c ?? category) !== "all" ? { c: p.c ?? category } : {} });
    return `/integrations?${q}`;
  };
  const chip = (on: boolean) => cn("rounded-full px-3.5 py-1.5 text-sm font-medium transition", on ? "bg-ink text-white" : "bg-white text-muted ring-1 ring-line hover:text-ink");

  return (
    <div className="space-y-6">
      <PageHeader title={d.title} subtitle={d.subtitle} icon={Plug} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex flex-wrap gap-2">
          <Link href={href({ c: "all" })} className={chip(category === "all")}>{d.all}</Link>
          {categories.map((c) => <Link key={c} href={href({ c })} className={chip(category === c)}>{d.cats[c]}</Link>)}
        </nav>
        <nav className="inline-flex gap-1 rounded-xl bg-black/[0.04] p-1">
          {(["EG", "SA", "all"] as const).map((x) => (
            <Link key={x} href={href({ m: x })} className={cn("rounded-lg px-3 py-1.5 text-sm font-medium", market === x ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink")}>{d.market[x]}</Link>
          ))}
        </nav>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((i) => (
          <MagicCard key={i.key} className="flex flex-col p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl text-sm font-bold", i.tone)}>{i.mono}</span>
                <div>
                  <p className="font-semibold">{i.name}</p>
                  <p className="text-xs text-muted">{d.cats[i.category]}{i.family && <> · <span className="text-brand-700">{d.family}</span></>}</p>
                </div>
              </div>
              <span className={cn("badge shrink-0", statusTone[connected.has(i.key) ? "available" : i.status])}>{connected.has(i.key) ? d.connected : d.status[i.status]}</span>
            </div>
            <p className="mt-3 flex-1 text-sm text-muted">{d.desc[i.key]}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {i.detailHref ? (
                <Link href={i.detailHref} className="btn-primary px-3 py-1.5 text-xs">{d.details}</Link>
              ) : (
                <a href={SUPPORT + encodeURIComponent(d.notifyText(i.name))} target="_blank" rel="noopener noreferrer" className="btn-outline px-3 py-1.5 text-xs"><Bell className="size-3.5" />{d.notify}</a>
              )}
              {i.site && <a href={i.site} target="_blank" rel="noopener noreferrer" className="btn-ghost px-3 py-1.5 text-xs">{d.site}<ArrowUpRight className="size-3.5" /></a>}
            </div>
          </MagicCard>
        ))}

        <section className="card dot-pattern flex flex-col items-start justify-center gap-2 p-5">
          <MessageCirclePlus className="size-6 text-brand-600" />
          <p className="font-semibold">{d.ask.t}</p>
          <p className="text-sm text-muted">{d.ask.h}</p>
          <a href={SUPPORT + encodeURIComponent(d.askText)} target="_blank" rel="noopener noreferrer" className="btn-dark mt-1 px-3 py-1.5 text-xs">{d.ask.cta}</a>
        </section>
      </div>
    </div>
  );
}
