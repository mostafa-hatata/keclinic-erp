import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { UserCheck } from "lucide-react";
import { SPECIALTIES, schema, db, doctorWorkspaces, ownPractice, recallTemplatesFor } from "@keclinic/db";
import { CONSENT_PRESETS } from "@/lib/consent-templates";
import { freelanceDict } from "@/lib/dict-freelance";
import { AuthShell } from "@/components/auth-shell";
import { SignOutThen } from "@/components/sign-out-button";
import { authDictionaries } from "@/lib/dict-auth";
import { getI18n } from "@/lib/i18n";
import { requireUser, userHasClinic } from "@/server/tenant";
import { Wizard } from "./wizard";

export const metadata = { title: "Onboarding" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ as?: string; from?: string }> }) {
  const [s, sp] = await Promise.all([requireUser(), searchParams]);
  const hasClinic = await userHasClinic(s.user.id);
  // someone already on KeClinic can come back here only to open their own freelance practice
  if (hasClinic && sp.as !== "doctor") {
    if (sp.from !== "signup") redirect("/dashboard");
    // came from sign-up with an account that already has a clinic (e.g. Google): tell them
    const { t, locale } = await getI18n();
    const x = authDictionaries[locale].existing;
    const [org] = await db
      .select({ name: schema.organization.name })
      .from(schema.member)
      .innerJoin(schema.organization, eq(schema.organization.id, schema.member.organizationId))
      .where(eq(schema.member.userId, s.user.id))
      .limit(1);
    return (
      <AuthShell brand={t.brand} lang={t.common.language} panel={false}>
        <div className="card w-full max-w-md p-8 text-center">
          <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-brand-100 text-brand-700"><UserCheck className="size-7" /></div>
          <h1 className="text-2xl font-bold">{x.title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">{x.body(s.user.email, org?.name ?? "KeClinic")}</p>
          <div className="mt-6 grid gap-2">
            <a href="/dashboard" className="btn-primary py-3">{x.open}</a>
            <SignOutThen label={x.other} to="/sign-up" className="btn-ghost py-2.5" />
          </div>
        </div>
      </AuthShell>
    );
  }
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
