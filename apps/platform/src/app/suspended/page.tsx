import { AuthShell } from "@/components/auth-shell";
import { getI18n } from "@/lib/i18n";

export default async function Suspended() {
  const { t } = await getI18n();
  return (
    <AuthShell brand={t.brand} lang={t.common.language} panel={false}>
      <div className="card max-w-md p-8 text-center">
        <h1 className="text-xl font-bold">{t.suspended.title}</h1>
        <p className="mt-2 text-sm text-muted">{t.suspended.body}</p>
      </div>
    </AuthShell>
  );
}
