import { desc, eq, sql } from "drizzle-orm";
import { TicketPercent } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { Pill } from "@/components/extra/pill";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { extraDictionaries } from "@/lib/dict-extra";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { todayIn } from "@/lib/time";
import { formatDate, formatMoney } from "@/lib/utils";
import { addPromo, togglePromo } from "@/server/actions/extra";
import { requireFeature, requirePermission } from "@/server/tenant";

export const metadata = { title: "Promo codes" };

export default async function PromosPage() {
  await requireFeature("billing");
  const [ctx, { locale }] = await Promise.all([requirePermission("billing", "read"), getI18n()]);
  const x = extraDictionaries[locale];
  const p = x.promos;
  const cur = ctx.settings.currency;
  const tz = ctx.settings.timezone;
  const today = todayIn(tz);
  const codes = await db
    .select({ c: schema.promoCode, saved: sql<string>`coalesce((select sum(r.amount) from promo_redemption r where r.promo_id = ${schema.promoCode.id}), 0)` })
    .from(schema.promoCode)
    .where(eq(schema.promoCode.organizationId, ctx.orgId))
    .orderBy(desc(schema.promoCode.active), desc(schema.promoCode.createdAt));
  const manage = can(ctx.role, "billing", "manage");

  return (
    <div className="space-y-6">
      <PageHeader title={p.title} subtitle={p.subtitle} icon={TicketPercent} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Section>
          {codes.length === 0 ? (
            <EmptyState icon={TicketPercent} title={p.empty} hint={p.emptyHint} />
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr><th>{p.code}</th><th>{p.value}</th><th>{p.used}</th><th>{p.saved}</th><th>{x.common.status}</th><th /></tr>
                </thead>
                <tbody>
                  {codes.map(({ c, saved }) => {
                    const expired = (c.endsOn && c.endsOn < today) || (c.maxUses != null && c.usedCount >= c.maxUses);
                    return (
                      <tr key={c.id} className={c.active ? "" : "opacity-60"}>
                        <td>
                          <p className="font-mono font-semibold" dir="ltr">{c.code}</p>
                          {c.description && <p className="text-xs text-muted">{c.description}</p>}
                          <p className="text-xs text-muted">
                            {c.startsOn && `${p.startsOn} ${formatDate(c.startsOn, tz, locale)} `}
                            {c.endsOn && `${p.endsOn} ${formatDate(c.endsOn, tz, locale)}`}
                            {c.newPatientsOnly && ` · ${p.newOnly}`}
                          </p>
                        </td>
                        <td className="tabular-nums">
                          {c.kind === "percent" ? `${Number(c.value)}%` : formatMoney(c.value, cur, locale)}
                          {c.maxDiscount && <p className="text-xs text-muted">≤ {formatMoney(c.maxDiscount, cur, locale)}</p>}
                          {Number(c.minSpend) > 0 && <p className="text-xs text-muted">≥ {formatMoney(c.minSpend, cur, locale)}</p>}
                        </td>
                        <td className="tabular-nums">{c.usedCount}{c.maxUses != null ? ` / ${c.maxUses}` : ""}</td>
                        <td className="tabular-nums">{formatMoney(saved, cur, locale)}</td>
                        <td><Pill status={!c.active || expired ? "removed" : "done"} label={!c.active ? x.consents.off : expired ? x.waitlist.statuses.removed : x.consents.active} /></td>
                        <td>
                          {manage && (
                            <form action={togglePromo}>
                              <input type="hidden" name="id" value={c.id} />
                              <input type="hidden" name="active" value={String(!c.active)} />
                              <button className="btn-ghost px-2 py-1 text-xs">{c.active ? x.consents.off : x.consents.active}</button>
                            </form>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Section>
        {manage && (
          <section className="card h-fit p-5">
            <h2 className="mb-4 font-semibold">{p.add}</h2>
            <ActionForm action={addPromo} submitLabel={x.common.save} pendingLabel="…" errors={x.errors} className="grid gap-3">
              <div>
                <label className="label" htmlFor="code">{p.code}</label>
                <input id="code" name="code" className="input font-mono uppercase" required minLength={3} maxLength={30} pattern="[A-Za-z0-9_\- ]+" dir="ltr" placeholder="EID20" />
              </div>
              <input name="description" className="input" placeholder={p.description} maxLength={200} />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="label" htmlFor="kind">{p.kind}</label>
                  <select id="kind" name="kind" className="input" defaultValue="percent">
                    {Object.entries(p.kinds).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="value">{p.value}</label>
                  <input id="value" name="value" type="number" min={0.01} step="0.01" className="input" required />
                </div>
                <div>
                  <label className="label" htmlFor="minSpend">{p.minSpend}</label>
                  <input id="minSpend" name="minSpend" type="number" min={0} step="0.01" defaultValue={0} className="input" />
                </div>
                <div>
                  <label className="label" htmlFor="maxDiscount">{p.maxDiscount}</label>
                  <input id="maxDiscount" name="maxDiscount" type="number" min={0} step="0.01" className="input" />
                </div>
                <div>
                  <label className="label" htmlFor="startsOn">{p.startsOn}</label>
                  <input id="startsOn" name="startsOn" type="date" className="input" />
                </div>
                <div>
                  <label className="label" htmlFor="endsOn">{p.endsOn}</label>
                  <input id="endsOn" name="endsOn" type="date" className="input" />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="maxUses">{p.maxUses} <span className="text-muted">({x.common.optional})</span></label>
                <input id="maxUses" name="maxUses" type="number" min={1} className="input" />
              </div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="oncePerPatient" defaultChecked />{p.oncePerPatient}</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="newPatientsOnly" />{p.newOnly}</label>
            </ActionForm>
          </section>
        )}
      </div>
    </div>
  );
}
