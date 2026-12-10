import { desc, eq, sql } from "drizzle-orm";
import { ShoppingCart, Truck, PackageCheck } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { InvoiceStatus } from "@/components/invoice-status";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { getI18n } from "@/lib/i18n";
import { formatDate, formatMoney } from "@/lib/utils";
import { createPurchaseOrderAction, createSupplierAction, receivePurchaseOrderAction } from "@/server/actions/modules";
import { lookupProducts, lookupWarehouses } from "@/server/lookups";
import { requirePermission } from "@/server/tenant";
import { POBuilder } from "./po-builder";

export const metadata = { title: "Purchasing" };

export default async function PurchasesPage() {
  const [ctx, { m, t, locale }] = await Promise.all([requirePermission("inventory", "manage"), getI18n()]);
  const p = m.purchases;
  const cur = ctx.settings.currency;
  const tz = ctx.settings.timezone;
  const [suppliers, orders, products, warehouses] = await Promise.all([
    db.select().from(schema.supplier).where(eq(schema.supplier.organizationId, ctx.orgId)).orderBy(schema.supplier.name),
    db
      .select({ po: schema.purchaseOrder, supplier: schema.supplier.name, warehouse: schema.warehouse.name, lines: sql<number>`(select count(*)::int from purchase_order_item poi where poi.purchase_order_id = "purchase_order"."id")` })
      .from(schema.purchaseOrder)
      .leftJoin(schema.supplier, eq(schema.supplier.id, schema.purchaseOrder.supplierId))
      .innerJoin(schema.warehouse, eq(schema.warehouse.id, schema.purchaseOrder.warehouseId))
      .where(eq(schema.purchaseOrder.organizationId, ctx.orgId))
      .orderBy(desc(schema.purchaseOrder.orderedAt))
      .limit(100),
    lookupProducts(ctx.orgId),
    lookupWarehouses(ctx.orgId),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title={p.title} subtitle={p.subtitle} icon={ShoppingCart} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Section title={p.newOrder}>
            <div className="p-5">
              {products.length === 0 ? (
                <p className="text-sm text-muted">{m.stock.emptyHint}</p>
              ) : (
                <POBuilder
                  action={createPurchaseOrderAction}
                  suppliers={suppliers.map((s) => ({ id: s.id, name: s.name }))}
                  warehouses={warehouses}
                  products={products.map((x) => ({ id: x.id, name: x.name, cost: x.cost, unit: x.unit }))}
                  currency={cur}
                  locale={locale}
                  errors={m.errors}
                  l={{ supplier: p.supplier, warehouse: m.stock.warehouse, pickProduct: m.stock.pickProduct, quantity: m.stock.quantity, cost: m.stock.cost, lot: m.stock.lot, expiresAt: m.stock.expiresAt, addLine: m.invoices.addItem, total: p.total, create: t.common.save }}
                />
              )}
            </div>
          </Section>
          <Section title={p.orders}>
            {orders.length === 0 ? (
              <EmptyState icon={Truck} title={p.empty} />
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{p.number}</th>
                      <th>{p.supplier}</th>
                      <th>{m.stock.date}</th>
                      <th>{p.total}</th>
                      <th>{p.status}</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map(({ po, supplier, warehouse, lines }) => (
                      <tr key={po.id}>
                        <td className="font-mono text-xs text-muted">#{po.number}</td>
                        <td>
                          <p className="font-medium">{supplier ?? "—"}</p>
                          <p className="text-xs text-muted">{warehouse} · {lines} {p.lines}</p>
                        </td>
                        <td className="text-muted">{formatDate(po.orderedAt, tz, locale)}</td>
                        <td className="tabular-nums">{formatMoney(po.total, cur, locale, true)}</td>
                        <td><InvoiceStatus status={po.status} label={p.statuses[po.status]} /></td>
                        <td>
                          {po.status === "ordered" && (
                            <ActionForm action={receivePurchaseOrderAction} submitLabel={p.receive} pendingLabel="…" errors={m.errors}>
                              <input type="hidden" name="purchaseOrderId" value={po.id} />
                            </ActionForm>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </div>
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-3 flex items-center gap-2 font-semibold"><PackageCheck className="size-4 text-brand-600" />{p.suppliers}</h2>
            {suppliers.length === 0 ? (
              <p className="mb-4 text-sm text-muted">{p.noSuppliers}</p>
            ) : (
              <ul className="mb-4 divide-y divide-line text-sm">
                {suppliers.map((s) => (
                  <li key={s.id} className="flex justify-between py-2">
                    <span className="font-medium">{s.name}</span>
                    <span className="text-muted" dir="ltr">{s.phone ?? ""}</span>
                  </li>
                ))}
              </ul>
            )}
            <ActionForm action={createSupplierAction} submitLabel={p.addSupplier} pendingLabel={t.common.loading} errors={m.errors} className="grid gap-2">
              <input name="name" className="input" placeholder={p.supplierName} required minLength={2} />
              <input name="phone" className="input" placeholder={p.phone} dir="ltr" />
            </ActionForm>
          </section>
        </div>
      </div>
    </div>
  );
}
