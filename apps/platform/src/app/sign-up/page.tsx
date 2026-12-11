import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { getI18n } from "@/lib/i18n";
import { env, googleEnabled } from "@/lib/env";
import { getSession } from "@/server/tenant";

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; as?: string }> }) {
  const [{ t, locale }, session, { next, as }] = await Promise.all([getI18n(), getSession(), searchParams]);
  const host = ((await headers()).get("host") ?? "").split(":")[0];
  const home = host === env.adminHost ? "/" : "/dashboard";
  // already signed in: say so instead of silently opening the dashboard
  if (session) redirect(host === env.adminHost ? home : "/onboarding?from=signup");
  return (
    <AuthShell brand={t.brand} lang={t.common.language}>
      <AuthForm locale={locale} mode="sign-up" t={{ auth: t.auth, common: t.common }} googleEnabled={googleEnabled} next={next ?? home} onboarding={as === "doctor" ? "/onboarding?as=doctor" : "/onboarding"} />
    </AuthShell>
  );
}
