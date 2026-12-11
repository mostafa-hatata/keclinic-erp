import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { Gift, UserPlus } from "lucide-react";
import { db, loyaltySettings, pointsFor, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { Pill } from "@/components/extra/pill";
import { PageHeader, Section } from "@/components/ui/page-header";
import { extraDictionaries } from "@/lib/dict-extra";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { formatDate, formatMoney } from "@/lib/utils";
import { saveLoyalty } from "@/server/actions/extra";
import { requireFeature, requirePermission } from "@/server/tenant";

export const metadata = { title: "Points & referrals" };

export default async function LoyaltyPage() {
  await requireFeature("billing");
  const [ctx, { locale }] = await Promise.all([requirePermission("billing", "read"), getI18n()]);
  const x = extraDictionaries[locale];
  const l = x.loyalty;
  const cur = ctx.settings.currency;
  const tz = ctx.settings.timezone;
  const [prog, top, refs] = await Promise.all([
    loyaltySettings(db, ctx.orgId),
    db
      .select({ id: schema.patient.id, name: schema.patient.fullName, points: sql<number>`sum(${schema.loyaltyTxn.points})::int` })
      .from(schema.loyaltyTxn)
      .innerJoin(schema.patient, eq(schema.patient.id, schema.loyaltyTxn.patientId))
      .where(eq(schema.loyaltyTxn.organizationId, ctx.orgId))
      .groupBy(schema.patient.id, schema.patient.fullName)
      .orderBy(desc(sql`sum(${schema.loyaltyTxn.points})`))
      .limit(15),
    db
      .select({
        r: schema.patientReferral,
        referrer: sql<string>`(select full_name from patient where id = ${schema.patientReferral.referrerPatientId})`,
        referred: sql<string>`(select full_name from patient where id = ${schema.patientReferral.referredPatientId})`,
      })
      .from(schema.patientReferral)
      .where(eq(schema.patientReferral.organizationId, ctx.orgId))
      .orderBy(desc(schema.patientReferral.createdAt))
      .limit(30),
  ]);
  const s = prog ?? { enabled: false, pointsPer100: 5, pointValue: "1", minRedeem: 50, referralBonus: 50, referredBonus: 25 };
  const examplePts = pointsFor(100_000, s.pointsPer100);
  const manage = can(ctx.role, "billing", "manage");

  return (
    <div className="space-y-6">
      <PageHeader title={l.title} subtitle={l.subtitle} icon={Gift}>
        <Pill status={s.enabled ? "done" : "removed"} label={s.enabled ? l.enabled : l.off} />
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Section title={l.top}>
            {top.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted">{l.empty}</p>
            ) : (
              <ul>
                {top.map((t, i) => (
                  <li key={t.id} className="flex items-center justify-between border-t border-line px-5 py-2.5 first:border-t-0">
                    <Link href={`/patients/${t.id}`} className="hover:text-brand-700"><span className="me-2 text-xs text-muted">{i + 1}.</span>{t.name}</Link>
                    <span className="tabular-nums font-semibold">{t.points} <span className="text-xs font-normal text-muted">≈ {formatMoney(t.points * Number(s.pointValue), cur, locale)}</span></span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
          <Section title={<span className="flex items-center gap-2"><UserPlus className="size-4 text-brand-600" />{l.referrals}</span>}>
            {refs.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted">{x.common.none}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead><tr><th>{l.referrer}</th><th>{l.referred}</th><th>{x.common.date}</th><th>{x.common.status}</th></tr></thead>
                  <tbody>
                    {refs.map(({ r, referrer, referred }) => (
                      <tr key={r.id}>
                        <td><Link href={`/patients/${r.referrerPatientId}`} className="font-medium hover:text-brand-700">{referrer}</Link></td>
                        <td><Link href={`/patients/${r.referredPatientId}`} className="hover:text-brand-700">{referred}</Link></td>
                        <td className="text-muted">{formatDate(r.createdAt, tz, locale)}</td>
                        <td><Pill status={r.rewardedAt ? "done" : "waiting"} label={r.rewardedAt ? l.rewarded : l.waiting} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </div>
        <section className="card h-fit p-5">
          <h2 className="mb-4 font-semibold">{l.settings}</h2>
          {manage ? (
            <ActionForm action={saveLoyalty} submitLabel={x.common.save} pendingLabel="…" errors={x.errors} className="grid gap-3">
              <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="enabled" defaultChecked={s.enabled} />{l.enabled}</label>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="label" htmlFor="pointsPer100">{l.pointsPer100}</label>
                  <input id="pointsPer100" name="pointsPer100" type="number" min={0} className="input" defaultValue={s.pointsPer100} required />
                </div>
                <div>
                  <label className="label" htmlFor="pointValue">{l.pointValue}</label>
                  <input id="pointValue" name="pointValue" type="number" min={0} step="0.01" className="input" defaultValue={Number(s.pointValue)} required />
                </div>
                <div>
                  <label className="label" htmlFor="minRedeem">{l.minRedeem}</label>
                  <input id="minRedeem" name="minRedeem" type="number" min={0} className="input" defaultValue={s.minRedeem} required />
                </div>
                <div>
                  <label className="label" htmlFor="referralBonus">{l.referralBonus}</label>
                  <input id="referralBonus" name="referralBonus" type="number" min={0} className="input" defaultValue={s.referralBonus} required />
                </div>
                <div>
                  <label className="label" htmlFor="referredBonus">{l.referredBonus}</label>
                  <input id="referredBonus" name="referredBonus" type="number" min={0} className="input" defaultValue={s.referredBonus} required />
                </div>
              </div>
              <p className="rounded-lg bg-brand-50 p-2 text-xs text-brand-900">{l.example(examplePts, formatMoney(examplePts * Number(s.pointValue), cur, locale))}</p>
            </ActionForm>
          ) : (
            <p className="text-sm text-muted">{l.example(examplePts, formatMoney(examplePts * Number(s.pointValue), cur, locale))}</p>
          )}
        </section>
      </div>
    </div>
  );
}
