import Link from "next/link";
import { sql } from "drizzle-orm";
import { Activity } from "lucide-react";
import { db } from "@keclinic/db";
import { PageHeader } from "@/components/ui/page-header";
import { getAdminI18n, recentAudit } from "@/server/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Activity log" };

export default async function AdminActivity({ searchParams }: { searchParams: Promise<{ action?: string }> }) {
  const [{ a, dt }, { action = "" }] = await Promise.all([getAdminI18n(), searchParams]);
  const l = a.log;
  const [rows, kinds] = await Promise.all([
    recentAudit({ action: action || undefined, limit: 300 }),
    db.execute(sql`select split_part(action, '.', 1) as k, count(*)::int as n from audit_log group by 1 order by 2 desc limit 30`) as unknown as Promise<{ k: string; n: number }[]>,
  ]);
  const chip = (value: string, label: string) => (
    <Link
      key={value || "all"}
      href={value ? `/admin/activity?action=${encodeURIComponent(value)}` : "/admin/activity"}
      className={`badge ${action === value ? "bg-night text-white" : "bg-zinc-100 text-zinc-700 hover:bg-brand-100"}`}
    >
      {label}
    </Link>
  );

  return (
    <div className="space-y-6">
      <PageHeader title={l.title} subtitle={l.sub} icon={Activity} />
      <div className="flex flex-wrap items-center gap-1.5">
        {chip("", a.common.all)}
        {chip("admin.", l.adminOnly)}
        {kinds.filter((k) => k.k !== "admin").map((k) => chip(`${k.k}.`, k.k))}
      </div>
      <div className="card overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr><th>{l.when}</th><th>{l.action}</th><th>{l.clinic}</th><th>{l.who}</th><th>{l.item}</th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={5} className="py-10 text-center text-muted">{l.empty}</td></tr>}
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap text-xs text-muted">{dt(r.createdAt)}</td>
                <td>
                  <p className="text-sm font-medium">{a.actions[r.action] ?? r.action}</p>
                  {a.actions[r.action] && <p className="font-mono text-[11px] text-muted" dir="ltr">{r.action}</p>}
                </td>
                <td className="text-sm">
                  {r.organization_id ? (
                    <Link href={`/admin/clinics/${r.organization_id}`} className="hover:text-brand-700 hover:underline">{r.clinic ?? r.organization_id}</Link>
                  ) : (
                    <span className="text-muted">{l.platform}</span>
                  )}
                </td>
                <td className="text-sm">
                  {r.user_name ?? "—"}
                  {r.user_email && <p className="text-xs text-muted" dir="ltr">{r.user_email}</p>}
                </td>
                <td className="font-mono text-[11px] text-muted" dir="ltr">{r.entity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
