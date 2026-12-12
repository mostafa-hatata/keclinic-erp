import { intlTag } from "@/lib/locale";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Info, MessageCircle, Phone, Stethoscope, Wallet } from "lucide-react";
import { PageHeader, Section } from "@/components/ui/page-header";
import { integrationsDict } from "@/lib/dict-integrations";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { checkKeChat, disconnectIntegration, openKeChatSetup, saveKeChatSettings, testKeChat } from "@/server/actions/integrations";
import { kechat } from "@/server/integrations/config";
import { connectionsFor, DEFAULT_MESSAGES, type KeChatSettings } from "@/server/integrations/connections";
import { eventStats } from "@/server/integrations/stats";
import { lookupProviders } from "@/server/lookups";
import { requireClinic } from "@/server/tenant";
import { Flash } from "../flash";
import { DeliveryLog } from "@/components/integrations/delivery-log";

export const metadata = { title: "WhatsApp with KeChat" };

const tone = { active: "bg-emerald-50 text-emerald-700 ring-emerald-200", pending: "bg-brand-50 text-brand-700 ring-brand-200", error: "bg-red-50 text-red-700 ring-red-200" } as Record<string, string>;

export default async function KeChatPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const [ctx, { locale }, sp] = await Promise.all([requireClinic(), getI18n(), searchParams]);
  const all = integrationsDict[locale];
  const d = all.kechat;
  const L = all.live;
  const Back = locale === "ar" ? ArrowRight : ArrowLeft;
  const manage = can(ctx.role, "settings", "update");
  const conns = kechat.live ? await connectionsFor(ctx.orgId, "kechat") : [];
  const [doctors, stats] = await Promise.all([conns.length ? lookupProviders(ctx.orgId) : Promise.resolve([]), Promise.all(conns.map((c) => eventStats(c.id)))]);

  return (
    <div className="space-y-6">
      <Link href="/integrations" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><Back className="size-4" />{d.back}</Link>
      <PageHeader title={d.title} subtitle={d.subtitle} icon={MessageCircle}>
        {!kechat.live ? (
          <button disabled className="btn-primary cursor-not-allowed px-4 py-2 opacity-60">{d.connect} · {d.soonBtn}</button>
        ) : manage ? (
          <a href="/integrations/kechat/connect" className="btn-primary px-4 py-2">{conns.length ? L.connectAnother : L.connect}</a>
        ) : null}
      </PageHeader>

      <Flash sp={sp} flash={L.flash} errors={L.errors} />
      {!kechat.live && <p className="flex items-start gap-2 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-800 ring-1 ring-brand-200"><Info className="mt-0.5 size-4 shrink-0" />{d.honest}</p>}

      {conns.map((c, i) => {
        const s = c.settings as KeChatSettings;
        const msgs = { ...DEFAULT_MESSAGES, ...s.messages };
        return (
          <Section
            key={c.id}
            title={<span className="flex items-center gap-2">{c.accountName ?? s.domain ?? "KeChat"}<span className={cn("badge ring-1", tone[c.status] ?? tone.error)}>{L[c.status as "active" | "pending" | "error"] ?? L.error}</span></span>}
            action={manage && (
              <form action={disconnectIntegration}>
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="provider" value="kechat" />
                <button className="btn-ghost px-3 py-1.5 text-xs text-red-700">{L.disconnect}</button>
              </form>
            )}
          >
            <div className="grid gap-6 p-5 lg:grid-cols-[1fr_1fr]">
              <div className="space-y-4">
                <div>
                  <p className="mb-1 text-xs font-medium text-muted">{L.numbers}</p>
                  {s.phoneNumbers?.length ? (
                    <ul className="space-y-1 text-sm">{s.phoneNumbers.map((n) => <li key={n.id} className="flex items-center gap-2" dir="ltr"><Phone className="size-3.5 text-emerald-600" />{n.phone} <span className="text-xs text-muted">({n.kind === "meta" ? "Meta" : "QR"} · {n.status})</span></li>)}</ul>
                  ) : <p className="text-sm text-muted">{L.noNumber}</p>}
                </div>
                {c.status === "pending" && manage && (
                  <div className="rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-200">
                    <p className="font-semibold">{L.numberTitle}</p>
                    <p className="mt-1 text-sm text-brand-900/80">{L.numberHint}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <form action={openKeChatSetup}><input type="hidden" name="id" value={c.id} /><button className="btn-primary px-3 py-1.5 text-sm">{L.openSetup}</button></form>
                      <form action={checkKeChat}><input type="hidden" name="id" value={c.id} /><button className="btn-outline px-3 py-1.5 text-sm">{L.checkAgain}</button></form>
                    </div>
                  </div>
                )}
                {s.keyDelivered === false && <p className="text-xs text-muted">{L.keyPending}</p>}
                <p className="text-sm text-muted">{L.activity}: <b className="text-ink tabular-nums">{stats[i]!.sent}</b> {L.sent} · <b className={cn("tabular-nums", stats[i]!.failed ? "text-red-700" : "text-ink")}>{stats[i]!.failed}</b> {L.failedN}</p>
                {c.status === "active" && manage && (
                  <form action={testKeChat} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="id" value={c.id} />
                    <input name="phone" className="input max-w-52" placeholder={L.testPhone} dir="ltr" required />
                    <button className="btn-outline px-3 py-2 text-sm">{L.test}</button>
                  </form>
                )}
              </div>
              {manage && (
                <form action={saveKeChatSettings} className="space-y-4">
                  <input type="hidden" name="id" value={c.id} />
                  <fieldset>
                    <legend className="mb-1 text-xs font-medium text-muted">{L.doctors}</legend>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {doctors.map((doc) => (
                        <label key={doc.id} className="flex items-center gap-2 text-sm"><input type="checkbox" name="doctorIds" value={doc.id} defaultChecked={s.doctorIds?.includes(doc.id)} className="size-4 accent-brand-500" />{doc.name}</label>
                      ))}
                    </div>
                    <p className="mt-1 text-xs text-muted">{L.allDoctors}</p>
                  </fieldset>
                  <fieldset>
                    <legend className="mb-1 text-xs font-medium text-muted">{L.messages}</legend>
                    <div className="grid gap-1.5">
                      {(Object.keys(L.msg) as (keyof typeof L.msg)[]).map((k) => (
                        <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" name={k} defaultChecked={msgs[k]} className="size-4 accent-brand-500" />{L.msg[k]}</label>
                      ))}
                    </div>
                  </fieldset>
                  <button className="btn-dark px-4 py-2 text-sm">{L.save}</button>
                </form>
              )}
            </div>
            <div className="px-5 pb-5"><DeliveryLog connectionId={c.id} locale={locale} timezone={ctx.settings.timezone} manage={manage} /></div>
          </Section>
        );
      })}

      {conns.length === 0 && (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <Section title={d.stepsTitle}>
              <ol className="space-y-4 p-5">
                {d.steps.map((s, n) => (
                  <li key={n} className="flex gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-emerald-500 text-sm font-bold text-white">{(n + 1).toLocaleString(intlTag(locale))}</span>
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
        </>
      )}
    </div>
  );
}
