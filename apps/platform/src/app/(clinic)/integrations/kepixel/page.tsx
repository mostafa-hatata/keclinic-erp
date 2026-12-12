import { intlTag } from "@/lib/locale";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BarChart3, CheckCircle2, Info, Lock } from "lucide-react";
import { PageHeader, Section } from "@/components/ui/page-header";
import { integrationsDict } from "@/lib/dict-integrations";
import { getI18n } from "@/lib/i18n";
import type { Market } from "@/lib/integrations";
import { can } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { disconnectIntegration, setKePixelConsent } from "@/server/actions/integrations";
import { kepixel } from "@/server/integrations/config";
import { connectionsFor, type KePixelSettings } from "@/server/integrations/connections";
import { eventStats } from "@/server/integrations/stats";
import { requireClinic } from "@/server/tenant";
import { Flash } from "../flash";
import { DeliveryLog } from "@/components/integrations/delivery-log";

export const metadata = { title: "Analytics with KePixel" };

export default async function KePixelPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const [ctx, { locale }, sp] = await Promise.all([requireClinic(), getI18n(), searchParams]);
  const all = integrationsDict[locale];
  const d = all.kepixel;
  const L = all.live;
  const Back = locale === "ar" ? ArrowRight : ArrowLeft;
  const manage = can(ctx.role, "settings", "update");
  const inMarket = (kepixel.markets as readonly Market[]).includes(ctx.settings.country as Market);
  const conns = kepixel.live ? await connectionsFor(ctx.orgId, "kepixel") : [];
  const stats = await Promise.all(conns.map((c) => eventStats(c.id)));
  const fmt = new Intl.DateTimeFormat(intlTag(locale), { dateStyle: "medium", timeStyle: "short", timeZone: ctx.settings.timezone });

  return (
    <div className="space-y-6">
      <Link href="/integrations" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><Back className="size-4" />{all.kechat.back}</Link>
      <PageHeader title={d.title} subtitle={d.subtitle} icon={BarChart3}>
        {kepixel.live && inMarket && manage && conns.length === 0 ? (
          <a href="/integrations/kepixel/connect" className="btn-primary px-4 py-2">{d.connect}</a>
        ) : conns.length === 0 ? (
          <button disabled className="btn-primary cursor-not-allowed px-4 py-2 opacity-60">{d.connect} · {all.kechat.soonBtn}</button>
        ) : null}
      </PageHeader>

      <Flash sp={sp} flash={L.flash} errors={L.errors} />
      {!inMarket ? (
        <p className="flex items-start gap-2 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-800 ring-1 ring-brand-200"><Info className="mt-0.5 size-4 shrink-0" />{d.egyptFirst}</p>
      ) : !kepixel.live ? (
        <p className="flex items-start gap-2 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-800 ring-1 ring-brand-200"><Info className="mt-0.5 size-4 shrink-0" />{d.honest}</p>
      ) : null}

      {conns.map((c, i) => {
        const s = c.settings as KePixelSettings;
        return (
          <Section
            key={c.id}
            title={<span className="flex items-center gap-2">{c.accountName ?? "KePixel"}<span className={cn("badge ring-1", c.status === "active" ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-red-50 text-red-700 ring-red-200")}>{c.status === "active" ? L.active : L.error}</span></span>}
            action={manage && (
              <form action={disconnectIntegration}>
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="provider" value="kepixel" />
                <button className="btn-ghost px-3 py-1.5 text-xs text-red-700">{L.disconnect}</button>
              </form>
            )}
          >
            <div className="grid gap-6 p-5 lg:grid-cols-2">
              <div className="space-y-2 text-sm">
                <p className="text-muted">{L.activity}: <b className="text-ink tabular-nums">{stats[i]!.sent}</b> {L.sent} · <b className={cn("tabular-nums", stats[i]!.failed ? "text-red-700" : "text-ink")}>{stats[i]!.failed}</b> {L.failedN}</p>
                <p className="text-muted">{d.lastSpend}: <span className="text-ink">{s.lastSpendPullAt ? fmt.format(new Date(s.lastSpendPullAt)) : d.never}</span></p>
                {c.lastError && <p className="text-xs text-red-700">{d.problems[c.lastError.split(":")[0]!] ?? c.lastError}</p>}
                {c.status === "error" && manage && kepixel.live && <a href="/integrations/kepixel/connect" className="btn-primary mt-1 inline-flex px-3 py-1.5 text-sm">{d.reconnect}</a>}
              </div>
              {manage && (
                <form action={setKePixelConsent} className="space-y-3">
                  <input type="hidden" name="id" value={c.id} />
                  <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="adConsent" defaultChecked={!!s.adConsent} className="mt-0.5 size-4 accent-brand-500" />{d.consent}</label>
                  <p className="text-xs text-muted">{d.consentHint}</p>
                  <button className="btn-dark px-4 py-2 text-sm">{L.save}</button>
                </form>
              )}
            </div>
            <div className="px-5 pb-5"><DeliveryLog connectionId={c.id} locale={locale} timezone={ctx.settings.timezone} manage={manage} /></div>
          </Section>
        );
      })}

      {conns.length === 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Section title={d.stepsTitle}>
            <ol className="space-y-4 p-5">
              {d.steps.map((s, n) => (
                <li key={n} className="flex gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-indigo-600 text-sm font-bold text-white">{(n + 1).toLocaleString(intlTag(locale))}</span>
                  <div><p className="font-semibold">{s.t}</p><p className="text-sm text-muted">{s.h}</p></div>
                </li>
              ))}
            </ol>
          </Section>
          <Section title={d.sendsTitle}>
            <ul className="space-y-3 p-5">
              {d.sends.map((f, n) => <li key={n} className="flex items-start gap-2 text-sm"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-indigo-600" />{f}</li>)}
              <li className="flex items-start gap-2 pt-2 text-xs text-muted"><Lock className="mt-0.5 size-3.5 shrink-0" />{d.privacy}</li>
            </ul>
          </Section>
        </div>
      )}
    </div>
  );
}
