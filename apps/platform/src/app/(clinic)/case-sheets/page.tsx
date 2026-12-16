import { and, eq, isNotNull } from "drizzle-orm";
import { ClipboardList } from "lucide-react";
import { SPECIALTIES, db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { workflowDict } from "@/lib/dict-workflow";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { addBuiltinSheets, saveSheetTemplate } from "@/server/actions/workflow";
import { lookupServices } from "@/server/lookups";
import { requirePermission } from "@/server/tenant";
import { sheetTemplates } from "@/server/workflow";

export const metadata = { title: "Case sheets" };

const SAMPLE = `Assessment | Skin type | select | I, II, III, IV, V, VI
Assessment | Concern | textarea
Treatment | Sessions done | number
Treatment | Photo taken | checkbox`;

export default async function CaseSheetsPage() {
  const [ctx, { locale }] = await Promise.all([requirePermission("medical", "read"), getI18n()]);
  const w = workflowDict[locale];
  const s = w.sheets;
  const write = can(ctx.role, "medical", "write");
  const [templates, services, products] = await Promise.all([
    sheetTemplates(ctx.orgId, false),
    lookupServices(ctx.orgId, locale),
    db.select({ id: schema.product.id, name: schema.product.name, unit: schema.product.unit }).from(schema.product).where(and(eq(schema.product.organizationId, ctx.orgId), isNotNull(schema.product.packSize))),
  ]);
  const svcName = new Map(services.map((x) => [x.id, x.name]));
  const prodName = new Map(products.map((x) => [x.id, x.name]));
  const specName = (k: string) => {
    const sp = SPECIALTIES.find((x) => x.key === k);
    return sp ? (locale === "ar" ? sp.nameAr : sp.nameEn) : k;
  };
  const mySpecs = [...new Set(["general", ...ctx.settings.specialties])];
  const builtIn = templates.filter((t) => t.builtinKey);
  const own = templates.filter((t) => !t.builtinKey);
  const count = (t: (typeof templates)[number]) => t.sections.reduce((a, x) => a + x.fields.length, 0);
  const stockField = (t: (typeof templates)[number]) => t.sections.flatMap((x) => x.fields).find((f) => f.usesProduct);

  const editForm = (t: (typeof templates)[number]) => (
    <details className="mt-2">
      <summary className="cursor-pointer text-xs font-medium text-brand-700">{s.edit}</summary>
      <ActionForm action={saveSheetTemplate} submitLabel={w.save} pendingLabel={w.saving} success={w.saved} errors={w.errors} className="mt-2 grid gap-3">
        <input type="hidden" name="id" value={t.id} />
        <input name="name" defaultValue={t.name} required minLength={2} maxLength={120} className="input" aria-label={s.name} />
        <fieldset className="space-y-1 text-sm">
          <legend className="font-medium">{s.services}</legend>
          <div className="grid max-h-40 gap-1 overflow-y-auto sm:grid-cols-2">
            {services.map((x) => <label key={x.id} className="flex items-center gap-2"><input type="checkbox" name="serviceIds" value={x.id} defaultChecked={t.serviceIds.includes(x.id)} />{x.name}</label>)}
          </div>
        </fieldset>
        {stockField(t) && (
          <label className="block space-y-1 text-sm">
            <span className="font-medium">{s.product}</span>
            <select name="productId" defaultValue={t.productId ?? ""} className="input">
              <option value="">—</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.unit})</option>)}
            </select>
            <span className="block text-xs text-muted">{s.productHint}</span>
          </label>
        )}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" value="1" defaultChecked={t.active} />{s.active}</label>
      </ActionForm>
    </details>
  );

  const row = (t: (typeof templates)[number]) => {
    const f = stockField(t);
    return (
      <li key={t.id} className="border-t border-line px-5 py-3 first:border-t-0">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-medium">{t.name}{!t.active && <span className="ms-2 rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-muted">—</span>}</p>
            <p className="text-xs text-muted">
              {specName(t.specialty)} · {s.fields(count(t))} · {t.sections.map((x) => (locale === "ar" ? x.title.ar : x.title.en)).join("، ")}
            </p>
            {t.serviceIds.length > 0 && <p className="text-xs text-muted">{s.services}: {t.serviceIds.map((id) => svcName.get(id)).filter(Boolean).join("، ")}</p>}
            {f && (
              <p className="text-xs text-amber-700">
                {s.stockField}: {locale === "ar" ? f.label.ar : f.label.en}
                {t.productId ? ` → ${prodName.get(t.productId) ?? ""}` : ""}
              </p>
            )}
          </div>
        </div>
        {write && editForm(t)}
      </li>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader title={s.title} subtitle={s.subtitle} icon={ClipboardList} />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Section
            title={s.builtIn}
            action={
              write ? (
                <form action={addBuiltinSheets}>
                  <button className="btn-outline px-3 py-1.5 text-xs">{s.addBuiltIn}</button>
                </form>
              ) : undefined
            }
          >
            {builtIn.length === 0 ? <EmptyState icon={ClipboardList} title={s.builtIn} hint={mySpecs.map(specName).join("، ")} /> : <ul>{builtIn.map(row)}</ul>}
          </Section>
          <Section title={s.own}>{own.length === 0 ? <p className="p-5 text-sm text-muted">{w.none}</p> : <ul>{own.map(row)}</ul>}</Section>
        </div>
        {write && (
          <Section title={s.newTemplate}>
            <ActionForm action={saveSheetTemplate} submitLabel={w.save} pendingLabel={w.saving} success={w.saved} errors={w.errors} className="grid gap-3 p-5">
              <input name="name" required minLength={2} maxLength={120} className="input" placeholder={s.name} aria-label={s.name} />
              <label className="block space-y-1 text-sm">
                <span className="font-medium">{s.specialty}</span>
                <select name="specialty" className="input" defaultValue={ctx.settings.specialties[0] ?? "general"}>
                  {mySpecs.map((k) => <option key={k} value={k}>{specName(k)}</option>)}
                </select>
              </label>
              <label className="block space-y-1 text-sm">
                <span className="font-medium">{s.sectionsJson}</span>
                <textarea name="lines" required rows={8} className="input font-mono text-xs" defaultValue={SAMPLE} />
                <span className="block text-xs text-muted">{s.sectionsHint}</span>
              </label>
              <fieldset className="space-y-1 text-sm">
                <legend className="font-medium">{s.services}</legend>
                <div className="grid max-h-40 gap-1 overflow-y-auto">
                  {services.map((x) => <label key={x.id} className="flex items-center gap-2"><input type="checkbox" name="serviceIds" value={x.id} />{x.name}</label>)}
                </div>
              </fieldset>
            </ActionForm>
          </Section>
        )}
      </div>
    </div>
  );
}
