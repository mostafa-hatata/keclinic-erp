import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { AlertTriangle, ClipboardList, FileText, FlaskConical, Lock, Pill, Stethoscope, Syringe, UserRound } from "lucide-react";
import { compareCaseValues, db, labTrend, panelsFor, schema, templateForService, visitMaterials } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { PageHeader, Section } from "@/components/ui/page-header";
import { CaseFields, CaseValues } from "@/components/workflow/case-fields";
import { workflowDict } from "@/lib/dict-workflow";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { cn, formatDate, formatDateTime, formatMoney, formatNumber } from "@/lib/utils";
import { markDocumentReviewed, orderLabTests, recordProductUse, saveCaseSheet } from "@/server/actions/workflow";
import { requirePermission } from "@/server/tenant";
import { ensureBuiltinSheets, labHistory, logRecordView, patientSnapshot, sheetTemplates } from "@/server/workflow";

export const metadata = { title: "Doctor screen" };

const flagTone: Record<string, string> = {
  low: "bg-amber-50 text-amber-800",
  high: "bg-amber-50 text-amber-800",
  critical_low: "bg-red-100 text-red-800",
  critical_high: "bg-red-100 text-red-800",
  abnormal: "bg-red-50 text-red-700",
  normal: "bg-emerald-50 text-emerald-700",
};

export default async function VisitPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string; copy?: string }> }) {
  const [ctx, { locale }, { id }, sp] = await Promise.all([requirePermission("medical", "read"), getI18n(), params, searchParams]);
  const w = workflowDict[locale];
  const v = w.visit;
  const tz = ctx.settings.timezone;
  const cur = ctx.settings.currency;
  const [row] = await db
    .select({ a: schema.appointment, service: schema.service, doctor: schema.user.name })
    .from(schema.appointment)
    .leftJoin(schema.service, eq(schema.service.id, schema.appointment.serviceId))
    .leftJoin(schema.user, eq(schema.user.id, schema.appointment.providerUserId))
    .where(and(eq(schema.appointment.id, id), eq(schema.appointment.organizationId, ctx.orgId)))
    .limit(1);
  if (!row) notFound();
  const { a, service } = row;
  // a doctor without read_all only opens their own visits
  if (!can(ctx.role, "appointment", "read_all") && a.providerUserId !== ctx.user.id) notFound();
  const write = can(ctx.role, "medical", "write");

  await Promise.all([ensureBuiltinSheets(ctx.orgId, ctx.settings.specialties), logRecordView(ctx.orgId, ctx.user.id, a.patientId, "visit")]);
  const [snap, templates, sheets, used, products, tests, history, files, orders] = await Promise.all([
    patientSnapshot(ctx.orgId, a.patientId),
    sheetTemplates(ctx.orgId),
    db
      .select()
      .from(schema.caseSheet)
      .where(and(eq(schema.caseSheet.organizationId, ctx.orgId), eq(schema.caseSheet.patientId, a.patientId), isNull(schema.caseSheet.voidedAt)))
      .orderBy(desc(schema.caseSheet.createdAt))
      .limit(30),
    visitMaterials(db, ctx.orgId, a.id),
    db.select().from(schema.product).where(and(eq(schema.product.organizationId, ctx.orgId), eq(schema.product.active, true))).orderBy(sql`${schema.product.packSize} is null`, asc(schema.product.name)),
    db.select().from(schema.labTest).where(and(eq(schema.labTest.organizationId, ctx.orgId), eq(schema.labTest.active, true))).orderBy(asc(schema.labTest.name)),
    labHistory(ctx.orgId, a.patientId),
    db
      .select({ id: schema.patientDocument.id, title: schema.patientDocument.title, category: schema.patientDocument.category, at: schema.patientDocument.createdAt })
      .from(schema.patientDocument)
      .where(and(eq(schema.patientDocument.organizationId, ctx.orgId), eq(schema.patientDocument.patientId, a.patientId), eq(schema.patientDocument.source, "patient"), isNull(schema.patientDocument.reviewedAt))),
    db
      .select({ id: schema.labOrder.id, number: schema.labOrder.number, work: schema.labOrder.work, status: schema.labOrder.status, sentAt: schema.labOrder.sentAt })
      .from(schema.labOrder)
      .where(and(eq(schema.labOrder.organizationId, ctx.orgId), eq(schema.labOrder.patientId, a.patientId)))
      .orderBy(desc(schema.labOrder.sentAt))
      .limit(5),
  ]);
  const p = snap.patient;
  if (!p) notFound();

  // which sheet: picked, saved on this visit, linked to the service, or matched by the service name
  const byKey = (k: string | null) => templates.find((t) => t.builtinKey === k);
  const thisVisit = sheets.filter((s) => s.appointmentId === a.id);
  const tpl =
    templates.find((t) => t.id === sp.t) ??
    templates.find((t) => t.id === thisVisit[0]?.templateId) ??
    templates.find((t) => !!a.serviceId && t.serviceIds.includes(a.serviceId)) ??
    (service ? byKey(templateForService(`${service.nameAr} ${service.nameEn}`)) : undefined);
  const current = tpl ? thisVisit.find((s) => s.templateId === tpl.id) : undefined;
  const lastSame = tpl ? sheets.find((s) => s.templateId === tpl.id && s.appointmentId !== a.id) : undefined;
  const values = current?.values ?? (sp.copy && lastSame ? lastSame.values : {});
  const previous = sheets.filter((s) => s.appointmentId !== a.id).slice(0, 8);
  const n = (x: number | string) => formatNumber(x, locale);
  const unitProducts = products.filter((x) => x.packSize);
  const panels = panelsFor(ctx.settings.specialties, [...new Set(tests.flatMap((t) => t.panels))]);
  const byTest = new Map<string, typeof history>();
  for (const h of history) byTest.set(h.name, [...(byTest.get(h.name) ?? []), h]);
  const st = snap.stats;

  return (
    <div className="space-y-6">
      <PageHeader
        title={p.fullName}
        subtitle={`${service ? (locale === "ar" ? service.nameAr : service.nameEn) : ""} · ${formatDateTime(a.startsAt, tz, locale)}${row.doctor ? ` · ${row.doctor}` : ""} · ${v.status[a.status]}`}
        icon={Stethoscope}
      >
        <div className="flex flex-wrap gap-2">
          <Link href={`/patients/${p.id}`} className="btn-secondary text-sm"><UserRound className="size-4" />{v.record_}</Link>
          {write && <Link href={`/patients/${p.id}/rx`} className="btn-secondary text-sm"><Pill className="size-4" />{v.rx}</Link>}
        </div>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Section
            title={<span className="flex items-center gap-2"><ClipboardList className="size-4 text-brand-600" />{v.sheet}{tpl && <span className="text-sm font-normal text-muted">· {tpl.name}</span>}</span>}
            action={
              <form className="flex items-center gap-2" action={`/visit/${a.id}`}>
                <select name="t" defaultValue={tpl?.id ?? ""} className="input h-8 text-xs">
                  <option value="">{v.pickSheet}</option>
                  {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <button className="btn-ghost text-xs">{w.reports.run}</button>
              </form>
            }
          >
            {!tpl ? (
              <p className="p-5 text-sm text-muted">{v.noSheet} · <Link href="/case-sheets" className="text-brand-700 hover:underline">{w.nav.sheets}</Link></p>
            ) : current?.signedAt ? (
              <div className="space-y-3 p-5">
                <p className="flex items-center gap-2 text-sm text-emerald-700"><Lock className="size-4" />{v.signed} · {formatDateTime(current.signedAt, tz, locale)} · <span className="text-muted">{v.signedHint}</span></p>
                <CaseValues sections={current.sections} values={current.values} locale={locale} />
              </div>
            ) : write ? (
              <ActionForm action={saveCaseSheet} submitLabel={v.saveSheet} pendingLabel={w.saving} success={w.saved} errors={w.errors} notices={["out_of_range"]} okNotices={{ out_of_range: v.outOfRange, waste: v.wasted("{n}"), short: v.shortStock("{n}") }} className="space-y-4 p-5">
                <input type="hidden" name="patientId" value={p.id} />
                <input type="hidden" name="appointmentId" value={a.id} />
                <input type="hidden" name="templateId" value={tpl.id} />
                {current && <input type="hidden" name="sheetId" value={current.id} />}
                {!current && lastSame && (
                  <p className="text-xs">
                    {sp.copy ? `${v.copied} ${formatDate(lastSame.createdAt, tz, locale)}` : <Link href={`/visit/${a.id}?t=${tpl.id}&copy=1`} className="text-brand-700 hover:underline">{v.copyLast} ({formatDate(lastSame.createdAt, tz, locale)})</Link>}
                  </p>
                )}
                <CaseFields sections={current?.sections ?? tpl.sections} values={values} locale={locale} labels={{ typical: v.typical, stock: w.sheets.stockField, total: v.areasTotal }} />
                <div className="flex justify-end">
                  <button name="sign" value="1" className="btn-secondary text-sm"><Lock className="size-4" />{v.sign}</button>
                </div>
              </ActionForm>
            ) : (
              <div className="p-5"><CaseValues sections={current?.sections ?? tpl.sections} values={values} locale={locale} /></div>
            )}
          </Section>

          {previous.length > 0 && (
            <Section title={v.previous}>
              <ul>
                {previous.map((s) => {
                  const before = sheets.find((x) => x.templateId === s.templateId && x.createdAt < s.createdAt);
                  const diff = before ? compareCaseValues(s.sections, before.values, s.values) : [];
                  return (
                    <li key={s.id} className="space-y-2 border-t border-line px-5 py-3 first:border-t-0">
                      <p className="flex items-center gap-2 text-sm font-medium">{s.name} <span className="text-xs font-normal text-muted">{formatDate(s.createdAt, tz, locale)}</span>{s.signedAt && <Lock className="size-3.5 text-emerald-600" />}</p>
                      <CaseValues sections={s.sections} values={s.values} locale={locale} />
                      {before && (
                        <details className="text-xs">
                          <summary className="cursor-pointer text-brand-700">{v.compare}</summary>
                          {diff.length === 0 ? (
                            <p className="mt-1 text-muted">{v.noChange}</p>
                          ) : (
                            <ul className="mt-1 space-y-0.5">
                              {diff.map((d) => {
                                const f = s.sections.flatMap((x) => x.fields).find((x) => x.key === d.key);
                                const show = (x: unknown) => (x === null ? "—" : typeof x === "object" ? JSON.stringify(x) : String(x));
                                return <li key={d.key}><b>{f ? (locale === "ar" ? f.label.ar : f.label.en) : d.key}</b>: {show(d.before)} → {show(d.after)}</li>;
                              })}
                            </ul>
                          )}
                        </details>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Section>
          )}

          <Section title={<span className="flex items-center gap-2"><Syringe className="size-4 text-brand-600" />{v.used}</span>}>
            <div className="space-y-3 p-5">
              {used.length === 0 ? (
                <p className="text-sm text-muted">{w.none}</p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {used.map((m) => (
                    <li key={m.productId} className="flex justify-between">
                      <span>{m.name}</span>
                      <span>{n(m.used)} {m.unit}{m.short > 0 && <span className="ms-2 text-xs text-red-700">{v.shortStock(`${n(m.short)} ${m.unit}`)}</span>}</span>
                    </li>
                  ))}
                </ul>
              )}
              {write && products.length > 0 && (
                <ActionForm action={recordProductUse} submitLabel={v.record} pendingLabel={w.saving} success={w.saved} errors={w.errors} okNotices={{ waste: v.wasted("{n}"), short: v.shortStock("{n}"), units: v.deducted("{n}") }} className="grid gap-3 sm:grid-cols-[1fr_100px_90px] sm:items-end">
                  <input type="hidden" name="appointmentId" value={a.id} />
                  <label className="block space-y-1 text-sm">
                    <span className="font-medium">{v.useProduct}</span>
                    <select name="productId" className="input">
                      {unitProducts.length > 0 && <optgroup label={w.nav.vials}>{unitProducts.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.unit})</option>)}</optgroup>}
                      {products.filter((x) => !x.packSize).map((x) => <option key={x.id} value={x.id}>{x.name} ({x.unit})</option>)}
                    </select>
                  </label>
                  <label className="block space-y-1 text-sm"><span className="font-medium">{v.units}</span><input name="units" inputMode="decimal" required className="input" /></label>
                  <label className="block space-y-1 text-sm">
                    <span className="sr-only">{v.units}</span>
                    <select name="measure" className="input" defaultValue="units">
                      <option value="units">{v.measure.units}</option>
                      <option value="ml">{v.measure.ml}</option>
                    </select>
                  </label>
                  {unitProducts.some((x) => x.dilutable) && (
                    <label className="block space-y-1 text-sm sm:col-span-3">
                      <span className="font-medium">{v.dilution}</span>
                      <input name="dilutionMl" inputMode="decimal" placeholder={unitProducts.find((x) => x.dilutable)?.defaultDilutionMl ?? "2.5"} className="input max-w-40" />
                      <span className="block text-xs text-muted">{v.dilutionHint}</span>
                    </label>
                  )}
                </ActionForm>
              )}
            </div>
          </Section>

          <Section title={<span className="flex items-center gap-2"><FlaskConical className="size-4 text-brand-600" />{v.labs}</span>}>
            <div className="space-y-4 p-5">
              {byTest.size > 0 && (
                <table className="w-full text-sm">
                  <tbody>
                    {[...byTest.entries()].map(([name, rows]) => {
                      const last = rows[rows.length - 1]!;
                      const nums = rows.map((r) => (r.value === null ? null : Number(r.value))).filter((x): x is number => x !== null);
                      const tr = labTrend(nums);
                      return (
                        <tr key={name} className="border-t border-line first:border-t-0">
                          <td className="py-1.5 font-medium">{name}</td>
                          <td className="py-1.5">{last.value !== null ? n(last.value) : last.valueText} {last.unit}</td>
                          <td className="py-1.5">{last.flag && <span className={cn("rounded px-1.5 py-0.5 text-xs", flagTone[last.flag])}>{w.labs.flags[last.flag]}</span>}</td>
                          <td className="py-1.5 text-xs text-muted">{tr ? w.labs.trend[tr] : ""}{nums.length > 1 ? ` (${nums.map((x) => n(x)).join(" → ")})` : ""}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
              {orders.length > 0 && (
                <ul className="space-y-1 text-sm">
                  {orders.map((o) => (
                    <li key={o.id}><Link href={`/labs/${o.id}`} className="text-brand-700 hover:underline">#{o.number}</Link> · {o.work} · <span className="text-muted">{formatDate(o.sentAt, tz, locale)}</span></li>
                  ))}
                </ul>
              )}
              {write && tests.length > 0 && (
                <details>
                  <summary className="cursor-pointer text-sm font-medium text-brand-700">{v.newLab}</summary>
                  <ActionForm action={orderLabTests} submitLabel={v.newLab} pendingLabel={w.saving} success={w.saved} errors={w.errors} className="mt-3 space-y-3">
                    <input type="hidden" name="patientId" value={p.id} />
                    <input type="hidden" name="appointmentId" value={a.id} />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block space-y-1 text-sm"><span className="font-medium">{w.labs.pickPanel}</span>
                        <select name="panel" className="input"><option value="">—</option>{panels.map((x) => <option key={x}>{x}</option>)}</select>
                      </label>
                      <label className="block space-y-1 text-sm"><span className="font-medium">Lab</span><input name="labName" required defaultValue={locale === "ar" ? "المعمل" : "Lab"} className="input" /></label>
                    </div>
                    <div className="flex max-h-48 flex-wrap gap-1.5 overflow-y-auto">
                      {tests.map((t) => (
                        <label key={t.id} className="flex items-center gap-1 rounded-lg border border-line px-2 py-0.5 text-xs"><input type="checkbox" name="testIds" value={t.id} />{t.name}</label>
                      ))}
                    </div>
                  </ActionForm>
                </details>
              )}
              {tests.length === 0 && <Link href="/labs/tests" className="text-sm text-brand-700 hover:underline">{w.labs.loadDefaults}</Link>}
            </div>
          </Section>
        </div>

        <div className="space-y-6">
          <Section title={v.snapshot}>
            <div className="space-y-3 p-5 text-sm">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-brand-50 p-2"><p className="text-lg font-semibold">{n(snap.visits)}</p><p className="text-xs text-muted">{v.visits}</p></div>
                <div className={cn("rounded-lg p-2", st.noShows ? "bg-red-50" : "bg-zinc-50")}><p className="text-lg font-semibold">{n(st.noShows)}</p><p className="text-xs text-muted">{v.noShows}</p></div>
                <div className={cn("rounded-lg p-2", st.level === "repeat" ? "bg-red-50" : st.level === "watch" ? "bg-amber-50" : "bg-zinc-50")}><p className="text-lg font-semibold">{n(st.cancelled)}</p><p className="text-xs text-muted">{v.cancels}</p></div>
              </div>
              {st.level !== "ok" && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{w.cancels.badge[st.level](st.cancelled + st.noShows)} · {w.cancels.late(st.late)} · {w.cancels.rate(st.missRate)}</p>}
              {snap.due !== 0 && <p className={snap.due > 0 ? "text-red-700" : "text-emerald-700"}>{snap.due > 0 ? v.balance : v.credit}: {formatMoney(Math.abs(snap.due), cur, locale)}</p>}
              <p className={cn("flex items-start gap-1.5", snap.profile?.allergies.length ? "font-medium text-red-700" : "text-muted")}>
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                {snap.profile?.allergies.length ? `${v.allergies}: ${snap.profile.allergies.join("، ")}` : v.noAllergies}
              </p>
              {snap.profile?.conditions.length ? <p className="text-xs">{snap.profile.conditions.join("، ")}</p> : null}
              {snap.profile?.medications.length ? <p className="text-xs text-muted">{snap.profile.medications.join("، ")}</p> : null}
              {p.alert && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{v.alert}: {p.alert}</p>}
            </div>
          </Section>

          {files.length > 0 && (
            <Section title={<span className="flex items-center gap-2"><FileText className="size-4 text-brand-600" />{v.patientFiles}</span>}>
              <ul className="p-2">
                {files.map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                    <a href={`/api/patients/${p.id}/documents/${f.id}`} target="_blank" rel="noreferrer" className="truncate text-brand-700 hover:underline">{f.title}</a>
                    <form action={markDocumentReviewed}>
                      <input type="hidden" name="id" value={f.id} />
                      <input type="hidden" name="back" value={`/visit/${a.id}`} />
                      <button className="btn-ghost text-xs">{v.review}</button>
                    </form>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}
