import { Logo } from "@/components/logo";
import { SignOutButton } from "@/components/sign-out-button";
import { getI18n } from "@/lib/i18n";
import { requireSuperAdmin } from "@/server/tenant";

export const metadata = { title: "Admin" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [s, { t }] = await Promise.all([requireSuperAdmin(), getI18n()]);
  return (
    <div className="min-h-dvh">
      <header className="flex items-center justify-between border-b border-line bg-white px-6 py-3">
        <div className="flex items-center gap-3">
          <Logo name={t.brand} />
          <span className="badge bg-ink text-white">{t.admin.title}</span>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted">
          {s.user.email}
          <div className="w-32"><SignOutButton label={t.common.signOut} /></div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl p-6">{children}</main>
    </div>
  );
}
