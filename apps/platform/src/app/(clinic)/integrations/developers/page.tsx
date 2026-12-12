import { intlTag } from "@/lib/locale";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Code2, Info, KeyRound, Send, Trash2, Webhook } from "lucide-react";
import { DeliveryLog } from "@/components/integrations/delivery-log";
import { PageHeader, Section } from "@/components/ui/page-header";
import { integrationsDict } from "@/lib/dict-integrations";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { WEBHOOK_EVENTS } from "@/lib/webhook-url";
import { addApiKey, addWebhook, removeWebhook, revokeKey, testWebhook } from "@/server/actions/webhooks";
import { apiBase as publicApiBase } from "@/server/integrations/config";
import { clinicApiKeys, webhookEndpoints, type WebhookSettings } from "@/server/integrations/webhooks";
import { requireClinic } from "@/server/tenant";
import { Flash } from "../flash";
import { ApiKeyForm, EndpointForm } from "./once-forms";

export const metadata = { title: "Webhooks & API" };

const VERIFY = `// Node.js
const sig = req.headers["x-keclinic-signature"];        // sha256=<hex>
const ts  = req.headers["x-keclinic-timestamp"];        // unix seconds
const want = "sha256=" + crypto.createHmac("sha256", SECRET)
  .update(ts + "." + rawBody).digest("hex");
const ok = crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))
  && Math.abs(Date.now() / 1000 - Number(ts)) < 300;`;

export default async function DevelopersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const [ctx, { locale }, sp] = await Promise.all([requireClinic(), getI18n(), searchParams]);
  const all = integrationsDict[locale];
  const d = all.dev;
  const Back = locale === "ar" ? ArrowRight : ArrowLeft;
  const manage = can(ctx.role, "settings", "update");
  const [endpoints, keys] = await Promise.all([webhookEndpoints(ctx.orgId), manage ? clinicApiKeys(ctx.orgId) : Promise.resolve([])]);
  const events = WEBHOOK_EVENTS.map((e) => ({ value: e, label: all.log.events[e] ?? e }));
  const fmt = new Intl.DateTimeFormat(intlTag(locale), { timeZone: ctx.settings.timezone, day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const t = { ...d, errors: d.errors };
  const apiBase = publicApiBase();

  return (
    <div className="space-y-6">
      <Link href="/integrations" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><Back className="size-4" />{d.back}</Link>
      <PageHeader title={d.title} subtitle={d.subtitle} icon={Code2} />
      <Flash sp={sp} flash={d.flash} errors={d.errors} />
      {!manage && <p className="flex items-start gap-2 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-800 ring-1 ring-brand-200"><Info className="mt-0.5 size-4 shrink-0" />{d.manageOnly}</p>}

      <Section title={<span className="flex items-center gap-2"><Webhook className="size-4 text-brand-600" />{d.endpoints}</span>}>
        <div className="space-y-5 p-5">
          <p className="text-sm text-muted">{d.endpointsHint}</p>
          {endpoints.length === 0 && <p className="text-sm text-muted">{d.noEndpoints}</p>}
          {endpoints.map((c) => {
            const s = c.settings as WebhookSettings;
            return (
              <div key={c.id} className="space-y-3 rounded-2xl p-4 ring-1 ring-line">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-mono text-sm" dir="ltr">{c.outboundUrl}</p>
                    <p className="text-xs text-muted">{s.description ? `${s.description} · ` : ""}{s.events?.length ? s.events.map((e) => all.log.events[e] ?? e).join(locale === "ar" ? "، " : ", ") : d.allEventsShort}</p>
                    {c.lastError && <p className="mt-1 text-xs text-red-700">{d.lastError}: <span dir="ltr">{d.errors[c.lastError] ?? c.lastError}</span></p>}
                  </div>
                  {manage && (
                    <div className="flex gap-2">
                      <form action={testWebhook}><input type="hidden" name="id" value={c.id} /><button className="btn-outline px-3 py-1.5 text-xs"><Send className="size-3.5" />{d.ping}</button></form>
                      <form action={removeWebhook}><input type="hidden" name="id" value={c.id} /><button className="btn-ghost px-3 py-1.5 text-xs text-red-700"><Trash2 className="size-3.5" />{d.remove}</button></form>
                    </div>
                  )}
                </div>
                <DeliveryLog connectionId={c.id} locale={locale} timezone={ctx.settings.timezone} manage={manage} />
              </div>
            );
          })}
          {manage && <div className="border-t border-line pt-5"><EndpointForm action={addWebhook} t={t} events={events} /></div>}
        </div>
      </Section>

      {manage && (
        <Section title={<span className="flex items-center gap-2"><KeyRound className="size-4 text-brand-600" />{d.keys}</span>}>
          <div className="space-y-4 p-5">
            <p className="text-sm text-muted">{d.keysHint}</p>
            {keys.length === 0 ? <p className="text-sm text-muted">{d.noKeys}</p> : (
              <ul className="divide-y divide-line rounded-2xl ring-1 ring-line">
                {keys.map((k) => (
                  <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-sm">
                    <div><p className="font-medium">{k.name}</p><p className="text-xs text-muted"><span dir="ltr" className="font-mono">{k.prefix}…</span> · {d.lastUsed}: {k.lastUsedAt ? fmt.format(k.lastUsedAt) : d.never}</p></div>
                    <form action={revokeKey}><input type="hidden" name="id" value={k.id} /><button className="btn-ghost px-3 py-1.5 text-xs text-red-700">{d.revoke}</button></form>
                  </li>
                ))}
              </ul>
            )}
            <ApiKeyForm action={addApiKey} t={t} />
          </div>
        </Section>
      )}

      <Section title={<span className="flex items-center gap-2"><Code2 className="size-4 text-brand-600" />{d.docs}</span>}>
        <div className="grid gap-5 p-5 lg:grid-cols-2">
          <div className="space-y-3 text-sm">
            <p className="text-muted">{d.docsHint}</p>
            <ul className="space-y-1 font-mono text-xs" dir="ltr">
              {["X-KeClinic-Event", "X-KeClinic-Event-Id", "X-KeClinic-Timestamp", "X-KeClinic-Signature"].map((h) => <li key={h} className="rounded-lg bg-black/[0.03] px-2.5 py-1.5">{h}</li>)}
            </ul>
            <p className="text-muted">{d.apiBase}: <code dir="ltr" className="font-mono text-xs text-ink">{apiBase}</code></p>
            <ul className="space-y-1 font-mono text-xs text-muted" dir="ltr">
              {["GET /clinic", "GET /doctors", "GET /availability?service_id=&date=&doctor_id=", "POST /appointments", "POST /appointments/{id}/cancel", "POST /leads"].map((x) => <li key={x}>{x}</li>)}
            </ul>
          </div>
          <pre dir="ltr" className={cn("overflow-x-auto rounded-2xl bg-zinc-950 p-4 text-xs leading-relaxed text-zinc-100")}>{VERIFY}</pre>
        </div>
      </Section>
    </div>
  );
}
