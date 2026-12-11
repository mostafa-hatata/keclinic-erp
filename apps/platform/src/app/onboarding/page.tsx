import { redirect } from "next/navigation";
import { SPECIALTIES, db, doctorWorkspaces, ownPractice, recallTemplatesFor } from "@keclinic/db";
import { CONSENT_PRESETS } from "@/lib/consent-templates";
import { freelanceDict } from "@/lib/dict-freelance";
import { AuthShell } from "@/components/auth-shell";
import { getI18n } from "@/lib/i18n";
import { requireUser, userHasClinic } from "@/server/tenant";
import { Wizard } from "./wizard";

export const metadata = { title: "Onboarding" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ as?: string }> }) {
  const [s, sp] = await Promise.all([requireUser(), searchParams]);
  const hasClinic = await userHasClinic(s.user.id);
  // someone already on KeClinic can come back here only to open their own freelance practice
  if (hasClinic && sp.as !== "doctor") redirect("/dashboard");
  if (hasClinic && ownPractice(await doctorWorkspaces(db, s.user.id))) redirect("/doctor");
  const { t, locale } = await getI18n();
  const specialties = SPECIALTIES.map((sp) => ({
    key: sp.key,
    name: locale === "ar" ? sp.nameAr : sp.nameEn,
    featured: sp.featured,
    count: sp.services.length,
    recalls: recallTemplatesFor([sp.key]).length,
  }));
  const consents = CONSENT_PRESETS.map((c) => ({ key: c.key, specialties: c.specialties }));
  return (
    <AuthShell brand={t.brand} lang={t.common.language} panel={false}>
      <Wizard
        t={t.onboarding}
        consents={consents}
        locale={locale}
        common={t.common}
        fl={freelanceDict[locale].onboarding}
        specialties={specialties}
        mode={sp.as === "doctor" ? "solo" : undefined}
        defaultName={sp.as === "doctor" ? s.user.name : ""}
        next={hasClinic ? "/doctor" : "/dashboard"}
      />
    </AuthShell>
  );
}
