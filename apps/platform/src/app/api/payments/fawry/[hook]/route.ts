import { NextResponse } from "next/server";
import { accountByHook } from "@/server/payments/accounts";
import { handleFawry } from "@/server/payments/links";

export const dynamic = "force-dynamic";

/** Fawry server notification (V2) for one clinic. Signature checked, then confirmed with Fawry's status API. */
export async function POST(req: Request, { params }: { params: Promise<{ hook: string }> }) {
  const a = await accountByHook("fawry", (await params).hook);
  if (!a) return NextResponse.json({ error: "unknown" }, { status: 404 });
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  const r: { ok: boolean; error?: string } = await handleFawry(a, body).catch((e) => {
    console.error("[payments] fawry callback", e);
    return { ok: false, error: "server_error" };
  });
  return NextResponse.json(r, { status: r.ok ? 200 : r.error === "bad_signature" ? 401 : 500 });
}
