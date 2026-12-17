import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { getI18n } from "@/lib/i18n";
import { env, googleEnabled } from "@/lib/env";
import { getSession } from "@/server/tenant";
import { workflowDict } from "@/lib/dict-workflow";

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; locked?: string }> }) {
  const [{ t, locale }, session, { next, locked }] = await Promise.all([getI18n(), getSession(), searchParams]);
  const host = ((await headers()).get("host") ?? "").split(":")[0];
  const home = host === env.adminHost ? "/" : "/dashboard";
  if (session) redirect(home);
  return (
    <AuthShell brand={t.brand} lang={t.common.language}>
      <AuthForm notice={locked ? workflowDict[locale].security.timeout : undefined} locale={locale} mode="sign-in" t={{ auth: t.auth, common: t.common }} googleEnabled={googleEnabled} next={next ?? home} />
    </AuthShell>
  );
}
