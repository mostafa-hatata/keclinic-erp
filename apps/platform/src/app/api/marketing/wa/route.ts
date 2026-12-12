import { NextResponse, type NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { db, newId, schema } from "@keclinic/db";
import { waLink } from "@/lib/freelance";
import { can } from "@/lib/permissions";
import { composeMessage, type Kind } from "@/server/marketing";
import type { MarketingFeature } from "@/server/plans";
import { requireClinic } from "@/server/tenant";

const TOOL: Record<Kind, MarketingFeature> = { birthday: "mkt_occasions", occasion: "mkt_occasions", winback: "mkt_winback", review: "mkt_reviews" };

/**
 * Opens WhatsApp with a marketing tool's message for one patient, and records that the
 * patient was contacted (so lists show "sent" and win-back can count who came back).
 */
export async function GET(req: NextRequest) {
  const ctx = await requireClinic();
  const sp = req.nextUrl.searchParams;
  const kind = sp.get("kind") as Kind;
  if (!(kind in TOOL) || !ctx.features.has(TOOL[kind]) || !can(ctx.role, "crm", "read")) return new NextResponse("Not allowed", { status: 403 });
  const [p] = await db
    .select({ id: schema.patient.id, fullName: schema.patient.fullName, phone: schema.patient.phone })
    .from(schema.patient)
    .where(and(eq(schema.patient.id, sp.get("patient") ?? ""), eq(schema.patient.organizationId, ctx.orgId)))
    .limit(1);
  if (!p) return new NextResponse("Not found", { status: 404 });
  const text = sp.get("text")?.slice(0, 600) || undefined;
  const body = await composeMessage(ctx.orgId, kind, p, text);
  const url = waLink(p.phone, body);
  if (!url) return new NextResponse("No WhatsApp number", { status: 400 });
  await db.insert(schema.mktOutreach).values({ id: newId("out"), organizationId: ctx.orgId, patientId: p.id, kind, createdByUserId: ctx.user.id });
  return NextResponse.redirect(url);
}
