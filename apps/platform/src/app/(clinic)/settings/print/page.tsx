import Link from "next/link";
import { Printer } from "lucide-react";
import { ActionForm } from "@/components/action-form";
import { PageHeader, Section } from "@/components/ui/page-header";
import { workflowDict } from "@/lib/dict-workflow";
import { getI18n } from "@/lib/i18n";
import { savePrintLayout } from "@/server/actions/workflow";
import { requirePermission } from "@/server/tenant";
import { printLayoutFor } from "@/server/workflow";

export const metadata = { title: "Print layout" };

export default async function PrintLayoutPage() {
  const [ctx, { locale }] = await Promise.all([requirePermission("settings", "update"), getI18n()]);
  const w = workflowDict[locale];
  const p = w.print;
  const s = await printLayoutFor(ctx.orgId);
  const box = (name: string, label: string, on: boolean) => (
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" name={name} value="1" defaultChecked={on} />{label}</label>
  );
  const w2 = s.paper === "A5" ? 148 : s.paper === "thermal80" ? 80 : 210;
  return (
    <div className="space-y-6">
      <PageHeader title={p.title} subtitle={p.subtitle} icon={Printer} />
      <p className="text-sm"><Link href="/settings" className="text-brand-700 hover:underline">← {w.nav.print}</Link></p>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Section title={p.title}>
          <ActionForm action={savePrintLayout} submitLabel={w.save} pendingLabel={w.saving} success={w.saved} errors={w.errors} className="grid gap-4 p-5 sm:grid-cols-2">
            <label className="block space-y-1 text-sm sm:col-span-2">
              <span className="font-medium">{p.paper}</span>
              <select name="paper" defaultValue={s.paper} className="input">
                {(["A4", "A5", "thermal80"] as const).map((k) => <option key={k} value={k}>{p.papers[k]}</option>)}
              </select>
            </label>
            <label className="block space-y-1 text-sm"><span className="font-medium">{p.top}</span><input name="marginTopMm" type="number" min={0} max={80} defaultValue={s.marginTopMm} className="input" /></label>
            <label className="block space-y-1 text-sm"><span className="font-medium">{p.bottom}</span><input name="marginBottomMm" type="number" min={0} max={60} defaultValue={s.marginBottomMm} className="input" /></label>
            <label className="block space-y-1 text-sm"><span className="font-medium">{p.font}</span><input name="fontScale" type="number" min={70} max={150} step={5} defaultValue={s.fontScale} className="input" /></label>
            <div className="space-y-2 sm:col-span-2">
              {box("letterhead", p.letterhead, s.letterhead)}
              {box("showLogo", p.logo, s.showLogo)}
              {box("showDoctorSignature", p.signature, s.showDoctorSignature)}
              {box("showPatientPhone", p.phone, s.showPatientPhone)}
            </div>
            <label className="block space-y-1 text-sm sm:col-span-2"><span className="font-medium">{p.header}</span><input name="headerNote" maxLength={200} defaultValue={s.headerNote ?? ""} className="input" /></label>
            <label className="block space-y-1 text-sm sm:col-span-2"><span className="font-medium">{p.footer}</span><input name="footerNote" maxLength={200} defaultValue={s.footerNote ?? ""} className="input" /></label>
          </ActionForm>
        </Section>
        <Section title={p.preview}>
          <div className="flex justify-center p-5">
            <div className="flex flex-col justify-between rounded border border-line bg-white text-[8px] text-zinc-700 shadow-sm" style={{ width: Math.round(w2 * 1.2), minHeight: s.paper === "thermal80" ? 180 : Math.round(w2 * 1.2 * 1.414), paddingTop: s.marginTopMm, paddingBottom: s.marginBottomMm }}>
              <div className="px-2">
                {!s.letterhead && <p className="text-center font-bold">{s.showLogo ? "◆ " : ""}{ctx.clinicName}</p>}
                {s.headerNote && !s.letterhead && <p className="text-center">{s.headerNote}</p>}
                <div className="mt-2 space-y-1">{Array.from({ length: 6 }, (_, i) => <div key={i} className="h-1 rounded bg-zinc-200" style={{ width: `${90 - i * 9}%` }} />)}</div>
              </div>
              <div className="px-2">
                {s.showDoctorSignature && <p className="mb-1 text-end">____________</p>}
                {s.footerNote && <p className="text-center">{s.footerNote}</p>}
              </div>
            </div>
          </div>
        </Section>
      </div>
    </div>
  );
}
