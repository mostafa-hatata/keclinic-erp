import { NextResponse } from "next/server";
import { accountByHook } from "@/server/payments/accounts";
import { handlePaymob } from "@/server/payments/links";

export const dynamic = "force-dynamic";

/** Paymob "transaction processed" callback for one clinic. Signed with the clinic's HMAC secret (?hmac=). */
export async function POST(req: Request, { params }: { params: Promise<{ hook: string }> }) {
  const a = await accountByHook("paymob", (await params).hook);
  if (!a) return NextResponse.json({ error: "unknown" }, { status: 404 });
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  const r: { ok: boolean; error?: string } = await handlePaymob(a, body, new URL(req.url).searchParams.get("hmac")).catch((e) => {
    console.error("[payments] paymob callback", e);
    return { ok: false, error: "server_error" };
  });
  return NextResponse.json(r, { status: r.ok ? 200 : r.error === "bad_signature" ? 401 : 500 });
}
