import { eq } from "drizzle-orm";
import type { DB } from "./client";
import { newId } from "./ids";
import { clinicSettings, member, organization, service, auditLog, staffProfile } from "./schema";
import { COUNTRIES, type CountryCode, servicesForSpecialties, isSpecialtyKey } from "./templates";

export interface CreateClinicInput {
  userId: string;
  name: string;
  country: CountryCode;
  city?: string;
  phone?: string;
  specialties: string[];
  locale?: "ar" | "en";
  /** solo = a freelance doctor's own practice: they are owner and doctor, and their booking link is on */
  kind?: "clinic" | "solo";
  /** Solo only: shown under the doctor's name, e.g. "Dermatologist" */
  title?: string;
}

const TRIAL_DAYS = 14;

export function slugify(name: string, fallback = "clinic") {
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${base || fallback}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Creates a clinic, makes the user its owner and loads the services of the
 * chosen specialties, in one transaction. Returns the new organization id.
 */
export async function createClinicWithTemplates(db: DB, input: CreateClinicInput): Promise<string> {
  const specialties = input.specialties.filter(isSpecialtyKey);
  if (specialties.length === 0) throw new Error("Pick at least one specialty");
  const name = input.name.trim();
  if (name.length < 2) throw new Error("Clinic name is too short");
  const country = COUNTRIES[input.country];
  if (!country) throw new Error("Unsupported country");

  const solo = input.kind === "solo";

  return db.transaction(async (tx) => {
    const orgId = newId("org");
    await tx.insert(organization).values({ id: orgId, name, slug: slugify(name, solo ? "dr" : "clinic") });
    await tx.insert(member).values({ id: newId("mem"), organizationId: orgId, userId: input.userId, role: solo ? "owner,doctor" : "owner" });
    if (solo) {
      await tx.insert(staffProfile).values({
        organizationId: orgId,
        userId: input.userId,
        title: input.title?.trim() || null,
        phone: input.phone?.trim() || null,
        bookable: true,
        bookableOnline: true,
      });
    }
    await tx.insert(clinicSettings).values({
      organizationId: orgId,
      country: input.country,
      currency: country.currency,
      timezone: country.timezone,
      city: input.city?.trim() || null,
      phone: input.phone?.trim() || null,
      specialties,
      kind: solo ? "solo" : "clinic",
      onlineBooking: solo,
      defaultLocale: input.locale ?? "ar",
      plan: "trial",
      trialEndsAt: new Date(Date.now() + TRIAL_DAYS * 86_400_000),
      onboardedAt: new Date(),
    });
    const rows = servicesForSpecialties(specialties).map((s) => ({
      id: newId("svc"),
      organizationId: orgId,
      specialty: s.specialty,
      category: s.category,
      nameAr: s.nameAr,
      nameEn: s.nameEn,
      durationMinutes: s.durationMinutes,
      sessions: s.sessions ?? 1,
      price: "0",
    }));
    if (rows.length) await tx.insert(service).values(rows);
    await tx.insert(auditLog).values({
      id: newId("aud"),
      organizationId: orgId,
      userId: input.userId,
      action: solo ? "practice.created" : "clinic.created",
      entity: "organization",
      entityId: orgId,
      data: { specialties, country: input.country, services: rows.length },
    });
    return orgId;
  });
}

export async function getClinicSettings(db: DB, orgId: string) {
  const [row] = await db.select().from(clinicSettings).where(eq(clinicSettings.organizationId, orgId)).limit(1);
  return row ?? null;
}
