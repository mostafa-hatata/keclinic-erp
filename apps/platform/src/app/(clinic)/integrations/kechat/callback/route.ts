import { NextResponse } from "next/server";
import { audit } from "@/server/audit";
import { completeKeChatConnect } from "@/server/integrations/kechat";
import { finishOAuth } from "@/server/integrations/oauth";
import { requireClinic } from "@/server/tenant";

export const dynamic = "force-dynamic";

/** Step 2: KeChat sends the doctor back with a code; we exchange it and set the connection up. */
export async function GET(req: Request) {
  const ctx = await requireClinic();
  const q = new URL(req.url).searchParams;
  const back = (p: string) => NextResponse.redirect(new URL(`/integrations/kechat${p}`, req.url));
  const pending = await finishOAuth("kechat", q.get("state"));
  if (q.get("error")) return back(`?e=${encodeURIComponent(q.get("error")!.slice(0, 40))}`);
  if (!pending || pending.orgId !== ctx.orgId || pending.userId !== ctx.user.id || !q.get("code")) return back("?e=state");
  try {
    const id = await completeKeChatConnect({ orgId: ctx.orgId, userId: ctx.user.id, code: q.get("code")!, verifier: pending.verifier });
    await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "integration.connected", entity: "integration_connection", entityId: id, data: { provider: "kechat" } });
    return back(`?connected=${id}`);
  } catch (e) {
    console.error("[kechat callback]", e);
    return back("?e=exchange");
  }
}
