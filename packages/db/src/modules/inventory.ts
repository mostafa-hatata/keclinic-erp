import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { newId } from "../ids";
import { appointment, product, purchaseOrder, purchaseOrderItem, service, serviceConsumable, stockBatch, stockMovement, warehouse } from "../schema";
import { nextNumber, type Conn, type Tx } from "./common";
import { DomainError, fromCents, qty, toCents } from "./money";
import { useProductUnits } from "./units";
import type { DB } from "../client";

type MovementType = (typeof stockMovement.$inferInsert)["type"];

export async function ensureDefaultWarehouse(tx: Conn, organizationId: string): Promise<string> {
  const [w] = await tx
    .select({ id: warehouse.id })
    .from(warehouse)
    .where(and(eq(warehouse.organizationId, organizationId), eq(warehouse.isDefault, true)))
    .limit(1);
  if (w) return w.id;
  const id = newId("wh");
  await tx.insert(warehouse).values({ id, organizationId, name: "المخزن الرئيسي", isDefault: true });
  return id;
}

async function assertProduct(tx: Conn, organizationId: string, productId: string) {
  const [p] = await tx.select().from(product).where(and(eq(product.id, productId), eq(product.organizationId, organizationId))).limit(1);
  if (!p) throw new DomainError("product_not_found");
  return p;
}

async function assertWarehouse(tx: Conn, organizationId: string, warehouseId: string) {
  const [w] = await tx.select({ id: warehouse.id }).from(warehouse).where(and(eq(warehouse.id, warehouseId), eq(warehouse.organizationId, organizationId))).limit(1);
  if (!w) throw new DomainError("warehouse_not_found");
}

export interface ReceiveInput {
  organizationId: string;
  productId: string;
  warehouseId?: string;
  quantity: number;
  unitCost?: number;
  lot?: string | null;
  expiresAt?: string | null;
  type?: MovementType;
  refType?: string;
  refId?: string;
  note?: string;
  userId?: string | null;
}

/** Adds stock to a lot (creating it if needed) and logs the movement. */
export async function receiveStock(tx: Tx, input: ReceiveInput) {
  if (!(input.quantity > 0)) throw new DomainError("invalid_quantity");
  const p = await assertProduct(tx, input.organizationId, input.productId);
  const warehouseId = input.warehouseId ?? (await ensureDefaultWarehouse(tx, input.organizationId));
  await assertWarehouse(tx, input.organizationId, warehouseId);
  const unitCost = fromCents(toCents(input.unitCost ?? p.costPrice));
  const lot = (input.lot ?? "").trim();
  const [batch] = await tx
    .insert(stockBatch)
    .values({
      id: newId("bat"),
      organizationId: input.organizationId,
      productId: input.productId,
      warehouseId,
      lot,
      expiresAt: input.expiresAt ?? null,
      quantity: qty(input.quantity).toFixed(2),
      unitCost,
    })
    .onConflictDoUpdate({
      target: [stockBatch.productId, stockBatch.warehouseId, stockBatch.lot],
      set: {
        quantity: sql`${stockBatch.quantity} + ${qty(input.quantity).toFixed(2)}::numeric`,
        unitCost,
        expiresAt: sql`coalesce(${input.expiresAt ?? null}::date, ${stockBatch.expiresAt})`,
      },
    })
    .returning({ id: stockBatch.id });
  await tx.insert(stockMovement).values({
    id: newId("mov"),
    organizationId: input.organizationId,
    productId: input.productId,
    warehouseId,
    batchId: batch!.id,
    type: input.type ?? "receive",
    quantity: qty(input.quantity).toFixed(2),
    unitCost,
    refType: input.refType ?? null,
    refId: input.refId ?? null,
    note: input.note ?? null,
    createdByUserId: input.userId ?? null,
  });
  return batch!.id;
}

export interface RemoveInput {
  organizationId: string;
  productId: string;
  warehouseId?: string;
  quantity: number;
  type: MovementType;
  /** Allow going below zero (used for automatic consumption so a visit is never blocked). */
  allowNegative?: boolean;
  refType?: string;
  refId?: string;
  note?: string;
  userId?: string | null;
}

/** Takes stock out, first-expiring lot first (FEFO). Returns the quantity that was short, if any. */
export async function removeStock(tx: Tx, input: RemoveInput): Promise<{ shortage: number }> {
  if (!(input.quantity > 0)) throw new DomainError("invalid_quantity");
  await assertProduct(tx, input.organizationId, input.productId);
  const warehouseId = input.warehouseId ?? (await ensureDefaultWarehouse(tx, input.organizationId));
  await assertWarehouse(tx, input.organizationId, warehouseId);

  const batches = await tx
    .select()
    .from(stockBatch)
    .where(and(eq(stockBatch.productId, input.productId), eq(stockBatch.warehouseId, warehouseId), eq(stockBatch.organizationId, input.organizationId)))
    .orderBy(sql`${stockBatch.expiresAt} asc nulls last`, asc(stockBatch.createdAt))
    .for("update");

  let remaining = toCents(input.quantity);
  const available = batches.reduce((s, b) => s + Math.max(0, toCents(b.quantity)), 0);
  if (remaining > available && !input.allowNegative) throw new DomainError("insufficient_stock");

  for (const b of batches) {
    if (remaining <= 0) break;
    const have = toCents(b.quantity);
    if (have <= 0) continue;
    const take = Math.min(have, remaining);
    await tx.update(stockBatch).set({ quantity: sql`${stockBatch.quantity} - ${fromCents(take)}::numeric` }).where(eq(stockBatch.id, b.id));
    await tx.insert(stockMovement).values({
      id: newId("mov"),
      organizationId: input.organizationId,
      productId: input.productId,
      warehouseId,
      batchId: b.id,
      type: input.type,
      quantity: fromCents(-take),
      unitCost: b.unitCost,
      refType: input.refType ?? null,
      refId: input.refId ?? null,
      note: input.note ?? null,
      createdByUserId: input.userId ?? null,
    });
    remaining -= take;
  }

  const shortage = remaining;
  if (shortage > 0) {
    // book the shortage on the default lot so on-hand goes negative and shows up in alerts
    const [neg] = await tx
      .insert(stockBatch)
      .values({ id: newId("bat"), organizationId: input.organizationId, productId: input.productId, warehouseId, lot: "", quantity: fromCents(-shortage) })
      .onConflictDoUpdate({ target: [stockBatch.productId, stockBatch.warehouseId, stockBatch.lot], set: { quantity: sql`${stockBatch.quantity} - ${fromCents(shortage)}::numeric` } })
      .returning({ id: stockBatch.id });
    await tx.insert(stockMovement).values({
      id: newId("mov"),
      organizationId: input.organizationId,
      productId: input.productId,
      warehouseId,
      batchId: neg!.id,
      type: input.type,
      quantity: fromCents(-shortage),
      refType: input.refType ?? null,
      refId: input.refId ?? null,
      note: "shortage",
      createdByUserId: input.userId ?? null,
    });
  }
  return { shortage: shortage / 100 };
}

/** Stock count: sets the on-hand quantity of a product in a warehouse to what was counted. */
export async function adjustStock(db: DB, input: { organizationId: string; productId: string; warehouseId?: string; countedQuantity: number; note?: string; userId?: string | null }) {
  return db.transaction(async (tx) => {
    const warehouseId = input.warehouseId ?? (await ensureDefaultWarehouse(tx, input.organizationId));
    const [row] = await tx
      .select({ q: sql<string>`coalesce(sum(${stockBatch.quantity}), 0)` })
      .from(stockBatch)
      .where(and(eq(stockBatch.productId, input.productId), eq(stockBatch.warehouseId, warehouseId), eq(stockBatch.organizationId, input.organizationId)));
    const diff = toCents(input.countedQuantity) - toCents(row?.q);
    if (diff > 0) await receiveStock(tx, { ...input, warehouseId, quantity: diff / 100, type: "adjust", note: input.note ?? "stock count" });
    if (diff < 0) await removeStock(tx, { ...input, warehouseId, quantity: -diff / 100, type: "adjust", allowNegative: true, note: input.note ?? "stock count" });
    return { difference: diff / 100 };
  });
}

export async function transferStock(db: DB, input: { organizationId: string; productId: string; fromWarehouseId: string; toWarehouseId: string; quantity: number; userId?: string | null }) {
  if (input.fromWarehouseId === input.toWarehouseId) throw new DomainError("same_warehouse");
  return db.transaction(async (tx) => {
    const ref = newId("trf");
    await removeStock(tx, { ...input, warehouseId: input.fromWarehouseId, type: "transfer_out", refType: "transfer", refId: ref });
    await receiveStock(tx, { ...input, warehouseId: input.toWarehouseId, type: "transfer_in", refType: "transfer", refId: ref });
  });
}

/**
 * The store a service takes its materials from: the store set for the service's
 * specialty (e.g. dental materials store) when there is one, else the default store.
 */
export async function warehouseForService(tx: Conn, organizationId: string, serviceId: string): Promise<string> {
  const [row] = await tx
    .select({ id: warehouse.id })
    .from(warehouse)
    .innerJoin(service, and(eq(service.id, serviceId), eq(service.organizationId, organizationId)))
    .where(and(eq(warehouse.organizationId, organizationId), eq(warehouse.specialty, service.specialty)))
    .orderBy(asc(warehouse.createdAt))
    .limit(1);
  return row?.id ?? ensureDefaultWarehouse(tx, organizationId);
}

/**
 * Deducts the consumables configured for a service (when a visit is completed, or when the
 * service is billed). Products this visit already took (the doctor typed the real units, or
 * the invoice was issued first) are skipped, so nothing is deducted twice. Unit-dosed
 * products go through their open vials (see units.ts).
 */
export async function consumeForService(
  tx: Tx,
  input: { organizationId: string; serviceId: string; appointmentId?: string | null; invoiceId?: string | null; patientId?: string | null; userId?: string | null; times?: number },
) {
  const items = await tx
    .select()
    .from(serviceConsumable)
    .where(and(eq(serviceConsumable.serviceId, input.serviceId), eq(serviceConsumable.organizationId, input.organizationId)));
  const shortages: { productId: string; shortage: number }[] = [];
  if (!items.length) return shortages;
  const refType = input.appointmentId ? "appointment" : "invoice";
  const refId = input.appointmentId ?? input.invoiceId;
  if (!refId) throw new DomainError("invalid_reference");
  const done = new Set(
    (
      await tx
        .selectDistinct({ productId: stockMovement.productId })
        .from(stockMovement)
        .where(and(eq(stockMovement.organizationId, input.organizationId), eq(stockMovement.refType, refType), eq(stockMovement.refId, refId), inArray(stockMovement.type, ["consume", "sale"])))
    ).map((r) => r.productId),
  );
  let patientId = input.patientId ?? null;
  if (!patientId && input.appointmentId) {
    const [a] = await tx.select({ p: appointment.patientId }).from(appointment).where(eq(appointment.id, input.appointmentId)).limit(1);
    patientId = a?.p ?? null;
  }
  const warehouseId = await warehouseForService(tx, input.organizationId, input.serviceId);
  for (const it of items) {
    if (done.has(it.productId)) continue;
    const r = await useProductUnits(tx, {
      organizationId: input.organizationId,
      warehouseId,
      productId: it.productId,
      units: Number(it.quantity) * (input.times ?? 1),
      patientId,
      type: "consume",
      refType,
      refId,
      userId: input.userId,
    });
    if (r.short > 0) shortages.push({ productId: it.productId, shortage: r.short });
  }
  return shortages;
}

export interface VisitMaterial {
  productId: string;
  name: string;
  unit: string;
  /** Net quantity this visit took from stock (consumed minus returned). */
  used: number;
  /** How much of it was not in stock when it was taken (on-hand went below zero). */
  short: number;
}

/** What a visit took from stock, per product, from the movement log. */
export async function visitMaterials(db: Conn, organizationId: string, appointmentId: string): Promise<VisitMaterial[]> {
  const rows = await db
    .select({
      productId: product.id,
      name: product.name,
      unit: product.unit,
      used: sql<string>`-sum(${stockMovement.quantity})`,
      // a later return gives back the missing part first
      short: sql<string>`greatest(coalesce(-sum(${stockMovement.quantity}) filter (where ${stockMovement.note} = 'shortage'), 0) - coalesce(sum(${stockMovement.quantity}) filter (where ${stockMovement.type} = 'return'), 0), 0)`,
    })
    .from(stockMovement)
    .innerJoin(product, eq(product.id, stockMovement.productId))
    .where(
      and(
        eq(stockMovement.organizationId, organizationId),
        eq(stockMovement.refType, "appointment"),
        eq(stockMovement.refId, appointmentId),
        inArray(stockMovement.type, ["consume", "return"]),
      ),
    )
    .groupBy(product.id)
    .orderBy(asc(product.name));
  return rows.map((r) => ({ ...r, used: Number(r.used), short: Math.min(Number(r.short), Number(r.used)) }));
}

/**
 * Corrects what a completed visit used: for each product, sets the net quantity taken
 * to `quantity`. Extra use is deducted (never blocked, may go below zero); less use is
 * returned to the lot it came from. Products not listed are left as they are.
 */
export async function adjustVisitMaterials(
  db: DB,
  input: { organizationId: string; appointmentId: string; items: { productId: string; quantity: number }[]; userId?: string | null },
) {
  return db.transaction(async (tx) => {
    const [a] = await tx
      .select()
      .from(appointment)
      .where(and(eq(appointment.id, input.appointmentId), eq(appointment.organizationId, input.organizationId)))
      .for("update");
    if (!a) throw new DomainError("not_found");
    if (a.status !== "completed") throw new DomainError("not_completed");
    const current = new Map((await visitMaterials(tx, input.organizationId, a.id)).map((m) => [m.productId, m.used]));
    const ref = { refType: "appointment", refId: a.id, userId: input.userId, note: "visit correction" };
    const shortages: { productId: string; shortage: number }[] = [];
    let defaultWarehouse: string | undefined;

    for (const it of input.items) {
      if (!(it.quantity >= 0)) throw new DomainError("invalid_quantity");
      const diff = toCents(it.quantity) - toCents(current.get(it.productId) ?? 0);
      if (diff === 0) continue;
      // keep using the store this visit already took the product from
      const [last] = await tx
        .select({ warehouseId: stockMovement.warehouseId, batchId: stockMovement.batchId })
        .from(stockMovement)
        .where(and(eq(stockMovement.refType, "appointment"), eq(stockMovement.refId, a.id), eq(stockMovement.productId, it.productId), eq(stockMovement.type, "consume")))
        .orderBy(desc(stockMovement.createdAt))
        .limit(1);
      if (diff > 0) {
        const warehouseId =
          last?.warehouseId ?? (defaultWarehouse ??= a.serviceId ? await warehouseForService(tx, input.organizationId, a.serviceId) : await ensureDefaultWarehouse(tx, input.organizationId));
        const { shortage } = await removeStock(tx, { organizationId: input.organizationId, productId: it.productId, warehouseId, quantity: diff / 100, type: "consume", allowNegative: true, ...ref });
        if (shortage > 0) shortages.push({ productId: it.productId, shortage });
      } else {
        if (!last) continue;
        const [b] = last.batchId ? await tx.select().from(stockBatch).where(eq(stockBatch.id, last.batchId)).limit(1) : [];
        await receiveStock(tx, {
          organizationId: input.organizationId,
          productId: it.productId,
          warehouseId: last.warehouseId,
          quantity: -diff / 100,
          unitCost: b ? Number(b.unitCost) : undefined,
          lot: b?.lot ?? "",
          expiresAt: b?.expiresAt ?? null,
          type: "return",
          ...ref,
        });
      }
    }
    return { shortages };
  });
}

export interface StockLevel {
  productId: string;
  name: string;
  sku: string | null;
  unit: string;
  kind: string;
  onHand: number;
  reorderLevel: number;
  low: boolean;
  nextExpiry: string | null;
  value: number;
}

export async function stockLevels(db: Conn, organizationId: string): Promise<StockLevel[]> {
  const rows = await db
    .select({
      productId: product.id,
      name: product.name,
      sku: product.sku,
      unit: product.unit,
      kind: product.kind,
      reorderLevel: product.reorderLevel,
      onHand: sql<string>`coalesce(sum(${stockBatch.quantity}), 0)`,
      value: sql<string>`coalesce(sum(greatest(${stockBatch.quantity}, 0) * ${stockBatch.unitCost}), 0)`,
      nextExpiry: sql<string | null>`min(${stockBatch.expiresAt}) filter (where ${stockBatch.quantity} > 0)`,
    })
    .from(product)
    .leftJoin(stockBatch, eq(stockBatch.productId, product.id))
    .where(and(eq(product.organizationId, organizationId), eq(product.active, true)))
    .groupBy(product.id)
    .orderBy(asc(product.name));
  return rows.map((r) => {
    const onHand = Number(r.onHand);
    const reorderLevel = Number(r.reorderLevel);
    return { ...r, onHand, reorderLevel, low: onHand <= reorderLevel, value: Number(r.value), nextExpiry: r.nextExpiry };
  });
}

export interface PurchaseOrderInput {
  organizationId: string;
  supplierId?: string | null;
  warehouseId?: string;
  items: { productId: string; quantity: number; unitCost: number; lot?: string; expiresAt?: string }[];
  notes?: string;
  userId?: string | null;
}

export async function createPurchaseOrder(db: DB, input: PurchaseOrderInput) {
  if (input.items.length === 0) throw new DomainError("empty_order");
  return db.transaction(async (tx) => {
    const warehouseId = input.warehouseId ?? (await ensureDefaultWarehouse(tx, input.organizationId));
    await assertWarehouse(tx, input.organizationId, warehouseId);
    for (const it of input.items) await assertProduct(tx, input.organizationId, it.productId);
    const id = newId("po");
    const total = input.items.reduce((s, it) => s + Math.round(toCents(it.unitCost) * it.quantity), 0);
    const number = await nextNumber(tx, input.organizationId, "purchase_order");
    await tx.insert(purchaseOrder).values({
      id,
      organizationId: input.organizationId,
      number,
      supplierId: input.supplierId ?? null,
      warehouseId,
      total: fromCents(total),
      notes: input.notes ?? null,
      createdByUserId: input.userId ?? null,
    });
    await tx.insert(purchaseOrderItem).values(
      input.items.map((it) => ({
        id: newId("poi"),
        organizationId: input.organizationId,
        purchaseOrderId: id,
        productId: it.productId,
        quantity: qty(it.quantity).toFixed(2),
        unitCost: fromCents(toCents(it.unitCost)),
        lot: it.lot ?? null,
        expiresAt: it.expiresAt ?? null,
      })),
    );
    return { id, number };
  });
}

/** Receives every line of an ordered purchase order into stock (idempotent). */
export async function receivePurchaseOrder(db: DB, input: { organizationId: string; purchaseOrderId: string; userId?: string | null }) {
  return db.transaction(async (tx) => {
    const [po] = await tx
      .select()
      .from(purchaseOrder)
      .where(and(eq(purchaseOrder.id, input.purchaseOrderId), eq(purchaseOrder.organizationId, input.organizationId)))
      .for("update");
    if (!po) throw new DomainError("not_found");
    if (po.status === "received") return;
    if (po.status === "cancelled") throw new DomainError("cancelled");
    const items = await tx.select().from(purchaseOrderItem).where(eq(purchaseOrderItem.purchaseOrderId, po.id));
    for (const it of items) {
      await receiveStock(tx, {
        organizationId: input.organizationId,
        productId: it.productId,
        warehouseId: po.warehouseId,
        quantity: Number(it.quantity),
        unitCost: Number(it.unitCost),
        lot: it.lot,
        expiresAt: it.expiresAt,
        refType: "purchase_order",
        refId: po.id,
        userId: input.userId,
      });
      await tx.update(product).set({ costPrice: it.unitCost }).where(eq(product.id, it.productId));
    }
    await tx.update(purchaseOrder).set({ status: "received", receivedAt: new Date() }).where(eq(purchaseOrder.id, po.id));
  });
}
