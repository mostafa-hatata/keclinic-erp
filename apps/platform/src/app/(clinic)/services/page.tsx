import { asc, eq } from "drizzle-orm";
import { db, schema, SPECIALTIES } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { createService, toggleService, updateServicePrice } from "@/server/actions/clinic";
import { setConsumableAction } from "@/server/actions/modules";
import { lookupProducts } from "@/server/lookups";
import { FlaskConical } from "lucide-react";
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
  const { m } = await getI18n();
  const showConsumables = ctx.features.has("inventory") && can(ctx.role, "inventory", "manage");
  const [products, consumables] = showConsumables
    ? await Promise.all([
        lookupProducts(ctx.orgId),
        db
          .select({ serviceId: schema.serviceConsumable.serviceId, productId: schema.serviceConsumable.productId, quantity: schema.serviceConsumable.quantity, product: schema.product.name, unit: schema.product.unit })
          .from(schema.serviceConsumable)
          .innerJoin(schema.product, eq(schema.product.id, schema.serviceConsumable.productId))
          .where(eq(schema.serviceConsumable.organizationId, ctx.orgId)),
      ])
    : [[], []];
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

      {showConsumables && (
        <section className="card p-5">
          <h2 className="flex items-center gap-2 font-semibold"><FlaskConical className="size-4 text-brand-600" />{m.stock.consumables}</h2>
          <p className="mb-4 text-sm text-muted">{m.stock.consumablesHint}</p>
          {consumables.length > 0 && (
            <ul className="mb-4 grid gap-2 sm:grid-cols-2">
              {rows.filter((r) => consumables.some((c) => c.serviceId === r.id)).map((r) => (
                <li key={r.id} className="rounded-xl border border-line p-3 text-sm">
                  <p className="mb-1 font-medium">{locale === "ar" ? r.nameAr : r.nameEn}</p>
                  <p className="text-muted">{consumables.filter((c) => c.serviceId === r.id).map((c) => `${c.product} × ${Number(c.quantity)} ${c.unit}`).join(" · ")}</p>
                </li>
              ))}
            </ul>
          )}
          <ActionForm action={setConsumableAction} submitLabel={m.stock.addConsumable} pendingLabel={t.common.loading} errors={m.errors} className="grid gap-3 sm:grid-cols-3">
            <select name="serviceId" className="input" required defaultValue="">
              <option value="" disabled>{s.title}</option>
              {rows.filter((r) => r.active).map((r) => <option key={r.id} value={r.id}>{locale === "ar" ? r.nameAr : r.nameEn}</option>)}
            </select>
            <select name="productId" className="input" required defaultValue="">
              <option value="" disabled>{m.stock.pickProduct}</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.unit})</option>)}
            </select>
            <input name="quantity" type="number" min={0} step="0.01" className="input" placeholder={`${m.stock.quantity} (0 = ${t.common.cancel})`} required />
          </ActionForm>
        </section>
      )}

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
