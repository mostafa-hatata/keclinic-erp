"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import {
  DomainError,
  REASSIGN_REASONS,
  cleanCaseValues,
  db,
  decideReassign,
  discardContainer,
  labFlag,
  newId,
  nextNumber,
  rangeFor,
  requestReassign,
  schema,
  setVisitProductUse,
  useProductUnits,
} from "@keclinic/db";
import { can } from "@/lib/permissions";
import { canApproveMoves } from "@/lib/workflow";
import { audit } from "@/server/audit";
import { requirePermission } from "@/server/tenant";
import { ensureBuiltinSheets, ensureLabCatalog, parseTemplateLines, securityFor } from "@/server/workflow";
import type { ActionResult } from "./clinic";
import type { PublicResult } from "./public";

const ok = (notice?: string): ActionResult => ({ ok: true, ...(notice ? { notice } : {}) });
const fail = (error: string): ActionResult => ({ ok: false, error });
const id = z.string().min(1).max(64);
const check = (v: FormDataEntryValue | null) => v === "on" || v === "true" || v === "1";
const num = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim().replace(",", ".");
  return s === "" ? null : Number(s);
};
const domain = (e: unknown) => (e instanceof DomainError ? e.message : null);

/* ======================================================= move bookings */

export async function requestMoves(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("appointment", "update");
  const p = z
    .object({ ids: z.array(id).min(1).max(300), toUserId: id, reason: z.enum(REASSIGN_REASONS), note: z.string().trim().max(500).optional() })
    .safeParse({ ids: form.getAll("ids").map(String), toUserId: form.get("toUserId"), reason: form.get("reason"), note: form.get("note") ?? undefined });
  if (!p.success) return fail(form.getAll("ids").length ? "invalid" : "nothing_selected");
  try {
    const r = await requestReassign(db, { organizationId: ctx.orgId, appointmentIds: p.data.ids, toUserId: p.data.toUserId, reason: p.data.reason, note: p.data.note, userId: ctx.user.id });
    await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "appointment.reassign_requested", entity: "appointment", data: { count: r.created.length, to: p.data.toUserId, reason: p.data.reason } });
    revalidatePath("/reassign");
    return ok(`requested:${r.created.length}`);
  } catch (e) {
    return fail(domain(e) ?? "default");
  }
}

export async function decideMove(form: FormData): Promise<void> {
  const ctx = await requirePermission("appointment", "update");
  if (!canApproveMoves(ctx.role)) return;
  const requestId = id.parse(form.get("id"));
  const approve = form.get("approve") === "1";
  let error: string | null = null;
  try {
    await decideReassign(db, { organizationId: ctx.orgId, requestId, approve, userId: ctx.user.id, note: String(form.get("note") ?? ""), timeZone: ctx.settings.timezone });
  } catch (e) {
    error = domain(e) ?? "default";
  }
  revalidatePath("/reassign");
  revalidatePath("/appointments");
  redirect(error ? `/reassign?error=${error}` : "/reassign");
}

/* ========================================================= case sheets */

export async function addBuiltinSheets(): Promise<void> {
  const ctx = await requirePermission("medical", "write");
  // only the clinic's own specialties (plus general): a dental clinic never sees Botox sheets
  await ensureBuiltinSheets(ctx.orgId, ctx.settings.specialties);
  revalidatePath("/case-sheets");
}

export async function saveSheetTemplate(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("medical", "write");
  const p = z
    .object({ id: z.string().max(64).optional(), name: z.string().trim().min(2).max(120), specialty: z.string().trim().max(40).default("general"), lines: z.string().max(20000).optional(), productId: z.string().max(64).optional() })
    .safeParse({ id: form.get("id") || undefined, name: form.get("name"), specialty: form.get("specialty") || "general", lines: form.get("lines") ?? undefined, productId: form.get("productId") || undefined });
  if (!p.success) return fail("invalid");
  const serviceIds = form.getAll("serviceIds").map(String).slice(0, 50);
  const productId = p.data.productId ?? null;
  if (productId) {
    const [pr] = await db.select({ id: schema.product.id }).from(schema.product).where(and(eq(schema.product.id, productId), eq(schema.product.organizationId, ctx.orgId))).limit(1);
    if (!pr) return fail("invalid");
  }
  const own = serviceIds.length
    ? (await db.select({ id: schema.service.id }).from(schema.service).where(and(eq(schema.service.organizationId, ctx.orgId), inArray(schema.service.id, serviceIds)))).map((s) => s.id)
    : [];
  if (p.data.id) {
    const values: Partial<typeof schema.caseSheetTemplate.$inferInsert> = { name: p.data.name, serviceIds: own, productId, active: check(form.get("active")) };
    if (p.data.lines?.trim()) {
      const sections = parseTemplateLines(p.data.lines);
      if (!sections.length) return fail("invalid");
      values.sections = sections;
    }
    await db.update(schema.caseSheetTemplate).set(values).where(and(eq(schema.caseSheetTemplate.id, p.data.id), eq(schema.caseSheetTemplate.organizationId, ctx.orgId)));
  } else {
    const sections = parseTemplateLines(p.data.lines ?? "");
    if (!sections.length) return fail("invalid");
    await db.insert(schema.caseSheetTemplate).values({ id: newId("cst"), organizationId: ctx.orgId, name: p.data.name, specialty: p.data.specialty, sections, serviceIds: own, productId, createdByUserId: ctx.user.id });
  }
  revalidatePath("/case-sheets");
  return ok();
}

/** Reads the case sheet form: f:<key> for fields, a:<key>:<area> for units per area. */
function sheetValues(form: FormData) {
  const raw: Record<string, unknown> = {};
  for (const [k, v] of form.entries()) {
    if (typeof v !== "string") continue;
    if (k.startsWith("f:")) {
      const key = k.slice(2);
      const all = form.getAll(k).map(String);
      raw[key] = all.length > 1 ? all : v;
    } else if (k.startsWith("a:")) {
      const [, key, area] = k.split(":");
      if (!key || !area) continue;
      raw[key] = { ...((raw[key] as Record<string, unknown>) ?? {}), [area]: v };
    }
  }
  return raw;
}

export async function saveCaseSheet(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("medical", "write");
  const p = z
    .object({ patientId: id, appointmentId: z.string().max(64).optional(), templateId: id, sheetId: z.string().max(64).optional() })
    .safeParse({ patientId: form.get("patientId"), appointmentId: form.get("appointmentId") || undefined, templateId: form.get("templateId"), sheetId: form.get("sheetId") || undefined });
  if (!p.success) return fail("invalid");
  const d = p.data;
  const [pt] = await db.select({ id: schema.patient.id }).from(schema.patient).where(and(eq(schema.patient.id, d.patientId), eq(schema.patient.organizationId, ctx.orgId))).limit(1);
  const [tpl] = await db.select().from(schema.caseSheetTemplate).where(and(eq(schema.caseSheetTemplate.id, d.templateId), eq(schema.caseSheetTemplate.organizationId, ctx.orgId))).limit(1);
  if (!pt || !tpl) return fail("invalid");
  const existing = d.sheetId
    ? (await db.select().from(schema.caseSheet).where(and(eq(schema.caseSheet.id, d.sheetId), eq(schema.caseSheet.organizationId, ctx.orgId), eq(schema.caseSheet.patientId, d.patientId))).limit(1))[0]
    : undefined;
  if (d.sheetId && !existing) return fail("invalid");
  if (existing?.signedAt) return fail("locked");
  const sections = existing?.sections ?? tpl.sections;
  const r = cleanCaseValues(sections, sheetValues(form));
  if (r.errors.length) return fail(r.errors[0]!.problem);
  let appt: typeof schema.appointment.$inferSelect | undefined;
  if (d.appointmentId) {
    [appt] = await db.select().from(schema.appointment).where(and(eq(schema.appointment.id, d.appointmentId), eq(schema.appointment.organizationId, ctx.orgId), eq(schema.appointment.patientId, d.patientId))).limit(1);
    if (!appt) return fail("invalid");
  }
  const sign = form.get("sign") === "1";
  const sid = existing?.id ?? newId("csh");
  let notice: string | undefined;
  await db.transaction(async (tx) => {
    if (existing) await tx.update(schema.caseSheet).set({ values: r.values, ...(sign ? { signedAt: new Date() } : {}) }).where(eq(schema.caseSheet.id, sid));
    else
      await tx.insert(schema.caseSheet).values({
        id: sid,
        organizationId: ctx.orgId,
        patientId: d.patientId,
        appointmentId: d.appointmentId ?? null,
        templateId: tpl.id,
        name: tpl.name,
        sections,
        values: r.values,
        providerUserId: ctx.user.id,
        signedAt: sign ? new Date() : null,
      });
    // the units typed on the sheet are what the visit used from stock
    if (tpl.productId && appt && sections.some((s) => s.fields.some((f) => f.usesProduct))) {
      const u = await setVisitProductUse(tx, { organizationId: ctx.orgId, appointmentId: appt.id, productId: tpl.productId, units: r.productUnits, patientId: d.patientId, userId: ctx.user.id });
      if (u.waste > 0) notice = `waste:${u.waste}`;
      if (u.short > 0) notice = `short:${u.short}`;
    }
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: sign ? "medical.sheet.signed" : "medical.sheet.saved", entity: "patient", entityId: d.patientId, data: { sheetId: sid, template: tpl.name } });
  revalidatePath(d.appointmentId ? `/visit/${d.appointmentId}` : `/patients/${d.patientId}`);
  return ok(notice ?? (r.warnings.length ? "out_of_range" : undefined));
}

export async function voidCaseSheet(form: FormData): Promise<void> {
  const ctx = await requirePermission("medical", "write");
  const sid = id.parse(form.get("id"));
  const [row] = await db
    .update(schema.caseSheet)
    .set({ voidedAt: new Date() })
    .where(and(eq(schema.caseSheet.id, sid), eq(schema.caseSheet.organizationId, ctx.orgId), sql`${schema.caseSheet.signedAt} is null`))
    .returning({ patientId: schema.caseSheet.patientId, appointmentId: schema.caseSheet.appointmentId });
  if (!row) return;
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "medical.sheet.voided", entity: "patient", entityId: row.patientId, data: { sheetId: sid } });
  revalidatePath(row.appointmentId ? `/visit/${row.appointmentId}` : `/patients/${row.patientId}`);
}

/* ====================================================== unit-dosed stock */

export async function recordProductUse(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("medical", "write");
  const p = z
    .object({
      appointmentId: id,
      productId: id,
      amount: z.number().positive().max(100000),
      measure: z.enum(["units", "ml"]),
      dilutionMl: z.number().positive().max(20).nullable(),
    })
    .safeParse({ appointmentId: form.get("appointmentId"), productId: form.get("productId"), amount: num(form.get("units")), measure: form.get("measure") || "units", dilutionMl: num(form.get("dilutionMl")) });
  if (!p.success) return fail("invalid");
  const d = p.data;
  const [a] = await db.select().from(schema.appointment).where(and(eq(schema.appointment.id, d.appointmentId), eq(schema.appointment.organizationId, ctx.orgId))).limit(1);
  if (!a) return fail("invalid");
  try {
    const r = await db.transaction((tx) =>
      useProductUnits(tx, {
        organizationId: ctx.orgId,
        productId: d.productId,
        ...(d.measure === "ml" ? { ml: d.amount } : { units: d.amount }),
        dilutionMl: d.dilutionMl,
        patientId: a.patientId,
        type: "consume",
        refType: "appointment",
        refId: a.id,
        userId: ctx.user.id,
      }),
    );
    await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "inventory.used_on_visit", entity: "appointment", entityId: a.id, data: { productId: d.productId, amount: d.amount, measure: d.measure, units: r.units, dilutionMl: d.dilutionMl } });
    revalidatePath(`/visit/${a.id}`);
    return ok(r.short > 0 ? `short:${r.short}` : r.waste > 0 ? `waste:${r.waste}` : `units:${r.units}`);
  } catch (e) {
    return fail(domain(e) ?? "default");
  }
}

export async function discardVial(form: FormData): Promise<void> {
  const ctx = await requirePermission("inventory", "read");
  const cid = id.parse(form.get("id"));
  const reason = String(form.get("reason") ?? "").slice(0, 120) || "discarded";
  const r = await db.transaction((tx) => discardContainer(tx, { organizationId: ctx.orgId, containerId: cid, userId: ctx.user.id, reason }));
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "inventory.vial_discarded", entity: "open_container", entityId: cid, data: { waste: r.waste, reason } });
  revalidatePath("/inventory/vials");
}

export async function saveUnitProduct(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("inventory", "manage");
  const p = z
    .object({
      productId: id,
      packSize: z.number().positive().max(100000).nullable(),
      unit: z.string().trim().min(1).max(12),
      openLifeHours: z.number().int().min(1).max(24 * 365).nullable(),
      salePrice: z.number().min(0).max(10_000_000).nullable(),
      defaultDilutionMl: z.number().positive().max(20).nullable(),
    })
    .safeParse({ productId: form.get("productId"), packSize: num(form.get("packSize")), unit: form.get("unit"), openLifeHours: num(form.get("openLifeHours")), salePrice: num(form.get("salePrice")), defaultDilutionMl: num(form.get("defaultDilutionMl")) });
  if (!p.success) return fail("invalid");
  const d = p.data;
  await db
    .update(schema.product)
    .set({
      packSize: d.packSize === null ? null : d.packSize.toFixed(2),
      unit: d.unit,
      openLifeHours: d.openLifeHours,
      sharedOpen: form.get("sharedOpen") !== "patient",
      dilutable: check(form.get("dilutable")),
      defaultDilutionMl: d.defaultDilutionMl === null ? null : d.defaultDilutionMl.toFixed(2),
      ...(d.salePrice === null ? {} : { salePrice: d.salePrice.toFixed(2) }),
    })
    .where(and(eq(schema.product.id, d.productId), eq(schema.product.organizationId, ctx.orgId)));
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "inventory.unit_product", entity: "product", entityId: d.productId, data: d });
  revalidatePath("/inventory/vials");
  revalidatePath("/inventory");
  return ok();
}

/* ================================================================= labs */

export async function loadLabCatalog(): Promise<void> {
  const ctx = await requirePermission("medical", "write");
  await ensureLabCatalog(ctx.orgId);
  revalidatePath("/labs/tests");
}

export async function addLabTest(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("medical", "write");
  const p = z
    .object({
      name: z.string().trim().min(2).max(120),
      code: z.string().trim().max(30).optional(),
      kind: z.enum(["lab", "imaging"]),
      unit: z.string().trim().max(30).optional(),
      panels: z.string().trim().max(200).optional(),
      refText: z.string().trim().max(60).optional(),
      specimen: z.string().trim().max(60).optional(),
      instructions: z.string().trim().max(500).optional(),
    })
    .safeParse(Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string" && v !== "")));
  if (!p.success) return fail("invalid");
  const low = num(form.get("low"));
  const high = num(form.get("high"));
  const price = num(form.get("price"));
  if ([low, high, price].some((x) => x !== null && !Number.isFinite(x)) || (low !== null && high !== null && low > high)) return fail("invalid");
  const d = p.data;
  await db
    .insert(schema.labTest)
    .values({
      id: newId("lbt"),
      organizationId: ctx.orgId,
      name: d.name,
      code: d.code ?? null,
      kind: d.kind,
      unit: d.unit ?? null,
      panels: (d.panels ?? "").split(/[,،]/).map((x) => x.trim()).filter(Boolean),
      refLow: low === null ? null : String(low),
      refHigh: high === null ? null : String(high),
      refText: d.refText ?? null,
      specimen: d.specimen ?? null,
      patientInstructions: d.instructions ?? null,
      price: price === null ? null : price.toFixed(2),
    })
    .onConflictDoNothing();
  revalidatePath("/labs/tests");
  return ok();
}

/** Orders tests for a patient (from the doctor screen or the lab page): one lab order, one line per test. */
export async function orderLabTests(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("medical", "write");
  const p = z
    .object({ patientId: id, appointmentId: z.string().max(64).optional(), labName: z.string().trim().min(2).max(120), panel: z.string().max(60).optional() })
    .safeParse({ patientId: form.get("patientId"), appointmentId: form.get("appointmentId") || undefined, labName: form.get("labName"), panel: form.get("panel") || undefined });
  if (!p.success) return fail("invalid");
  const [pt] = await db.select().from(schema.patient).where(and(eq(schema.patient.id, p.data.patientId), eq(schema.patient.organizationId, ctx.orgId))).limit(1);
  if (!pt) return fail("invalid");
  const picked = form.getAll("testIds").map(String).slice(0, 60);
  const catalog = await db.select().from(schema.labTest).where(and(eq(schema.labTest.organizationId, ctx.orgId), eq(schema.labTest.active, true)));
  const tests = catalog.filter((t) => picked.includes(t.id) || (p.data.panel && t.panels.includes(p.data.panel)));
  if (!tests.length) return fail("nothing_selected");
  const sex = pt.gender ?? null;
  const lid = newId("lab");
  await db.transaction(async (tx) => {
    await tx.insert(schema.labOrder).values({
      id: lid,
      organizationId: ctx.orgId,
      number: await nextNumber(tx, ctx.orgId, "lab_order"),
      patientId: pt.id,
      labName: p.data.labName,
      kind: tests.every((t) => t.kind === "imaging") ? "imaging" : "medical",
      work: tests.map((t) => t.name).join("، ").slice(0, 500),
      providerUserId: ctx.user.id,
      specimen: [...new Set(tests.map((t) => t.specimen).filter(Boolean))].join(", ") || null,
      createdByUserId: ctx.user.id,
    });
    await tx.insert(schema.labOrderItem).values(
      tests.map((t) => {
        const [lo, hi] = rangeFor({ refLow: t.refLow === null ? null : Number(t.refLow), refHigh: t.refHigh === null ? null : Number(t.refHigh), refBySex: t.refBySex }, sex);
        return { id: newId("lbi"), organizationId: ctx.orgId, labOrderId: lid, patientId: pt.id, testId: t.id, name: t.name, unit: t.unit, refLow: lo === null ? null : String(lo), refHigh: hi === null ? null : String(hi), refText: t.refText };
      }),
    );
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "lab.ordered", entity: "patient", entityId: pt.id, data: { labOrderId: lid, tests: tests.length } });
  revalidatePath("/labs");
  if (p.data.appointmentId) revalidatePath(`/visit/${p.data.appointmentId}`);
  revalidatePath(`/patients/${pt.id}`);
  return ok();
}

export async function markSampleTaken(form: FormData): Promise<void> {
  const ctx = await requirePermission("medical", "write");
  const lid = id.parse(form.get("id"));
  const code = String(form.get("sampleCode") ?? "").trim().slice(0, 40) || null;
  await db.update(schema.labOrder).set({ collectedAt: new Date(), sampleCode: code }).where(and(eq(schema.labOrder.id, lid), eq(schema.labOrder.organizationId, ctx.orgId)));
  revalidatePath(`/labs/${lid}`);
}

async function writeResults(orgId: string, labOrderId: string, form: FormData, by: "staff" | "lab") {
  const items = await db.select().from(schema.labOrderItem).where(and(eq(schema.labOrderItem.labOrderId, labOrderId), eq(schema.labOrderItem.organizationId, orgId)));
  let n = 0;
  for (const it of items) {
    const raw = String(form.get(`r:${it.id}`) ?? "").trim().slice(0, 60);
    if (!raw) continue;
    const asNum = Number(raw.replace(",", "."));
    const value = Number.isFinite(asNum) && /^[\d.,\-\s]+$/.test(raw) ? asNum : null;
    const flag = labFlag({ value, valueText: value === null ? raw : null, refLow: it.refLow === null ? null : Number(it.refLow), refHigh: it.refHigh === null ? null : Number(it.refHigh), refText: it.refText });
    await db
      .update(schema.labOrderItem)
      .set({ value: value === null ? null : String(value), valueText: value === null ? raw : null, flag, resultAt: new Date(), enteredBy: by })
      .where(eq(schema.labOrderItem.id, it.id));
    n++;
  }
  if (n) {
    const done = (await db.select({ r: schema.labOrderItem.resultAt }).from(schema.labOrderItem).where(eq(schema.labOrderItem.labOrderId, labOrderId))).every((x) => x.r);
    await db
      .update(schema.labOrder)
      .set({ ...(done ? { status: "received" as const, receivedAt: new Date(), labToken: null } : {}) })
      .where(and(eq(schema.labOrder.id, labOrderId), eq(schema.labOrder.organizationId, orgId), sql`${schema.labOrder.status} = 'sent'`));
  }
  return n;
}

export async function saveLabResults(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("medical", "write");
  const lid = id.safeParse(form.get("labOrderId"));
  if (!lid.success) return fail("invalid");
  const n = await writeResults(ctx.orgId, lid.data, form, "staff");
  if (n) await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "lab.results_entered", entity: "lab_order", entityId: lid.data, data: { count: n } });
  revalidatePath(`/labs/${lid.data}`);
  return ok();
}

export async function shareLabLink(form: FormData): Promise<void> {
  const ctx = await requirePermission("medical", "write");
  const lid = id.parse(form.get("id"));
  const on = form.get("on") === "1";
  await db
    .update(schema.labOrder)
    .set({ labToken: on ? randomBytes(24).toString("base64url") : null })
    .where(and(eq(schema.labOrder.id, lid), eq(schema.labOrder.organizationId, ctx.orgId)));
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: on ? "lab.link_shared" : "lab.link_closed", entity: "lab_order", entityId: lid });
  revalidatePath(`/labs/${lid}`);
}

/** The outside lab types results on its link (no account). The link closes when every test has a result. */
export async function submitLabResults(_: PublicResult, form: FormData): Promise<PublicResult> {
  const t = String(form.get("token") ?? "");
  if (t.length < 20 || t.length > 64) return { ok: false, error: "closed" };
  const [o] = await db.select().from(schema.labOrder).where(eq(schema.labOrder.labToken, t)).limit(1);
  if (!o || o.status === "cancelled") return { ok: false, error: "closed" };
  const ref = String(form.get("externalRef") ?? "").trim().slice(0, 60);
  if (ref) await db.update(schema.labOrder).set({ externalRef: ref }).where(eq(schema.labOrder.id, o.id));
  const n = await writeResults(o.organizationId, o.id, form, "lab");
  await audit({ organizationId: o.organizationId, userId: null, action: "lab.results_from_lab", entity: "lab_order", entityId: o.id, data: { count: n } });
  revalidatePath(`/labs/${o.id}`);
  revalidatePath("/labs");
  redirect(`/lab/${t}?sent=1`);
}

/* ===================================================== patient uploads */

const UPLOAD_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp", "image/heic"];
const MAX_UPLOAD = 2_500_000;

export async function portalUpload(_: PublicResult, form: FormData): Promise<PublicResult> {
  const t = String(form.get("token") ?? "");
  if (t.length < 20 || t.length > 64) return { ok: false, error: "invalid" };
  const [p] = await db.select({ id: schema.patient.id, orgId: schema.patient.organizationId }).from(schema.patient).where(eq(schema.patient.portalToken, t)).limit(1);
  if (!p) return { ok: false, error: "invalid" };
  if (!(await securityFor(p.orgId)).patientUploads) return { ok: false, error: "uploads_off" };
  const category = z.enum(["lab", "imaging", "report", "referral", "insurance", "other"]).safeParse(form.get("category"));
  if (!category.success) return { ok: false, error: "invalid" };
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "invalid" };
  if (!UPLOAD_TYPES.includes(file.type)) return { ok: false, error: "bad_type" };
  if (file.size > MAX_UPLOAD) return { ok: false, error: "too_big" };
  const [today] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.patientDocument)
    .where(and(eq(schema.patientDocument.patientId, p.id), eq(schema.patientDocument.source, "patient"), gte(schema.patientDocument.createdAt, new Date(Date.now() - 864e5))));
  if ((today?.n ?? 0) >= 10) return { ok: false, error: "too_many" };
  const title = String(form.get("title") ?? "").trim().slice(0, 160);
  const did = newId("doc");
  await db.insert(schema.patientDocument).values({
    id: did,
    organizationId: p.orgId,
    patientId: p.id,
    category: category.data,
    title: title || file.name.slice(0, 160),
    fileName: file.name.slice(0, 200),
    contentType: file.type,
    size: file.size,
    bytes: Buffer.from(await file.arrayBuffer()),
    source: "patient",
  });
  await audit({ organizationId: p.orgId, userId: null, action: "document.uploaded_by_patient", entity: "patient_document", entityId: did, data: { patientId: p.id, category: category.data } });
  revalidatePath(`/patients/${p.id}`);
  redirect(`/p/${t}/upload?done=1`);
}

export async function markDocumentReviewed(form: FormData): Promise<void> {
  const ctx = await requirePermission("medical", "read");
  const did = id.parse(form.get("id"));
  const [row] = await db
    .update(schema.patientDocument)
    .set({ reviewedAt: new Date(), reviewedByUserId: ctx.user.id })
    .where(and(eq(schema.patientDocument.id, did), eq(schema.patientDocument.organizationId, ctx.orgId)))
    .returning({ patientId: schema.patientDocument.patientId });
  if (row) revalidatePath(`/patients/${row.patientId}`);
  const back = String(form.get("back") ?? "");
  if (back.startsWith("/")) revalidatePath(back);
}

/* ================================================== print and security */

export async function savePrintLayout(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("settings", "update");
  const int = (k: string, lo: number, hi: number, dflt: number) => {
    const n = num(form.get(k));
    return n === null || !Number.isFinite(n) ? dflt : Math.min(hi, Math.max(lo, Math.round(n)));
  };
  const paper = z.enum(["A4", "A5", "thermal80"]).catch("A4").parse(form.get("paper"));
  const values = {
    paper,
    letterhead: check(form.get("letterhead")),
    marginTopMm: int("marginTopMm", 0, 80, 12),
    marginBottomMm: int("marginBottomMm", 0, 60, 12),
    showLogo: check(form.get("showLogo")),
    showDoctorSignature: check(form.get("showDoctorSignature")),
    showPatientPhone: check(form.get("showPatientPhone")),
    fontScale: int("fontScale", 70, 150, 100),
    headerNote: String(form.get("headerNote") ?? "").trim().slice(0, 200) || null,
    footerNote: String(form.get("footerNote") ?? "").trim().slice(0, 200) || null,
    updatedAt: new Date(),
  };
  await db.insert(schema.printLayout).values({ organizationId: ctx.orgId, ...values }).onConflictDoUpdate({ target: schema.printLayout.organizationId, set: values });
  revalidatePath("/settings/print");
  return ok();
}

export async function saveSecurity(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("settings", "update");
  if (!can(ctx.role, "team", "manage")) return fail("invalid");
  const idle = num(form.get("idleMinutes"));
  if (idle === null || !Number.isInteger(idle) || idle < 0 || idle > 720) return fail("invalid");
  const values = { idleMinutes: idle, logRecordViews: check(form.get("logRecordViews")), exportReason: check(form.get("exportReason")), patientUploads: check(form.get("patientUploads")), updatedAt: new Date() };
  await db.insert(schema.securitySetting).values({ organizationId: ctx.orgId, ...values }).onConflictDoUpdate({ target: schema.securitySetting.organizationId, set: values });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "settings.security", entity: "organization", entityId: ctx.orgId, data: values });
  revalidatePath("/settings/security");
  return ok();
}
