import "server-only";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@keclinic/db";

/** Patient + clinic behind a portal link, for the portal's sub-pages. 404 on a bad or suspended link. */
export async function portalContext(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) notFound();
  const [row] = await db
    .select({ p: schema.patient, clinic: schema.organization.name, settings: schema.clinicSettings })
    .from(schema.patient)
    .innerJoin(schema.organization, eq(schema.organization.id, schema.patient.organizationId))
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.patient.organizationId))
    .where(eq(schema.patient.portalToken, token))
    .limit(1);
  if (!row || row.settings.plan === "suspended") notFound();
  return row;
}
