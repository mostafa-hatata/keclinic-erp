import "server-only";
import { alias } from "drizzle-orm/pg-core";
import { and, asc, desc, eq, isNull, type SQL } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { caseConsent } from "@/lib/photos/status";

const c = schema.casePhoto;

/** Before/after cases with the publishing consent's state. */
export async function listCases(orgId: string, opts: { patientId?: string; limit?: number } = {}) {
  const where: SQL[] = [eq(c.organizationId, orgId)];
  if (opts.patientId) where.push(eq(c.patientId, opts.patientId));
  const rows = await db
    .select({
      id: c.id,
      patientId: c.patientId,
      patientName: schema.patient.fullName,
      title: c.title,
      caption: c.caption,
      beforePhotoId: c.beforePhotoId,
      afterPhotoId: c.afterPhotoId,
      published: c.published,
      withdrawnAt: c.consentWithdrawnAt,
      consentFormId: c.consentFormId,
      consentStatus: schema.consentForm.status,
      consentToken: schema.consentForm.token,
      createdAt: c.createdAt,
    })
    .from(c)
    .innerJoin(schema.patient, eq(schema.patient.id, c.patientId))
    .leftJoin(schema.consentForm, eq(schema.consentForm.id, c.consentFormId))
    .where(and(...where))
    .orderBy(desc(c.createdAt))
    .limit(opts.limit ?? 200);
  return rows.map((r) => ({ ...r, consent: caseConsent(r.consentStatus, r.withdrawnAt) }));
}
export type CaseRow = Awaited<ReturnType<typeof listCases>>[number];

const visible = (orgId: string) => and(eq(c.organizationId, orgId), eq(c.published, true), isNull(c.consentWithdrawnAt), eq(schema.consentForm.status, "signed"));

/** Cases that may show on the clinic's public website right now (consent re-checked on every read). */
export async function publicCases(orgId: string, limit = 12) {
  return db
    .select({ id: c.id, title: c.title, caption: c.caption })
    .from(c)
    .innerJoin(schema.consentForm, eq(schema.consentForm.id, c.consentFormId))
    .where(visible(orgId))
    .orderBy(asc(c.position), desc(c.publishedAt))
    .limit(limit);
}

const photo = alias(schema.patientPhoto, "ph");

/** One photo of a case that may be shown publicly, or null. */
export async function publicCasePhoto(orgId: string, caseId: string, kind: "before" | "after") {
  const [r] = await db
    .select({ bytes: photo.bytes, type: photo.contentType })
    .from(c)
    .innerJoin(schema.consentForm, eq(schema.consentForm.id, c.consentFormId))
    .innerJoin(photo, eq(photo.id, kind === "before" ? c.beforePhotoId : c.afterPhotoId))
    .where(and(eq(c.id, caseId), visible(orgId)))
    .limit(1);
  return r ?? null;
}
