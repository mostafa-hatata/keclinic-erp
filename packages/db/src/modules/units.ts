/**
 * Unit-dosed stock: Botox vials (100 U), skin booster ampoules (5 ml), multi-dose vials,
 * filler syringes. Stock is counted in the dose unit; a sealed container is opened when the
 * open ones run out, shared between patients when the product allows it, and what is left
 * when it expires is booked as waste.
 *
 * planUnitUse() is pure (tested without a database); useProductUnits() applies the plan.
 */
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { newId } from "../ids";
import { openContainer, product, serviceConsumable, stockBatch, stockMovement } from "../schema";
import type { Conn, Tx } from "./common";
import { DomainError, fromCents, toCents } from "./money";
import { ensureDefaultWarehouse, receiveStock, removeStock } from "./inventory";

export interface OpenBox {
  id: string;
  batchId: string | null;
  unitsLeft: number;
  useBy: Date | null;
  openedAt: Date;
  patientId: string | null;
  /** Size of the container when opened, and the saline it was reconstituted with (for ml use) */
  unitsTotal?: number;
  dilutionMl?: number | null;
}

export interface SealedLot {
  id: string;
  lot: string;
  /** On-hand units in the lot, including what sits in its open containers */
  quantity: number;
  /** yyyy-mm-dd */
  expiresAt: string | null;
}

export interface UnitProduct {
  packSize: number | null;
  openLifeHours: number | null;
  sharedOpen: boolean;
  dilutable?: boolean;
  defaultDilutionMl?: number | null;
}

export type PlanStep =
  | { kind: "expire"; containerId: string; batchId: string | null; waste: number }
  | { kind: "take"; containerId: string; batchId: string | null; units: number; closes: boolean }
  | { kind: "open"; tempId: string; batchId: string; lot: string; size: number; useBy: Date | null; units: number; closes: boolean; dilutionMl: number | null };

export interface UnitPlan {
  steps: PlanStep[];
  /** Units that were not in stock at all */
  short: number;
  /** Lots skipped because they are past their expiry date */
  expiredLotsSkipped: string[];
  /** Total waste booked by containers that expired before this use */
  waste: number;
  /** Units taken in total (for ml input: the ml converted through each vial's dilution) */
  units: number;
}

const c = (n: number) => toCents(n);
const u = (cents: number) => cents / 100;

/** Units in one ml of a reconstituted container: 100 U in 2.5 ml = 40 U/ml. */
export function unitsPerMl(unitsTotal: number, dilutionMl: number | null | undefined) {
  return dilutionMl && dilutionMl > 0 ? unitsTotal / dilutionMl : null;
}

/**
 * Works out where a dose comes from: first expires open containers past their use-by time,
 * then takes from open containers (soonest to expire first; only this patient's when the
 * product is per patient), then opens sealed containers lot by lot, first to expire first,
 * never from an expired lot.
 *
 * The dose is in units (`units`) or, for reconstituted products, in ml (`ml`): each
 * container converts ml with its own dilution, and a new vial uses `dilutionMl` (what the
 * doctor says they put in) or the product's usual dilution.
 */
export function planUnitUse(input: {
  product: UnitProduct;
  units?: number;
  ml?: number;
  /** ml of saline for any vial opened by this use */
  dilutionMl?: number | null;
  patientId: string | null;
  now: Date;
  /** yyyy-mm-dd in the clinic's time zone */
  today: string;
  open: OpenBox[];
  lots: SealedLot[];
}): UnitPlan {
  const byMl = input.ml !== undefined;
  const amount = byMl ? input.ml! : input.units!;
  if (!(amount > 0)) throw new DomainError("invalid_quantity");
  const pack = input.product.packSize && input.product.packSize > 0 ? c(input.product.packSize) : null;
  if (!pack) throw new DomainError("not_unit_product");
  const newDilution = input.dilutionMl && input.dilutionMl > 0 ? input.dilutionMl : input.product.defaultDilutionMl && input.product.defaultDilutionMl > 0 ? input.product.defaultDilutionMl : null;
  if (byMl && !input.product.dilutable) throw new DomainError("not_dilutable");
  if (input.dilutionMl !== undefined && input.dilutionMl !== null && !(input.dilutionMl > 0 && input.dilutionMl <= 20)) throw new DomainError("invalid_dilution");

  const steps: PlanStep[] = [];
  // what is still wanted: units in cents, or ml in ten-thousandths (ml is converted per container)
  let wantUnits = byMl ? 0 : c(amount);
  let wantMl = byMl ? Math.round(amount * 10_000) : 0;
  const left = () => (byMl ? wantMl > 0 : wantUnits > 0);
  /** Units this container must give for what is still wanted */
  const need = (unitsTotalC: number, dil: number | null) => {
    if (!byMl) return wantUnits;
    if (!dil) throw new DomainError("dilution_required");
    return Math.round((wantMl / 10_000) * (unitsTotalC / dil));
  };
  const gave = (takeC: number, unitsTotalC: number, dil: number | null) => {
    if (!byMl) wantUnits -= takeC;
    else wantMl = Math.max(0, wantMl - Math.round((takeC / unitsTotalC) * dil! * 10_000));
  };
  let waste = 0;
  let total = 0;

  // 1. containers past their use-by time: whatever is left is waste
  const live: OpenBox[] = [];
  for (const box of input.open) {
    if (box.useBy && box.useBy.getTime() <= input.now.getTime()) {
      const l = c(box.unitsLeft);
      steps.push({ kind: "expire", containerId: box.id, batchId: box.batchId, waste: u(l) });
      waste += l;
    } else if (c(box.unitsLeft) > 0) live.push(box);
  }

  // 2. open containers this patient may use, soonest to expire first
  const usable = live
    .filter((b) => input.product.sharedOpen || (b.patientId && b.patientId === input.patientId))
    .sort((a, b) => (a.useBy?.getTime() ?? Infinity) - (b.useBy?.getTime() ?? Infinity) || a.openedAt.getTime() - b.openedAt.getTime());
  for (const box of usable) {
    if (!left()) break;
    const l = c(box.unitsLeft);
    const totalC = c(box.unitsTotal ?? input.product.packSize!);
    // a vial opened without saying its dilution uses today's (or the usual) one
    const dil = box.dilutionMl ?? (newDilution ? Math.round(((newDilution * totalC) / pack) * 100) / 100 : null);
    const take = Math.min(l, need(totalC, dil));
    if (take <= 0) continue;
    steps.push({ kind: "take", containerId: box.id, batchId: box.batchId, units: u(take), closes: take === l });
    gave(take, totalC, dil);
    total += take;
  }

  // 3. sealed stock per lot = on hand minus what is already inside its open containers
  const inOpen = new Map<string, number>();
  for (const box of input.open) if (box.batchId) inOpen.set(box.batchId, (inOpen.get(box.batchId) ?? 0) + c(box.unitsLeft));
  const lots = [...input.lots].sort((a, b) => (a.expiresAt ?? "9999-12-31").localeCompare(b.expiresAt ?? "9999-12-31"));
  const expiredLotsSkipped: string[] = [];
  let n = 0;
  for (const lot of lots) {
    if (!left()) break;
    if (lot.expiresAt && lot.expiresAt < input.today) {
      if (c(lot.quantity) - (inOpen.get(lot.id) ?? 0) > 0) expiredLotsSkipped.push(lot.lot || lot.id);
      continue;
    }
    let sealed = c(lot.quantity) - (inOpen.get(lot.id) ?? 0);
    while (left() && sealed > 0) {
      const size = Math.min(pack, sealed);
      // a short last vial is reconstituted with proportionally less saline
      const dil = input.product.dilutable && newDilution ? Math.round(((newDilution * size) / pack) * 100) / 100 : null;
      const take = Math.min(size, need(size, dil));
      const useBy = input.product.openLifeHours ? new Date(input.now.getTime() + input.product.openLifeHours * 3_600_000) : null;
      steps.push({ kind: "open", tempId: `new${n++}`, batchId: lot.id, lot: lot.lot, size: u(size), useBy, units: u(take), closes: take === size, dilutionMl: dil });
      gave(take, size, dil);
      total += take;
      sealed -= size;
    }
  }
  let short = 0;
  if (left()) {
    if (!byMl) short = wantUnits;
    else {
      if (!newDilution) throw new DomainError("dilution_required");
      short = Math.round((wantMl / 10_000) * (pack / newDilution));
    }
    total += short;
  }
  return { steps, short: u(short), expiredLotsSkipped, waste: u(waste), units: u(total) };
}

/** Units used in one visit, and what that cost the clinic (the vial price shared per unit). */
export function unitCost(packCost: number, packSize: number, units: number) {
  if (!(packSize > 0)) return 0;
  return Math.round((toCents(packCost) * units) / packSize) / 100;
}

/** How many sealed containers a quantity is: 450 U of a 100 U product = 4 full vials and 50 U. */
export function inPacks(units: number, packSize: number | null) {
  if (!packSize || packSize <= 0) return { packs: 0, loose: units };
  const packs = Math.floor(c(units) / c(packSize));
  return { packs, loose: u(c(units) - packs * c(packSize)) };
}

type MovementType = (typeof stockMovement.$inferInsert)["type"];

export interface UseUnitsInput {
  organizationId: string;
  productId: string;
  /** The dose in units (or pieces)... */
  units?: number;
  /** ...or in ml of a reconstituted product, converted with each vial's dilution */
  ml?: number;
  /** ml of saline for a vial opened now (asked when the doctor opens one) */
  dilutionMl?: number | null;
  warehouseId?: string;
  patientId?: string | null;
  /** consume (visit, service) or sale (invoice line) */
  type: MovementType;
  refType: string;
  refId: string;
  userId?: string | null;
  now?: Date;
  today?: string;
}

async function lockedProduct(tx: Tx, organizationId: string, productId: string) {
  const [p] = await tx.select().from(product).where(and(eq(product.id, productId), eq(product.organizationId, organizationId))).limit(1);
  if (!p) throw new DomainError("product_not_found");
  return p;
}

async function move(tx: Tx, v: { organizationId: string; productId: string; warehouseId: string; batchId: string | null; type: MovementType; units: number; refType?: string | null; refId?: string | null; note?: string | null; userId?: string | null }) {
  if (v.batchId) await tx.update(stockBatch).set({ quantity: sql`${stockBatch.quantity} - ${fromCents(toCents(v.units))}::numeric` }).where(eq(stockBatch.id, v.batchId));
  const [b] = v.batchId ? await tx.select({ unitCost: stockBatch.unitCost }).from(stockBatch).where(eq(stockBatch.id, v.batchId)).limit(1) : [];
  await tx.insert(stockMovement).values({
    id: newId("mov"),
    organizationId: v.organizationId,
    productId: v.productId,
    warehouseId: v.warehouseId,
    batchId: v.batchId,
    type: v.type,
    quantity: fromCents(-toCents(v.units)),
    unitCost: b?.unitCost ?? null,
    refType: v.refType ?? null,
    refId: v.refId ?? null,
    note: v.note ?? null,
    createdByUserId: v.userId ?? null,
  });
}

/**
 * Takes `units` of a unit-dosed product out of stock through its open containers.
 * Products without a pack size fall back to plain FEFO removal. Never blocks a visit:
 * a shortage goes below zero and shows up in the stock alerts.
 */
export async function useProductUnits(tx: Tx, input: UseUnitsInput) {
  const p = await lockedProduct(tx, input.organizationId, input.productId);
  const warehouseId = input.warehouseId ?? (await ensureDefaultWarehouse(tx, input.organizationId));
  const now = input.now ?? new Date();
  const today = input.today ?? now.toISOString().slice(0, 10);
  if (!p.packSize || Number(p.packSize) <= 0) {
    if (input.ml !== undefined || input.units === undefined) throw new DomainError("not_dilutable");
    const r = await removeStock(tx, { organizationId: input.organizationId, productId: p.id, warehouseId, quantity: input.units, type: input.type, allowNegative: true, refType: input.refType, refId: input.refId, userId: input.userId });
    return { short: r.shortage, waste: 0, opened: 0, expiredLotsSkipped: [] as string[], units: input.units };
  }
  const open = await tx
    .select()
    .from(openContainer)
    .where(and(eq(openContainer.organizationId, input.organizationId), eq(openContainer.productId, p.id), eq(openContainer.warehouseId, warehouseId), isNull(openContainer.closedAt)))
    .for("update");
  const lots = await tx
    .select()
    .from(stockBatch)
    .where(and(eq(stockBatch.organizationId, input.organizationId), eq(stockBatch.productId, p.id), eq(stockBatch.warehouseId, warehouseId)))
    .orderBy(sql`${stockBatch.expiresAt} asc nulls last`, asc(stockBatch.createdAt))
    .for("update");
  const plan = planUnitUse({
    product: { packSize: Number(p.packSize), openLifeHours: p.openLifeHours, sharedOpen: p.sharedOpen, dilutable: p.dilutable, defaultDilutionMl: p.defaultDilutionMl === null ? null : Number(p.defaultDilutionMl) },
    units: input.units,
    ml: input.ml,
    dilutionMl: input.dilutionMl,
    patientId: input.patientId ?? null,
    now,
    today,
    open: open.map((b) => ({ id: b.id, batchId: b.batchId, unitsLeft: Number(b.unitsLeft), unitsTotal: Number(b.unitsTotal), dilutionMl: b.dilutionMl === null ? null : Number(b.dilutionMl), useBy: b.useBy, openedAt: b.openedAt, patientId: b.patientId })),
    lots: lots.map((l) => ({ id: l.id, lot: l.lot, quantity: Number(l.quantity), expiresAt: l.expiresAt })),
  });

  const base = { organizationId: input.organizationId, productId: p.id, warehouseId, userId: input.userId };
  let opened = 0;
  for (const s of plan.steps) {
    if (s.kind === "expire") {
      if (s.waste > 0) await move(tx, { ...base, batchId: s.batchId, type: "waste", units: s.waste, refType: "container", refId: s.containerId, note: "expired after opening" });
      await tx.update(openContainer).set({ unitsLeft: "0", closedAt: now, closedReason: "expired" }).where(eq(openContainer.id, s.containerId));
    } else if (s.kind === "take") {
      await move(tx, { ...base, batchId: s.batchId, type: input.type, units: s.units, refType: input.refType, refId: input.refId });
      await tx
        .update(openContainer)
        .set({ unitsLeft: sql`${openContainer.unitsLeft} - ${fromCents(toCents(s.units))}::numeric`, ...(s.closes ? { closedAt: now, closedReason: "used_up" as const } : {}) })
        .where(eq(openContainer.id, s.containerId));
    } else {
      opened++;
      await tx.insert(openContainer).values({
        id: newId("box"),
        organizationId: input.organizationId,
        productId: p.id,
        warehouseId,
        batchId: s.batchId,
        lot: s.lot,
        unitsTotal: fromCents(toCents(s.size)),
        unitsLeft: fromCents(toCents(s.size) - toCents(s.units)),
        dilutionMl: s.dilutionMl === null ? null : s.dilutionMl.toFixed(2),
        openedAt: now,
        useBy: s.useBy,
        patientId: p.sharedOpen ? null : (input.patientId ?? null),
        openedByUserId: input.userId ?? null,
        ...(s.closes ? { closedAt: now, closedReason: "used_up" as const } : {}),
      });
      await move(tx, { ...base, batchId: s.batchId, type: input.type, units: s.units, refType: input.refType, refId: input.refId });
    }
  }
  if (plan.short > 0) {
    await removeStock(tx, { ...base, quantity: plan.short, type: input.type, allowNegative: true, refType: input.refType, refId: input.refId });
  }
  return { short: plan.short, waste: plan.waste, opened, expiredLotsSkipped: plan.expiredLotsSkipped, units: plan.units };
}

/** Throws away what is left in an open container (dropped, contaminated, end of day). */
export async function discardContainer(tx: Tx, input: { organizationId: string; containerId: string; userId?: string | null; reason?: string }) {
  const [box] = await tx
    .select()
    .from(openContainer)
    .where(and(eq(openContainer.id, input.containerId), eq(openContainer.organizationId, input.organizationId)))
    .for("update");
  if (!box) throw new DomainError("not_found");
  if (box.closedAt) return { waste: 0 };
  const left = Number(box.unitsLeft);
  if (left > 0)
    await move(tx, { organizationId: box.organizationId, productId: box.productId, warehouseId: box.warehouseId, batchId: box.batchId, type: "waste", units: left, refType: "container", refId: box.id, note: input.reason ?? "discarded", userId: input.userId });
  await tx.update(openContainer).set({ unitsLeft: "0", closedAt: new Date(), closedReason: "discarded" }).where(eq(openContainer.id, box.id));
  return { waste: left };
}

/** Books every open container past its use-by time as waste (run on a timer and before stock pages). */
export async function expireOpenContainers(tx: Tx, organizationId: string, now = new Date()) {
  const due = await tx
    .select()
    .from(openContainer)
    .where(and(eq(openContainer.organizationId, organizationId), isNull(openContainer.closedAt), sql`${openContainer.useBy} <= ${now.toISOString()}::timestamptz`))
    .for("update");
  let waste = 0;
  for (const box of due) {
    const left = Number(box.unitsLeft);
    if (left > 0) await move(tx, { organizationId, productId: box.productId, warehouseId: box.warehouseId, batchId: box.batchId, type: "waste", units: left, refType: "container", refId: box.id, note: "expired after opening" });
    await tx.update(openContainer).set({ unitsLeft: "0", closedAt: now, closedReason: "expired" }).where(eq(openContainer.id, box.id));
    waste += toCents(left);
  }
  return { closed: due.length, waste: waste / 100 };
}

/**
 * Sets how much of a product a visit used (the case sheet's Botox units): takes more through
 * the open vials, or gives back the difference to the lot it came from. Returns what happened.
 */
export async function setVisitProductUse(
  tx: Tx,
  input: { organizationId: string; appointmentId: string; productId: string; units: number; patientId: string | null; userId?: string | null; now?: Date },
) {
  if (!(input.units >= 0)) throw new DomainError("invalid_quantity");
  const rows = await tx
    .select({ quantity: stockMovement.quantity, warehouseId: stockMovement.warehouseId, batchId: stockMovement.batchId, unitCost: stockMovement.unitCost, type: stockMovement.type })
    .from(stockMovement)
    .where(
      and(
        eq(stockMovement.organizationId, input.organizationId),
        eq(stockMovement.refType, "appointment"),
        eq(stockMovement.refId, input.appointmentId),
        eq(stockMovement.productId, input.productId),
      ),
    );
  const usedC = -rows.filter((r) => r.type === "consume" || r.type === "return").reduce((s, r) => s + toCents(r.quantity), 0);
  const diff = toCents(input.units) - usedC;
  if (diff > 0) {
    const r = await useProductUnits(tx, { organizationId: input.organizationId, productId: input.productId, units: diff / 100, patientId: input.patientId, type: "consume", refType: "appointment", refId: input.appointmentId, userId: input.userId, now: input.now });
    return { change: diff / 100, ...r };
  }
  if (diff < 0) {
    const last = rows.filter((r) => r.type === "consume").at(-1);
    const [b] = last?.batchId ? await tx.select().from(stockBatch).where(eq(stockBatch.id, last.batchId)).limit(1) : [];
    const warehouseId = last?.warehouseId ?? (await ensureDefaultWarehouse(tx, input.organizationId));
    await receiveStock(tx, {
      organizationId: input.organizationId,
      productId: input.productId,
      warehouseId,
      quantity: -diff / 100,
      unitCost: b ? Number(b.unitCost) : undefined,
      lot: b?.lot ?? "",
      expiresAt: b?.expiresAt ?? null,
      type: "return",
      refType: "appointment",
      refId: input.appointmentId,
      note: "case sheet correction",
      userId: input.userId,
    });
    return { change: diff / 100, short: 0, waste: 0, opened: 0, expiredLotsSkipped: [] as string[], units: diff / 100 };
  }
  return { change: 0, short: 0, waste: 0, opened: 0, expiredLotsSkipped: [] as string[] };
}

/* ======================================================= reserved by bookings */

const OPEN_VISIT = ["booked", "confirmed", "arrived", "in_session"] as const;

/**
 * Materials held by bookings that have not happened yet: each booked service's consumables,
 * minus products the visit already took. Booking reserves, completing (or the doctor typing
 * what was used) deducts, cancelling frees them.
 */
export async function reservedStock(db: Conn, organizationId: string, now = new Date()) {
  const rows = await db.execute<{ product_id: string; reserved: string; visits: number }>(sql`
    select sc.product_id, sum(sc.quantity)::text as reserved, count(distinct a.id)::int as visits
    from appointment a
    join service_consumable sc on sc.service_id = a.service_id and sc.organization_id = a.organization_id
    where a.organization_id = ${organizationId}
      and a.status in ${sql.raw(`(${OPEN_VISIT.map((s) => `'${s}'`).join(",")})`)}
      and a.ends_at >= ${new Date(now.getTime() - 864e5).toISOString()}::timestamptz
      and not exists (
        select 1 from stock_movement m
        where m.ref_type = 'appointment' and m.ref_id = a.id and m.product_id = sc.product_id
      )
    group by sc.product_id`);
  return new Map(rows.map((r) => [r.product_id, { reserved: Number(r.reserved), visits: Number(r.visits) }]));
}

/** What is free to promise: on hand minus what upcoming bookings hold (never below zero for display). */
export function availableStock(onHand: number, reserved: number) {
  return Math.round((onHand - reserved) * 100) / 100;
}

/** Products a new booking of this service would leave short, given current stock and reservations. */
export async function bookingStockCheck(db: Conn, organizationId: string, serviceId: string, times = 1) {
  const items = await db
    .select({ productId: serviceConsumable.productId, quantity: serviceConsumable.quantity, name: product.name, unit: product.unit })
    .from(serviceConsumable)
    .innerJoin(product, eq(product.id, serviceConsumable.productId))
    .where(and(eq(serviceConsumable.serviceId, serviceId), eq(serviceConsumable.organizationId, organizationId)));
  if (!items.length) return [];
  const reserved = await reservedStock(db, organizationId);
  const onHandRows = await db
    .select({ productId: stockBatch.productId, q: sql<string>`sum(${stockBatch.quantity})` })
    .from(stockBatch)
    .where(eq(stockBatch.organizationId, organizationId))
    .groupBy(stockBatch.productId);
  const onHand = new Map(onHandRows.map((r) => [r.productId, Number(r.q)]));
  return items
    .map((it) => {
      const free = availableStock(onHand.get(it.productId) ?? 0, reserved.get(it.productId)?.reserved ?? 0);
      return { productId: it.productId, name: it.name, unit: it.unit, need: Number(it.quantity) * times, free };
    })
    .filter((x) => x.free < 0);
}
