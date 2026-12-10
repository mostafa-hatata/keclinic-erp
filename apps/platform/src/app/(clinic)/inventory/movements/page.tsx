import { and, desc, eq } from "drizzle-orm";
import { ArrowDownToLine, ArrowLeftRight, ClipboardCheck, History } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { cn, formatDateTime, formatNumber } from "@/lib/utils";
import { adjustStockAction, receiveStockAction, transferStockAction } from "@/server/actions/modules";
import { lookupProducts, lookupWarehouses } from "@/server/lookups";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Stock movements" };

export default async function MovementsPage() {
  const [ctx, { m, t, locale }] = await Promise.all([requirePermission("inventory", "read"), getI18n()]);
  const s = m.stock;
  const tz = ctx.settings.timezone;
  const [rows, products, warehouses] = await Promise.all([
    db
      .select({ mv: schema.stockMovement, product: schema.product.name, unit: schema.product.unit, warehouse: schema.warehouse.name, lot: schema.stockBatch.lot, by: schema.user.name })
      .from(schema.stockMovement)
      .innerJoin(schema.product, eq(schema.product.id, schema.stockMovement.productId))
      .innerJoin(schema.warehouse, eq(schema.warehouse.id, schema.stockMovement.warehouseId))
      .leftJoin(schema.stockBatch, eq(schema.stockBatch.id, schema.stockMovement.batchId))
      .leftJoin(schema.user, eq(schema.user.id, schema.stockMovement.createdByUserId))
      .where(and(eq(schema.stockMovement.organizationId, ctx.orgId)))
      .orderBy(desc(schema.stockMovement.createdAt))
      .limit(150),
    lookupProducts(ctx.orgId),
    lookupWarehouses(ctx.orgId),
  ]);
  const manage = can(ctx.role, "inventory", "manage");
  const productSelect = (
    <select name="productId" className="input" required defaultValue="">
      <option value="" disabled>{s.pickProduct}</option>
      {products.map((p) => <option key={p.id} value={p.id}>{p.name} · {formatNumber(p.onHand, locale)} {p.unit}</option>)}
    </select>
  );
  const whSelect = (name: string, label: string) => (
    <div>
      <label className="label">{label}</label>
      <select name={name} className="input" defaultValue={warehouses[0]?.id ?? ""}>
        {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
      </select>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader title={s.movements} icon={History} />
      {manage && (
        <div className="grid gap-4 lg:grid-cols-3">
          <section className="card p-5">
            <h2 className="mb-3 flex items-center gap-2 font-semibold"><ArrowDownToLine className="size-4 text-emerald-600" />{s.receive}</h2>
            <ActionForm action={receiveStockAction} submitLabel={s.receive} pendingLabel={t.common.loading} errors={m.errors} className="grid grid-cols-2 gap-3">
              <div className="col-span-2">{productSelect}</div>
              <input name="quantity" type="number" min={0.01} step="0.01" className="input" placeholder={s.quantity} required />
              <input name="unitCost" type="number" min={0} step="0.01" className="input" placeholder={s.cost} />
              <input name="lot" className="input" placeholder={s.lot} maxLength={40} />
              <input name="expiresAt" type="date" className="input" aria-label={s.expiresAt} />
              {warehouses.length > 1 && <div className="col-span-2">{whSelect("warehouseId", s.warehouse)}</div>}
            </ActionForm>
          </section>
          <section className="card p-5">
            <h2 className="mb-3 flex items-center gap-2 font-semibold"><ClipboardCheck className="size-4 text-sky-600" />{s.adjust}</h2>
            <ActionForm action={adjustStockAction} submitLabel={s.adjust} pendingLabel={t.common.loading} errors={m.errors} className="grid gap-3">
              {productSelect}
              <input name="countedQuantity" type="number" min={0} step="0.01" className="input" placeholder={s.counted} required />
              <input name="note" className="input" placeholder={s.note} maxLength={200} />
              {warehouses.length > 1 && whSelect("warehouseId", s.warehouse)}
            </ActionForm>
          </section>
          <section className="card p-5">
            <h2 className="mb-3 flex items-center gap-2 font-semibold"><ArrowLeftRight className="size-4 text-violet-600" />{s.transfer}</h2>
            {warehouses.length < 2 ? (
              <p className="text-sm text-muted">{s.addWarehouse}</p>
            ) : (
              <ActionForm action={transferStockAction} submitLabel={s.transfer} pendingLabel={t.common.loading} errors={m.errors} className="grid grid-cols-2 gap-3">
                <div className="col-span-2">{productSelect}</div>
                {whSelect("fromWarehouseId", s.from)}
                {whSelect("toWarehouseId", s.to)}
                <input name="quantity" type="number" min={0.01} step="0.01" className="input col-span-2" placeholder={s.quantity} required />
              </ActionForm>
            )}
          </section>
        </div>
      )}

      <Section title={s.movements}>
        {rows.length === 0 ? (
          <EmptyState icon={History} title={s.empty} />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{s.date}</th>
                  <th>{s.name}</th>
                  <th>{s.kind}</th>
                  <th>{s.quantity}</th>
                  <th>{s.warehouse}</th>
                  <th>{s.note}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ mv, product, unit, warehouse, lot, by }) => {
                  const q = Number(mv.quantity);
                  return (
                    <tr key={mv.id}>
                      <td className="whitespace-nowrap text-muted">{formatDateTime(mv.createdAt, tz, locale)}</td>
                      <td className="font-medium">{product}{lot ? <span className="ms-1 text-xs text-muted">({lot})</span> : null}</td>
                      <td><span className="badge bg-zinc-100 text-zinc-700">{s.movementTypes[mv.type]}</span></td>
                      <td className={cn("font-semibold tabular-nums", q < 0 ? "text-red-700" : "text-emerald-700")} dir="ltr">{q > 0 ? "+" : ""}{formatNumber(q, locale)} <span className="text-xs font-normal text-muted">{unit}</span></td>
                      <td className="text-muted">{warehouse}</td>
                      <td className="text-xs text-muted">{[mv.note, by].filter(Boolean).join(" · ") || "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
}
