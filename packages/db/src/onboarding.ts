import { eq } from "drizzle-orm";
import type { DB } from "./client";
import { newId } from "./ids";
import { clinicSettings, member, organization, service, auditLog, staffProfile, resource, workingHours, consentTemplate, type ClinicProfile } from "./schema";
import { ensureCrmDefaults } from "./crm";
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
  /** Setup from the onboarding answers (all optional; see apps/platform lib/setup-plan.ts) */
  setup?: {
    /** The clinic owner also treats patients: doctor role, calendar column, working hours */
    ownerIsDoctor?: boolean;
    resources?: { kind: "room" | "device"; name: string }[];
    hours?: ClinicProfile["hours"];
    ownerHours?: { weekday: number; startMinute: number; endMinute: number }[];
    consents?: { title: string; body: string; specialty: string | null }[];
    /** Load the recall rules of the chosen specialties */
    recalls?: boolean;
    teamSize?: string;
  };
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
  const setup = input.setup ?? {};
  const doctor = solo || !!setup.ownerIsDoctor;

  return db.transaction(async (tx) => {
    const orgId = newId("org");
    await tx.insert(organization).values({ id: orgId, name, slug: slugify(name, solo ? "dr" : "clinic") });
    await tx.insert(member).values({ id: newId("mem"), organizationId: orgId, userId: input.userId, role: doctor ? "owner,doctor" : "owner" });
    if (doctor) {
      await tx.insert(staffProfile).values({
        organizationId: orgId,
        userId: input.userId,
        title: solo ? input.title?.trim() || null : null,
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
      profile: setup.hours ? { hours: setup.hours } : {},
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
    const resources = (setup.resources ?? []).slice(0, 20).map((r) => ({ id: newId("res"), organizationId: orgId, kind: r.kind, name: r.name }));
    if (resources.length) await tx.insert(resource).values(resources);
    const hours = doctor ? (setup.ownerHours ?? []).filter((h) => h.weekday >= 0 && h.weekday <= 6 && h.startMinute < h.endMinute) : [];
    if (hours.length) await tx.insert(workingHours).values(hours.map((h) => ({ id: newId("wkh"), organizationId: orgId, userId: input.userId, ...h })));
    const consents = (setup.consents ?? []).map((c) => ({ id: newId("cst"), organizationId: orgId, ...c }));
    if (consents.length) await tx.insert(consentTemplate).values(consents);
    if (setup.recalls) await ensureCrmDefaults(tx, orgId, specialties, input.locale ?? "ar");
    await tx.insert(auditLog).values({
      id: newId("aud"),
      organizationId: orgId,
      userId: input.userId,
      action: solo ? "practice.created" : "clinic.created",
      entity: "organization",
      entityId: orgId,
      data: { specialties, country: input.country, services: rows.length, team: setup.teamSize ?? null, resources: resources.length, consents: consents.length },
    });
    return orgId;
  });
}

export async function getClinicSettings(db: DB, orgId: string) {
  const [row] = await db.select().from(clinicSettings).where(eq(clinicSettings.organizationId, orgId)).limit(1);
  return row ?? null;
}
