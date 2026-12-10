import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { PortalForm } from "@/components/care/portal-form";
import { PublicShell } from "@/components/public-shell";
import { careDictionaries } from "@/lib/dict-care";
import { getI18n } from "@/lib/i18n";
import { submitIntake } from "@/server/actions/portal-care";
import { portalContext } from "@/server/portal-page";

export const metadata = { title: "Pre-visit form", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export const dynamic = "force-dynamic";

export default async function IntakePage({ params }: { params: Promise<{ token: string }> }) {
  const [{ token }, { t, f, locale }] = await Promise.all([params, getI18n()]);
  const ctx = await portalContext(token);
  const d = careDictionaries[locale];
  const field = "block space-y-1 text-sm";
  const female = ctx.p.gender !== "male";
  return (
    <PublicShell clinic={ctx.clinic} langLabel={t.common.language} footer={f.booking.poweredBy}>
      <section className="card space-y-2 p-5">
        <h1 className="flex items-center gap-2 text-xl font-bold"><ClipboardList className="size-5 text-sky-600" />{d.intake.portalTitle}</h1>
        <p className="text-sm text-muted">{d.intake.portalIntro}</p>
      </section>
      <PortalForm action={submitIntake} submitLabel={d.intake.submit} errors={d.errors} className="card space-y-4 p-5">
        <input type="hidden" name="token" value={token} />
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        <label className={field}><span className="font-medium">{d.intake.complaint}</span><textarea name="complaint" rows={2} maxLength={500} className="input" /></label>
        <label className={field}><span className="font-medium">{d.intake.allergies}</span><input name="allergies" maxLength={600} className="input" /><span className="text-xs text-muted">{d.intake.listHint}</span></label>
        <label className={field}><span className="font-medium">{d.intake.conditions}</span><input name="conditions" maxLength={600} className="input" /></label>
        <label className={field}><span className="font-medium">{d.intake.medications}</span><input name="medications" maxLength={600} className="input" /></label>
        <div className="flex flex-wrap gap-4 text-sm">
          {female && <label className="flex items-center gap-2"><input type="checkbox" name="pregnant" className="size-4" />{d.intake.pregnant}</label>}
          <label className="flex items-center gap-2"><input type="checkbox" name="smoker" className="size-4" />{d.intake.smoker}</label>
        </div>
        <label className={field}><span className="font-medium">{d.intake.notes}</span><textarea name="notes" rows={3} maxLength={1500} className="input" /></label>
      </PortalForm>
      <Link href={`/p/${token}`} className="block text-center text-sm text-muted hover:text-brand-700">{d.back}</Link>
    </PublicShell>
  );
}
