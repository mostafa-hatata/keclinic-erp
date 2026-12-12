import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { ForceLight } from "@/components/marketing/force-light";
import { LeadForm } from "@/components/marketing/lead-form";
import { onColor } from "@/components/marketing/site-view";
import { marketingDict } from "@/lib/dict-marketing";
import { resolveFeatures, type Plan } from "@/server/plans";
import { siteServices } from "@/server/marketing";

export const dynamic = "force-dynamic";
export const metadata = { title: "Contact", robots: { index: false, follow: false } };

/** Public lead form. Can be opened as a link or embedded in any site with an iframe. */
export default async function PublicFormPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [f] = await db
    .select({ form: schema.mktForm, org: schema.organization.name, plan: schema.clinicSettings.plan, locale: schema.clinicSettings.defaultLocale })
    .from(schema.mktForm)
    .innerJoin(schema.organization, eq(schema.organization.id, schema.mktForm.organizationId))
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.mktForm.organizationId))
    .where(eq(schema.mktForm.id, id))
    .limit(1);
  if (!f || !f.form.active) notFound();
  const overrides = await db.select({ feature: schema.clinicFeature.feature, enabled: schema.clinicFeature.enabled }).from(schema.clinicFeature).where(eq(schema.clinicFeature.organizationId, f.form.organizationId));
  if (!resolveFeatures(f.plan as Plan, overrides).has("mkt_forms")) notFound();
  const lang = sp.lang === "en" || (!sp.lang && f.locale === "en") ? "en" : "ar";
  const d = marketingDict[lang];
  const services = f.form.askService ? await siteServices(f.form.organizationId) : [];
  const utm = Object.fromEntries(["utm_source", "utm_medium", "utm_campaign"].filter((k) => sp[k]).map((k) => [k, sp[k]!.slice(0, 80)]));
  const embedded = sp.embed === "1";
  return (
    <main
      dir={lang === "ar" ? "rtl" : "ltr"}
      lang={lang}
      style={{ "--a": f.form.color, "--on-a": onColor(f.form.color) } as React.CSSProperties}
      className={embedded ? "bg-transparent p-3 text-slate-900" : "grid min-h-dvh place-items-center bg-slate-50 p-5 text-slate-900"}
    >
      <ForceLight />
      <div className={embedded ? "" : "w-full max-w-md rounded-3xl bg-white p-7 shadow-xl"}>
        {!embedded && <p className="mb-1 text-center text-sm font-semibold" style={{ color: f.form.color }}>{f.org}</p>}
        <h1 className="mb-5 text-center text-xl font-bold">{f.form.title}</h1>
        <LeadForm
          kind="form"
          refId={f.form.id}
          services={services.map((s) => ({ id: s.id, name: lang === "ar" ? s.nameAr : s.nameEn }))}
          askEmail={f.form.askEmail}
          askService={f.form.askService}
          askMessage={f.form.askMessage}
          utm={utm}
          t={{ name: d.pub.name, phone: d.pub.phone, email: d.pub.email, service: d.pub.service, anyService: d.pub.anyService, message: d.pub.message, send: d.pub.send, sent: d.pub.sent }}
          errors={d.errors}
          thanks={f.form.thanks}
        />
      </div>
    </main>
  );
}
