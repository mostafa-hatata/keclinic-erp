import Link from "next/link";
import { Bot, Info, MessageCircle } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { TabsNav } from "@/components/ui/tabs-nav";
import { secretaryDict } from "@/lib/dict-secretary";
import { aiConfigured } from "@/lib/env";
import { intlTag, type Locale } from "@/lib/locale";
import { can } from "@/lib/permissions";
import { SECRETARY_PRICES } from "@/lib/pricing-secretary";
import { setSecretaryAddon } from "@/server/actions/secretary";
import type { ClinicContext } from "@/server/tenant";

export function money(n: number, country: "EG" | "SA", locale: Locale) {
  return new Intl.NumberFormat(intlTag(locale), { style: "currency", currency: SECRETARY_PRICES[country].currency, maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(n);
}

export function SecretaryHeader({ ctx, locale }: { ctx: ClinicContext; locale: Locale }) {
  const d = secretaryDict[locale];
  const inbox = can(ctx.role, "appointment", "read_all");
  const tabs = [
    ...(inbox ? [{ href: "/secretary", label: d.tabs.chats, exact: true }] : []),
    { href: "/secretary/followups", label: d.tabs.followups },
    ...(can(ctx.role, "settings", "update") ? [{ href: "/secretary/settings", label: d.tabs.settings }] : []),
  ];
  return (
    <div className="space-y-4">
      <PageHeader title={d.title} subtitle={d.subtitle} icon={Bot} />
      {ctx.features.has("ai_secretary") && <TabsNav tabs={tabs} id="secretary-tabs" />}
    </div>
  );
}

/** Shown while the add-on is off: what it does, the price, and the switch. */
export function SecretaryOffer({ ctx, locale, hasKeChat }: { ctx: ClinicContext; locale: Locale; hasKeChat: boolean }) {
  const d = secretaryDict[locale].offer;
  const country = ctx.settings.country;
  const p = SECRETARY_PRICES[country];
  const manage = can(ctx.role, "settings", "update");
  const num = (n: number) => n.toLocaleString(intlTag(locale));
  return (
    <div className="card overflow-hidden">
      <div className="grid gap-6 p-6 md:grid-cols-[1fr_auto]">
        <div className="space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-bold"><MessageCircle className="size-5 text-emerald-600" />{d.title}</h2>
          <p className="max-w-2xl text-sm text-muted">{d.body}</p>
          <p className="font-semibold">{d.price(money(p.monthly, country, locale), num(p.included), money(p.extra, country, locale))}</p>
          <p className="text-xs text-muted">{d.conversation}</p>
          {!hasKeChat && (
            <p className="flex items-center gap-2 text-sm text-brand-800"><Info className="size-4" />{d.needsKeChat} <Link href="/integrations/kechat" className="underline">{d.connectKeChat}</Link></p>
          )}
          {!aiConfigured && <p className="text-xs text-amber-700">{d.noAi}</p>}
        </div>
        <div className="flex items-start">
          {manage ? (
            <form action={setSecretaryAddon}>
              <input type="hidden" name="on" value="true" />
              <button className="btn-primary px-5 py-2.5">{d.activate}</button>
            </form>
          ) : (
            <p className="max-w-56 text-sm text-muted">{d.askOwner}</p>
          )}
        </div>
      </div>
    </div>
  );
}
