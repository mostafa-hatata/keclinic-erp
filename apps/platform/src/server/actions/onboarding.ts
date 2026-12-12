"use server";
import { headers } from "next/headers";
import { z } from "zod";
import { createClinicWithTemplates, db, doctorWorkspaces, isSpecialtyKey, ownPractice } from "@keclinic/db";
import { auth } from "@/lib/auth";
import { presetsFor } from "@/lib/consent-templates";
import { HOUR_PRESETS, TEAM_SIZES, planSetup } from "@/lib/setup-plan";
import { getLocale } from "@/lib/i18n";
import { requireUser, userHasClinic } from "@/server/tenant";

const Input = z.object({
  name: z.string().trim().min(2).max(80),
  country: z.enum(["EG", "SA"]),
  city: z.string().trim().max(60).optional(),
  phone: z.string().trim().max(20).regex(/^[+\d\s-]*$/).optional(),
  specialties: z.array(z.string()).min(1).max(10).refine((a) => a.every(isSpecialtyKey)),
  kind: z.enum(["clinic", "solo"]).default("clinic"),
  title: z.string().trim().max(80).optional(),
  team: z.enum(TEAM_SIZES).optional(),
  hours: z.enum(Object.keys(HOUR_PRESETS) as [keyof typeof HOUR_PRESETS]).default("evening"),
});

export async function createClinic(input: z.input<typeof Input>): Promise<{ ok: true } | { ok: false; error: string }> {
  const s = await requireUser();
  const parsed = Input.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  if (parsed.data.kind === "solo") {
    // a doctor already on a clinic's team can still open their own practice, once
    if (ownPractice(await doctorWorkspaces(db, s.user.id))) return { ok: false, error: "has_practice" };
  } else if (await userHasClinic(s.user.id)) return { ok: true };

  const uiLocale = await getLocale();
  // clinic content (consent forms, patient messages) is written in Arabic or English
  const locale = uiLocale === "ar" ? "ar" : "en";
  const { team, hours, ...rest } = parsed.data;
  // the four onboarding answers decide rooms, devices, hours, consent forms and recalls
  const plan = planSetup({ kind: rest.kind, specialties: rest.specialties, team, preset: hours, locale });
  const orgId = await createClinicWithTemplates(db, {
    userId: s.user.id,
    ...rest,
    locale,
    setup: {
      ownerIsDoctor: plan.ownerIsDoctor,
      resources: plan.resources,
      hours: plan.hours,
      ownerHours: plan.ownerHours,
      consents: presetsFor(rest.specialties).map((p) => ({ title: p[locale].title, body: p[locale].body, specialty: p.specialties[0] ?? null })),
      recalls: true,
      teamSize: team,
    },
  });
  await auth.api.setActiveOrganization({ headers: await headers(), body: { organizationId: orgId } });
  return { ok: true };
}
