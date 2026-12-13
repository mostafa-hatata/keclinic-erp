import { and, eq } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { publicCasePhoto } from "@/server/photos";
import { loadSite } from "@/server/marketing";
import { getSession } from "@/server/tenant";

export const dynamic = "force-dynamic";

/**
 * A published before/after photo on the clinic's website. Served only while the site is live
 * and the patient's publishing consent stands; short cache so a withdrawal takes effect quickly.
 */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string; caseId: string; kind: string }> }) {
  const { slug, caseId, kind } = await params;
  if (kind !== "before" && kind !== "after") return new Response("Not found", { status: 404 });
  const site = await loadSite(slug);
  if (!site) return new Response("Not found", { status: 404 });
  const live = !!site.site?.published && site.addonOn && site.site.content.show?.cases !== false;
  // the editor's preview shows the site to the clinic's own members before it goes live
  let preview = false;
  if (!live && new URL(req.url).searchParams.has("preview")) {
    const s = await getSession();
    if (s) {
      const [m] = await db.select({ id: schema.member.id }).from(schema.member).where(and(eq(schema.member.organizationId, site.id), eq(schema.member.userId, s.user.id))).limit(1);
      preview = !!m;
    }
  }
  if (!live && !preview) return new Response("Not found", { status: 404 });
  const p = await publicCasePhoto(site.id, caseId, kind);
  if (!p) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(p.bytes), {
    headers: { "Content-Type": p.type, "Cache-Control": preview ? "private, no-store" : "public, max-age=300", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noimageindex" },
  });
}
