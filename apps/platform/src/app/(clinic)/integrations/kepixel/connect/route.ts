import { NextResponse } from "next/server";
import { can } from "@/lib/permissions";
import { kepixel } from "@/server/integrations/config";
import type { Market } from "@/lib/integrations";
import { beginOAuth } from "@/server/integrations/oauth";
import { requireClinic } from "@/server/tenant";

export const dynamic = "force-dynamic";

/** Step 1: send the clinic to KePixel to sign in, pick the workspace and ad accounts, and press Allow. */
export async function GET(req: Request) {
  const ctx = await requireClinic();
  const back = new URL("/integrations/kepixel", req.url);
  if (!can(ctx.role, "settings", "update")) return NextResponse.redirect(new URL("?e=forbidden", back));
  if (!kepixel.live) return NextResponse.redirect(new URL("?e=not_live", back));
  if (!(kepixel.markets as readonly Market[]).includes(ctx.settings.country as Market)) return NextResponse.redirect(new URL("?e=market", back));
  const url = await beginOAuth("kepixel", { authorizeUrl: `${kepixel.base}${kepixel.authorizePath}`, clientId: kepixel.clientId, redirectUri: kepixel.redirectUri(), orgId: ctx.orgId, userId: ctx.user.id });
  return NextResponse.redirect(url);
}
