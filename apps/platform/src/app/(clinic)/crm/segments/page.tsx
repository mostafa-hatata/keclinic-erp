import { pick } from "@/lib/locale";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Filter } from "lucide-react";
import { LEAD_SOURCES, db, renderTemplate, schema, segmentPatients, segmentPresetsFor, type SegmentFilters } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { ContactLinks } from "@/components/crm/bits";
import { PageHeader, Section } from "@/components/ui/page-header";
import { cn, formatDate, formatMoney, formatNumber } from "@/lib/utils";
import { filtersFromForm, saveSegmentAction, sendSegmentAction } from "@/server/actions/crm";
import { getCrm, specialtyName } from "@/server/crm";

export const metadata = { title: "Segments" };

const KEYS = ["lastVisitMinDays", "lastVisitMaxDays", "serviceKeyword", "specialty", "source", "gender", "hasUnusedPackage", "noUpcoming", "neverVisited", "minNoShows", "minSpend", "birthdayWithinDays"] as const;

function toQuery(f: SegmentFilters, name?: string) {
  const p = new URLSearchParams({ run: "1" });
  if (name) p.set("name", name);
  for (const [k, v] of Object.entries(f)) if (v !== undefined && v !== false) p.set(k, v === true ? "1" : String(v));
  return `/crm/segments?${p}`;
}

export default async function SegmentsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const [{ ctx, c, t, locale, manage, wa }, sp] = await Promise.all([getCrm(), searchParams]);
  const tz = ctx.settings.timezone;
  const cur = ctx.settings.currency;
  const s = c.segments;
  const raw = Object.fromEntries(KEYS.map((k) => [k, sp[k]]));
  const filters = sp.run ? await filtersFromForm(raw) : null;
  const [saved, people] = await Promise.all([
    db.select().from(schema.crmSegment).where(eq(schema.crmSegment.organizationId, ctx.orgId)).orderBy(desc(schema.crmSegment.createdAt)).limit(50),
    filters ? segmentPatients(db, ctx.orgId, filters, 500) : Promise.resolve(null),
  ]);
  const presets = segmentPresetsFor(ctx.settings.specialties);
  const name = (sp.name ?? "").slice(0, 120);
  const offerMsg = pick(locale, { ar: "أهلاً {name} 🌸 عندنا عرض خاص ليك في {clinic} الشهر ده. تحب نحجزلك؟", en: "Hi {name}, we have a special offer for you at {clinic} this month. Shall we book you in?", ru: "Здравствуйте, {name}! В этом месяце в {clinic} для вас специальное предложение. Записать вас?", de: "Hallo {name}, diesen Monat haben wir in {clinic} ein besonderes Angebot für Sie. Sollen wir Sie eintragen?" });
  const birthdayMsg = pick(locale, { ar: "كل سنة وإنت طيب يا {name} 🎂 هديتك من {clinic}: خصم خاص على زيارتك الجاية الشهر ده. نحجزلك؟", en: "Happy birthday {name}! 🎂 A gift from {clinic}: a special discount on your next visit this month. Shall we book you in?", ru: "С днём рождения, {name}! 🎂 Подарок от {clinic}: скидка на следующий визит в этом месяце. Записать вас?", de: "Alles Gute zum Geburtstag, {name}! 🎂 Ein Geschenk von {clinic}: ein Rabatt auf Ihren nächsten Besuch diesen Monat. Sollen wir Sie eintragen?" });
  const defaultMsg = sp.birthdayWithinDays ? birthdayMsg : offerMsg;
  const f = filters ?? {};

  return (
    <div className="space-y-6">
      <PageHeader title={s.title} subtitle={s.subtitle} icon={Filter} />

      <Section title={s.presets}>
        <div className="flex flex-wrap gap-2 p-5">
          {presets.map((p) => {
            const label = locale === "ar" ? p.nameAr : p.nameEn;
            return <Link key={p.key} href={toQuery(p.filters, label)} className={cn("btn-outline px-3 py-1.5 text-xs", name === label && "border-brand-500 bg-brand-50")}>{label}</Link>;
          })}
          {saved.map((g) => (
            <Link key={g.id} href={toQuery(g.filters as SegmentFilters, g.name)} className={cn("btn-ghost px-3 py-1.5 text-xs ring-1 ring-line", name === g.name && "bg-brand-50")}>★ {g.name}</Link>
          ))}
        </div>
      </Section>

      <Section title={s.builder}>
        <form className="grid gap-3 p-5 sm:grid-cols-3 lg:grid-cols-4">
          <input type="hidden" name="run" value="1" />
          <div><label className="label" htmlFor="lastVisitMinDays">{s.lastVisitMin}</label><input id="lastVisitMinDays" name="lastVisitMinDays" type="number" min={0} className="input" defaultValue={f.lastVisitMinDays ?? ""} /></div>
          <div><label className="label" htmlFor="lastVisitMaxDays">{s.lastVisitMax}</label><input id="lastVisitMaxDays" name="lastVisitMaxDays" type="number" min={0} className="input" defaultValue={f.lastVisitMaxDays ?? ""} /></div>
          <div><label className="label" htmlFor="serviceKeyword">{s.serviceKeyword}</label><input id="serviceKeyword" name="serviceKeyword" className="input" maxLength={60} defaultValue={f.serviceKeyword ?? ""} placeholder="botox, laser…" /></div>
          <div>
            <label className="label" htmlFor="specialty">{s.specialty}</label>
            <select id="specialty" name="specialty" className="input" defaultValue={f.specialty ?? ""}>
              <option value="">{s.any}</option>
              {ctx.settings.specialties.map((k) => <option key={k} value={k}>{specialtyName(k, locale)}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="source">{s.source}</label>
            <select id="source" name="source" className="input" defaultValue={f.source ?? ""}>
              <option value="">{s.any}</option>
              {LEAD_SOURCES.map((k) => <option key={k} value={k}>{c.sources[k]}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="gender">{s.gender}</label>
            <select id="gender" name="gender" className="input" defaultValue={f.gender ?? ""}>
              <option value="">{s.any}</option>
              <option value="female">{s.female}</option>
              <option value="male">{s.male}</option>
            </select>
          </div>
          <div><label className="label" htmlFor="minNoShows">{s.minNoShows}</label><input id="minNoShows" name="minNoShows" type="number" min={0} className="input" defaultValue={f.minNoShows ?? ""} /></div>
          <div><label className="label" htmlFor="birthdayWithinDays">{c.birthday}</label><input id="birthdayWithinDays" name="birthdayWithinDays" type="number" min={0} max={60} className="input" defaultValue={f.birthdayWithinDays ?? ""} /></div>
          <div><label className="label" htmlFor="minSpend">{s.minSpend}</label><input id="minSpend" name="minSpend" type="number" min={0} className="input" defaultValue={f.minSpend ?? ""} /></div>
          <div className="flex flex-wrap items-center gap-4 sm:col-span-3 lg:col-span-4">
            {(["hasUnusedPackage", "noUpcoming", "neverVisited"] as const).map((k) => (
              <label key={k} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name={k} value="1" defaultChecked={!!f[k]} className="size-4 accent-brand-600" />
                {s[k]}
              </label>
            ))}
            <button className="btn-primary ms-auto">{s.preview}</button>
          </div>
        </form>
      </Section>

      {people && (
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <Section title={<>{name || s.builder} · <span className="text-brand-700">{s.count(people.length)}</span></>}>
            {people.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-muted">{s.empty}</p>
            ) : (
              <div className="max-h-[32rem] overflow-auto">
                <table className="data-table">
                  <thead><tr><th>{s.patient}</th><th>{s.lastVisit}</th><th>{s.spent}</th><th>{s.noShows}</th><th></th></tr></thead>
                  <tbody>
                    {people.map((p) => (
                      <tr key={p.id}>
                        <td><Link href={`/patients/${p.id}`} className="font-medium hover:text-brand-700">{p.fullName}</Link><p className="text-xs text-muted" dir="ltr">{p.phone}</p></td>
                        <td className="text-muted">{p.lastVisit ? formatDate(p.lastVisit, tz, locale) : "—"}</td>
                        <td className="tabular-nums">{formatMoney(p.spent, cur, locale)}</td>
                        <td className="tabular-nums">{formatNumber(p.noShows, locale)}</td>
                        <td><ContactLinks phone={p.phone} wa={wa(p.phone, renderTemplate(defaultMsg, { name: p.fullName.split(/\s+/)[0], clinic: ctx.clinicName }))} waLabel={c.lead.whatsapp} callLabel={c.lead.call} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>

          {manage && (
            <div className="space-y-6">
              {people.length > 0 && (
                <section className="card p-5">
                  <h2 className="mb-1 font-semibold">{s.send}</h2>
                  <p className="mb-4 text-xs text-muted">{s.sendHint}</p>
                  <ActionForm action={sendSegmentAction} submitLabel={s.send} pendingLabel={t.common.loading} errors={c.errors} className="grid gap-3">
                    <input type="hidden" name="filters" value={JSON.stringify(filters)} />
                    <div><label className="label" htmlFor="campaignName">{s.campaignName}</label><input id="campaignName" name="campaignName" className="input" required minLength={2} maxLength={120} defaultValue={name} /></div>
                    <div>
                      <label className="label" htmlFor="message">{s.message}</label>
                      <textarea id="message" name="message" className="input min-h-28" required minLength={5} maxLength={1000} defaultValue={defaultMsg} />
                      <p className="mt-1 text-xs text-muted">{c.rules.placeholders}</p>
                    </div>
                  </ActionForm>
                </section>
              )}
              <section className="card p-5">
                <h2 className="mb-4 font-semibold">{s.save}</h2>
                <ActionForm action={saveSegmentAction} submitLabel={s.save} pendingLabel={t.common.loading} errors={c.errors} className="grid gap-3">
                  {Object.entries(filters ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v === true ? "1" : String(v)} />)}
                  <div><label className="label" htmlFor="segName">{s.name}</label><input id="segName" name="name" className="input" required minLength={2} maxLength={120} defaultValue={name} /></div>
                </ActionForm>
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
