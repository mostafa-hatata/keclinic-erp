import { NextResponse } from "next/server";
import { can } from "@/lib/permissions";
import { kechat } from "@/server/integrations/config";
import { beginOAuth } from "@/server/integrations/oauth";
import { requireClinic } from "@/server/tenant";

export const dynamic = "force-dynamic";

/** Step 1: send the doctor to KeChat to sign in (or create a workspace) and press Allow. */
export async function GET(req: Request) {
  const ctx = await requireClinic();
  const back = new URL("/integrations/kechat", req.url);
  if (!can(ctx.role, "settings", "update")) return NextResponse.redirect(new URL("?e=forbidden", back));
  if (!kechat.live) return NextResponse.redirect(new URL("?e=not_live", back));
  const url = await beginOAuth("kechat", { authorizeUrl: `${kechat.base}/oauth/authorize`, clientId: kechat.clientId, redirectUri: kechat.redirectUri(), scope: kechat.scope, orgId: ctx.orgId, userId: ctx.user.id });
  return NextResponse.redirect(url);
}
