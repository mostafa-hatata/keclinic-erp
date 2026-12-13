import "server-only";
import { env } from "@/lib/env";
import { FAWRY_BASE, fawryChargeSignature, fawryStatusSignature, paymobCheckoutUrl, paymobIntentionBody, PAYMOB_BASE, type Country } from "@/lib/payments";
import type { Account } from "./accounts";

/** Calls to the payment providers, with the clinic's own credentials. */

const appBase = () => env.appUrl.replace(/\/+$/, "");
export const hookUrl = (provider: "paymob" | "fawry", hookToken: string) => `${appBase()}/api/payments/${provider}/${hookToken}`;
export const payUrl = (token: string) => `${appBase()}/pay/${token}`;

export class ProviderError extends Error {
  constructor(public code: string, message?: string) {
    super(message ?? code);
  }
}

async function call(url: string, init: RequestInit) {
  let res: Response;
  try {
    res = await fetch(url, { ...init, signal: AbortSignal.timeout(20_000) });
  } catch (e) {
    throw new ProviderError("provider_unreachable", String(e));
  }
  const text = await res.text();
  let body: Record<string, unknown> = {};
  try {
    body = JSON.parse(text);
  } catch {}
  if (!res.ok) throw new ProviderError("provider_rejected", `${res.status} ${text.slice(0, 200)}`);
  return body;
}

/** Creates a Paymob intention and returns the Unified Checkout URL (cards, wallets, installments the clinic turned on). */
export async function paymobCheckout(a: Account, country: Country, p: { amount: number; currency: string; description: string; reference: string; token: string; patient: { name: string; phone: string; email?: string | null } }) {
  const body = paymobIntentionBody({
    ...p,
    integrationIds: a.config.integrationIds ?? [],
    notificationUrl: hookUrl("paymob", a.hookToken),
    redirectionUrl: `${payUrl(p.token)}?back=paymob`,
  });
  const r = await call(`${PAYMOB_BASE[country]}/v1/intention/`, {
    method: "POST",
    headers: { Authorization: `Token ${a.secrets.secretKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const secret = typeof r.client_secret === "string" ? r.client_secret : null;
  if (!secret) throw new ProviderError("provider_rejected", "no client_secret");
  return { url: paymobCheckoutUrl(country, a.config.publicKey!, secret), intentionId: String(r.id ?? ""), raw: { id: r.id, intention_order_id: r.intention_order_id } };
}

const fawryBase = (a: Account) => (a.config.sandbox ? FAWRY_BASE.sandbox : FAWRY_BASE.live);

/** Creates a "Pay at Fawry" reference number the patient pays at any Fawry outlet or app. */
export async function fawryReference(a: Account, p: { amount: number; merchantRefNum: string; description: string; patient: { phone: string; email?: string | null; name: string }; expiresAt: Date }) {
  const merchantCode = a.config.merchantCode!;
  const paymentMethod = "PAYATFAWRY";
  const amount = Number(p.amount.toFixed(2));
  const body = {
    merchantCode,
    merchantRefNum: p.merchantRefNum,
    customerMobile: p.patient.phone.replace(/^\+20/, "0").replace(/^20(?=1)/, "0"),
    customerEmail: p.patient.email || undefined,
    customerName: p.patient.name,
    paymentMethod,
    amount,
    currencyCode: "EGP",
    language: "ar-eg",
    description: p.description.slice(0, 120),
    paymentExpiry: p.expiresAt.getTime(),
    orderWebHookUrl: hookUrl("fawry", a.hookToken),
    chargeItems: [{ itemId: p.merchantRefNum, description: p.description.slice(0, 120), price: amount, quantity: 1 }],
    signature: fawryChargeSignature({ merchantCode, merchantRefNum: p.merchantRefNum, paymentMethod, amount, secureKey: a.secrets.secureKey! }),
  };
  const r = await call(`${fawryBase(a)}/ECommerceWeb/Fawry/payments/charge`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const ref = r.referenceNumber ? String(r.referenceNumber) : null;
  if (!ref || (r.statusCode && Number(r.statusCode) !== 200)) throw new ProviderError("provider_rejected", String(r.statusDescription ?? "no referenceNumber"));
  return { reference: ref, raw: { referenceNumber: ref, statusCode: r.statusCode } };
}

/** Asks Fawry for the order's real status (used to double-check every notification). */
export async function fawryStatus(a: Account, merchantRefNum: string) {
  const merchantCode = a.config.merchantCode!;
  const q = new URLSearchParams({ merchantCode, merchantRefNumber: merchantRefNum, signature: fawryStatusSignature(merchantCode, merchantRefNum, a.secrets.secureKey!) });
  const r = await call(`${fawryBase(a)}/ECommerceWeb/Fawry/payments/status/v2?${q}`, { method: "GET" });
  return { status: String(r.orderStatus ?? r.paymentStatus ?? ""), amount: Number(r.paymentAmount ?? r.orderAmount ?? 0), reference: r.fawryRefNumber ? String(r.fawryRefNumber) : null };
}
