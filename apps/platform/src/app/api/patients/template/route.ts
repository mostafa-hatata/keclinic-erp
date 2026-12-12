import { can } from "@/lib/permissions";
import { getLocale } from "@/lib/i18n";
import { buildTemplate, download } from "@/server/patient-io";
import { requireClinic } from "@/server/tenant";

export const dynamic = "force-dynamic";

/** An empty patient sheet to fill in and import, with a second sheet explaining each column. */
export async function GET(req: Request) {
  const ctx = await requireClinic();
  if (!can(ctx.role, "patient", "import")) return new Response("Forbidden", { status: 403 });
  const format = new URL(req.url).searchParams.get("format") === "csv" ? "csv" : "xlsx";
  return download(buildTemplate(await getLocale(), format), `keclinic-patients-template.${format}`);
}
