import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { Lightbulb, ShieldCheck, Tags, TrendingUp } from "lucide-react";
import { SPECIALTIES, db, schema } from "@keclinic/db";
import { PageHeader, Section } from "@/components/ui/page-header";
import { BENCHMARK_OPTOUT_KEY, METRICS, MIN_APPOINTMENTS, MIN_PEERS, compareMetric, comparePrices, peerGroup, type Comparison, type Metric } from "@/lib/benchmarks";
import { insightsDict } from "@/lib/dict-insights";
import { getI18n } from "@/lib/i18n";
import { intlTag } from "@/lib/locale";
import { can } from "@/lib/permissions";
import { cn, formatMoney } from "@/lib/utils";
import { setBenchmarkSharing } from "@/server/actions/benchmarks";
import { allClinicNumbers } from "@/server/benchmarks";
import { requireFeature, requirePermission } from "@/server/tenant";

export const metadata = { title: "Market benchmarks" };

const TONE = { above: "bg-emerald-50 text-emerald-800", same: "bg-sky-50 text-sky-800", below: "bg-amber-50 text-amber-800" } as const;

export default async function BenchmarksPage() {
  await requireFeature("reports");
  const [ctx, { locale }] = await Promise.all([requirePermission("report", "read"), getI18n()]);
  const t = insightsDict[locale].bench;
  const nf = new Intl.NumberFormat(intlTag(locale));
  const cur = ctx.settings.currency;
  const canChange = can(ctx.role, "settings", "update");

  const [opt] = await db
    .select({ enabled: schema.clinicFeature.enabled })
    .from(schema.clinicFeature)
    .where(and(eq(schema.clinicFeature.organizationId, ctx.orgId), eq(schema.clinicFeature.feature, BENCHMARK_OPTOUT_KEY)))
    .limit(1);
  const sharing = !opt?.enabled;

  const fmt = (m: Metric, v: number | null | undefined) => {
    if (v == null || !Number.isFinite(v)) return "-";
    if (m === "avgTicket") return formatMoney(v, cur, locale);
    if (m === "newPatients") return nf.format(Math.round(v));
    return new Intl.NumberFormat(intlTag(locale), { style: "percent", maximumFractionDigits: 0 }).format(v);
  };

  const sharingCard = (
    <Section title={<span className="flex items-center gap-2"><ShieldCheck className="size-4 text-brand-600" />{t.privacyTitle}</span>}>
      <ul className="space-y-1.5 px-5 py-4 text-sm text-muted">
        {t.privacy.map((p) => <li key={p} className="flex gap-2"><span className="text-brand-600">•</span>{p}</li>)}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3.5 text-sm">
        <div>
          <p className="font-medium">{t.optOutTitle}</p>
          <p className="text-xs text-muted">{sharing ? t.optOutOn : t.optOutOff}</p>
        </div>
        {canChange ? (
          <form action={setBenchmarkSharing}>
            <input type="hidden" name="share" value={sharing ? "0" : "1"} />
            <button className={sharing ? "btn-outline px-3 py-1.5 text-xs" : "btn-primary px-3 py-1.5 text-xs"}>{sharing ? t.stopSharing : t.startSharing}</button>
          </form>
        ) : (
          <p className="text-xs text-muted">{t.askOwner}</p>
        )}
      </div>
    </Section>
  );

  const header = <PageHeader title={t.title} subtitle={t.sub} icon={TrendingUp} />;
  const notice = (title: string, body?: string) => (
    <section className="card px-6 py-10 text-center">
      <p className="font-semibold">{title}</p>
      {body && <p className="mx-auto mt-2 max-w-xl text-sm text-muted">{body}</p>}
    </section>
  );

  if (!sharing) return <div className="space-y-6">{header}{sharingCard}</div>;

  const all = await allClinicNumbers();
  const me = all.find((c) => c.orgId === ctx.orgId);
  const specialty = ctx.settings.specialties[0] ?? null;
  if (!specialty || !me) {
    return <div className="space-y-6">{header}{notice(t.noSpecialty)}{sharingCard}</div>;
  }
  const group = peerGroup(me, all);
  const spName = SPECIALTIES.find((s) => s.key === specialty);
  if (!group) {
    return (
      <div className="space-y-6">
        {header}
        {notice(t.notEnough, t.notEnoughBody(nf.format(MIN_PEERS)))}
        {me.eligible === false && <p className="text-center text-sm text-muted">{t.fewAppointments(nf.format(MIN_APPOINTMENTS))}</p>}
        {sharingCard}
      </div>
    );
  }
  const rows = METRICS.map((m) => compareMetric(me, group.peers, m));
  const prices = comparePrices(me, group.peers);
  // show the clinic's own service names (prices are matched on the English name)
  const own = await db.select({ ar: schema.service.nameAr, en: schema.service.nameEn }).from(schema.service).where(eq(schema.service.organizationId, ctx.orgId));
  const names = new Map(own.map((s) => [s.en.trim().toLowerCase(), locale === "ar" ? s.ar : s.en]));

  const card = (m: Metric, c: Comparison | null) => {
    const meta = t.metrics[m];
    if (!c) {
      return (
        <div key={m} className="card p-5">
          <p className="font-semibold">{meta.name}</p>
          <p className="mt-1 text-xs text-muted">{meta.hint}</p>
          <p className="mt-6 text-sm text-muted">{t.hiddenMetric}</p>
        </div>
      );
    }
    const max = Math.max(c.mine ?? 0, c.median, c.top) * 1.15 || 1;
    const at = (v: number) => `${Math.min(100, (v / max) * 100)}%`;
    return (
      <div key={m} className="card flex flex-col p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold">{meta.name}</p>
          {c.position ? <span className={cn("badge whitespace-nowrap", TONE[c.position])}>{t.position[c.position]}</span> : <span className="badge whitespace-nowrap bg-zinc-100 text-zinc-600" title={t.noValueHint}>{t.noValue}</span>}
        </div>
        <p className="mt-1 text-xs text-muted">{meta.hint}</p>
        <div className="mt-5 grid grid-cols-3 gap-2 text-center">
          <div><p className="text-xs text-muted">{t.mine}</p><p className="mt-0.5 text-xl font-bold text-brand-700">{fmt(m, c.mine)}</p></div>
          <div><p className="text-xs text-muted">{t.median}</p><p className="mt-0.5 text-xl font-semibold">{fmt(m, c.median)}</p></div>
          <div><p className="text-xs text-muted">{t.top}</p><p className="mt-0.5 text-xl font-semibold text-emerald-700">{fmt(m, c.top)}</p></div>
        </div>
        <div className="relative mt-5 h-2 rounded-full bg-black/[0.06]" aria-hidden>
          <span className="absolute inset-y-[-3px] w-0.5 rounded bg-zinc-500" style={{ insetInlineStart: at(c.median) }} />
          <span className="absolute inset-y-[-3px] w-0.5 rounded bg-emerald-600" style={{ insetInlineStart: at(c.top) }} />
          {c.mine != null && <span className="absolute top-1/2 size-3.5 -translate-y-1/2 rounded-full border-2 border-white bg-brand-600 shadow rtl:translate-x-1/2 ltr:-translate-x-1/2" style={{ insetInlineStart: at(c.mine) }} />}
        </div>
        {c.position === "below" && (
          <p className="mt-4 flex gap-2 rounded-lg bg-amber-50/70 p-2.5 text-xs text-amber-900"><Lightbulb className="size-4 shrink-0" />{t.tips[m]}</p>
        )}
      </div>
    );
  };

  const scopeText =
    group.scope === "city"
      ? t.scopeCity(nf.format(group.peers.length), ctx.settings.city ?? "")
      : t.scopeCountry(nf.format(group.peers.length));

  return (
    <div className="space-y-6">
      {header}
      <div className="card flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
        <p>
          <span className="font-medium">{spName ? (locale === "ar" ? spName.nameAr : spName.nameEn) : specialty}</span>
          <span className="text-muted"> · {scopeText}</span>
        </p>
        <p className="text-xs text-muted">{t.period}</p>
      </div>
      {me.eligible === false && <p className="rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-900">{t.fewAppointments(nf.format(MIN_APPOINTMENTS))}</p>}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{METRICS.map((m, i) => card(m, rows[i]!))}</div>

      <Section title={<span className="flex items-center gap-2"><Tags className="size-4 text-brand-600" />{t.prices}</span>}>
        <p className="px-5 pt-3 text-xs text-muted">{t.pricesSub}</p>
        {prices.length === 0 ? (
          <p className="px-5 py-6 text-sm text-muted">
            {t.noPrices} <Link href="/services" className="font-medium text-brand-700 hover:underline">{t.openServices}</Link>
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-start text-xs text-muted">
                <tr>
                  <th className="px-5 py-2 text-start font-medium">{t.service}</th>
                  <th className="px-3 py-2 text-start font-medium">{t.yourPrice}</th>
                  <th className="px-3 py-2 text-start font-medium">{t.median}</th>
                  <th className="px-3 py-2 text-start font-medium">{t.range}</th>
                  <th className="px-5 py-2" />
                </tr>
              </thead>
              <tbody>
                {prices.slice(0, 30).map((p) => (
                  <tr key={p.service} className="border-t border-line">
                    <td className="px-5 py-2.5 font-medium">{names.get(p.service) ?? p.service}</td>
                    <td className="px-3 py-2.5 font-semibold text-brand-700">{formatMoney(p.mine, cur, locale)}</td>
                    <td className="px-3 py-2.5">{formatMoney(p.median, cur, locale)}</td>
                    <td className="px-3 py-2.5 text-muted">{formatMoney(p.low, cur, locale)} - {formatMoney(p.high, cur, locale)}</td>
                    <td className="px-5 py-2.5 text-end"><span className={cn("badge", p.position === "same" ? TONE.same : "bg-zinc-100 text-zinc-700")}>{t.pricePosition[p.position]}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
      {sharingCard}
    </div>
  );
}
