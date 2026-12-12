import Link from "next/link";
import { Bot, Building2, CalendarDays, Info, Sparkles, UserRound, Users, WalletCards } from "lucide-react";
import { AreaChart, BarList } from "@/components/ui/charts";
import { Section } from "@/components/ui/page-header";
import { ActivityPill, Kpi, MultiMoney, PlanBadge } from "@/components/admin/ui";
import { activityLevel, daysSince, sumByCurrency, weeklyCounts } from "@/lib/admin-metrics";
import { aiUsage, getAdminI18n, listClinics, platformCounts } from "@/server/admin";
import { FREE_LAUNCH } from "@/server/plans";

export const dynamic = "force-dynamic";

export default async function AdminOverview() {
  const [{ a, n, d, money, usd, list, locale, tag }, clinics, counts, ai] = await Promise.all([getAdminI18n(), listClinics(), platformCounts(), aiUsage()]);
  const o = a.overview;
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const newThisMonth = clinics.filter((c) => c.createdAt >= monthStart).length;
  const active = clinics.filter((c) => activityLevel(c.lastActive) === "active").length;
  const mrr = sumByCurrency(clinics.map((c) => c.price));
  const aiTotal = [...ai.values()].reduce((s, x) => s + x.usd, 0);

  const weekFmt = new Intl.DateTimeFormat(tag, { day: "numeric", month: "short" });
  const weekly = weeklyCounts(clinics.map((c) => c.createdAt), 12).map((w) => ({ label: weekFmt.format(w.week), value: w.count }));

  const tally = <K extends string>(keys: K[]) => {
    const m = new Map<K, number>();
    for (const k of keys) m.set(k, (m.get(k) ?? 0) + 1);
    return [...m.entries()].sort((x, y) => y[1] - x[1]);
  };
  const bySpecialty = tally(clinics.flatMap((c) => (c.kind === "solo" ? ["__solo"] : c.specialties.length ? c.specialties : ["general"]))).map(([k, v]) => ({
    label: k === "__solo" ? a.kind.solo : (a.specialties[k] ?? k),
    value: v,
  }));
  const byCountry = tally(clinics.map((c) => c.country));
  const byPlan = tally(clinics.map((c) => c.plan));
  const attention = clinics
    .filter((c) => c.plan !== "suspended" && ["dormant", "quiet", "never"].includes(activityLevel(c.lastActive)) && (daysSince(c.createdAt) ?? 0) >= 7)
    .slice(0, 6);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{o.title}</h1>
        <p className="text-sm text-muted">{o.sub}</p>
      </div>

      {FREE_LAUNCH && (
        <p className="flex items-start gap-2.5 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-brand-600" />
          {o.launch}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={o.clinics} value={n(clinics.length)} hint={o.newThisMonth(n(newThisMonth))} icon={Building2} href="/admin/clinics" />
        <Kpi label={o.active} value={n(active)} hint={o.activeHint(n(clinics.length ? Math.round((active / clinics.length) * 100) : 0))} icon={Sparkles} tone="good" href="/admin/clinics?activity=active" />
        <Kpi label={o.mrr} value={<MultiMoney values={mrr} money={money} zero={money(0, "EGP")} />} hint={o.mrrHint} icon={WalletCards} tone="info" href="/admin/revenue" />
        <Kpi label={o.aiSpend} value={usd(aiTotal)} icon={Bot} tone="warn" href="/admin/usage" />
        <Kpi label={o.users} value={n(counts.users)} icon={UserRound} href="/admin/users" />
        <Kpi label={o.patients} value={n(counts.patients)} icon={Users} />
        <Kpi label={o.appts30} value={n(counts.appts30)} icon={CalendarDays} />
        <Kpi label={a.usage.integrations} value={n(counts.integrations)} icon={Info} href="/admin/usage" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Section title={o.signups} className="lg:col-span-2">
          <div className="p-4">
            <AreaChart data={weekly} locale={locale} label={o.signups} />
          </div>
        </Section>
        <Section title={o.bySpecialty}>
          <div className="p-5">
            <BarList data={bySpecialty.slice(0, 8)} locale={locale} empty={a.common.none} />
          </div>
        </Section>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Section title={o.recent} action={<Link href="/admin/clinics" className="text-xs font-semibold text-brand-700 hover:underline">{a.common.viewAll}</Link>} className="lg:col-span-2">
          {clinics.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted">{a.common.none}</p>
          ) : (
            <ul className="divide-y divide-line">
              {clinics.slice(0, 8).map((c) => (
                <li key={c.id}>
                  <Link href={`/admin/clinics/${c.id}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-brand-50/50">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-200 to-brand-400 text-sm font-bold text-night">{c.name.trim().charAt(0)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{c.name}</span>
                      <span className="block truncate text-xs text-muted">
                        {[c.ownerEmail, a.countries[c.country], c.kind === "solo" ? a.kind.solo : list(c.specialties.map((s) => a.specialties[s] ?? s))].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <PlanBadge plan={c.plan} label={a.plans[c.plan]} />
                    <span className="hidden w-24 text-end text-xs text-muted sm:block">{d(c.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <div className="space-y-6">
          <Section title={o.attention}>
            <div className="p-5">
              <p className="mb-3 text-xs text-muted">{o.attentionHint}</p>
              {attention.length === 0 ? (
                <p className="rounded-xl bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">{o.allGood}</p>
              ) : (
                <ul className="space-y-2">
                  {attention.map((c) => {
                    const lvl = activityLevel(c.lastActive);
                    return (
                      <li key={c.id}>
                        <Link href={`/admin/clinics/${c.id}`} className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-sm hover:bg-black/[0.03]">
                          <span className="truncate font-medium">{c.name}</span>
                          <ActivityPill level={lvl} label={c.lastActive ? a.common.daysAgo(n(daysSince(c.lastActive) ?? 0)) : a.activity.never} />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </Section>
          <Section title={`${o.byCountry} · ${o.byPlan}`}>
            <div className="space-y-4 p-5">
              <BarList data={byCountry.map(([k, v]) => ({ label: a.countries[k], value: v }))} locale={locale} empty={a.common.none} />
              <BarList data={byPlan.map(([k, v]) => ({ label: a.plans[k], value: v }))} locale={locale} empty={a.common.none} />
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
