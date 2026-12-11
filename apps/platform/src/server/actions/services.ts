"use server";
import { revalidatePath } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, isSpecialtyKey, schema } from "@keclinic/db";
import { audit } from "@/server/audit";
import { requirePermission } from "@/server/tenant";
import type { ActionResult } from "./clinic";

const fail = (error: string): ActionResult => ({ ok: false, error });

const ServiceEdit = z.object({
  id: z.string().min(1).max(64),
  nameAr: z.string().trim().min(2).max(120),
  nameEn: z.string().trim().min(2).max(120),
  specialty: z.string().max(40).optional().transform((v) => (v ? v : null)),
  durationMinutes: z.coerce.number().int().min(5).max(600),
  sessions: z.coerce.number().int().min(1).max(100),
  price: z.coerce.number().min(0).max(10_000_000),
  active: z.string().optional().transform((v) => v === "on" || v === "true"),
});

/** Edits everything about a service: names, specialty, duration, sessions, price, on/off. */
export async function updateService(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("service", "update");
  const p = ServiceEdit.safeParse(Object.fromEntries(form));
  if (!p.success) return fail("invalid");
  const { id, specialty, price, ...rest } = p.data;
  if (specialty && !isSpecialtyKey(specialty)) return fail("invalid");
  const [row] = await db
    .update(schema.service)
    .set({ ...rest, specialty, price: price.toFixed(2), updatedAt: new Date() })
    .where(and(eq(schema.service.id, id), eq(schema.service.organizationId, ctx.orgId)))
    .returning({ id: schema.service.id });
  if (!row) return fail("not_found");
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "service.updated", entity: "service", entityId: id, data: { ...rest, specialty, price } });
  revalidatePath("/services");
  revalidatePath(`/services/${id}`);
  return { ok: true };
}

/**
 * Replaces the materials (bill of materials) of a service in one go.
 * Fields: `serviceId`, then pairs `product` / `quantity` in order (repeated).
 */
export async function setServiceMaterials(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("inventory", "manage");
  if (!ctx.features.has("inventory")) return fail("invalid");
  const serviceId = z.string().min(1).max(64).safeParse(form.get("serviceId"));
  if (!serviceId.success) return fail("invalid");
  const products = form.getAll("product").map(String);
  const quantities = form.getAll("quantity").map(String);
  if (products.length !== quantities.length || products.length > 100) return fail("invalid");

  const items: { productId: string; quantity: number }[] = [];
  for (let i = 0; i < products.length; i++) {
    const productId = products[i]!.trim();
    const quantity = Number(quantities[i]);
    if (!productId) continue; // an empty row the user left
    if (productId.length > 64 || !Number.isFinite(quantity) || quantity < 0 || quantity > 10_000) return fail("invalid");
    if (quantity === 0) continue;
    if (items.some((it) => it.productId === productId)) return fail("duplicate_product");
    items.push({ productId, quantity });
  }

  const [svc] = await db
    .select({ id: schema.service.id })
    .from(schema.service)
    .where(and(eq(schema.service.id, serviceId.data), eq(schema.service.organizationId, ctx.orgId)))
    .limit(1);
  if (!svc) return fail("not_found");
  if (items.length) {
    const owned = await db
      .select({ id: schema.product.id })
      .from(schema.product)
      .where(and(eq(schema.product.organizationId, ctx.orgId), inArray(schema.product.id, items.map((it) => it.productId))));
    if (owned.length !== items.length) return fail("invalid");
  }

  await db.transaction(async (tx) => {
    await tx.delete(schema.serviceConsumable).where(and(eq(schema.serviceConsumable.serviceId, svc.id), eq(schema.serviceConsumable.organizationId, ctx.orgId)));
    if (items.length) {
      await tx.insert(schema.serviceConsumable).values(items.map((it) => ({ serviceId: svc.id, productId: it.productId, organizationId: ctx.orgId, quantity: it.quantity.toFixed(2) })));
    }
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "service.materials", entity: "service", entityId: svc.id, data: { items } });
  revalidatePath("/services");
  revalidatePath(`/services/${svc.id}`);
  return { ok: true };
}
