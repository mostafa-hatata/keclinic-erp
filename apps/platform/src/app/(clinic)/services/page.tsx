import { asc, eq } from "drizzle-orm";
import { db, schema, SPECIALTIES } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { createService, toggleService, updateServicePrice } from "@/server/actions/clinic";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Services" };

export default async function ServicesPage() {
  const [ctx, { t, locale }] = await Promise.all([requirePermission("service", "read"), getI18n()]);
  const rows = await db
    .select()
    .from(schema.service)
    .where(eq(schema.service.organizationId, ctx.orgId))
    .orderBy(asc(schema.service.specialty), asc(schema.service.nameAr));
  const s = t.services;
  const canEdit = can(ctx.role, "service", "update");
  const spName = (k: string | null) => {
    const sp = SPECIALTIES.find((x) => x.key === k);
    return sp ? (locale === "ar" ? sp.nameAr : sp.nameEn) : "-";
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{s.title}</h1>

      <div className="card overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr><th>{locale === "ar" ? s.nameAr : s.nameEn}</th><th>{s.specialty}</th><th>{s.duration}</th><th>{s.sessions}</th><th>{s.price} ({ctx.settings.currency})</th><th></th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={r.active ? "" : "opacity-50"}>
                <td className="font-medium">{locale === "ar" ? r.nameAr : r.nameEn}</td>
                <td className="text-muted">{spName(r.specialty)}</td>
                <td className="tabular-nums">{r.durationMinutes}</td>
                <td className="tabular-nums">{r.sessions}</td>
                <td>
                  {canEdit ? (
                    <form action={updateServicePrice} className="flex items-center gap-2">
                      <input type="hidden" name="id" value={r.id} />
                      <input name="price" type="number" min={0} step="1" defaultValue={Number(r.price)} className="input w-28 py-1.5 tabular-nums" dir="ltr" />
                      <button className="btn-ghost px-2 py-1 text-xs">{t.common.save}</button>
                    </form>
                  ) : (
                    Number(r.price)
                  )}
                </td>
                <td>
                  {canEdit && (
                    <form action={toggleService}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="active" value={String(!r.active)} />
                      <button className={r.active ? "badge bg-emerald-50 text-emerald-700" : "badge bg-zinc-100 text-zinc-600"}>
                        {r.active ? t.common.active : t.common.inactive}
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {can(ctx.role, "service", "create") && (
        <section className="card p-5">
          <h2 className="mb-4 font-semibold">{s.add}</h2>
          <ActionForm
            action={createService}
            submitLabel={t.common.save}
            pendingLabel={t.common.loading}
            errors={{ default: t.common.error }}
            className="grid gap-4 sm:grid-cols-5"
          >
            <div className="sm:col-span-2"><label className="label" htmlFor="nameAr">{s.nameAr}</label><input className="input" id="nameAr" name="nameAr" required minLength={2} maxLength={120} dir="rtl" /></div>
            <div className="sm:col-span-3"><label className="label" htmlFor="nameEn">{s.nameEn}</label><input className="input" id="nameEn" name="nameEn" required minLength={2} maxLength={120} dir="ltr" /></div>
            <div><label className="label" htmlFor="durationMinutes">{s.duration}</label><input className="input" id="durationMinutes" name="durationMinutes" type="number" min={5} max={600} defaultValue={30} required /></div>
            <div><label className="label" htmlFor="sessions">{s.sessions}</label><input className="input" id="sessions" name="sessions" type="number" min={1} max={100} defaultValue={1} required /></div>
            <div><label className="label" htmlFor="price">{s.price}</label><input className="input" id="price" name="price" type="number" min={0} defaultValue={0} required /></div>
          </ActionForm>
        </section>
      )}
    </div>
  );
}
