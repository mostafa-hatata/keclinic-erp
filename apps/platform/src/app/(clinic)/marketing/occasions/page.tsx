import { and, asc, eq, sql } from "drizzle-orm";
import { Cake } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { PageHeader, Section } from "@/components/ui/page-header";
import { marketingDict } from "@/lib/dict-marketing";
import { getI18n } from "@/lib/i18n";
import { OCCASIONS } from "@/lib/marketing/social-ideas";
import { can } from "@/lib/permissions";
import { addDays, todayIn } from "@/lib/time";
import { saveMessageTemplate } from "@/server/actions/marketing";
import { connectionsFor } from "@/server/integrations/connections";
import { getMarketingSettings, requireTool } from "@/server/marketing";
import { QueueAll, WaButton } from "../_bits";

export const metadata = { title: "Birthdays & occasions" };

export default async function OccasionsPage({ searchParams }: { searchParams: Promise<{ o?: string; aud?: string; msg?: string }> }) {
  const [ctx, { locale }, sp] = await Promise.all([requireTool("mkt_occasions"), getI18n(), searchParams]);
  const d = marketingDict[locale];
  const o = d.occasions;
  const lang = locale === "ar" ? "ar" : "en";
  const today = todayIn(ctx.settings.timezone);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i).slice(5));
  const [settings, birthdays, kechat] = await Promise.all([
    getMarketingSettings(ctx.orgId),
    db
      .select({
        id: schema.patient.id,
        name: schema.patient.fullName,
        phone: schema.patient.phone,
        birth: schema.patient.birthDate,
        greeted: sql<boolean>`exists (select 1 from mkt_outreach o where o.patient_id = ${schema.patient.id} and o.kind = 'birthday' and o.created_at > now() - interval '300 days')`,
      })
      .from(schema.patient)
      .where(and(eq(schema.patient.organizationId, ctx.orgId), sql`to_char(${schema.patient.birthDate}, 'MM-DD') in (${sql.join(week.map((w) => sql`${w}`), sql`, `)})`))
      .orderBy(sql`to_char(${schema.patient.birthDate}, 'MM-DD')`)
      .limit(100),
    connectionsFor(ctx.orgId, "kechat"),
  ]);
  const manage = can(ctx.role, "crm", "manage");
  const occasions = OCCASIONS.filter((x) => !x.country || x.country === ctx.settings.country);
  const occ = occasions.find((x) => x.key === sp.o);
  const message = (sp.msg ?? occ?.[lang].msg ?? "").slice(0, 600);
  const aud = sp.aud === "all" ? "all" : "active";
  const audience = occ
    ? await db
        .select({ id: schema.patient.id, name: schema.patient.fullName, phone: schema.patient.phone })
        .from(schema.patient)
        .where(
          and(
            eq(schema.patient.organizationId, ctx.orgId),
            aud === "active"
              ? sql`exists (select 1 from appointment a where a.patient_id = ${schema.patient.id} and a.status = 'completed' and a.starts_at > now() - interval '12 months')`
              : undefined,
          ),
        )
        .orderBy(asc(schema.patient.fullName))
        .limit(300)
    : [];
  const age = (b: string | null) => (b ? Number(today.slice(0, 4)) - Number(b.slice(0, 4)) : null);

  return (
    <div className="space-y-6">
      <PageHeader title={o.title} subtitle={o.sub} icon={Cake} />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Section title={`${o.birthdays} · ${o.week}`} action={manage && kechat.length > 0 ? <QueueAll kind="birthday" ids={birthdays.filter((b) => !b.greeted).map((b) => b.id)} d={d} /> : undefined}>
          {birthdays.length === 0 ? (
            <p className="p-5 text-sm text-muted">{o.noBirthdays}</p>
          ) : (
            <table className="data-table">
              <tbody>
                {birthdays.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <p className="font-medium">{b.name} {b.birth?.slice(5) === today.slice(5) && <span className="badge ms-1 bg-pink-50 text-pink-700">🎂 {o.today}</span>}</p>
                      <p className="text-xs text-muted" dir="ltr">{b.phone}</p>
                    </td>
                    <td className="text-sm text-muted" dir="ltr">{b.birth?.slice(5)}</td>
                    <td className="text-sm text-muted">{age(b.birth) != null && `${o.birthYear} ${age(b.birth)}`}</td>
                    <td className="text-end">{manage && <WaButton kind="birthday" patientId={b.id} label={d.common.whatsapp} sent={b.greeted ? `✓ ${o.greeted}` : null} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>
        {manage && (
          <section className="card h-fit p-5">
            <h2 className="mb-4 font-semibold">{o.birthdayMsg}</h2>
            <ActionForm action={saveMessageTemplate} submitLabel={d.common.save} pendingLabel="…" errors={d.errors} success={d.common.saved} className="grid gap-3">
              <input type="hidden" name="which" value="birthdayMessage" />
              <textarea name="message" rows={4} maxLength={600} className="input" defaultValue={settings.birthdayMessage ?? o.defaultBirthday} />
              <p className="text-xs text-muted">{d.common.vars}</p>
            </ActionForm>
          </section>
        )}
      </div>

      <Section title={o.occasion}>
        <form className="grid gap-3 p-5 md:grid-cols-[200px_220px_1fr_auto] md:items-end">
          <div>
            <label className="label" htmlFor="o">{o.occasion}</label>
            <select id="o" name="o" className="input" defaultValue={occ?.key ?? occasions[0]!.key}>
              {occasions.map((x) => <option key={x.key} value={x.key}>{x[lang].name}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="aud">{o.audience}</label>
            <select id="aud" name="aud" className="input" defaultValue={aud}>
              <option value="active">{o.audiences.active}</option>
              <option value="all">{o.audiences.all}</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="msg">{d.common.message}</label>
            <input id="msg" name="msg" className="input" maxLength={600} defaultValue={occ ? message : ""} placeholder={occasions[0]![lang].msg} />
          </div>
          <button className="btn-primary">{o.prepare}</button>
        </form>
        {occ && (
          <div className="border-t border-line">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
              <p className="text-sm text-muted">{o.list(String(audience.length))}</p>
              {manage && kechat.length > 0 && <QueueAll kind="occasion" ids={audience.map((p) => p.id)} d={d} message={message} />}
            </div>
            <table className="data-table">
              <tbody>
                {audience.slice(0, 100).map((p) => (
                  <tr key={p.id}>
                    <td className="font-medium">{p.name}</td>
                    <td className="text-sm text-muted" dir="ltr">{p.phone}</td>
                    <td className="text-end">{manage && <WaButton kind="occasion" patientId={p.id} label={d.common.whatsapp} text={message} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {audience.length > 100 && <p className="px-5 py-3 text-xs text-muted">{o.showing("100")}</p>}
          </div>
        )}
      </Section>
    </div>
  );
}
