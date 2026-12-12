import { NextResponse, type NextRequest } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { clinicWhatsapp, logEvent, publicUrl } from "@/server/marketing";

/** Tracked short link: counts the click, then sends the visitor on with utm tags. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const [row] = await db
    .select({ link: schema.mktLink, slug: schema.organization.slug, settings: schema.clinicSettings })
    .from(schema.mktLink)
    .innerJoin(schema.organization, eq(schema.organization.id, schema.mktLink.organizationId))
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.mktLink.organizationId))
    .where(eq(schema.mktLink.code, code.slice(0, 20)))
    .limit(1);
  if (!row || !row.link.active) return NextResponse.redirect(publicUrl("/"), 302);
  const l = row.link;
  const ua = req.headers.get("user-agent");
  if (!/bot|crawl|spider|preview|facebookexternalhit|whatsapp/i.test(ua ?? "")) {
    await db.update(schema.mktLink).set({ clicks: sql`${schema.mktLink.clicks} + 1` }).where(eq(schema.mktLink.id, l.id));
  }
  await logEvent(l.organizationId, "link_click", { refId: l.id, source: l.channel, ua });
  const utm = `utm_source=${encodeURIComponent(l.channel)}&utm_medium=link&utm_campaign=${encodeURIComponent(l.code)}`;
  const withUtm = (u: string) => `${u}${u.includes("?") ? "&" : "?"}${utm}`;
  let to: string | null = null;
  if (l.target === "site") to = publicUrl(withUtm(`/site/${row.slug}`));
  else if (l.target === "booking") to = publicUrl(withUtm(`/book/${row.slug}`));
  else if (l.target === "review") to = publicUrl(`/r/${row.slug}`);
  else if (l.target === "form" && l.url) to = publicUrl(withUtm(`/f/${l.url}`));
  else if (l.target === "whatsapp") to = clinicWhatsapp(row.settings);
  else if (l.target === "custom" && l.url && /^https?:\/\//.test(l.url)) to = withUtm(l.url);
  return NextResponse.redirect(to ?? publicUrl("/"), 302);
}
