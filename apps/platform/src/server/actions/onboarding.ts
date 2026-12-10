"use server";
import { headers } from "next/headers";
import { z } from "zod";
import { createClinicWithTemplates, db, isSpecialtyKey } from "@keclinic/db";
import { auth } from "@/lib/auth";
import { getLocale } from "@/lib/i18n";
import { requireUser, userHasClinic } from "@/server/tenant";

const Input = z.object({
  name: z.string().trim().min(2).max(80),
  country: z.enum(["EG", "SA"]),
  city: z.string().trim().max(60).optional(),
  phone: z.string().trim().max(20).regex(/^[+\d\s-]*$/).optional(),
  specialties: z.array(z.string()).min(1).max(10).refine((a) => a.every(isSpecialtyKey)),
});

export async function createClinic(input: z.input<typeof Input>): Promise<{ ok: true } | { ok: false; error: string }> {
  const s = await requireUser();
  const parsed = Input.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  if (await userHasClinic(s.user.id)) return { ok: true };

  const orgId = await createClinicWithTemplates(db, {
    userId: s.user.id,
    ...parsed.data,
    locale: await getLocale(),
  });
  await auth.api.setActiveOrganization({ headers: await headers(), body: { organizationId: orgId } });
  return { ok: true };
}
