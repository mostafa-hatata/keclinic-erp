/**
 * Online payments: pure helpers shared by the server, the pages and the tests.
 * Provider calls live in src/server/payments/*.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export type Provider = "paymob" | "fawry" | "instapay";
export type Country = "EG" | "SA";
export type DepositRules = { depositMode?: "none" | "fixed" | "percent"; depositValue?: number };

/** Which providers a clinic can turn on in its country. Paymob covers cards, wallets and installments (valU, Souhoola, Tabby, Tamara...). */
export const PROVIDERS_BY_COUNTRY: Record<Country, Provider[]> = { EG: ["paymob", "fawry", "instapay"], SA: ["paymob"] };

export const PAYMOB_BASE: Record<Country, string> = { EG: "https://accept.paymob.com", SA: "https://ksa.paymob.com" };
export const FAWRY_BASE = { live: "https://www.atfawry.com", sandbox: "https://atfawry.fawrystaging.com" };

const cents = (n: number) => Math.round(n * 100);

/** Deposit for a booking from the clinic's rule, rounded to whole currency units (0 = none). */
export function depositFor(rules: DepositRules, servicePrice: number): number {
  const v = Number(rules.depositValue ?? 0);
  if (!(v > 0)) return 0;
  if (rules.depositMode === "fixed") return Math.round(v);
  if (rules.depositMode === "percent") return Math.max(0, Math.round((Math.min(v, 100) / 100) * servicePrice));
  return 0;
}

/** Hours until a link expires, bounded to 15 minutes .. 30 days. */
export function linkExpiry(hours: number | undefined, fallback: number, now = Date.now()): Date {
  const h = Number.isFinite(hours) && (hours as number) > 0 ? (hours as number) : fallback;
  return new Date(now + Math.min(Math.max(h, 0.25), 24 * 30) * 3_600_000);
}

/* ---------------------------------------------------------------- Paymob */

/** Fields Paymob signs on the "transaction processed" callback, in order (HMAC-SHA512, hex). */
export const PAYMOB_HMAC_FIELDS = [
  "amount_cents",
  "created_at",
  "currency",
  "error_occured",
  "has_parent_transaction",
  "id",
  "integration_id",
  "is_3d_secure",
  "is_auth",
  "is_capture",
  "is_refunded",
  "is_standalone_payment",
  "is_voided",
  "order.id",
  "owner",
  "pending",
  "source_data.pan",
  "source_data.sub_type",
  "source_data.type",
  "success",
] as const;

function path(obj: unknown, p: string): unknown {
  return p.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj);
}

export function paymobHmacString(obj: Record<string, unknown>): string {
  return PAYMOB_HMAC_FIELDS.map((f) => {
    const v = path(obj, f);
    return v === null || v === undefined ? "" : String(v);
  }).join("");
}

export function safeEqualHex(a: string, b: string): boolean {
  const x = Buffer.from(a.toLowerCase(), "utf8");
  const y = Buffer.from(b.toLowerCase(), "utf8");
  return x.length === y.length && timingSafeEqual(x, y);
}

export function verifyPaymobHmac(obj: Record<string, unknown>, hmac: string | null | undefined, secret: string): boolean {
  if (!hmac || !secret) return false;
  return safeEqualHex(createHmac("sha512", secret).update(paymobHmacString(obj)).digest("hex"), hmac);
}

/** Body for POST /v1/intention/. Amounts in cents. */
export function paymobIntentionBody(input: {
  amount: number;
  currency: string;
  integrationIds: number[];
  description: string;
  reference: string;
  patient: { name: string; phone: string; email?: string | null };
  notificationUrl: string;
  redirectionUrl: string;
}) {
  const [first, ...rest] = input.patient.name.trim().split(/\s+/);
  const amount_cents = cents(input.amount);
  return {
    amount: amount_cents,
    currency: input.currency,
    payment_methods: input.integrationIds,
    items: [{ name: input.description.slice(0, 50), amount: amount_cents, description: input.description.slice(0, 255), quantity: 1 }],
    billing_data: {
      first_name: first || "Patient",
      last_name: rest.join(" ") || "-",
      phone_number: input.patient.phone,
      email: input.patient.email || "patient@keclinic.online",
      apartment: "NA",
      floor: "NA",
      street: "NA",
      building: "NA",
      city: "NA",
      country: "NA",
      state: "NA",
    },
    special_reference: input.reference,
    extras: { ref: input.reference },
    notification_url: input.notificationUrl,
    redirection_url: input.redirectionUrl,
  };
}

export const paymobCheckoutUrl = (country: Country, publicKey: string, clientSecret: string) =>
  `${PAYMOB_BASE[country]}/unifiedcheckout/?publicKey=${encodeURIComponent(publicKey)}&clientSecret=${encodeURIComponent(clientSecret)}`;

/* ----------------------------------------------------------------- Fawry */

const sha256 = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");
const two = (n: number) => (cents(n) / 100).toFixed(2);

/** Signature for a "Pay at Fawry" charge request. */
export function fawryChargeSignature(p: { merchantCode: string; merchantRefNum: string; customerProfileId?: string; paymentMethod: string; amount: number; secureKey: string }) {
  return sha256(p.merchantCode + p.merchantRefNum + (p.customerProfileId ?? "") + p.paymentMethod + two(p.amount) + p.secureKey);
}

/** Signature for GET payments/status/v2. */
export const fawryStatusSignature = (merchantCode: string, merchantRefNum: string, secureKey: string) => sha256(merchantCode + merchantRefNum + secureKey);

/** Fawry server notification (V2): messageSignature check. */
export function verifyFawryNotification(n: Record<string, unknown>, secureKey: string): boolean {
  const sig = typeof n.messageSignature === "string" ? n.messageSignature : "";
  if (!sig || !secureKey) return false;
  const s = (k: string) => (n[k] === null || n[k] === undefined ? "" : String(n[k]));
  const expected = sha256(
    s("fawryRefNumber") + s("merchantRefNumber") + two(Number(n.paymentAmount ?? 0)) + two(Number(n.orderAmount ?? 0)) + s("orderStatus") + s("paymentMethod") + s("paymentRefrenceNumber") + secureKey,
  );
  return safeEqualHex(expected, sig);
}

/* -------------------------------------------------------------- InstaPay */

/** Normalises an InstaPay address or phone for comparison: "Clinic@InstaPay " -> "clinic@instapay", "+20 100-123" -> "20100123". */
export function normalizeHandle(h: string | null | undefined): string {
  const v = (h ?? "").trim().toLowerCase();
  if (!v) return "";
  if (v.includes("@")) return v.replace(/\s+/g, "");
  return v.replace(/[^\d]/g, "").replace(/^0+/, "").replace(/^20(?=1)/, "");
}

/** Problems in what the AI read from a screenshot, against what the clinic expects. */
export function instapayIssues(
  read: { amount?: number | null; receiver?: string | null; date?: string | null; reference?: string | null; isInstapay?: boolean; looksEdited?: boolean },
  expect: { amount: number; handles: string[]; notBefore: Date; seenReferences: string[] },
): string[] {
  const out: string[] = [];
  if (read.isInstapay === false) out.push("not_instapay");
  if (read.amount === null || read.amount === undefined || !Number.isFinite(read.amount)) out.push("unreadable");
  else if (cents(read.amount) < cents(expect.amount)) out.push("amount_low");
  const handles = expect.handles.map(normalizeHandle).filter(Boolean);
  const recv = normalizeHandle(read.receiver);
  if (handles.length && (!recv || !handles.some((h) => recv === h || recv.endsWith(h) || h.endsWith(recv)))) out.push("wrong_receiver");
  if (read.date) {
    const d = new Date(read.date);
    if (!Number.isNaN(d.getTime()) && d.getTime() < expect.notBefore.getTime() - 24 * 3_600_000) out.push("old_date");
  }
  if (read.reference && expect.seenReferences.includes(read.reference.trim())) out.push("duplicate_reference");
  if (read.looksEdited) out.push("looks_edited");
  return out;
}
