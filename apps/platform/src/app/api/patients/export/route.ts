import { can } from "@/lib/permissions";
import { getLocale } from "@/lib/i18n";
import { audit } from "@/server/audit";
import { buildExport, download } from "@/server/patient-io";
import { requireClinic } from "@/server/tenant";

export const dynamic = "force-dynamic";

/** The clinic's whole patient list as Excel or CSV. Owner and admin only. */
export async function GET(req: Request) {
  const ctx = await requireClinic();
  if (!can(ctx.role, "patient", "export")) return new Response("Forbidden", { status: 403 });
  const format = new URL(req.url).searchParams.get("format") === "csv" ? "csv" : "xlsx";
  const file = await buildExport(ctx.orgId, await getLocale(), format);
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "patient.exported", entity: "patient", data: { format, count: file.count } });
  return download(file, `keclinic-patients-${new Date().toISOString().slice(0, 10)}.${format}`);
}
