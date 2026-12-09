import { count, desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { getI18n } from "@/lib/i18n";
import { adminExtendTrial, adminSetFeature, adminSetPlan } from "@/server/actions/admin";
import { FEATURES, PLAN_FEATURES, type Plan } from "@/server/plans";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const { t, locale } = await getI18n();
  const a = t.admin;

  const [clinics, [users], overrides] = await Promise.all([
    db
      .select({
        id: schema.organization.id,
        name: schema.organization.name,
        createdAt: schema.organization.createdAt,
        country: schema.clinicSettings.country,
        plan: schema.clinicSettings.plan,
        trialEndsAt: schema.clinicSettings.trialEndsAt,
        specialties: schema.clinicSettings.specialties,
        members: sql<number>`(select count(*)::int from ${schema.member} m where m.organization_id = ${schema.organization.id})`,
        patients: sql<number>`(select count(*)::int from ${schema.patient} p where p.organization_id = ${schema.organization.id})`,
      })
      .from(schema.organization)
      .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.organization.id))
      .orderBy(desc(schema.organization.createdAt))
      .limit(500),
    db.select({ n: count() }).from(schema.user),
    db.select().from(schema.clinicFeature),
  ]);

  const fmt = (d: Date | null) => (d ? new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { dateStyle: "medium" }).format(d) : "-");
  const stats = [
    { label: a.clinics, value: clinics.length },
    { label: a.users, value: users?.n ?? 0 },
    { label: a.trials, value: clinics.filter((c) => c.plan === "trial").length },
    { label: a.paying, value: clinics.filter((c) => c.plan === "starter" || c.plan === "pro").length },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card p-5">
            <p className="text-3xl font-bold tabular-nums">{s.value}</p>
            <p className="text-sm text-muted">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="card overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr><th>{a.clinic}</th><th>{a.country}</th><th>{a.plan}</th><th>{a.trialEnds}</th><th>{a.members}</th><th>{a.patients}</th><th>{a.created}</th><th>{a.features}</th></tr>
          </thead>
          <tbody>
            {clinics.map((c) => {
              const ov = overrides.filter((o) => o.organizationId === c.id);
              const base = new Set(PLAN_FEATURES[c.plan as Plan]);
              return (
                <tr key={c.id} className="align-top">
                  <td><p className="font-medium">{c.name}</p><p className="text-xs text-muted">{c.specialties.join(", ")}</p></td>
                  <td>{c.country}</td>
                  <td>
                    <form action={adminSetPlan} className="flex gap-1">
                      <input type="hidden" name="orgId" value={c.id} />
                      <select name="plan" defaultValue={c.plan} className="input w-auto py-1 text-xs">
                        {(["trial", "starter", "pro", "suspended"] as const).map((p) => <option key={p} value={p}>{t.settings.plans[p]}</option>)}
                      </select>
                      <button className="btn-outline px-2 py-1 text-xs">{t.common.save}</button>
                    </form>
                  </td>
                  <td>
                    <p className="text-xs">{fmt(c.trialEndsAt)}</p>
                    <form action={adminExtendTrial}><input type="hidden" name="orgId" value={c.id} /><button className="text-xs font-semibold text-brand-700 hover:underline">{a.extend}</button></form>
                  </td>
                  <td className="tabular-nums">{c.members}</td>
                  <td className="tabular-nums">{c.patients}</td>
                  <td className="text-xs text-muted">{fmt(c.createdAt)}</td>
                  <td>
                    <div className="flex max-w-80 flex-wrap gap-1">
                      {FEATURES.map((f) => {
                        const o = ov.find((x) => x.feature === f);
                        const on = o ? o.enabled : base.has(f);
                        return (
                          <form key={f} action={adminSetFeature}>
                            <input type="hidden" name="orgId" value={c.id} />
                            <input type="hidden" name="feature" value={f} />
                            <input type="hidden" name="enabled" value={String(!on)} />
                            <button title={o ? "override" : "plan"} className={`badge ${on ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-500"} ${o ? "ring-1 ring-current" : ""}`}>{f}</button>
                          </form>
                        );
                      })}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
