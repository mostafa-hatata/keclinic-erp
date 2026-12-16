import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { FlaskConical } from "lucide-react";
import { db, panelsFor, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { workflowDict } from "@/lib/dict-workflow";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { formatMoney, formatNumber } from "@/lib/utils";
import { addLabTest, loadLabCatalog } from "@/server/actions/workflow";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Lab catalog" };

export default async function LabCatalogPage({ searchParams }: { searchParams: Promise<{ panel?: string }> }) {
  const [ctx, { locale }, sp] = await Promise.all([requirePermission("medical", "read"), getI18n(), searchParams]);
  const w = workflowDict[locale];
  const l = w.labs;
  const tests = await db.select().from(schema.labTest).where(eq(schema.labTest.organizationId, ctx.orgId)).orderBy(asc(schema.labTest.name));
  const panels = panelsFor(ctx.settings.specialties, [...new Set(tests.flatMap((t) => t.panels))]);
  const shown = sp.panel ? tests.filter((t) => t.panels.includes(sp.panel!)) : tests;
  const write = can(ctx.role, "medical", "write");
  const n = (x: string | number) => formatNumber(x, locale);
  const range = (t: (typeof tests)[number]) => {
    const bySex = t.refBySex as { female?: [number, number]; male?: [number, number] } | null;
    if (bySex?.female && bySex?.male) return `♀ ${n(bySex.female[0])}–${n(bySex.female[1])} · ♂ ${n(bySex.male[0])}–${n(bySex.male[1])}`;
    return t.refText ?? (t.refLow !== null || t.refHigh !== null ? `${t.refLow !== null ? n(t.refLow) : ""} – ${t.refHigh !== null ? n(t.refHigh) : ""}` : "");
  };

  return (
    <div className="space-y-6">
      <PageHeader title={l.catalog} subtitle={l.catalogHint} icon={FlaskConical} />
      <p className="text-sm"><Link href="/labs" className="text-brand-700 hover:underline">← {l.tests}</Link></p>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Section
          title={l.catalog}
          action={
            write ? (
              <form action={loadLabCatalog}>
                <button className="btn-outline px-3 py-1.5 text-xs">{l.loadDefaults}</button>
              </form>
            ) : undefined
          }
        >
          {panels.length > 0 && (
            <div className="flex flex-wrap gap-1.5 border-b border-line px-5 py-3 text-xs">
              <Link href="/labs/tests" className={!sp.panel ? "rounded-full bg-brand-50 px-2.5 py-1 font-semibold text-brand-800" : "rounded-full px-2.5 py-1 text-muted hover:text-ink"}>{l.panels}</Link>
              {panels.map((p) => (
                <Link key={p} href={`/labs/tests?panel=${encodeURIComponent(p)}`} className={sp.panel === p ? "rounded-full bg-brand-50 px-2.5 py-1 font-semibold text-brand-800" : "rounded-full px-2.5 py-1 text-muted hover:text-ink"}>{p}</Link>
              ))}
            </div>
          )}
          {shown.length === 0 ? (
            <EmptyState icon={FlaskConical} title={l.catalog} hint={l.catalogHint} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-xs text-muted">
                  <tr><th className="px-5 py-2 text-start font-medium">{l.name}</th><th className="text-start font-medium">{l.unit}</th><th className="text-start font-medium">{l.range}</th><th className="text-start font-medium">{l.specimen}</th><th className="px-5 text-end font-medium">{l.price}</th></tr>
                </thead>
                <tbody>
                  {shown.map((t) => (
                    <tr key={t.id} className="border-t border-line align-top">
                      <td className="px-5 py-2">
                        <span className="font-medium">{t.name}</span>{t.code && <span className="ms-1 text-xs text-muted">{t.code}</span>}
                        <span className="block text-xs text-muted">{l.kind[t.kind]}{t.panels.length > 0 && ` · ${t.panels.join(", ")}`}</span>
                        {t.patientInstructions && <span className="block text-xs text-amber-700">{t.patientInstructions}</span>}
                      </td>
                      <td className="py-2 text-xs">{t.unit}</td>
                      <td className="py-2 text-xs">{range(t)}</td>
                      <td className="py-2 text-xs">{t.specimen}</td>
                      <td className="px-5 py-2 text-end text-xs">{t.price ? formatMoney(t.price, ctx.settings.currency, locale) : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
        {write && (
          <Section title={l.addTest}>
            <ActionForm action={addLabTest} submitLabel={l.addTest} pendingLabel={w.saving} success={w.saved} errors={w.errors} className="grid gap-3 p-5">
              <input name="name" required minLength={2} maxLength={120} className="input" placeholder={l.name} aria-label={l.name} />
              <div className="grid grid-cols-2 gap-2">
                <select name="kind" className="input" defaultValue="lab" aria-label={l.kind.lab}>
                  <option value="lab">{l.kind.lab}</option>
                  <option value="imaging">{l.kind.imaging}</option>
                </select>
                <input name="unit" maxLength={30} className="input" placeholder={l.unit} aria-label={l.unit} />
                <input name="low" inputMode="decimal" className="input" placeholder={l.low} aria-label={l.low} />
                <input name="high" inputMode="decimal" className="input" placeholder={l.high} aria-label={l.high} />
              </div>
              <input name="refText" maxLength={60} className="input" placeholder={l.refText} aria-label={l.refText} />
              <input name="panels" maxLength={200} className="input" placeholder={l.panels} aria-label={l.panels} list="panel-list" />
              <datalist id="panel-list">{panels.map((p) => <option key={p} value={p} />)}</datalist>
              <input name="specimen" maxLength={60} className="input" placeholder={l.specimen} aria-label={l.specimen} />
              <textarea name="instructions" maxLength={500} rows={2} className="input" placeholder={l.instructions} aria-label={l.instructions} />
              <input name="price" inputMode="decimal" className="input" placeholder={l.price} aria-label={l.price} />
            </ActionForm>
          </Section>
        )}
      </div>
    </div>
  );
}
