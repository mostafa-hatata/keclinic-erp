import { intlTag } from "@/lib/locale";
import { and, asc, count, eq } from "drizzle-orm";
import { Building2, Clock, MapPin, Phone, Plus, Receipt, Stethoscope, Star } from "lucide-react";
import { SPECIALTIES, db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { PageHeader, Section } from "@/components/ui/page-header";
import { WEEKDAYS } from "@/lib/clinic-profile";
import { accountDict } from "@/lib/dict-account";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { branchAction, removeSpecialty, saveBranch, updateClinicProfile, updateHours } from "@/server/actions/account";
import { addSpecialty } from "@/server/actions/clinic";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Clinic" };

export default async function ClinicPage() {
  const [ctx, { locale }] = await Promise.all([requirePermission("settings", "read"), getI18n()]);
  const a = accountDict[locale];
  const c = a.clinic;
  const editable = can(ctx.role, "settings", "update");
  const solo = ctx.settings.kind === "solo";
  const p = ctx.settings.profile ?? {};
  const [branches, perSpecialty] = await Promise.all([
    db.select().from(schema.branch).where(eq(schema.branch.organizationId, ctx.orgId)).orderBy(asc(schema.branch.createdAt)),
    db
      .select({ specialty: schema.service.specialty, n: count() })
      .from(schema.service)
      .where(and(eq(schema.service.organizationId, ctx.orgId), eq(schema.service.active, true)))
      .groupBy(schema.service.specialty),
  ]);
  const nf = new Intl.NumberFormat(intlTag(locale));
  const serviceCount = (k: string) => perSpecialty.find((r) => r.specialty === k)?.n ?? 0;
  const name = (sp: (typeof SPECIALTIES)[number]) => (locale === "ar" ? sp.nameAr : sp.nameEn);
  const mine = SPECIALTIES.filter((sp) => ctx.settings.specialties.includes(sp.key));
  const missing = SPECIALTIES.filter((sp) => !ctx.settings.specialties.includes(sp.key));
  const errors = { default: a.common.error, phone: `${c.phone}: ${a.common.error}`, whatsapp: `${c.whatsapp}: ${a.common.error}`, email: `${c.email}: ${a.common.error}`, website: `${c.website}: ${a.common.error}`, mapsUrl: `${c.mapsUrl}: ${a.common.error}` };
  const field = (id: string, label: string, value: string | null | undefined, opts: { dir?: "ltr"; type?: string; max: number; span?: boolean; placeholder?: string } = { max: 120 }) => (
    <div className={opts.span ? "sm:col-span-2" : undefined}>
      <label className="label" htmlFor={id}>{label}</label>
      <input className="input" id={id} name={id} type={opts.type ?? "text"} dir={opts.dir} defaultValue={value ?? ""} maxLength={opts.max} placeholder={opts.placeholder} />
    </div>
  );

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader title={solo ? c.titleSolo : c.title} subtitle={c.sub} icon={Building2} />
      {!editable && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{a.common.readOnly}</p>}

      <Section title={c.info}>
        <fieldset disabled={!editable} className="p-5">
          <ActionForm action={updateClinicProfile} submitLabel={a.common.save} pendingLabel={a.common.saving} errors={errors} className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="name">{c.name}</label>
              <input className="input" id="name" name="name" defaultValue={ctx.clinicName} required minLength={2} maxLength={80} />
            </div>
            {field("city", c.city, ctx.settings.city, { max: 60 })}
            <div>
              <span className="label">{c.region}</span>
              <p className="rounded-xl border border-dashed border-line px-3.5 py-2.5 text-sm text-muted">{ctx.settings.country === "EG" ? c.egypt : c.saudi} · {ctx.settings.currency} · <span dir="ltr">{ctx.settings.timezone}</span></p>
            </div>
            {field("address", c.address, p.address, { max: 240, span: true })}
            {field("mapsUrl", c.mapsUrl, p.mapsUrl, { max: 500, dir: "ltr", type: "url", placeholder: "https://maps.app.goo.gl/…" })}
            {field("phone", c.phone, ctx.settings.phone, { max: 20, dir: "ltr", type: "tel" })}
            {field("whatsapp", c.whatsapp, p.whatsapp, { max: 20, dir: "ltr", type: "tel" })}
            {field("email", c.email, p.email, { max: 120, dir: "ltr", type: "email" })}
            {field("website", c.website, p.website, { max: 200, dir: "ltr", type: "url", span: true, placeholder: "https://" })}
            <div className="sm:col-span-2">
              <label className="label" htmlFor="about">{c.about}</label>
              <textarea className="input min-h-20" id="about" name="about" defaultValue={p.about ?? ""} maxLength={600} />
              <p className="mt-1 text-xs text-muted">{c.aboutHint}</p>
            </div>
            <div className="sm:col-span-2 mt-2 flex items-center gap-2 border-t border-line pt-4">
              <Receipt className="size-4 text-brand-600" />
              <span className="font-semibold">{c.legal}</span>
              <span className="text-xs text-muted">{c.legalHint}</span>
            </div>
            {field("taxNumber", ctx.settings.country === "SA" ? c.taxSA : c.taxEG, p.taxNumber, { max: 40, dir: "ltr" })}
            {field("crNumber", c.cr, p.crNumber, { max: 40, dir: "ltr" })}
          </ActionForm>
        </fieldset>
      </Section>

      <Section title={<span className="flex items-center gap-2"><Stethoscope className="size-4 text-brand-600" />{c.specialties}</span>}>
        <div className="space-y-4 p-5">
          <p className="text-sm text-muted">{c.specialtiesHint}</p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {mine.map((sp) => (
              <li key={sp.key} className="flex items-center gap-3 rounded-xl border border-line p-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Stethoscope className="size-4.5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{name(sp)}</p>
                  <p className="text-xs text-muted">{c.services(nf.format(serviceCount(sp.key)))}</p>
                </div>
                {editable && mine.length > 1 && (
                  <form action={removeSpecialty}>
                    <input type="hidden" name="specialty" value={sp.key} />
                    <button className="btn-ghost px-2.5 py-1.5 text-xs text-red-700" title={c.removeHint}>{c.removeSpecialty}</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
          {editable && missing.length > 0 && (
            <div className="border-t border-line pt-4">
              <p className="mb-2 text-sm font-medium">{c.addSpecialty}</p>
              <div className="flex flex-wrap gap-2">
                {missing.map((sp) => (
                  <form key={sp.key} action={addSpecialty}>
                    <input type="hidden" name="specialty" value={sp.key} />
                    <button className="btn-outline px-3 py-1.5 text-xs"><Plus className="size-3.5" />{name(sp)}</button>
                  </form>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">{c.removeHint}</p>
            </div>
          )}
        </div>
      </Section>

      <Section title={<span className="flex items-center gap-2"><Clock className="size-4 text-brand-600" />{c.hours}</span>}>
        <fieldset disabled={!editable} className="p-5">
          <p className="mb-4 text-sm text-muted">{c.hoursHint}</p>
          <ActionForm action={updateHours} submitLabel={a.common.save} pendingLabel={a.common.saving} errors={{ default: a.common.error }} className="space-y-2">
            {WEEKDAYS.map((d) => {
              const h = p.hours?.[d];
              return (
                <div key={d} className="grid grid-cols-[7rem_1fr] items-center gap-3 rounded-xl border border-line px-3 py-2 sm:grid-cols-[8rem_7rem_1fr]">
                  <span className="text-sm font-medium">{a.days[d]}</span>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name={`${d}.on`} value="1" defaultChecked={!!h || (!p.hours && d !== "fri")} className="peer size-4 accent-brand-600" />
                    <span className="text-muted">{c.open}</span>
                  </label>
                  <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
                    <span className="text-xs text-muted">{c.from}</span>
                    <input type="time" name={`${d}.open`} defaultValue={h?.open ?? "10:00"} className="input w-auto py-1.5" dir="ltr" />
                    <span className="text-xs text-muted">{c.to}</span>
                    <input type="time" name={`${d}.close`} defaultValue={h?.close ?? "22:00"} className="input w-auto py-1.5" dir="ltr" />
                  </div>
                </div>
              );
            })}
          </ActionForm>
        </fieldset>
      </Section>

      {!solo && (
        <Section title={<span className="flex items-center gap-2"><MapPin className="size-4 text-brand-600" />{c.branches}</span>}>
          <div className="space-y-4 p-5">
            <p className="text-sm text-muted">{c.branchesHint}</p>
            {branches.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">{c.noBranches}</p>
            ) : (
              <ul className="space-y-3">
                {branches.map((b) => (
                  <li key={b.id} className={cn("rounded-xl border border-line p-4", !b.active && "opacity-60")}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 font-semibold">
                          {b.name}
                          {b.isMain && <span className="badge bg-brand-50 text-brand-700"><Star className="me-1 size-3" />{c.main}</span>}
                          {!b.active && <span className="badge bg-zinc-100 text-zinc-600">{c.inactive}</span>}
                        </p>
                        <p className="mt-1 text-sm text-muted">{[b.city, b.address].filter(Boolean).join(" · ")}</p>
                        <p className="mt-1 flex flex-wrap gap-3 text-sm">
                          {b.phone && <a href={`tel:${b.phone}`} className="inline-flex items-center gap-1 text-brand-700" dir="ltr"><Phone className="size-3.5" />{b.phone}</a>}
                          {b.mapsUrl && <a href={b.mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-brand-700"><MapPin className="size-3.5" />{c.map}</a>}
                        </p>
                      </div>
                      {editable && (
                        <div className="flex flex-wrap gap-1">
                          {!b.isMain && <BranchButton id={b.id} op="main" label={c.makeMain} />}
                          <BranchButton id={b.id} op={b.active ? "pause" : "resume"} label={b.active ? c.stop : c.resume} />
                          {!b.isMain && <BranchButton id={b.id} op="delete" label={c.remove} danger />}
                        </div>
                      )}
                    </div>
                    {editable && (
                      <details className="mt-3 group">
                        <summary className="cursor-pointer text-xs font-medium text-brand-700">{c.edit}</summary>
                        <BranchForm c={c} a={a} b={b} />
                      </details>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {editable && (
              <details className="rounded-xl border border-dashed border-line p-4">
                <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-brand-700"><Plus className="size-4" />{c.addBranch}</summary>
                <BranchForm c={c} a={a} />
              </details>
            )}
            <p className="text-xs text-muted">{c.branchesSoon}</p>
          </div>
        </Section>
      )}
    </div>
  );
}

function BranchButton({ id, op, label, danger }: { id: string; op: string; label: string; danger?: boolean }) {
  return (
    <form action={branchAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="op" value={op} />
      <button className={cn("btn-ghost px-2.5 py-1.5 text-xs", danger && "text-red-700")}>{label}</button>
    </form>
  );
}

type C = (typeof accountDict)["ar"]["clinic"];
type A = (typeof accountDict)["ar"];
function BranchForm({ c, a, b }: { c: C; a: A; b?: typeof schema.branch.$inferSelect }) {
  return (
    <ActionForm action={saveBranch} submitLabel={a.common.save} pendingLabel={a.common.saving} errors={{ default: a.common.error }} className="mt-3 grid gap-3 sm:grid-cols-2">
      {b && <input type="hidden" name="id" value={b.id} />}
      <div><label className="label">{c.branchName}</label><input className="input" name="name" required minLength={2} maxLength={80} defaultValue={b?.name ?? ""} /></div>
      <div><label className="label">{c.city}</label><input className="input" name="city" maxLength={60} defaultValue={b?.city ?? ""} /></div>
      <div className="sm:col-span-2"><label className="label">{c.address}</label><input className="input" name="address" maxLength={240} defaultValue={b?.address ?? ""} /></div>
      <div><label className="label">{c.phone}</label><input className="input" name="phone" type="tel" dir="ltr" maxLength={20} defaultValue={b?.phone ?? ""} /></div>
      <div><label className="label">{c.mapsUrl}</label><input className="input" name="mapsUrl" type="url" dir="ltr" maxLength={500} defaultValue={b?.mapsUrl ?? ""} placeholder="https://maps.app.goo.gl/…" /></div>
    </ActionForm>
  );
}
