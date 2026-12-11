"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import {
  DomainError,
  addExpense,
  addPayment,
  adjustStock,
  adjustVisitMaterials,
  closeCashSession,
  createInvoice,
  createPurchaseOrder,
  db,
  newId,
  openCashSession,
  receivePurchaseOrder,
  receiveStock,
  schema,
  transferStock,
  voidInvoice,
} from "@keclinic/db";
import { can } from "@/lib/permissions";
import { audit } from "@/server/audit";
import { requirePermission } from "@/server/tenant";
import type { ActionResult } from "./clinic";

const ok: ActionResult = { ok: true };
const fail = (error: string): ActionResult => ({ ok: false, error });
const money = z.coerce.number().min(0).max(100_000_000);
const quantity = z.coerce.number().positive().max(1_000_000);
const id = z.string().min(1).max(64);
const opt = (max: number) => z.string().trim().max(max).optional().transform((v) => (v ? v : null));
const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const optDate = z.union([dateStr, z.literal("")]).optional().transform((v) => (v ? v : null));
const METHODS = ["cash", "card", "transfer", "instapay", "wallet", "other"] as const;

/** Runs a domain call and turns its known errors into form errors. */
async function run(fn: () => Promise<unknown>, paths: string[]): Promise<ActionResult> {
  try {
    await fn();
  } catch (e) {
    if (e instanceof DomainError) return fail(e.code);
    if (e instanceof Error && /unique|duplicate key/i.test(e.message)) return fail("duplicate");
    throw e;
  }
  for (const p of paths) revalidatePath(p);
  return ok;
}

/* ================================================================ finance */

const InvoicePayload = z.object({
  patientId: id,
  appointmentId: id.optional().nullable(),
  discount: money.default(0),
  taxRate: z.coerce.number().min(0).max(30).default(0),
  notes: z.string().max(1000).optional(),
  items: z
    .array(
      z.object({
        kind: z.enum(["service", "product", "package", "custom"]),
        refId: id.optional().nullable(),
        description: z.string().trim().max(200).optional(),
        quantity: quantity.default(1),
        unitPrice: money.optional(),
        discount: money.default(0),
        providerUserId: id.optional().nullable(),
      }),
    )
    .min(1)
    .max(50),
  payments: z.array(z.object({ amount: money, method: z.enum(METHODS), reference: z.string().max(80).optional() })).max(5).default([]),
});

export async function createInvoiceAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("billing", "collect");
  let payload: unknown;
  try {
    payload = JSON.parse(String(form.get("payload") ?? ""));
  } catch {
    return fail("invalid");
  }
  const parsed = InvoicePayload.safeParse(payload);
  if (!parsed.success) return fail("invalid");
  const p = parsed.data;
  // Only an owner/admin/accountant may override catalog prices.
  const canOverride = can(ctx.role, "billing", "manage");
  let created: { id: string } | undefined;
  const res = await run(async () => {
    created = await createInvoice(db, {
      organizationId: ctx.orgId,
      userId: ctx.user.id,
      patientId: p.patientId,
      appointmentId: p.appointmentId ?? null,
      discount: p.discount,
      taxRate: p.taxRate,
      notes: p.notes ?? null,
      items: p.items.map((it) => ({
        ...it,
        unitPrice: it.kind === "custom" || canOverride ? it.unitPrice : undefined,
        description: it.description || undefined,
      })),
      payments: p.payments.filter((x) => x.amount > 0),
    });
  }, ["/finance/invoices", "/dashboard", "/finance/cash"]);
  if (!res.ok || !created) return res;
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "invoice.created", entity: "invoice", entityId: created.id });
  redirect(`/finance/invoices/${created.id}`);
}

export async function addPaymentAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("billing", "collect");
  const p = z.object({ invoiceId: id, amount: money, method: z.enum(METHODS), reference: opt(80) }).safeParse(Object.fromEntries(form));
  if (!p.success) return fail("invalid");
  const r = await run(() => addPayment(db, { organizationId: ctx.orgId, userId: ctx.user.id, ...p.data }), [`/finance/invoices/${p.data.invoiceId}`, "/finance/invoices", "/finance/cash", "/dashboard"]);
  if (r.ok) await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "payment.added", entity: "invoice", entityId: p.data.invoiceId, data: { amount: p.data.amount, method: p.data.method } });
  return r;
}

export async function voidInvoiceAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("billing", "manage");
  const p = z.object({ invoiceId: id, reason: z.string().trim().min(2).max(300) }).safeParse(Object.fromEntries(form));
  if (!p.success) return fail("invalid");
  const r = await run(() => voidInvoice(db, { organizationId: ctx.orgId, userId: ctx.user.id, ...p.data }), [`/finance/invoices/${p.data.invoiceId}`, "/finance/invoices"]);
  if (r.ok) await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "invoice.voided", entity: "invoice", entityId: p.data.invoiceId, data: { reason: p.data.reason } });
  return r;
}

export async function addExpenseAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("billing", "manage");
  const p = z
    .object({ category: z.string().trim().min(1).max(40), description: opt(300), amount: money, method: z.enum(METHODS), paidAt: optDate, supplierId: opt(64) })
    .safeParse(Object.fromEntries(form));
  if (!p.success || p.data.amount <= 0) return fail("invalid");
  const { paidAt, ...rest } = p.data;
  return run(
    () => addExpense(db, { organizationId: ctx.orgId, userId: ctx.user.id, ...rest, paidAt: paidAt ? new Date(`${paidAt}T12:00:00Z`) : undefined }),
    ["/finance/expenses", "/finance/cash", "/finance/reports"],
  );
}

export async function openCashAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("billing", "collect");
  const p = z.object({ openingCash: money }).safeParse(Object.fromEntries(form));
  if (!p.success) return fail("invalid");
  return run(() => openCashSession(db, { organizationId: ctx.orgId, userId: ctx.user.id, openingCash: p.data.openingCash }), ["/finance/cash", "/dashboard"]);
}

export async function closeCashAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("billing", "collect");
  const p = z.object({ sessionId: id, countedCash: money, notes: opt(500) }).safeParse(Object.fromEntries(form));
  if (!p.success) return fail("invalid");
  const r = await run(() => closeCashSession(db, { organizationId: ctx.orgId, userId: ctx.user.id, ...p.data }), ["/finance/cash", "/dashboard"]);
  if (r.ok) await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "cash.closed", entity: "cash_session", entityId: p.data.sessionId, data: { counted: p.data.countedCash } });
  return r;
}

/* ============================================================== inventory */

export async function createProductAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("inventory", "manage");
  const p = z
    .object({
      name: z.string().trim().min(2).max(120),
      sku: opt(40),
      unit: z.string().trim().min(1).max(20).default("unit"),
      kind: z.enum(["consumable", "retail"]),
      costPrice: money.default(0),
      salePrice: money.default(0),
      reorderLevel: z.coerce.number().min(0).max(1_000_000).default(0),
      trackExpiry: z.literal("on").optional(),
      openingQty: z.coerce.number().min(0).max(1_000_000).default(0),
      lot: opt(40),
      expiresAt: optDate,
    })
    .safeParse(Object.fromEntries(form));
  if (!p.success) return fail("invalid");
  const d = p.data;
  return run(
    () =>
      db.transaction(async (tx) => {
        const pid = newId("prd");
        await tx.insert(schema.product).values({
          id: pid,
          organizationId: ctx.orgId,
          name: d.name,
          sku: d.sku,
          unit: d.unit,
          kind: d.kind,
          costPrice: d.costPrice.toFixed(2),
          salePrice: d.salePrice.toFixed(2),
          reorderLevel: d.reorderLevel.toFixed(2),
          trackExpiry: d.trackExpiry === "on",
        });
        if (d.openingQty > 0) {
          await receiveStock(tx, { organizationId: ctx.orgId, productId: pid, quantity: d.openingQty, unitCost: d.costPrice, lot: d.lot, expiresAt: d.expiresAt, userId: ctx.user.id, note: "opening" });
        }
      }),
    ["/inventory"],
  );
}

export async function createWarehouseAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("inventory", "manage");
  const p = z.object({ name: z.string().trim().min(2).max(80), specialty: z.string().max(40).optional() }).safeParse(Object.fromEntries(form));
  if (!p.success) return fail("invalid");
  const specialty = p.data.specialty && ctx.settings.specialties.includes(p.data.specialty) ? p.data.specialty : null;
  return run(() => db.insert(schema.warehouse).values({ id: newId("wh"), organizationId: ctx.orgId, name: p.data.name, specialty }), ["/inventory"]);
}

/** Ties a store to a specialty: that specialty's services take their materials from it. */
export async function setWarehouseSpecialtyAction(form: FormData): Promise<void> {
  const ctx = await requirePermission("inventory", "manage");
  const id = String(form.get("id") ?? "");
  const raw = String(form.get("specialty") ?? "");
  const specialty = raw && ctx.settings.specialties.includes(raw) ? raw : null;
  await db.update(schema.warehouse).set({ specialty }).where(and(eq(schema.warehouse.id, id), eq(schema.warehouse.organizationId, ctx.orgId)));
  revalidatePath("/inventory");
}

export async function receiveStockAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("inventory", "manage");
  const p = z
    .object({ productId: id, warehouseId: opt(64), quantity, unitCost: money.optional(), lot: opt(40), expiresAt: optDate, note: opt(200) })
    .safeParse(Object.fromEntries(form));
  if (!p.success) return fail("invalid");
  const d = p.data;
  return run(
    () =>
      db.transaction((tx) =>
        receiveStock(tx, { organizationId: ctx.orgId, userId: ctx.user.id, productId: d.productId, warehouseId: d.warehouseId ?? undefined, quantity: d.quantity, unitCost: d.unitCost, lot: d.lot, expiresAt: d.expiresAt, note: d.note ?? undefined }),
      ),
    ["/inventory", "/inventory/movements"],
  );
}

export async function adjustStockAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("inventory", "manage");
  const p = z.object({ productId: id, warehouseId: opt(64), countedQuantity: z.coerce.number().min(0).max(1_000_000), note: opt(200) }).safeParse(Object.fromEntries(form));
  if (!p.success) return fail("invalid");
  const d = p.data;
  return run(
    () => adjustStock(db, { organizationId: ctx.orgId, userId: ctx.user.id, productId: d.productId, warehouseId: d.warehouseId ?? undefined, countedQuantity: d.countedQuantity, note: d.note ?? undefined }),
    ["/inventory", "/inventory/movements"],
  );
}

export async function transferStockAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("inventory", "manage");
  const p = z.object({ productId: id, fromWarehouseId: id, toWarehouseId: id, quantity }).safeParse(Object.fromEntries(form));
  if (!p.success) return fail("invalid");
  return run(() => transferStock(db, { organizationId: ctx.orgId, userId: ctx.user.id, ...p.data }), ["/inventory", "/inventory/movements"]);
}

export async function createSupplierAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("inventory", "manage");
  const p = z.object({ name: z.string().trim().min(2).max(120), phone: opt(30), email: opt(120), notes: opt(500) }).safeParse(Object.fromEntries(form));
  if (!p.success) return fail("invalid");
  return run(() => db.insert(schema.supplier).values({ id: newId("sup"), organizationId: ctx.orgId, ...p.data }), ["/inventory/purchases"]);
}

const POPayload = z.object({
  supplierId: id.optional().nullable(),
  warehouseId: id.optional().nullable(),
  notes: z.string().max(500).optional(),
  items: z.array(z.object({ productId: id, quantity, unitCost: money, lot: z.string().max(40).optional(), expiresAt: z.union([dateStr, z.literal("")]).optional() })).min(1).max(50),
});

export async function createPurchaseOrderAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("inventory", "manage");
  let raw: unknown;
  try {
    raw = JSON.parse(String(form.get("payload") ?? ""));
  } catch {
    return fail("invalid");
  }
  const p = POPayload.safeParse(raw);
  if (!p.success) return fail("invalid");
  return run(
    () =>
      createPurchaseOrder(db, {
        organizationId: ctx.orgId,
        userId: ctx.user.id,
        supplierId: p.data.supplierId ?? null,
        warehouseId: p.data.warehouseId ?? undefined,
        notes: p.data.notes,
        items: p.data.items.map((i) => ({ ...i, lot: i.lot || undefined, expiresAt: i.expiresAt || undefined })),
      }),
    ["/inventory/purchases"],
  );
}

export async function receivePurchaseOrderAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("inventory", "manage");
  const p = z.object({ purchaseOrderId: id }).safeParse(Object.fromEntries(form));
  if (!p.success) return fail("invalid");
  return run(() => receivePurchaseOrder(db, { organizationId: ctx.orgId, userId: ctx.user.id, purchaseOrderId: p.data.purchaseOrderId }), ["/inventory/purchases", "/inventory", "/inventory/movements"]);
}

export async function setConsumableAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("inventory", "manage");
  const p = z.object({ serviceId: id, productId: id, quantity: z.coerce.number().min(0).max(10_000) }).safeParse(Object.fromEntries(form));
  if (!p.success) return fail("invalid");
  const { serviceId, productId, quantity: q } = p.data;
  const [[s], [pr]] = await Promise.all([
    db.select({ id: schema.service.id }).from(schema.service).where(and(eq(schema.service.id, serviceId), eq(schema.service.organizationId, ctx.orgId))),
    db.select({ id: schema.product.id }).from(schema.product).where(and(eq(schema.product.id, productId), eq(schema.product.organizationId, ctx.orgId))),
  ]);
  if (!s || !pr) return fail("invalid");
  return run(async () => {
    if (q === 0) {
      await db.delete(schema.serviceConsumable).where(and(eq(schema.serviceConsumable.serviceId, serviceId), eq(schema.serviceConsumable.productId, productId)));
    } else {
      await db
        .insert(schema.serviceConsumable)
        .values({ serviceId, productId, organizationId: ctx.orgId, quantity: q.toFixed(2) })
        .onConflictDoUpdate({ target: [schema.serviceConsumable.serviceId, schema.serviceConsumable.productId], set: { quantity: q.toFixed(2) } });
    }
  }, ["/services"]);
}

/**
 * Corrects the materials a completed visit used. Form fields: `id` (the visit),
 * `q:<productId>` per product already used, and optionally `addProduct` + `addQty`.
 */
export async function adjustVisitMaterialsAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("appointment", "update");
  if (!ctx.features.has("inventory")) return fail("forbidden");
  const entries = [...form.entries()].filter((e): e is [string, string] => typeof e[1] === "string");
  const p = z
    .object({ id, addProduct: z.union([id, z.literal("")]).optional(), addQty: z.union([z.coerce.number().min(0).max(10_000), z.literal("")]).optional() })
    .safeParse(Object.fromEntries(entries.filter(([k]) => !k.startsWith("q:"))));
  if (!p.success) return fail("invalid");
  const items: { productId: string; quantity: number }[] = [];
  for (const [k, v] of entries) {
    if (!k.startsWith("q:")) continue;
    const q = Number(v);
    if (!Number.isFinite(q) || q < 0 || q > 10_000 || k.length > 66) return fail("invalid");
    items.push({ productId: k.slice(2), quantity: q });
  }
  if (p.data.addProduct && typeof p.data.addQty === "number" && p.data.addQty > 0) {
    const prev = items.find((it) => it.productId === p.data.addProduct);
    if (prev) prev.quantity += p.data.addQty;
    else items.push({ productId: p.data.addProduct, quantity: p.data.addQty });
  }
  const [visit] = await db
    .select({ providerUserId: schema.appointment.providerUserId })
    .from(schema.appointment)
    .where(and(eq(schema.appointment.id, p.data.id), eq(schema.appointment.organizationId, ctx.orgId)))
    .limit(1);
  if (!visit) return fail("not_found");
  // a doctor corrects only their own visits
  if (!can(ctx.role, "appointment", "read_all") && visit.providerUserId !== ctx.user.id) return fail("forbidden");
  let shortages: { productId: string; shortage: number }[] = [];
  try {
    ({ shortages } = await adjustVisitMaterials(db, { organizationId: ctx.orgId, appointmentId: p.data.id, items, userId: ctx.user.id }));
  } catch (e) {
    if (e instanceof DomainError) return fail(e.code);
    throw e;
  }
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "appointment.materials", entity: "appointment", entityId: p.data.id, data: { items } });
  for (const path of ["/appointments", "/reception", "/inventory", "/inventory/movements"]) revalidatePath(path);
  return shortages.length ? { ok: true, notice: `shortage:${shortages.length}` } : ok;
}

/* ======================================================= packages & rooms */

export async function createPackageAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("service", "create");
  const p = z
    .object({ serviceId: id, name: z.string().trim().min(2).max(120), sessions: z.coerce.number().int().min(2).max(100), price: money, validityDays: z.union([z.coerce.number().int().min(1).max(3650), z.literal("")]).optional() })
    .safeParse(Object.fromEntries(form));
  if (!p.success) return fail("invalid");
  const [s] = await db.select({ id: schema.service.id }).from(schema.service).where(and(eq(schema.service.id, p.data.serviceId), eq(schema.service.organizationId, ctx.orgId)));
  if (!s) return fail("invalid");
  return run(
    () =>
      db.insert(schema.servicePackage).values({
        id: newId("pkg"),
        organizationId: ctx.orgId,
        serviceId: p.data.serviceId,
        name: p.data.name,
        sessions: p.data.sessions,
        price: p.data.price.toFixed(2),
        validityDays: typeof p.data.validityDays === "number" ? p.data.validityDays : null,
      }),
    ["/packages"],
  );
}

export async function togglePackageAction(form: FormData): Promise<void> {
  const ctx = await requirePermission("service", "update");
  const pid = String(form.get("id") ?? "");
  const active = form.get("active") === "true";
  await db.update(schema.servicePackage).set({ active }).where(and(eq(schema.servicePackage.id, pid), eq(schema.servicePackage.organizationId, ctx.orgId)));
  revalidatePath("/packages");
}

export async function createResourceAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("service", "create");
  const p = z.object({ name: z.string().trim().min(1).max(80), kind: z.enum(["room", "device"]) }).safeParse(Object.fromEntries(form));
  if (!p.success) return fail("invalid");
  return run(() => db.insert(schema.resource).values({ id: newId("res"), organizationId: ctx.orgId, ...p.data }), ["/resources"]);
}

export async function toggleResourceAction(form: FormData): Promise<void> {
  const ctx = await requirePermission("service", "update");
  const rid = String(form.get("id") ?? "");
  const active = form.get("active") === "true";
  await db.update(schema.resource).set({ active }).where(and(eq(schema.resource.id, rid), eq(schema.resource.organizationId, ctx.orgId)));
  revalidatePath("/resources");
}
