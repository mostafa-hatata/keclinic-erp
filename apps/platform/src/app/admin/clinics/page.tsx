import Link from "next/link";
import { Building2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ActivityPill, PlanBadge, Search } from "@/components/admin/ui";
import { activityLevel, daysSince } from "@/lib/admin-metrics";
import { getAdminI18n, listClinics } from "@/server/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Clinics" };

type SP = { q?: string; country?: string; plan?: string; activity?: string; kind?: string };

export default async function AdminClinics({ searchParams }: { searchParams: Promise<SP> }) {
  const [{ a, n, d, money, list }, all, sp] = await Promise.all([getAdminI18n(), listClinics(), searchParams]);
  const c = a.clinics;
  const q = (sp.q ?? "").trim().toLowerCase();
  const rows = all.filter(
    (x) =>
      (!q || [x.name, x.ownerName, x.ownerEmail, x.phone, x.city].some((v) => v?.toLowerCase().includes(q))) &&
      (!sp.country || x.country === sp.country) &&
      (!sp.plan || x.plan === sp.plan) &&
      (!sp.kind || x.kind === sp.kind) &&
      (!sp.activity || activityLevel(x.lastActive) === sp.activity),
  );
  const select = (name: "country" | "plan" | "kind" | "activity", opts: [string, string][]) => (
    <select name={name} defaultValue={sp[name] ?? ""} className="input h-10 w-auto py-1.5">
      <option value="">{`${c[name]}: ${a.common.all}`}</option>
      {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );

  return (
    <div className="space-y-6">
      <PageHeader title={c.title} subtitle={c.sub} icon={Building2} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Search defaultValue={sp.q} placeholder={c.search}>
          {select("country", Object.entries(a.countries))}
          {select("plan", Object.entries(a.plans))}
          {select("kind", Object.entries(a.kind))}
          {select("activity", Object.entries(a.activity))}
          <button className="btn-dark h-10">{a.common.apply}</button>
        </Search>
        <p className="text-sm text-muted">{a.common.of(n(rows.length), n(all.length))}</p>
      </div>

      <div className="card overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>{c.clinic}</th>
              <th>{c.owner}</th>
              <th>{c.plan}</th>
              <th>{c.activity}</th>
              <th className="text-end">{c.members}</th>
              <th className="text-end">{c.patients}</th>
              <th className="text-end">{c.appts30}</th>
              <th className="text-end">{c.price}</th>
              <th>{c.created}</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={9} className="py-10 text-center text-muted">{c.empty}</td></tr>
            )}
            {rows.map((x) => {
              const lvl = activityLevel(x.lastActive);
              return (
                <tr key={x.id} className="align-middle">
                  <td>
                    <Link href={`/admin/clinics/${x.id}`} className="font-semibold text-ink hover:text-brand-700 hover:underline">{x.name}</Link>
                    <p className="max-w-56 truncate text-xs text-muted">
                      {a.countries[x.country]} · {x.kind === "solo" ? a.kind.solo : list(x.specialties.map((s) => a.specialties[s] ?? s))}
                    </p>
                  </td>
                  <td>
                    <p className="text-sm">{x.ownerName ?? "—"}</p>
                    <p className="text-xs text-muted" dir="ltr">{x.ownerEmail}</p>
                  </td>
                  <td>
                    <PlanBadge plan={x.plan} label={a.plans[x.plan]} />
                    <p className="mt-1 text-xs text-muted">{a.planType[x.planType]}</p>
                  </td>
                  <td>
                    <ActivityPill level={lvl} label={a.activity[lvl]} />
                    <p className="mt-1 text-xs text-muted">{x.lastActive ? a.common.daysAgo(n(daysSince(x.lastActive) ?? 0)) : ""}</p>
                  </td>
                  <td className="text-end tabular-nums">{n(x.members)}</td>
                  <td className="text-end tabular-nums">{n(x.patients)}</td>
                  <td className="text-end tabular-nums">{n(x.appts30)}</td>
                  <td className="whitespace-nowrap text-end tabular-nums">{money(x.price.total, x.price.currency)}</td>
                  <td className="whitespace-nowrap text-xs text-muted">{d(x.createdAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
