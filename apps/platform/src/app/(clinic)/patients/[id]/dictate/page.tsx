import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { AlertTriangle, ArrowRight, Mic } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { Dictation } from "@/components/ai/dictation";
import { PageHeader } from "@/components/ui/page-header";
import { aiDict } from "@/lib/dict-ai";
import { aiConfigured } from "@/lib/env";
import { getI18n } from "@/lib/i18n";
import { todayIn } from "@/lib/time";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Voice note" };

export default async function DictatePage({ params }: { params: Promise<{ id: string }> }) {
  const [ctx, { locale }, { id }] = await Promise.all([requirePermission("medical", "write"), getI18n(), params]);
  if (!ctx.features.has("ai_assistant") || !aiConfigured) redirect("/assistant");
  const d = aiDict[locale].dictate;
  const [[p], [profile]] = await Promise.all([
    db.select({ fullName: schema.patient.fullName }).from(schema.patient).where(and(eq(schema.patient.id, id), eq(schema.patient.organizationId, ctx.orgId))).limit(1),
    db.select({ allergies: schema.medicalProfile.allergies }).from(schema.medicalProfile).where(and(eq(schema.medicalProfile.patientId, id), eq(schema.medicalProfile.organizationId, ctx.orgId))).limit(1),
  ]);
  if (!p) notFound();
  const allergies = profile?.allergies ?? [];
  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader title={`${d.title} · ${p.fullName}`} subtitle={d.sub} icon={Mic}>
        <Link href={`/patients/${id}`} className="btn-outline"><ArrowRight className="size-4 rtl:rotate-0 ltr:rotate-180" />{d.back}</Link>
      </PageHeader>
      {allergies.length > 0 && (
        <p className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800"><AlertTriangle className="size-4" />{allergies.join("، ")}</p>
      )}
      <Dictation patientId={id} locale={locale} country={ctx.settings.country} today={todayIn(ctx.settings.timezone)} />
    </div>
  );
}
