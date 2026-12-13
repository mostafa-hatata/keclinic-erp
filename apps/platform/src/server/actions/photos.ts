"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, newId, schema } from "@keclinic/db";
import { CONSENT_PRESETS } from "@/lib/consent-templates";
import { can } from "@/lib/permissions";
import { audit } from "@/server/audit";
import { requirePermission } from "@/server/tenant";
import type { ActionResult } from "./clinic";

const ok: ActionResult = { ok: true };
const fail = (error: string): ActionResult => ({ ok: false, error });
const id = z.string().min(1).max(64);
const opt = (max: number) => z.string().trim().max(max).optional().transform((v) => (v ? v : null));
const fields = (form: FormData) => Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string"));

async function ownCase(orgId: string, caseId: string) {
  const [c] = await db
    .select({ id: schema.casePhoto.id, patientId: schema.casePhoto.patientId, consentFormId: schema.casePhoto.consentFormId, withdrawn: schema.casePhoto.consentWithdrawnAt })
    .from(schema.casePhoto)
    .where(and(eq(schema.casePhoto.id, caseId), eq(schema.casePhoto.organizationId, orgId)))
    .limit(1);
  return c ?? null;
}

function refresh(patientId: string) {
  revalidatePath(`/patients/${patientId}`);
  revalidatePath("/photos");
}

/** Pairs a before photo and an after photo from the patient's record into one before/after case. */
export async function addCase(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("medical", "write");
  const p = z
    .object({ patientId: id, title: z.string().trim().min(1).max(120), caption: opt(240), serviceId: opt(64), beforePhotoId: id, afterPhotoId: id })
    .safeParse(fields(form));
  if (!p.success) return fail("invalid");
  const d = p.data;
  if (d.beforePhotoId === d.afterPhotoId) return fail("same_photo");
  const photos = await db
    .select({ id: schema.patientPhoto.id })
    .from(schema.patientPhoto)
    .where(and(inArray(schema.patientPhoto.id, [d.beforePhotoId, d.afterPhotoId]), eq(schema.patientPhoto.patientId, d.patientId), eq(schema.patientPhoto.organizationId, ctx.orgId)));
  if (photos.length !== 2) return fail("invalid");
  if (d.serviceId) {
    const [s] = await db.select({ id: schema.service.id }).from(schema.service).where(and(eq(schema.service.id, d.serviceId), eq(schema.service.organizationId, ctx.orgId))).limit(1);
    if (!s) return fail("invalid");
  }
  const cid = newId("cph");
  await db.insert(schema.casePhoto).values({
    id: cid,
    organizationId: ctx.orgId,
    patientId: d.patientId,
    serviceId: d.serviceId,
    title: d.title,
    caption: d.caption,
    beforePhotoId: d.beforePhotoId,
    afterPhotoId: d.afterPhotoId,
    createdByUserId: ctx.user.id,
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "photos.case_added", entity: "case_photo", entityId: cid, data: { patientId: d.patientId } });
  refresh(d.patientId);
  return ok;
}

/** Makes a publishing consent form (from the photos_publish preset, in the clinic's language) and links it to the case. */
export async function askPublishConsent(form: FormData): Promise<void> {
  const ctx = await requirePermission("patient", "update");
  if (!can(ctx.role, "medical", "read")) return;
  const c = await ownCase(ctx.orgId, id.parse(form.get("id")));
  if (!c || c.withdrawn) return;
  if (c.consentFormId) {
    const [f] = await db.select({ status: schema.consentForm.status }).from(schema.consentForm).where(eq(schema.consentForm.id, c.consentFormId)).limit(1);
    if (f && f.status !== "void") return; // one live consent per case
  }
  const preset = CONSENT_PRESETS.find((x) => x.key === "photos_publish")!;
  const copy = preset[ctx.settings.defaultLocale === "en" ? "en" : "ar"];
  const fid = newId("cnf");
  await db.transaction(async (tx) => {
    await tx.insert(schema.consentForm).values({
      id: fid,
      organizationId: ctx.orgId,
      patientId: c.patientId,
      title: copy.title,
      body: copy.body,
      token: randomBytes(24).toString("base64url"),
      createdByUserId: ctx.user.id,
    });
    await tx.update(schema.casePhoto).set({ consentFormId: fid }).where(eq(schema.casePhoto.id, c.id));
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "consent.created", entity: "consent_form", entityId: fid, data: { casePhotoId: c.id } });
  refresh(c.patientId);
  revalidatePath("/consents");
}

/** Publish or unpublish a case on the clinic website. Publishing needs the signed consent, an after photo and the website add-on. */
export async function setCasePublished(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("settings", "update");
  if (!can(ctx.role, "medical", "read")) return fail("forbidden");
  const c = await ownCase(ctx.orgId, id.parse(form.get("id")));
  if (!c) return fail("not_found");
  const on = form.get("on") === "1";
  if (on) {
    if (!ctx.features.has("mkt_website")) return fail("no_site");
    if (c.withdrawn || !c.consentFormId) return fail("no_consent");
    const [f] = await db.select({ status: schema.consentForm.status }).from(schema.consentForm).where(eq(schema.consentForm.id, c.consentFormId)).limit(1);
    if (f?.status !== "signed") return fail("no_consent");
  }
  await db.update(schema.casePhoto).set({ published: on, publishedAt: on ? new Date() : null }).where(eq(schema.casePhoto.id, c.id));
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: on ? "photos.published" : "photos.unpublished", entity: "case_photo", entityId: c.id });
  refresh(c.patientId);
  return ok;
}

/** The patient took back their publishing consent: off the website now, and never again for this case. */
export async function withdrawCaseConsent(form: FormData): Promise<void> {
  const ctx = await requirePermission("patient", "update");
  if (!can(ctx.role, "medical", "read")) return;
  const c = await ownCase(ctx.orgId, id.parse(form.get("id")));
  if (!c) return;
  await db.update(schema.casePhoto).set({ consentWithdrawnAt: new Date(), published: false, publishedAt: null }).where(eq(schema.casePhoto.id, c.id));
  if (c.consentFormId) {
    await db.update(schema.consentForm).set({ status: "void" }).where(and(eq(schema.consentForm.id, c.consentFormId), eq(schema.consentForm.status, "pending")));
  }
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "photos.consent_withdrawn", entity: "case_photo", entityId: c.id });
  refresh(c.patientId);
}

export async function deleteCase(form: FormData): Promise<void> {
  const ctx = await requirePermission("patient", "delete");
  const caseId = id.parse(form.get("id"));
  const [row] = await db
    .delete(schema.casePhoto)
    .where(and(eq(schema.casePhoto.id, caseId), eq(schema.casePhoto.organizationId, ctx.orgId)))
    .returning({ patientId: schema.casePhoto.patientId });
  if (!row) return;
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "photos.deleted", entity: "case_photo", entityId: caseId });
  refresh(row.patientId);
}
