import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { Pencil } from "lucide-react";
import { db, schema, SPECIALTIES } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { servicesDict } from "@/lib/dict-services";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { createService, toggleService, updateServicePrice } from "@/server/actions/clinic";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Services" };

export default async function ServicesPage() {
  const [ctx, { t, locale }] = await Promise.all([requirePermission("service", "read"), getI18n()]);
  const showMaterials = ctx.features.has("inventory");
  const [rows, materials] = await Promise.all([
    db.select().from(schema.service).where(eq(schema.service.organizationId, ctx.orgId)).orderBy(asc(schema.service.specialty), asc(schema.service.nameAr)),
    showMaterials
      ? db
          .select({ serviceId: schema.serviceConsumable.serviceId, quantity: schema.serviceConsumable.quantity, product: schema.product.name, unit: schema.product.unit })
          .from(schema.serviceConsumable)
          .innerJoin(schema.product, eq(schema.product.id, schema.serviceConsumable.productId))
          .where(eq(schema.serviceConsumable.organizationId, ctx.orgId))
          .orderBy(asc(schema.product.name))
      : Promise.resolve([]),
  ]);
  const s = t.services;
  const d = servicesDict[locale];
  const canEdit = can(ctx.role, "service", "update");
  const spName = (k: string | null) => {
    const sp = SPECIALTIES.find((x) => x.key === k);
    return sp ? (locale === "ar" ? sp.nameAr : sp.nameEn) : "-";
  };
  const specialties = SPECIALTIES.filter((x) => ctx.settings.specialties.includes(x.key));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{s.title}</h1>

      <div className="card overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>{locale === "ar" ? s.nameAr : s.nameEn}</th>
              <th>{s.specialty}</th>
              <th>{s.duration}</th>
              <th>{s.sessions}</th>
              <th>{s.price} ({ctx.settings.currency})</th>
              {showMaterials && <th>{d.materials}</th>}
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const used = materials.filter((x) => x.serviceId === r.id);
              return (
                <tr key={r.id} className={r.active ? "" : "opacity-50"}>
                  <td className="font-medium">
                    {canEdit ? <Link href={`/services/${r.id}`} className="hover:text-brand-700 hover:underline">{locale === "ar" ? r.nameAr : r.nameEn}</Link> : locale === "ar" ? r.nameAr : r.nameEn}
                  </td>
                  <td className="text-muted">{spName(r.specialty)}</td>
                  <td className="tabular-nums">{r.durationMinutes}</td>
                  <td className="tabular-nums">{r.sessions}</td>
                  <td>
                    {canEdit ? (
                      <form action={updateServicePrice} className="flex items-center gap-2">
                        <input type="hidden" name="id" value={r.id} />
                        <input name="price" type="number" min={0} step="1" defaultValue={Number(r.price)} className="input w-28 py-1.5 tabular-nums" dir="ltr" aria-label={s.price} />
                        <button className="btn-ghost px-2 py-1 text-xs">{t.common.save}</button>
                      </form>
                    ) : (
                      Number(r.price)
                    )}
                  </td>
                  {showMaterials && (
                    <td className="max-w-56 text-xs text-muted" title={used.map((x) => `${x.product} × ${Number(x.quantity)} ${x.unit}`).join("\n")}>
                      {used.length === 0 ? (
                        d.none
                      ) : (
                        <>
                          <span className="font-medium text-ink">{d.count(used.length)}</span>
                          <span className="block truncate">{used.map((x) => `${x.product} × ${Number(x.quantity)}`).join("، ")}</span>
                        </>
                      )}
                    </td>
                  )}
                  <td>
                    <div className="flex items-center justify-end gap-1.5">
                      {canEdit && (
                        <form action={toggleService}>
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="active" value={String(!r.active)} />
                          <button className={r.active ? "badge bg-emerald-50 text-emerald-700" : "badge bg-zinc-100 text-zinc-600"}>
                            {r.active ? t.common.active : t.common.inactive}
                          </button>
                        </form>
                      )}
                      {canEdit && <Link href={`/services/${r.id}`} className="btn-outline px-2.5 py-1 text-xs"><Pencil className="size-3.5" />{d.edit}</Link>}
                    </div>
                  </td>
                </tr>
              );
            })}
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
            className="grid gap-4 sm:grid-cols-6"
          >
            <div className="sm:col-span-3"><label className="label" htmlFor="nameAr">{s.nameAr}</label><input className="input" id="nameAr" name="nameAr" required minLength={2} maxLength={120} dir="rtl" /></div>
            <div className="sm:col-span-3"><label className="label" htmlFor="nameEn">{s.nameEn}</label><input className="input" id="nameEn" name="nameEn" required minLength={2} maxLength={120} dir="ltr" /></div>
            <div className="sm:col-span-3">
              <label className="label" htmlFor="specialty">{s.specialty}</label>
              <select className="input" id="specialty" name="specialty" defaultValue={specialties.length === 1 ? specialties[0]!.key : ""}>
                <option value="">{d.general}</option>
                {specialties.map((x) => <option key={x.key} value={x.key}>{locale === "ar" ? x.nameAr : x.nameEn}</option>)}
              </select>
            </div>
            <div className="sm:col-span-1"><label className="label" htmlFor="durationMinutes">{s.duration}</label><input className="input" id="durationMinutes" name="durationMinutes" type="number" min={5} max={600} defaultValue={30} required /></div>
            <div className="sm:col-span-1"><label className="label" htmlFor="sessions">{s.sessions}</label><input className="input" id="sessions" name="sessions" type="number" min={1} max={100} defaultValue={1} required /></div>
            <div className="sm:col-span-1"><label className="label" htmlFor="price">{s.price}</label><input className="input" id="price" name="price" type="number" min={0} defaultValue={0} required /></div>
          </ActionForm>
        </section>
      )}
    </div>
  );
}
