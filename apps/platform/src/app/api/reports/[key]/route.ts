import { getLocale } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { audit } from "@/server/audit";
import { reportRange } from "@/server/report-range";
import { mayRun, reportByKey, runReport } from "@/server/reports";
import { toCsv } from "@/lib/csv";
import { requireClinic } from "@/server/tenant";
import { securityFor } from "@/server/workflow";

export const dynamic = "force-dynamic";

/** One report as CSV. Logged with who, which report and (when the clinic asks for one) the reason. */
export async function GET(req: Request, { params }: { params: Promise<{ key: string }> }) {
  const ctx = await requireClinic();
  const { key } = await params;
  const def = reportByKey(key);
  if (!def || !mayRun(ctx.role, def)) return new Response("Forbidden", { status: 403 });
  const url = new URL(req.url);
  const reason = (url.searchParams.get("reason") ?? "").trim().slice(0, 200);
  if ((await securityFor(ctx.orgId)).exportReason && reason.length < 3) return new Response("A reason is required", { status: 400 });
  const range = reportRange({ from: url.searchParams.get("from"), to: url.searchParams.get("to") }, ctx.settings.timezone);
  const rows = await runReport(def, { org: ctx.orgId, from: range.from, to: range.to, tz: ctx.settings.timezone });
  const locale = await getLocale();
  const head = def.cols.map((c) => (locale === "ar" ? c.label.ar : c.label.en));
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "report.exported", entity: "report", entityId: def.key, data: { report: def.key, rows: rows.length, from: range.fromDay, to: range.toDay, ...(reason ? { reason } : {}) } });
  return new Response(toCsv(head, rows), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="keclinic-${def.key}-${range.fromDay}-${range.toDay}.csv"`, "cache-control": "no-store" },
  });
}
