import { Logo } from "@/components/logo";
import { LangToggle } from "@/components/lang-toggle";
import { SidebarNav } from "@/components/sidebar-nav";
import { SignOutButton } from "@/components/sign-out-button";
import { getI18n } from "@/lib/i18n";
import { requireClinic } from "@/server/tenant";

export default async function ClinicLayout({ children }: { children: React.ReactNode }) {
  const [ctx, { t }] = await Promise.all([requireClinic(), getI18n()]);
  const daysLeft =
    ctx.plan === "trial" && ctx.settings.trialEndsAt
      ? Math.max(0, Math.ceil((ctx.settings.trialEndsAt.getTime() - Date.now()) / 86_400_000))
      : null;
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[250px_1fr]">
      <aside className="border-line bg-white p-4 md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:border-e">
        <div className="mb-6 flex items-center justify-between md:block">
          <Logo name={t.brand} />
          <p className="mt-3 hidden truncate rounded-xl bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-900 md:block">{ctx.clinicName}</p>
        </div>
        <SidebarNav labels={t.nav} />
        <div className="mt-auto hidden space-y-1 border-t border-line pt-4 md:block">
          <p className="truncate px-3 text-xs text-muted">{ctx.user.email}</p>
          <LangToggle label={t.common.language} />
          <SignOutButton label={t.common.signOut} />
        </div>
      </aside>
      <div className="min-w-0">
        {daysLeft !== null && (
          <div className="bg-amber-50 px-6 py-2 text-center text-xs font-medium text-amber-800">{t.dashboard.trialLeft(daysLeft)}</div>
        )}
        <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
