import { and, asc, eq } from "drizzle-orm";
import { FlaskRound, Syringe, Trash2 } from "lucide-react";
import { db, inPacks, schema, stockLevels } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { workflowDict } from "@/lib/dict-workflow";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { cn, formatDateTime, formatMoney, formatNumber } from "@/lib/utils";
import { discardVial, saveUnitProduct } from "@/server/actions/workflow";
import { requirePermission } from "@/server/tenant";
import { openVials, wasteSince } from "@/server/workflow";

export const metadata = { title: "Open vials" };

export default async function VialsPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const sp = await searchParams;
  const [ctx, { locale }] = await Promise.all([requirePermission("inventory", "read"), getI18n()]);
  const w = workflowDict[locale];
  const v = w.vials;
  const tz = ctx.settings.timezone;
  const cur = ctx.settings.currency;
  const [boxes, waste, products, levels] = await Promise.all([
    openVials(ctx.orgId),
    wasteSince(ctx.orgId, new Date(Date.now() - 30 * 864e5)),
    db.select().from(schema.product).where(and(eq(schema.product.organizationId, ctx.orgId), eq(schema.product.active, true))).orderBy(asc(schema.product.name)),
    stockLevels(db, ctx.orgId),
  ]);
  const unitProducts = products.filter((p) => p.packSize);
  // editing an existing product prefills the form so saving never silently turns settings off
  const sel = products.find((p) => p.id === sp.p);
  const n = (x: number | string) => formatNumber(x, locale);
  const soon = Date.now() + 2 * 3_600_000;
  const manage = can(ctx.role, "inventory", "manage");

  return (
    <div className="space-y-6">
      <PageHeader title={v.title} subtitle={v.subtitle} icon={Syringe} />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Section title={v.title}>
            {boxes.length === 0 ? (
              <EmptyState icon={FlaskRound} title={v.none} />
            ) : (
              <ul>
                {boxes.map(({ c, product, unit, patient }) => {
                  const pct = Math.max(0, Math.min(100, (Number(c.unitsLeft) / Number(c.unitsTotal)) * 100));
                  const hot = c.useBy && c.useBy.getTime() < soon;
                  return (
                    <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 first:border-t-0">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{product}{c.lot && <span className="text-xs text-muted"> · {c.lot}</span>}</p>
                        <div className="mt-1 h-2 w-full max-w-xs overflow-hidden rounded-full bg-zinc-100">
                          <div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
                        </div>
                        <p className="mt-1 text-xs text-muted">
                          {v.left}: <b className="text-ink">{n(c.unitsLeft)} / {n(c.unitsTotal)} {unit}</b> · {v.opened} {formatDateTime(c.openedAt, tz, locale)} · {v.useBy}{" "}
                          <span className={cn(hot && "font-semibold text-amber-700")}>{c.useBy ? formatDateTime(c.useBy, tz, locale) : v.noLimit}</span>
                          {" · "}{patient ? `${v.patient} ${patient}` : v.shared}
                          {c.dilutionMl ? <>{" · "}{v.dilutedWith(n(c.dilutionMl))} ({v.perMl(`${n(Math.round((Number(c.unitsTotal) / Number(c.dilutionMl)) * 10) / 10)} ${unit}`)})</> : null}
                        </p>
                        {hot && <p className="text-xs font-medium text-amber-700">{v.expiredSoon}</p>}
                      </div>
                      <form action={discardVial} className="flex items-center gap-2">
                        <input type="hidden" name="id" value={c.id} />
                        <input name="reason" placeholder={v.discardReason} className="input h-8 w-28 text-xs" />
                        <button className="btn-ghost text-sm text-red-700"><Trash2 className="size-4" />{v.discard}</button>
                      </form>
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>

          <Section title={v.waste}>
            <p className="px-5 pt-3 text-xs text-muted">{v.wasteHint}</p>
            {waste.length === 0 ? (
              <p className="p-5 text-sm text-muted">{w.none}</p>
            ) : (
              <ul className="p-2">
                {waste.map((x) => (
                  <li key={x.productId} className="flex justify-between px-3 py-2 text-sm">
                    <span>{x.name}</span>
                    <span>{n(x.units)} {x.unit} · {formatMoney(x.cost, cur, locale)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          {unitProducts.length > 0 && (
            <Section title={v.unitProducts}>
              <ul>
                {unitProducts.map((p) => {
                  const on = levels.find((l) => l.productId === p.id)?.onHand ?? 0;
                  const pk = inPacks(on, Number(p.packSize));
                  return (
                    <li key={p.id} className="flex justify-between border-t border-line px-5 py-2.5 text-sm first:border-t-0">
                      <span className="font-medium">
                        {p.name} <span className="text-xs text-muted">({n(p.packSize!)} {p.unit}{p.openLifeHours ? ` · ${p.openLifeHours}h` : ""} · {p.sharedOpen ? v.shared : v.perPatient}{p.dilutable && p.defaultDilutionMl ? ` · ${v.dilutedWith(n(p.defaultDilutionMl))}` : ""})</span>
                        {manage && <a href={`?p=${p.id}#setup`} className="ms-2 text-xs text-brand-700 hover:underline">{w.sheets.edit}</a>}
                      </span>
                      <span>{n(on)} {p.unit} <span className="text-xs text-muted">({v.packs(pk.packs, `${n(pk.loose)} ${p.unit}`)})</span></span>
                    </li>
                  );
                })}
              </ul>
            </Section>
          )}
        </div>

        <div className="space-y-6">
          {manage && products.length > 0 && (
            <Section title={v.setup} className="scroll-mt-6">
              <span id="setup" />
              <ActionForm action={saveUnitProduct} submitLabel={w.save} pendingLabel={w.saving} success={w.saved} errors={w.errors} className="grid gap-3 p-5">
                <label className="block space-y-1 text-sm">
                  <span className="font-medium">{v.product}</span>
                  <select name="productId" className="input" required defaultValue={sel?.id}>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1 text-sm"><span className="font-medium">{v.packSize}</span><input name="packSize" inputMode="decimal" placeholder="100" defaultValue={sel?.packSize ?? ""} className="input" /></label>
                  <label className="block space-y-1 text-sm"><span className="font-medium">{v.unit}</span><input name="unit" defaultValue={sel?.unit ?? "U"} list="unit-list" className="input" required /></label>
                </div>
                <datalist id="unit-list"><option value="U" /><option value="ml" /><option value="mg" /><option value="unit" /></datalist>
                <p className="text-xs text-muted">{v.packHint}</p>
                <label className="block space-y-1 text-sm"><span className="font-medium">{v.openLife}</span><input name="openLifeHours" inputMode="numeric" placeholder="24" defaultValue={sel?.openLifeHours ?? ""} className="input" /><span className="text-xs text-muted">{v.openLifeHint}</span></label>
                <label className="block space-y-1 text-sm"><span className="font-medium">{v.unitPrice}</span><input name="salePrice" inputMode="decimal" defaultValue={sel && Number(sel.salePrice) > 0 ? sel.salePrice : ""} className="input" /></label>
                <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="dilutable" value="1" defaultChecked={sel?.dilutable ?? false} className="mt-1" />{v.dilutable}</label>
                <label className="block space-y-1 text-sm"><span className="font-medium">{v.defaultDilution}</span><input name="defaultDilutionMl" inputMode="decimal" placeholder="2.5" defaultValue={sel?.defaultDilutionMl ?? ""} className="input" /></label>
                <fieldset className="space-y-1 text-sm">
                  <label className="flex items-center gap-2"><input type="radio" name="sharedOpen" value="shared" defaultChecked={sel ? sel.sharedOpen : true} />{v.sharedOpen}</label>
                  <label className="flex items-center gap-2"><input type="radio" name="sharedOpen" value="patient" defaultChecked={sel ? !sel.sharedOpen : false} />{v.perPatient}</label>
                </fieldset>
              </ActionForm>
            </Section>
          )}
          <Section title={v.cases}>
            <ul className="list-disc space-y-1.5 p-5 ps-9 text-sm text-muted">
              {v.caseList.map((c) => <li key={c}>{c}</li>)}
            </ul>
          </Section>
        </div>
      </div>
    </div>
  );
}
