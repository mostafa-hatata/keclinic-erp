"use server";
import { revalidatePath } from "next/cache";
import { and, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@keclinic/db";
import { cityByKey } from "@/lib/directory/cities";
import { audit } from "@/server/audit";
import { requirePermission } from "@/server/tenant";
import type { ActionResult } from "./clinic";

/** The clinic's entry in the KeClinic patient directory: city, area, one-line tagline, and whether it shows. */
export async function saveListing(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("settings", "update");
  const parsed = z
    .object({
      city: z.string().max(40).optional(),
      area: z.string().trim().max(60).optional(),
      tagline: z.string().trim().max(120).optional(),
      listed: z.enum(["0", "1"]),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: "invalid" };
  const d = parsed.data;
  const city = d.city && cityByKey(d.city) ? d.city : null;
  const listed = d.listed === "1";
  if (listed && !city) return { ok: false, error: "city_required" };
  if (listed && !ctx.settings.onlineBooking) return { ok: false, error: "booking_off" };
  const values = { city, area: d.area || null, tagline: d.tagline || null, listed };
  await db
    .insert(schema.clinicListing)
    .values({ organizationId: ctx.orgId, ...values, listedAt: listed ? new Date() : null })
    .onConflictDoUpdate({ target: schema.clinicListing.organizationId, set: values });
  if (listed) {
    // keep the first listing date (newest-first ordering), set it when listed for the first time
    await db
      .update(schema.clinicListing)
      .set({ listedAt: sql`now()` })
      .where(and(eq(schema.clinicListing.organizationId, ctx.orgId), isNull(schema.clinicListing.listedAt)));
  }
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "settings.directory", entity: "organization", entityId: ctx.orgId, data: values });
  revalidatePath("/settings");
  return { ok: true };
}
