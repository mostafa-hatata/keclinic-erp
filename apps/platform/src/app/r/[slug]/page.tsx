import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { ForceLight } from "@/components/marketing/force-light";
import { marketingDict } from "@/lib/dict-marketing";
import { getMarketingSettings, logEvent } from "@/server/marketing";
import { resolveFeatures, type Plan } from "@/server/plans";
import { RateForm } from "./rate-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Review", robots: { index: false, follow: false } };

/** Public review page sent to patients after their visit. */
export default async function ReviewPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ p?: string }> }) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  if (!/^[a-z0-9-]{3,60}$/.test(slug)) notFound();
  const [org] = await db
    .select({ id: schema.organization.id, name: schema.organization.name, plan: schema.clinicSettings.plan, locale: schema.clinicSettings.defaultLocale })
    .from(schema.organization)
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.organization.id))
    .where(eq(schema.organization.slug, slug))
    .limit(1);
  if (!org) notFound();
  const overrides = await db.select({ feature: schema.clinicFeature.feature, enabled: schema.clinicFeature.enabled }).from(schema.clinicFeature).where(eq(schema.clinicFeature.organizationId, org.id));
  if (!resolveFeatures(org.plan as Plan, overrides).has("mkt_reviews")) notFound();
  const s = await getMarketingSettings(org.id);
  const lang = org.locale === "en" ? "en" : "ar";
  const d = marketingDict[lang];
  const { q, ...rate } = d.rate;
  await logEvent(org.id, "review_open", { ua: (await headers()).get("user-agent") });
  return (
    <main dir={lang === "ar" ? "rtl" : "ltr"} lang={lang} style={{ "--a": "#0f766e" } as React.CSSProperties} className="grid min-h-dvh place-items-center bg-slate-50 p-5 text-slate-900">
      <ForceLight />
      <div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-xl">
        <p className="mb-1 text-center text-sm font-semibold text-teal-700">{org.name}</p>
        <h1 className="mb-6 text-center text-xl font-bold">{q(org.name)}</h1>
        <RateForm slug={slug} patient={sp.p?.slice(0, 64) ?? ""} googleUrl={s.googleReviewUrl ?? null} t={{ ...rate, name: d.pub.name, phone: d.pub.phone }} />
      </div>
    </main>
  );
}
