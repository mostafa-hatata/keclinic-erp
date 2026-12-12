import { pick } from "@/lib/locale";
import { and, asc, eq, gt, lte } from "drizzle-orm";
import { AlertTriangle, Boxes, CalendarClock, Coins, PackagePlus, Warehouse } from "lucide-react";
import { db, schema, stockLevels } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { addDays, todayIn } from "@/lib/time";
import { cn, formatDate, formatMoney, formatNumber } from "@/lib/utils";
import { createProductAction, createWarehouseAction, setWarehouseSpecialtyAction } from "@/server/actions/modules";
import { SPECIALTIES } from "@keclinic/db";
import { lookupWarehouses } from "@/server/lookups";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Stock" };

export default async function StockPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const [ctx, { m, t, f, locale }, sp] = await Promise.all([requirePermission("inventory", "read"), getI18n(), searchParams]);
  const s = m.stock;
  const cur = ctx.settings.currency;
  const tz = ctx.settings.timezone;
  const today = todayIn(tz);
  const soon = addDays(today, 60);
  const spName = (k: string) => {
    const sp = SPECIALTIES.find((x) => x.key === k);
    return sp ? (locale === "ar" ? sp.nameAr : sp.nameEn) : k;
  };
  const [levels, warehouses, expiring] = await Promise.all([
    stockLevels(db, ctx.orgId),
    lookupWarehouses(ctx.orgId),
    db
      .select({ id: schema.stockBatch.id, product: schema.product.name, lot: schema.stockBatch.lot, expiresAt: schema.stockBatch.expiresAt, quantity: schema.stockBatch.quantity, unit: schema.product.unit, warehouse: schema.warehouse.name })
      .from(schema.stockBatch)
      .innerJoin(schema.product, eq(schema.product.id, schema.stockBatch.productId))
      .innerJoin(schema.warehouse, eq(schema.warehouse.id, schema.stockBatch.warehouseId))
      .where(and(eq(schema.stockBatch.organizationId, ctx.orgId), gt(schema.stockBatch.quantity, "0"), lte(schema.stockBatch.expiresAt, soon)))
      .orderBy(asc(schema.stockBatch.expiresAt))
      .limit(20),
  ]);
  const low = levels.filter((l) => l.low);
  const value = levels.reduce((sum, l) => sum + l.value, 0);
  const shown = sp.f === "low" ? low : levels;
  const manage = can(ctx.role, "inventory", "manage");

  return (
    <div className="space-y-6">
      <PageHeader title={s.title} subtitle={s.subtitle} icon={Boxes} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={s.products} value={levels.length} locale={locale} icon={Boxes} />
        <StatCard label={s.value} value={value} currency={cur} locale={locale} icon={Coins} tone="info" beam />
        <StatCard label={s.lowCount} value={low.length} locale={locale} icon={AlertTriangle} tone={low.length ? "bad" : "good"} href="/inventory?f=low" />
        <StatCard label={s.expiringCount} value={expiring.length} locale={locale} icon={CalendarClock} tone={expiring.length ? "warn" : "good"} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Section title={sp.f === "low" ? s.lowCount : s.products}>
            {shown.length === 0 ? (
              <EmptyState icon={Boxes} title={s.empty} hint={s.emptyHint} />
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{s.name}</th>
                      <th>{s.onHand}</th>
                      <th>{s.reorder}</th>
                      <th>{s.nextExpiry}</th>
                      <th className="text-end">{s.value}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((l) => {
                      const pct = l.reorderLevel > 0 ? Math.min(100, (l.onHand / (l.reorderLevel * 3)) * 100) : 100;
                      return (
                        <tr key={l.productId}>
                          <td>
                            <p className="font-medium">{l.name}</p>
                            <p className="text-xs text-muted">{l.sku ? `${l.sku} · ` : ""}{s.kinds[l.kind as "consumable" | "retail"]}</p>
                          </td>
                          <td className="min-w-36">
                            <div className="flex items-center gap-2">
                              <span className={cn("font-semibold tabular-nums", l.low && "text-red-700")}>{formatNumber(l.onHand, locale)}</span>
                              <span className="text-xs text-muted">{l.unit}</span>
                              {l.low && <span className="badge gap-1 bg-red-50 text-red-700"><AlertTriangle className="size-3" />{s.low}</span>}
                            </div>
                            <div className="mt-1.5 h-1.5 w-28 overflow-hidden rounded-full bg-zinc-100">
                              <div className={cn("h-full rounded-full", l.low ? "bg-red-500" : "bg-brand-500")} style={{ width: `${Math.max(3, pct)}%` }} />
                            </div>
                          </td>
                          <td className="tabular-nums text-muted">{formatNumber(l.reorderLevel, locale)}</td>
                          <td className={cn("text-sm", l.nextExpiry && l.nextExpiry <= soon ? "font-medium text-amber-700" : "text-muted")}>{l.nextExpiry ? formatDate(l.nextExpiry, tz, locale) : "—"}</td>
                          <td className="text-end tabular-nums">{formatMoney(l.value, cur, locale)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Section>

          {expiring.length > 0 && (
            <Section title={<span className="inline-flex items-center gap-2"><CalendarClock className="size-4 text-amber-600" />{s.expiringCount}</span>}>
              <ul>
                {expiring.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm first:border-t-0">
                    <span><b>{b.product}</b> <span className="text-muted">· {s.lot} {b.lot || "—"} · {b.warehouse}</span></span>
                    <span className="flex items-center gap-3">
                      <span className="tabular-nums">{formatNumber(b.quantity, locale)} {b.unit}</span>
                      <span className={cn("badge", b.expiresAt && b.expiresAt < today ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800")}>{formatDate(b.expiresAt!, tz, locale)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>

        {manage && (
          <div className="space-y-6">
            <section className="card p-5">
              <h2 className="mb-4 flex items-center gap-2 font-semibold"><PackagePlus className="size-4 text-brand-600" />{s.addProduct}</h2>
              <ActionForm action={createProductAction} submitLabel={t.common.save} pendingLabel={t.common.loading} errors={m.errors} className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="label" htmlFor="name">{s.name}</label>
                  <input id="name" name="name" className="input" required minLength={2} maxLength={120} />
                </div>
                <div>
                  <label className="label" htmlFor="kind">{s.kind}</label>
                  <select id="kind" name="kind" className="input">
                    <option value="consumable">{s.kinds.consumable}</option>
                    <option value="retail">{s.kinds.retail}</option>
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="unit">{s.unit}</label>
                  <input id="unit" name="unit" className="input" defaultValue={pick(locale, { ar: "قطعة", en: "unit", ru: "шт.", de: "Stk." })} maxLength={20} />
                </div>
                <div>
                  <label className="label" htmlFor="sku">{s.sku}</label>
                  <input id="sku" name="sku" className="input" maxLength={40} />
                </div>
                <div>
                  <label className="label" htmlFor="reorderLevel">{s.reorder}</label>
                  <input id="reorderLevel" name="reorderLevel" type="number" min={0} step="0.01" className="input" defaultValue={0} />
                </div>
                <div>
                  <label className="label" htmlFor="costPrice">{s.cost}</label>
                  <input id="costPrice" name="costPrice" type="number" min={0} step="0.01" className="input" defaultValue={0} />
                </div>
                <div>
                  <label className="label" htmlFor="salePrice">{s.sale}</label>
                  <input id="salePrice" name="salePrice" type="number" min={0} step="0.01" className="input" defaultValue={0} />
                </div>
                <div>
                  <label className="label" htmlFor="openingQty">{s.onHand}</label>
                  <input id="openingQty" name="openingQty" type="number" min={0} step="0.01" className="input" defaultValue={0} />
                </div>
                <div>
                  <label className="label" htmlFor="expiresAt">{s.expiresAt}</label>
                  <input id="expiresAt" name="expiresAt" type="date" className="input" />
                </div>
                <label className="col-span-2 flex items-center gap-2 text-sm">
                  <input type="checkbox" name="trackExpiry" className="size-4 accent-brand-600" /> {s.trackExpiry}
                </label>
              </ActionForm>
            </section>
            <section className="card p-5">
              <h2 className="mb-3 flex items-center gap-2 font-semibold"><Warehouse className="size-4 text-brand-600" />{s.warehouses}</h2>
              <p className="mb-3 text-xs text-muted">{f.stores.hint}</p>
              <ul className="mb-4 space-y-2">
                {warehouses.map((w) => (
                  <li key={w.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-2">
                    <span className={cn("badge py-1", w.isDefault ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-800")}>{w.name}</span>
                    <form action={setWarehouseSpecialtyAction} className="flex items-center gap-1">
                      <input type="hidden" name="id" value={w.id} />
                      <select name="specialty" defaultValue={w.specialty ?? ""} className="input w-auto py-1 text-xs" aria-label={f.stores.specialty}>
                        <option value="">{f.stores.general}</option>
                        {ctx.settings.specialties.map((k) => <option key={k} value={k}>{spName(k)}</option>)}
                      </select>
                      <button className="btn-ghost px-2 py-1 text-xs">{t.common.save}</button>
                    </form>
                  </li>
                ))}
              </ul>
              <ActionForm action={createWarehouseAction} submitLabel={s.addWarehouse} pendingLabel={t.common.loading} errors={m.errors} className="grid gap-2">
                <input name="name" className="input" placeholder={s.addWarehouse} required minLength={2} maxLength={80} />
                <select name="specialty" defaultValue="" className="input" aria-label={f.stores.specialty}>
                  <option value="">{f.stores.general}</option>
                  {ctx.settings.specialties.map((k) => <option key={k} value={k}>{f.stores.specialty}: {spName(k)}</option>)}
                </select>
              </ActionForm>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
