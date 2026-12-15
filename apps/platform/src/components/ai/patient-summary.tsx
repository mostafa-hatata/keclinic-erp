import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { Sparkles } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { aiSummaryDict } from "@/lib/dict-ai-summary";
import type { Locale } from "@/lib/dictionaries";
import { aiConfigured } from "@/lib/env";
import { PRICES, formatPrice } from "@/lib/pricing";
import { can } from "@/lib/permissions";
import { formatDate } from "@/lib/utils";
import { aiPayload, loadMedicalRecord } from "@/server/medical";
import { deskPayload, summaryAccess, type SummaryAudience } from "@/server/patient-summary";
import type { ClinicContext } from "@/server/tenant";
import { PatientSummaryPanel, type ShownSummary } from "./patient-summary-panel";

/**
 * "Summarize with AI" on the patient page, for everyone who can use it: a doctor report from
 * the medical record (clinical roles) or a reception brief from visits, bookings and money (desk).
 */
export async function PatientAiSummary({ ctx, patientId, locale }: { ctx: ClinicContext; patientId: string; locale: Locale }) {
  const access = summaryAccess(ctx);
  if (!access.doctor && !access.reception) return null;
  const d = aiSummaryDict[locale];
  const header = (
    <h2 className="flex items-center gap-2 font-semibold"><Sparkles className="size-4.5 text-violet-600" />{d.title}</h2>
  );

  if (!ctx.features.has("ai_assistant")) {
    return (
      <section className="card flex flex-wrap items-center justify-between gap-3 border-violet-200 bg-gradient-to-l from-violet-50/70 to-white px-5 py-4">
        <div>
          {header}
          <p className="mt-1 text-sm text-muted">{d.off} <span className="text-xs">({formatPrice(PRICES[ctx.settings.country].aiPerDoctor, ctx.settings.country, locale)})</span></p>
        </div>
        {can(ctx.role, "settings", "update") ? (
          <Link href="/assistant" className="btn-outline border-violet-200 text-violet-700 hover:bg-violet-50"><Sparkles className="size-4" />{d.turnOn}</Link>
        ) : (
          <p className="text-xs text-muted">{d.askOwner}</p>
        )}
      </section>
    );
  }

  const audiences = (["doctor", "reception"] as const).filter((a) => access[a]);
  const rows = await db
    .select()
    .from(schema.aiSummary)
    .where(and(eq(schema.aiSummary.patientId, patientId), eq(schema.aiSummary.organizationId, ctx.orgId), eq(schema.aiSummary.locale, locale)));

  // Current hash of each audience's data, to flag a summary made before the file changed.
  const hashes: Partial<Record<SummaryAudience, string>> = {};
  if (access.doctor && rows.some((r) => r.audience === "doctor")) {
    const rec = await loadMedicalRecord(ctx, patientId);
    if (rec) hashes.doctor = aiPayload(rec, locale).hash;
  }
  if (access.reception && rows.some((r) => r.audience === "reception")) {
    const p = await deskPayload(ctx, patientId, locale);
    if (p) hashes.reception = p.hash;
  }

  const summaries: Partial<Record<SummaryAudience, ShownSummary>> = {};
  for (const r of rows) {
    const a = r.audience as SummaryAudience;
    if (!access[a]) continue;
    summaries[a] = { content: r.content, made: formatDate(r.createdAt, ctx.settings.timezone, locale), outdated: hashes[a] !== undefined && hashes[a] !== r.inputHash };
  }

  return (
    <section className="card overflow-hidden border-violet-200">
      <div className="border-b border-violet-100 bg-gradient-to-l from-violet-50/70 to-white px-5 py-3.5">
        {header}
        <p className="mt-0.5 text-xs text-muted">{d.sub}</p>
      </div>
      {aiConfigured ? (
        <PatientSummaryPanel patientId={patientId} locale={locale} audiences={audiences} summaries={summaries} />
      ) : (
        <p className="px-5 py-4 text-sm text-muted">{d.notConfigured}</p>
      )}
    </section>
  );
}
