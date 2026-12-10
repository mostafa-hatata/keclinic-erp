import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { db, newId, schema } from "@keclinic/db";

export const normalizePhone = (p: string) => p.replace(/[\s-]/g, "");

/** Creates the patient's portal secret once and returns it. */
export async function ensurePortalToken(patientId: string): Promise<string> {
  const token = randomBytes(24).toString("base64url");
  await db.update(schema.patient).set({ portalToken: token }).where(and(eq(schema.patient.id, patientId), isNull(schema.patient.portalToken)));
  const [p] = await db.select({ t: schema.patient.portalToken }).from(schema.patient).where(eq(schema.patient.id, patientId)).limit(1);
  return p?.t ?? token;
}

/** Finds the clinic's patient by phone, or creates them. */
export async function findOrCreatePatient(orgId: string, name: string, phone: string, source: string) {
  const find = () =>
    db
      .select({ id: schema.patient.id })
      .from(schema.patient)
      .where(and(eq(schema.patient.organizationId, orgId), eq(schema.patient.phone, phone)))
      .limit(1);
  const [p] = await find();
  if (p) return { id: p.id, created: false };
  const id = newId("pat");
  await db.insert(schema.patient).values({ id, organizationId: orgId, fullName: name, phone, source }).onConflictDoNothing();
  const [again] = await find();
  return { id: again!.id, created: again!.id === id };
}
