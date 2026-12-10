import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Info, MessageCircle, Stethoscope, Wallet } from "lucide-react";
import { PageHeader, Section } from "@/components/ui/page-header";
import { integrationsDict } from "@/lib/dict-integrations";
import { getI18n } from "@/lib/i18n";
import { requireClinic } from "@/server/tenant";

export const metadata = { title: "WhatsApp with KeChat" };

export default async function KeChatPage() {
  const [, { locale }] = await Promise.all([requireClinic(), getI18n()]);
  const d = integrationsDict[locale].kechat;
  const Back = locale === "ar" ? ArrowRight : ArrowLeft;

  return (
    <div className="space-y-6">
      <Link href="/integrations" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><Back className="size-4" />{d.back}</Link>
      <PageHeader title={d.title} subtitle={d.subtitle} icon={MessageCircle}>
        <button disabled className="btn-primary cursor-not-allowed px-4 py-2 opacity-60" title={d.soonBtn}>{d.connect} · {d.soonBtn}</button>
      </PageHeader>

      <p className="flex items-start gap-2 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-800 ring-1 ring-brand-200"><Info className="mt-0.5 size-4 shrink-0" />{d.honest}</p>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={d.stepsTitle}>
          <ol className="space-y-4 p-5">
            {d.steps.map((s, n) => (
              <li key={n} className="flex gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-emerald-500 text-sm font-bold text-white">{(n + 1).toLocaleString(locale === "ar" ? "ar-EG" : "en")}</span>
                <div><p className="font-semibold">{s.t}</p><p className="text-sm text-muted">{s.h}</p></div>
              </li>
            ))}
          </ol>
        </Section>
        <Section title={d.flowTitle}>
          <ul className="space-y-3 p-5">
            {d.flow.map((f, n) => (
              <li key={n} className="flex items-start gap-2 text-sm"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />{f}</li>
            ))}
          </ul>
        </Section>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card flex gap-3 p-5"><Stethoscope className="size-5 shrink-0 text-brand-600" /><div><p className="font-semibold">{d.perDoctor.t}</p><p className="text-sm text-muted">{d.perDoctor.h}</p></div></div>
        <div className="card flex gap-3 p-5"><Wallet className="size-5 shrink-0 text-brand-600" /><div><p className="font-semibold">{d.cost.t}</p><p className="text-sm text-muted">{d.cost.h}</p></div></div>
      </div>
    </div>
  );
}
