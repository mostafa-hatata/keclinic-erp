import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { ArrowLeft, ArrowRight, FlaskConical, Stethoscope } from "lucide-react";
import { db, schema, SPECIALTIES } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { PageHeader } from "@/components/ui/page-header";
import { servicesDict } from "@/lib/dict-services";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { setServiceMaterials, updateService } from "@/server/actions/services";
import { lookupProducts } from "@/server/lookups";
import { requirePermission } from "@/server/tenant";
import { MaterialsEditor } from "../materials-editor";

export const metadata = { title: "Edit service" };

export default async function EditServicePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> }) {
  const [ctx, { t, locale, dir }, { id }, sp] = await Promise.all([requirePermission("service", "update"), getI18n(), params, searchParams]);
  const [svc] = await db.select().from(schema.service).where(and(eq(schema.service.id, id), eq(schema.service.organizationId, ctx.orgId))).limit(1);
  if (!svc) notFound();
  const s = t.services;
  const d = servicesDict[locale];
  const showMaterials = ctx.features.has("inventory") && can(ctx.role, "inventory", "manage");

  const [products, materials] = await Promise.all([
    showMaterials ? lookupProducts(ctx.orgId) : Promise.resolve([]),
    showMaterials
      ? db
          .select({ productId: schema.serviceConsumable.productId, quantity: schema.serviceConsumable.quantity })
          .from(schema.serviceConsumable)
          .where(and(eq(schema.serviceConsumable.serviceId, svc.id), eq(schema.serviceConsumable.organizationId, ctx.orgId)))
      : Promise.resolve([]),
  ]);
  // the clinic's specialties first, plus the service's own if it was removed from the clinic since
  const keys = [...new Set([...ctx.settings.specialties, ...(svc.specialty ? [svc.specialty] : [])])];
  const specialties = SPECIALTIES.filter((x) => keys.includes(x.key));
  const Back = dir === "rtl" ? ArrowRight : ArrowLeft;
  const errors = { ...d.errors, default: d.errors.default };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/services" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-brand-700"><Back className="size-4" />{d.back}</Link>
      <PageHeader title={locale === "ar" ? svc.nameAr : svc.nameEn} subtitle={d.editTitle} icon={Stethoscope} />

      {sp.new && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{d.newCreated}</p>}

      <section className="card p-5">
        <ActionForm action={updateService} submitLabel={t.common.save} pendingLabel={t.common.loading} errors={errors} success={d.saved} className="grid gap-4 sm:grid-cols-6">
          <input type="hidden" name="id" value={svc.id} />
          <div className="sm:col-span-3"><label className="label" htmlFor="nameAr">{s.nameAr}</label><input className="input" id="nameAr" name="nameAr" required minLength={2} maxLength={120} dir="rtl" defaultValue={svc.nameAr} /></div>
          <div className="sm:col-span-3"><label className="label" htmlFor="nameEn">{s.nameEn}</label><input className="input" id="nameEn" name="nameEn" required minLength={2} maxLength={120} dir="ltr" defaultValue={svc.nameEn} /></div>
          <div className="sm:col-span-3">
            <label className="label" htmlFor="specialty">{s.specialty}</label>
            <select className="input" id="specialty" name="specialty" defaultValue={svc.specialty ?? ""}>
              <option value="">{d.general}</option>
              {specialties.map((x) => <option key={x.key} value={x.key}>{locale === "ar" ? x.nameAr : x.nameEn}</option>)}
            </select>
          </div>
          <div className="sm:col-span-3"><label className="label" htmlFor="price">{s.price} ({ctx.settings.currency})</label><input className="input tabular-nums" id="price" name="price" type="number" min={0} step="0.01" required defaultValue={Number(svc.price)} dir="ltr" /></div>
          <div className="sm:col-span-3"><label className="label" htmlFor="durationMinutes">{s.duration}</label><input className="input tabular-nums" id="durationMinutes" name="durationMinutes" type="number" min={5} max={600} required defaultValue={svc.durationMinutes} dir="ltr" /></div>
          <div className="sm:col-span-3"><label className="label" htmlFor="sessions">{s.sessions}</label><input className="input tabular-nums" id="sessions" name="sessions" type="number" min={1} max={100} required defaultValue={svc.sessions} dir="ltr" /></div>
          <label className="flex items-center gap-2 text-sm sm:col-span-6">
            <input type="checkbox" name="active" defaultChecked={svc.active} className="size-4 accent-brand-600" />
            {d.active}
          </label>
        </ActionForm>
      </section>

      <section className="card p-5">
        <h2 className="flex items-center gap-2 font-semibold"><FlaskConical className="size-4 text-brand-600" />{d.materialsTitle}</h2>
        <p className="mb-4 mt-1 text-sm text-muted">{d.materialsHint}</p>
        {!ctx.features.has("inventory") ? (
          <p className="text-sm text-muted">{d.inventoryOff}</p>
        ) : !showMaterials ? null : products.length === 0 ? (
          <p className="text-sm text-muted">{d.noProducts} <Link href="/inventory" className="font-medium text-brand-700 hover:underline">{d.addProducts}</Link></p>
        ) : (
          <MaterialsEditor
            action={setServiceMaterials}
            serviceId={svc.id}
            price={Number(svc.price)}
            currency={ctx.settings.currency}
            locale={locale}
            products={products.map((p) => ({ id: p.id, name: p.name, unit: p.unit, cost: p.cost }))}
            initial={materials.map((m) => ({ productId: m.productId, quantity: Number(m.quantity) }))}
            l={{ product: d.product, quantity: d.quantity, add: d.add, remove: d.remove, pick: d.pick, save: d.saveMaterials, saved: d.saved, none: d.noMaterials, costPerVisit: d.costPerVisit, margin: d.margin }}
            errors={errors}
          />
        )}
      </section>
    </div>
  );
}
