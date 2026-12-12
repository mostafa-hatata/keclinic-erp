import { sql } from "drizzle-orm";
import { CheckCircle2, CircleDashed, Database, ServerCog } from "lucide-react";
import { db } from "@keclinic/db";
import { PageHeader, Section } from "@/components/ui/page-header";
import { aiConfigured, env, googleEnabled } from "@/lib/env";
import { getAdminI18n } from "@/server/admin";
import { kechat, kepixel } from "@/server/integrations/config";
import { FREE_LAUNCH } from "@/server/plans";

export const dynamic = "force-dynamic";
export const metadata = { title: "System" };

export default async function AdminSystem() {
  const [{ a, n }] = await Promise.all([getAdminI18n()]);
  const s = a.system;
  const [[size], tables] = await Promise.all([
    db.execute(sql`select pg_size_pretty(pg_database_size(current_database())) as size, version() as version`) as unknown as Promise<{ size: string; version: string }[]>,
    db.execute(sql`
      select relname as name, n_live_tup::bigint as rows, pg_size_pretty(pg_total_relation_size(relid)) as size
      from pg_stat_user_tables order by pg_total_relation_size(relid) desc limit 10
    `) as unknown as Promise<{ name: string; rows: string | number; size: string }[]>,
  ]);
  const checks: [string, boolean, string?][] = [
    [s.google, googleEnabled],
    [s.ai, aiConfigured, aiConfigured ? env.aiModel : undefined],
    [s.kechat, kechat.live],
    [s.kepixel, kepixel.live],
    [s.admins, env.superAdminEmails.length > 0, n(env.superAdminEmails.length)],
  ];
  const commit = process.env.SOURCE_COMMIT || process.env.GIT_SHA || process.env.COMMIT_SHA;

  return (
    <div className="space-y-6">
      <PageHeader title={s.title} subtitle={s.sub} icon={ServerCog} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={s.config}>
          <ul className="divide-y divide-line">
            {checks.map(([label, ok, extra]) => (
              <li key={label} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <span className="font-medium">{label}</span>
                <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${ok ? "text-emerald-700" : "text-muted"}`}>
                  {extra && <span className="font-normal text-muted" dir="ltr">{extra}</span>}
                  {ok ? <CheckCircle2 className="size-4" /> : <CircleDashed className="size-4" />}
                  {ok ? s.ok : s.missing}
                </span>
              </li>
            ))}
            <li className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
              <span className="font-medium">{s.freeLaunch}</span>
              <span className={`badge ${FREE_LAUNCH ? "bg-brand-100 text-brand-800" : "bg-zinc-100 text-zinc-600"}`}>{FREE_LAUNCH ? s.on : s.off}</span>
            </li>
          </ul>
          <dl className="grid grid-cols-3 gap-px border-t border-line bg-line text-sm">
            {[
              [s.version, commit ? commit.slice(0, 7) : "—"],
              [s.node, process.version],
              [s.uptime, s.hours(n(Math.round(process.uptime() / 360) / 10))],
            ].map(([l, v]) => (
              <div key={l} className="bg-surface px-5 py-3">
                <dt className="text-xs text-muted">{l}</dt>
                <dd className="mt-0.5 font-mono text-sm" dir="ltr">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="border-t border-line px-5 py-3 text-xs text-muted">{s.deploy}</p>
        </Section>

        <Section title={<span className="flex items-center gap-2"><Database className="size-4 text-brand-600" />{s.db} · {size?.size}</span>}>
          <table className="data-table">
            <thead><tr><th>{s.tables}</th><th className="text-end">{s.rows}</th><th className="text-end">{s.dbSize}</th></tr></thead>
            <tbody>
              {tables.map((t) => (
                <tr key={t.name}>
                  <td className="font-mono text-xs" dir="ltr">{t.name}</td>
                  <td className="text-end tabular-nums">{n(Number(t.rows))}</td>
                  <td className="text-end text-xs tabular-nums" dir="ltr">{t.size}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t border-line px-5 py-3 font-mono text-[11px] text-muted" dir="ltr">{size?.version.split(" on ")[0]}</p>
        </Section>
      </div>
    </div>
  );
}
