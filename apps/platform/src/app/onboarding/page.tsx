import { redirect } from "next/navigation";
import { SPECIALTIES } from "@keclinic/db";
import { AuthShell } from "@/components/auth-shell";
import { getI18n } from "@/lib/i18n";
import { requireUser, userHasClinic } from "@/server/tenant";
import { Wizard } from "./wizard";

export const metadata = { title: "Onboarding" };

export default async function OnboardingPage() {
  const s = await requireUser();
  if (await userHasClinic(s.user.id)) redirect("/dashboard");
  const { t, locale } = await getI18n();
  const specialties = SPECIALTIES.map((sp) => ({
    key: sp.key,
    name: locale === "ar" ? sp.nameAr : sp.nameEn,
    featured: sp.featured,
    count: sp.services.length,
  }));
  return (
    <AuthShell brand={t.brand} lang={t.common.language} panel={false}>
      <Wizard t={t.onboarding} common={t.common} specialties={specialties} />
    </AuthShell>
  );
}
