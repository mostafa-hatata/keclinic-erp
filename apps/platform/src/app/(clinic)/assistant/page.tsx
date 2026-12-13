import { and, eq } from "drizzle-orm";
import { ArrowDownRight, ArrowUpRight, Bot, Check, Lightbulb, LineChart, ShieldCheck, Sparkles, ThumbsUp, TriangleAlert } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { AssistantChat } from "@/components/ai/assistant-chat";
import { ReportWriter } from "@/components/ai/report-writer";
import { PageHeader } from "@/components/ui/page-header";
import { aiAllowance, allowanceUsedPct } from "@/lib/ai-plan";
import { aiDict } from "@/lib/dict-ai";
import { aiConfigured } from "@/lib/env";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { formatPrice, PRICES } from "@/lib/pricing";
import { cn, formatDate, formatMoney } from "@/lib/utils";
import { turnOnAssistant } from "@/server/actions/ai-assistant";
import { lastFinishedWeek, weekMetrics, type WeekMetrics } from "@/server/ai-finance";
import { aiSpentUsd, aiUsageThisMonth } from "@/server/ai-usage";
import { askScopes } from "@/server/assistant-tools";
import { requireClinic, type ClinicContext } from "@/server/tenant";
import type { Locale } from "@/lib/locale";

export const metadata = { title: "AI assistant" };

export default async function AssistantPage() {
  const [ctx, { locale }] = await Promise.all([requireClinic(), getI18n()]);
  const d = aiDict[locale];
  const on = ctx.features.has("ai_assistant");
  const tz = ctx.settings.timezone;
  const country = ctx.settings.country;
  const scopes = askScopes(ctx);
  const week = lastFinishedWeek(tz);
  const money = (n: number) => formatMoney(n, ctx.settings.currency, locale);

  const [metrics, [report]] = scopes.money
    ? await Promise.all([
        weekMetrics(ctx.orgId, week.from, tz),
        db
          .select({ content: schema.aiReport.content })
          .from(schema.aiReport)
          .where(and(eq(schema.aiReport.organizationId, ctx.orgId), eq(schema.aiReport.weekStart, week.from), eq(schema.aiReport.locale, locale)))
          .limit(1),
      ])
    : [null, [undefined]];

  const suggestions = [
    ...(scopes.money ? d.chat.suggestions.money : []),
    ...(scopes.visits ? d.chat.suggestions.visits : []),
    ...(scopes.patients && scopes.allVisits ? d.chat.suggestions.patients : []),
    ...(scopes.stock ? d.chat.suggestions.stock : []),
  ].slice(0, 6);

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader title={d.title} subtitle={d.sub} icon={Bot} />

      {!on && <TurnOnCard ctx={ctx} locale={locale} />}

      {metrics && <ReportCard m={metrics} content={report?.content} aiOn={on && aiConfigured} locale={locale} tz={tz} money={money} />}

      {on && aiConfigured && <AssistantChat locale={locale} country={country} suggestions={suggestions} />}

      {on && <Allowance ctx={ctx} locale={locale} />}
    </div>
  );

}

function TurnOnCard({ ctx, locale }: { ctx: ClinicContext; locale: Locale }) {
    const o = aiDict[locale].off;
    const canTurnOn = can(ctx.role, "settings", "update");
    return (
      <section className="card relative overflow-hidden border-violet-200 p-6">
        <div aria-hidden className="absolute -top-24 -end-24 size-64 rounded-full bg-violet-100 blur-3xl" />
        <div className="relative grid gap-6 md:grid-cols-[1fr_auto]">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold"><Sparkles className="size-5 text-violet-600" />{o.title}</h2>
            <p className="mt-2 max-w-2xl text-sm text-muted">{o.body}</p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {o.points.map((pt, i) => (
                <li key={pt} className="flex items-start gap-2 text-sm">{i === 3 ? <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" /> : <Check className="mt-0.5 size-4 shrink-0 text-violet-600" />}{pt}</li>
              ))}
            </ul>
          </div>
          <div className="flex min-w-52 flex-col items-start gap-3 self-center rounded-2xl border border-line bg-surface p-5 md:items-center md:text-center">
            <p className="text-2xl font-bold">{o.price(formatPrice(PRICES[ctx.settings.country].aiPerDoctor, ctx.settings.country, locale))}</p>
            {canTurnOn ? (
              <form action={turnOnAssistant}>
                <button className="btn-primary"><Sparkles className="size-4" />{o.turnOn}</button>
              </form>
            ) : (
              <p className="max-w-48 text-xs text-muted">{o.askOwner}</p>
            )}
          </div>
        </div>
      </section>
    );
}

function Delta({ now, before, invert = false }: { now: number; before: number; invert?: boolean }) {
  if (!before) return null;
  const pct = Math.round(((now - before) / Math.abs(before)) * 100);
  if (!Number.isFinite(pct) || pct === 0) return null;
  const good = invert ? pct < 0 : pct > 0;
  const Icon = pct > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn("inline-flex items-center text-xs font-medium tabular-nums", good ? "text-emerald-700" : "text-red-700")} dir="ltr">
      <Icon className="size-3.5" />{Math.abs(pct)}%
    </span>
  );
}

function ReportCard({ m, content, aiOn, locale, tz, money }: { m: WeekMetrics; content?: { headline: string; wins: string[]; watch: string[]; actions: string[] }; aiOn: boolean; locale: Locale; tz: string; money: (n: number) => string }) {
  const r = aiDict[locale].report;
  const a = m.thisWeek;
  const b = m.lastWeek;
  const empty = a.invoices === 0 && a.collected === 0 && a.expenses === 0 && a.booked === 0;
  const tiles: { label: string; value: string; delta: React.ReactNode }[] = [
    { label: r.billed, value: money(a.billed), delta: <Delta now={a.billed} before={b.billed} /> },
    { label: r.collected, value: money(a.collected), delta: <Delta now={a.collected} before={b.collected} /> },
    { label: r.expenses, value: money(a.expenses), delta: <Delta now={a.expenses} before={b.expenses} invert /> },
    { label: r.net, value: money(a.net), delta: <Delta now={a.net} before={b.net} /> },
    { label: r.visits, value: String(a.visits), delta: <Delta now={a.visits} before={b.visits} /> },
    { label: r.noShows, value: `${a.noShows} (${a.noShowRatePct}%)`, delta: <Delta now={a.noShows} before={b.noShows} invert /> },
    { label: r.newPatients, value: String(a.newPatients), delta: <Delta now={a.newPatients} before={b.newPatients} /> },
    { label: r.unpaid, value: money(m.unpaidInvoices.due), delta: null },
  ];
  const lists = content
    ? ([
        [r.wins, content.wins, ThumbsUp, "text-emerald-600"],
        [r.watch, content.watch, TriangleAlert, "text-amber-600"],
        [r.actions, content.actions, Lightbulb, "text-violet-600"],
      ] as const)
    : [];
  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-gradient-to-l from-violet-50/70 to-white px-5 py-3.5 dark:to-transparent">
        <div>
          <h2 className="flex items-center gap-2 font-semibold"><LineChart className="size-4.5 text-violet-600" />{r.title}</h2>
          <p className="mt-0.5 text-xs text-muted">{r.week(formatDate(m.week.from, tz, locale), formatDate(m.week.to, tz, locale))} · {r.vsLast}</p>
        </div>
        {aiOn && !empty && <ReportWriter weekStart={m.week.from} locale={locale} has={!!content} auto />}
      </div>

      {content && (
        <div className="border-b border-line px-5 py-4">
          <p className="text-base font-semibold leading-7">{content.headline}</p>
          <div className="mt-3 grid gap-4 md:grid-cols-3">
            {lists.map(([title, items, Icon, tone]) =>
              items.length ? (
                <div key={title}>
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-muted"><Icon className={cn("size-3.5", tone)} />{title}</p>
                  <ul className="mt-1.5 space-y-1.5 text-sm">{items.map((x) => <li key={x} className="leading-6">{x}</li>)}</ul>
                </div>
              ) : null,
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="bg-surface px-4 py-3">
            <p className="text-xs text-muted">{t.label}</p>
            <p className="mt-1 flex items-baseline gap-2 text-lg font-bold tabular-nums">{t.value}{t.delta}</p>
          </div>
        ))}
      </div>

      {m.servicesByProfit.length > 0 && (
        <div className="overflow-x-auto border-t border-line">
          <p className="px-5 pt-3 text-xs font-semibold text-muted">{r.topServices}</p>
          <table className="data-table">
            <thead>
              <tr><th>{r.service}</th><th>{r.sold}</th><th>{r.revenue}</th><th>{r.cost}</th><th>{r.profit}</th></tr>
            </thead>
            <tbody>
              {m.servicesByProfit.slice(0, 5).map((s) => (
                <tr key={s.service}>
                  <td className="font-medium">{s.service}</td>
                  <td className="tabular-nums">{s.sold}</td>
                  <td className="tabular-nums">{money(s.revenue)}</td>
                  <td className="tabular-nums text-muted">{money(s.consumablesCost)}</td>
                  <td className="tabular-nums font-semibold text-emerald-700">{money(s.profit)} <span className="text-xs font-normal text-muted">({s.marginPct}%)</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(empty || !aiOn) && <p className="border-t border-line px-5 py-3 text-xs text-muted">{empty ? r.noData : r.numbersOnly}</p>}
    </section>
  );
}

async function Allowance({ ctx, locale }: { ctx: ClinicContext; locale: Locale }) {
  const a = aiDict[locale].allowance;
  const [spent, usage] = await Promise.all([aiSpentUsd(ctx), aiUsageThisMonth(ctx)]);
  const pct = allowanceUsedPct(spent, ctx.settings.country);
  const cover = aiAllowance(ctx.settings.country);
  const n = (k: keyof typeof usage) => usage[k]?.n ?? 0;
  return (
    <section className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{a.title}</h2>
        <span className="text-xs text-muted">{a.left(pct)}</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
        <div className={cn("h-full rounded-full", pct >= 90 ? "bg-red-500" : "bg-violet-500")} style={{ width: `${Math.max(pct, 2)}%` }} />
      </div>
      <p className="mt-2 text-xs text-muted">{a.counts(n("dictation"), n("ask"), n("report"), n("summary"))}</p>
      <p className="mt-1 text-xs text-muted">{a.covers(cover.dictation, cover.ask)}</p>
    </section>
  );
}
