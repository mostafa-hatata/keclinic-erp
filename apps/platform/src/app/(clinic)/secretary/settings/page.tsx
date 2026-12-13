import { redirect } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { Section } from "@/components/ui/page-header";
import { secretaryDict } from "@/lib/dict-secretary";
import { getI18n } from "@/lib/i18n";
import { intlTag } from "@/lib/locale";
import { can } from "@/lib/permissions";
import { secretaryBill, SECRETARY_PRICES } from "@/lib/pricing-secretary";
import { formatDateTime } from "@/lib/utils";
import { resetTest, saveSecretarySettings, setSecretaryAddon, testSecretary } from "@/server/actions/secretary";
import { lookupProviders } from "@/server/lookups";
import { monthKey, secretarySettings, usage } from "@/server/secretary/usage";
import { requireClinic } from "@/server/tenant";
import { money, SecretaryHeader } from "../_bits";
import { Bubble } from "../_chat";

export const metadata = { title: "AI secretary settings" };

export default async function SecretarySettingsPage() {
  const [ctx, { locale }] = await Promise.all([requireClinic(), getI18n()]);
  if (!ctx.features.has("ai_secretary")) redirect("/secretary");
  if (!can(ctx.role, "settings", "update")) redirect("/secretary");
  const d = secretaryDict[locale];
  const s = d.settings;
  const country = ctx.settings.country;
  const tz = ctx.settings.timezone;
  const [settings, u, people, conv] = await Promise.all([
    secretarySettings(ctx.orgId),
    usage(ctx.orgId, monthKey(tz)),
    lookupProviders(ctx.orgId),
    db
      .select()
      .from(schema.waConversation)
      .where(and(eq(schema.waConversation.organizationId, ctx.orgId), eq(schema.waConversation.phone, `test:${ctx.user.id}`)))
      .limit(1)
      .then((r) => r[0] ?? null),
  ]);
  const msgs = conv ? await db.select().from(schema.waMessage).where(eq(schema.waMessage.conversationId, conv.id)).orderBy(asc(schema.waMessage.createdAt)).limit(100) : [];
  const bill = secretaryBill(country, u.conversations);
  const num = (n: number) => n.toLocaleString(intlTag(locale));

  return (
    <div className="space-y-6">
      <SecretaryHeader ctx={ctx} locale={locale} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={d.test.title}>
          <div className="space-y-3 p-5">
            <p className="text-sm text-muted">{d.test.hint}</p>
            <div className="max-h-[28rem] space-y-2 overflow-y-auto rounded-xl bg-[#efeae2] p-3 dark:bg-white/5">
              {msgs.map((m) => (
                <Bubble key={m.id} out={m.direction === "in"} who={m.direction === "in" ? d.chat.who.patient : d.chat.who[m.author as keyof typeof d.chat.who] ?? m.author} body={m.body} at={formatDateTime(m.createdAt, tz, locale)} failed={null} author={m.direction === "in" ? "staff" : m.author} />
              ))}
              {conv?.mode === "human" && <p className="text-center text-xs text-amber-800">↪ {d.chat.handoff}{conv.handoffReason ? `: ${conv.handoffReason}` : ""}</p>}
            </div>
            <ActionForm action={testSecretary} submitLabel={d.test.send} pendingLabel={d.test.thinking} errors={d.errors} className="grid gap-2">
              <input name="text" className="input" placeholder={d.test.placeholder} required maxLength={1000} dir="auto" autoComplete="off" />
            </ActionForm>
            {conv && (
              <form action={resetTest}>
                <button className="text-xs text-muted hover:text-ink hover:underline">{d.test.reset}</button>
              </form>
            )}
          </div>
        </Section>

        <div className="space-y-6">
          <Section title={s.usage}>
            <div className="space-y-1 p-5 text-sm">
              <p className="font-semibold">{s.conversations(num(u.conversations), num(SECRETARY_PRICES[country].included))}</p>
              <p className="text-muted">{s.bill(money(bill.total, country, locale))}</p>
              <p className="text-xs text-muted">{d.offer.price(money(bill.base, country, locale), num(bill.included), money(SECRETARY_PRICES[country].extra, country, locale))}</p>
            </div>
          </Section>
          <Section
            title={s.title}
            action={
              <form action={setSecretaryAddon}>
                <input type="hidden" name="on" value="false" />
                <button className="btn-ghost px-3 py-1.5 text-xs text-red-700">{d.offer.stop}</button>
              </form>
            }
          >
            <ActionForm action={saveSecretarySettings} submitLabel={s.save} pendingLabel="…" errors={d.errors} success={s.saved} className="grid gap-4 p-5">
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="replies" defaultChecked={settings.replies} className="size-4 accent-brand-500" />{s.replies}</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="followUps" defaultChecked={settings.followUps} className="size-4 accent-brand-500" />{s.followUps}</label>
              <label className="text-sm">
                <span className="font-medium">{s.notes}</span>
                <textarea name="notes" rows={6} defaultValue={settings.notes ?? ""} className="input mt-1" dir="auto" maxLength={3000} />
                <span className="mt-1 block text-xs text-muted">{s.notesHint}</span>
              </label>
              <label className="text-sm">
                <span className="font-medium">{s.cap}</span>
                <input name="monthlyCap" type="number" min={10} max={100000} defaultValue={settings.monthlyCap} className="input mt-1 max-w-40" />
                <span className="mt-1 block text-xs text-muted">{s.capHint}</span>
              </label>
              <label className="text-sm">
                <span className="font-medium">{s.handoffTo}</span>
                <select name="handoffUserId" defaultValue={settings.handoffUserId ?? ""} className="input mt-1 max-w-72">
                  <option value="">{s.anyone}</option>
                  {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
            </ActionForm>
          </Section>
        </div>
      </div>
    </div>
  );
}
