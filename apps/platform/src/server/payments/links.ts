import "server-only";
import { lookup } from "node:dns/promises";
import { and, desc, eq, inArray, isNotNull, lte, ne } from "drizzle-orm";
import { addPaymentAttempt, changeAppointmentStatus, db, DomainError, schema, settlePaymentLink } from "@keclinic/db";
import type { PaymentProvider, PaymentPurpose } from "@keclinic/db/schema";
import { instapayIssues, linkExpiry, verifyFawryNotification, verifyPaymobHmac, type Country } from "@/lib/payments";
import { checkWebhookUrl, isPrivateIp } from "@/lib/webhook-url";
import { audit } from "@/server/audit";
import { randomToken } from "@/server/integrations/crypto";
import { activeProviders, paymentRules, setAccountError, type Account } from "./accounts";
import { readReceipt } from "./instapay";
import { fawryReference, fawryStatus, payUrl, paymobCheckout, ProviderError } from "./providers";
import { setPaymentsAdapter } from "@/server/secretary/payments";

/**
 * Payment links: the one place that creates, pays and expires them. Used by staff pages,
 * the booking page, the public API (/api/v1/payment-links) and the KeChat AI secretary.
 */

export type LinkStatus = "pending" | "pending_review" | "paid" | "expired" | "cancelled";
type Link = typeof schema.paymentLink.$inferSelect;

/* ------------------------------------------------------------- hooks */

type PaidHook = (link: Link) => Promise<void> | void;
const paidHooks: PaidHook[] = [];
/** Runs after a link is paid (once). Partners also get a "payment.paid" webhook through the outbox. */
export function onPaymentPaid(fn: PaidHook) {
  paidHooks.push(fn);
}

async function afterPaid(link: Link) {
  // a paid booking deposit confirms the visit
  if (link.purpose === "deposit" && link.appointmentId) {
    const [a] = await db.select({ status: schema.appointment.status }).from(schema.appointment).where(eq(schema.appointment.id, link.appointmentId)).limit(1);
    if (a?.status === "booked") {
      await changeAppointmentStatus(db, { organizationId: link.organizationId, userId: null, appointmentId: link.appointmentId, status: "confirmed" }).catch((e) => console.error("[payments] confirm visit", e));
    }
  }
  for (const h of paidHooks) await Promise.resolve(h(link)).catch((e) => console.error("[payments] paid hook", e));
}

async function clinicOf(orgId: string) {
  const [r] = await db
    .select({ name: schema.organization.name, country: schema.clinicSettings.country, currency: schema.clinicSettings.currency, locale: schema.clinicSettings.defaultLocale })
    .from(schema.organization)
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.organization.id))
    .where(eq(schema.organization.id, orgId))
    .limit(1);
  if (!r) throw new DomainError("not_found");
  return r;
}

async function settle(link: Link, attemptId: string, provider: PaymentProvider, amount: number, reference: string | null, userId: string | null = null) {
  const c = await clinicOf(link.organizationId);
  const r = await settlePaymentLink(db, { organizationId: link.organizationId, linkId: link.id, attemptId, provider, amount, reference, userId, taxRate: c.country === "SA" ? 15 : 0 });
  if (r.settled) {
    await audit({ organizationId: link.organizationId, userId, action: "payment.link_paid", entity: "payment_link", entityId: link.id, data: { provider, amount, purpose: link.purpose } });
    await afterPaid(r.link);
  }
  return r.link;
}

/* ------------------------------------------------------------- create */

const labels = {
  ar: { deposit: "عربون حجز", package: "باقة", balance: "باقي فاتورة رقم", custom: "دفعة" },
  en: { deposit: "Booking deposit", package: "Package", balance: "Balance of invoice no.", custom: "Payment" },
};

export type CreateLinkInput = {
  orgId: string;
  purpose: "deposit" | "package" | "balance" | "custom";
  patientId?: string;
  appointmentId?: string;
  invoiceId?: string;
  packageId?: string;
  /** Defaults: deposit = clinic rule (or the visit price), package = its price, balance = what is due */
  amount?: number;
  description?: string;
  source?: "staff" | "booking" | "kechat" | "api";
  userId?: string | null;
  /** Hours the link stays open (default: clinic rule, 24) */
  hours?: number;
  cancelOnExpiry?: boolean;
};

export async function createPaymentLink(input: CreateLinkInput) {
  const c = await clinicOf(input.orgId);
  const rules = await paymentRules(input.orgId);
  const L = labels[c.locale === "en" ? "en" : "ar"];
  let patientId = input.patientId;
  let amount = input.amount;
  let description = input.description?.trim();
  let invoiceId: string | null = null;
  let packageId: string | null = null;
  let appointmentId: string | null = null;

  if (input.appointmentId) {
    const [a] = await db
      .select({ a: schema.appointment, svc: schema.service })
      .from(schema.appointment)
      .leftJoin(schema.service, eq(schema.service.id, schema.appointment.serviceId))
      .where(and(eq(schema.appointment.id, input.appointmentId), eq(schema.appointment.organizationId, input.orgId)))
      .limit(1);
    if (!a) throw new DomainError("not_found", "Appointment not found.");
    appointmentId = a.a.id;
    patientId ??= a.a.patientId;
    if (patientId !== a.a.patientId) throw new DomainError("invalid", "The appointment belongs to another patient.");
    const price = Number(a.a.price ?? a.svc?.price ?? 0);
    if (input.purpose === "deposit") {
      const { depositFor } = await import("@/lib/payments");
      amount ??= depositFor(rules, price) || price;
      description ||= `${L.deposit}${a.svc ? ` · ${c.locale === "en" ? a.svc.nameEn : a.svc.nameAr}` : ""}`;
    }
    if (input.purpose === "balance" && !input.invoiceId) {
      const [inv] = await db
        .select({ id: schema.invoice.id })
        .from(schema.invoice)
        .where(and(eq(schema.invoice.appointmentId, a.a.id), eq(schema.invoice.organizationId, input.orgId), inArray(schema.invoice.status, ["issued", "partial"])))
        .orderBy(desc(schema.invoice.issuedAt))
        .limit(1);
      if (!inv) throw new DomainError("not_found", "This visit has no unpaid invoice.");
      input.invoiceId = inv.id;
    }
  }
  if (input.purpose === "balance") {
    const [inv] = await db
      .select()
      .from(schema.invoice)
      .where(and(eq(schema.invoice.id, input.invoiceId ?? ""), eq(schema.invoice.organizationId, input.orgId)))
      .limit(1);
    if (!inv || inv.status === "void") throw new DomainError("not_found", "Invoice not found.");
    const due = Number(inv.total) - Number(inv.paid);
    if (due <= 0) throw new DomainError("already_paid", "This invoice is paid.");
    invoiceId = inv.id;
    patientId ??= inv.patientId;
    if (patientId !== inv.patientId) throw new DomainError("invalid", "The invoice belongs to another patient.");
    amount = Math.min(amount ?? due, due);
    description ||= `${L.balance} ${inv.number}`;
  }
  if (input.purpose === "package") {
    const [pk] = await db
      .select()
      .from(schema.servicePackage)
      .where(and(eq(schema.servicePackage.id, input.packageId ?? ""), eq(schema.servicePackage.organizationId, input.orgId), eq(schema.servicePackage.active, true)))
      .limit(1);
    if (!pk) throw new DomainError("not_found", "Package not found.");
    packageId = pk.id;
    const price = Number(pk.price);
    amount = Math.round((c.country === "SA" ? price * 1.15 : price) * 100) / 100; // Saudi VAT is added on the invoice
    description ||= `${L.package}: ${pk.name}`;
  }
  if (!patientId) throw new DomainError("invalid", "Give a patient, appointment or invoice.");
  const [p] = await db
    .select({ id: schema.patient.id })
    .from(schema.patient)
    .where(and(eq(schema.patient.id, patientId), eq(schema.patient.organizationId, input.orgId)))
    .limit(1);
  if (!p) throw new DomainError("not_found", "Patient not found.");
  if (!(amount && amount > 0) || amount > 1_000_000) throw new DomainError("invalid_amount", "Give an amount above zero.");
  amount = Math.round(amount * 100) / 100;
  description = (description || L.custom).slice(0, 200);

  // one open link per visit deposit: give back the same one instead of a second
  if (input.purpose === "deposit" && appointmentId) {
    const [open] = await db
      .select()
      .from(schema.paymentLink)
      .where(and(eq(schema.paymentLink.appointmentId, appointmentId), eq(schema.paymentLink.purpose, "deposit"), inArray(schema.paymentLink.status, ["pending", "pending_review", "paid"])))
      .limit(1);
    if (open && (open.status !== "pending" || open.expiresAt > new Date())) return linkSummary(open);
  }

  const source = input.source ?? "staff";
  const fallback = source === "booking" ? (rules.bookingLinkHours ?? 2) : (rules.linkHours ?? 24);
  const id = `pl_${randomToken(12)}`;
  const [row] = await db
    .insert(schema.paymentLink)
    .values({
      id,
      organizationId: input.orgId,
      token: randomToken(18),
      patientId,
      purpose: input.purpose as PaymentPurpose,
      appointmentId,
      invoiceId,
      packageId,
      amount: amount.toFixed(2),
      currency: c.currency,
      description,
      source,
      expiresAt: linkExpiry(input.hours, fallback),
      cancelOnExpiry: input.cancelOnExpiry ?? (source === "booking" && !!rules.cancelUnpaid),
      createdByUserId: input.userId ?? null,
    })
    .returning();
  await audit({ organizationId: input.orgId, userId: input.userId ?? null, action: "payment.link_created", entity: "payment_link", entityId: id, data: { purpose: input.purpose, amount, source } });
  return linkSummary(row!);
}

function linkSummary(l: Link) {
  return { id: l.id, token: l.token, url: payUrl(l.token), amount: Number(l.amount), currency: l.currency, expiresAt: l.expiresAt, status: currentStatus(l) };
}

const currentStatus = (l: Pick<Link, "status" | "expiresAt">): LinkStatus => (l.status === "pending" && l.expiresAt <= new Date() ? "expired" : l.status);

/* ------------------------------------------------------------- read */

export async function linkById(orgId: string, id: string) {
  const [l] = await db.select().from(schema.paymentLink).where(and(eq(schema.paymentLink.id, id), eq(schema.paymentLink.organizationId, orgId))).limit(1);
  return l ?? null;
}

export async function paymentStatus(input: { orgId: string; linkId: string }): Promise<LinkStatus | null> {
  const l = await linkById(input.orgId, input.linkId);
  return l ? currentStatus(l) : null;
}

/** JSON for the public API and the "payment.paid" webhook. */
export async function linkJson(orgId: string, id: string) {
  const [r] = await db
    .select({ l: schema.paymentLink, p: schema.patient })
    .from(schema.paymentLink)
    .innerJoin(schema.patient, eq(schema.patient.id, schema.paymentLink.patientId))
    .where(and(eq(schema.paymentLink.id, id), eq(schema.paymentLink.organizationId, orgId)))
    .limit(1);
  if (!r) return null;
  const { l, p } = r;
  return {
    id: l.id,
    url: payUrl(l.token),
    status: currentStatus(l),
    purpose: l.purpose,
    amount: Number(l.amount),
    currency: l.currency,
    description: l.description,
    appointment_id: l.appointmentId,
    invoice_id: l.invoiceId,
    package_id: l.packageId,
    patient: { id: p.id, name: p.fullName, phone: p.phone },
    source: l.source,
    expires_at: l.expiresAt.toISOString(),
    paid_at: l.paidAt?.toISOString() ?? null,
    paid_via: l.paidVia,
    created_at: l.createdAt.toISOString(),
  };
}

/** Everything the public pay page needs, by the secret token. */
export async function linkByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(token)) return null;
  const [r] = await db
    .select({ l: schema.paymentLink, p: schema.patient, org: schema.organization, s: schema.clinicSettings })
    .from(schema.paymentLink)
    .innerJoin(schema.patient, eq(schema.patient.id, schema.paymentLink.patientId))
    .innerJoin(schema.organization, eq(schema.organization.id, schema.paymentLink.organizationId))
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.paymentLink.organizationId))
    .where(eq(schema.paymentLink.token, token))
    .limit(1);
  if (!r) return null;
  const providers = await activeProviders(r.l.organizationId, r.s.country as Country);
  const offered = r.l.providers.length ? providers.filter((a) => r.l.providers.includes(a.provider)) : providers;
  const [fawry] = await db
    .select({ ref: schema.paymentAttempt.externalId })
    .from(schema.paymentAttempt)
    .where(and(eq(schema.paymentAttempt.linkId, r.l.id), eq(schema.paymentAttempt.provider, "fawry"), eq(schema.paymentAttempt.status, "pending")))
    .orderBy(desc(schema.paymentAttempt.createdAt))
    .limit(1);
  return { link: { ...r.l, status: currentStatus(r.l) }, patient: r.p, clinic: { name: r.org.name, slug: r.org.slug, country: r.s.country as Country, phone: r.s.phone, timezone: r.s.timezone }, providers: offered, fawryRef: fawry?.ref ?? null };
}

/* ------------------------------------------------------------- pay */

async function openLink(token: string) {
  const ctx = await linkByToken(token);
  if (!ctx) throw new DomainError("not_found");
  if (ctx.link.status !== "pending") throw new DomainError(ctx.link.status === "paid" ? "already_paid" : "expired");
  return ctx;
}

/** Patient chose card / wallet / installments: returns the Paymob checkout URL. */
export async function startPaymob(token: string) {
  const ctx = await openLink(token);
  const a = ctx.providers.find((x) => x.provider === "paymob");
  if (!a) throw new DomainError("provider_off");
  try {
    const r = await paymobCheckout(a, ctx.clinic.country, {
      amount: Number(ctx.link.amount),
      currency: ctx.link.currency,
      description: ctx.link.description,
      reference: `${ctx.link.id}.${randomToken(4)}`,
      token,
      patient: { name: ctx.patient.fullName, phone: ctx.patient.phone, email: ctx.patient.email },
    });
    await addPaymentAttempt(db, { organizationId: ctx.link.organizationId, linkId: ctx.link.id, provider: "paymob", externalId: r.intentionId || null, amount: ctx.link.amount, raw: r.raw });
    return r.url;
  } catch (e) {
    if (e instanceof ProviderError) await setAccountError(ctx.link.organizationId, "paymob", e.message);
    throw e;
  }
}

/** Patient chose Fawry: returns a reference number to pay at any Fawry outlet, app or wallet. */
export async function startFawry(token: string) {
  const ctx = await openLink(token);
  if (ctx.fawryRef) return ctx.fawryRef;
  const a = ctx.providers.find((x) => x.provider === "fawry");
  if (!a) throw new DomainError("provider_off");
  try {
    const merchantRefNum = `${ctx.link.id}-${randomToken(4)}`.replace(/[^A-Za-z0-9-]/g, "");
    const r = await fawryReference(a, { amount: Number(ctx.link.amount), merchantRefNum, description: ctx.link.description, patient: { name: ctx.patient.fullName, phone: ctx.patient.phone, email: ctx.patient.email }, expiresAt: ctx.link.expiresAt });
    await addPaymentAttempt(db, { organizationId: ctx.link.organizationId, linkId: ctx.link.id, provider: "fawry", externalId: r.reference, method: merchantRefNum, amount: ctx.link.amount, raw: r.raw });
    return r.reference;
  } catch (e) {
    if (e instanceof ProviderError) await setAccountError(ctx.link.organizationId, "fawry", e.message);
    throw e;
  }
}

/** Paymob "transaction processed" callback. Returns the link when a payment went through. */
export async function handlePaymob(a: Account, body: Record<string, unknown>, hmac: string | null) {
  const orgId = a.orgId;
  const obj = (body.obj ?? {}) as Record<string, unknown>;
  if (body.type && body.type !== "TRANSACTION") return { ok: true, ignored: "type" };
  if (!verifyPaymobHmac(obj, hmac, a.secrets.hmacSecret ?? "")) return { ok: false, error: "bad_signature" };
  const success = obj.success === true && obj.pending !== true && obj.is_voided !== true && obj.is_refunded !== true;
  const order = (obj.order ?? {}) as Record<string, unknown>;
  const claims = (obj.payment_key_claims ?? {}) as { extra?: { ref?: string } };
  const ref = String(order.merchant_order_id ?? claims.extra?.ref ?? "");
  const linkId = ref.split(".")[0] ?? "";
  const link = await linkById(orgId, linkId);
  if (!link) return { ok: true, ignored: "unknown_link" };
  const txId = String(obj.id ?? "");
  const amount = Number(obj.amount_cents ?? 0) / 100;
  const sub = (obj.source_data as { sub_type?: string; type?: string } | undefined) ?? {};
  const [existing] = await db.select({ id: schema.paymentAttempt.id }).from(schema.paymentAttempt).where(and(eq(schema.paymentAttempt.organizationId, orgId), eq(schema.paymentAttempt.provider, "paymob"), eq(schema.paymentAttempt.externalId, `tx:${txId}`))).limit(1);
  const attemptId =
    existing?.id ??
    (await addPaymentAttempt(db, { organizationId: orgId, linkId: link.id, provider: "paymob", externalId: `tx:${txId}`, method: [sub.type, sub.sub_type].filter(Boolean).join("/") || null, amount: amount.toFixed(2), status: success ? "pending" : "failed", raw: { id: obj.id, success: obj.success, pending: obj.pending, order: order.id, integration_id: obj.integration_id } }));
  if (!success) return { ok: true, paid: false };
  if (String(obj.currency ?? link.currency) !== link.currency) return { ok: false, error: "currency" };
  const done = await settle(link, attemptId, "paymob", amount, txId);
  return { ok: true, paid: done.status === "paid" };
}

/** Fawry server notification. Every PAID notice is double-checked with Fawry's status API. */
export async function handleFawry(a: Account, body: Record<string, unknown>) {
  const orgId = a.orgId;
  if (!verifyFawryNotification(body, a.secrets.secureKey ?? "")) return { ok: false, error: "bad_signature" };
  const merchantRef = String(body.merchantRefNumber ?? "");
  const [att] = await db
    .select()
    .from(schema.paymentAttempt)
    .where(and(eq(schema.paymentAttempt.organizationId, orgId), eq(schema.paymentAttempt.provider, "fawry"), eq(schema.paymentAttempt.method, merchantRef)))
    .limit(1);
  if (!att) return { ok: true, ignored: "unknown_order" };
  if (String(body.orderStatus) !== "PAID") {
    if (["EXPIRED", "CANCELED", "FAILED"].includes(String(body.orderStatus))) await db.update(schema.paymentAttempt).set({ status: "failed" }).where(eq(schema.paymentAttempt.id, att.id));
    return { ok: true, paid: false };
  }
  const real = await fawryStatus(a, merchantRef);
  if (real.status !== "PAID") return { ok: false, error: "not_paid_at_fawry" };
  const link = await linkById(orgId, att.linkId);
  if (!link) return { ok: true, ignored: "unknown_link" };
  const done = await settle(link, att.id, "fawry", real.amount || Number(body.paymentAmount ?? 0), real.reference ?? att.externalId);
  return { ok: true, paid: done.status === "paid" };
}

/* ------------------------------------------------------------- InstaPay */

const MAX_PROOF = 4 * 1024 * 1024;

async function fetchImage(url: string): Promise<{ bytes: Buffer; contentType: string } | null> {
  const chk = checkWebhookUrl(url);
  if (!chk.ok) return null;
  const host = new URL(chk.url).hostname;
  const addrs = await lookup(host, { all: true }).catch(() => []);
  if (!addrs.length || addrs.some((x) => isPrivateIp(x.address))) return null;
  try {
    const r = await fetch(chk.url, { redirect: "error", signal: AbortSignal.timeout(15_000) });
    const type = (r.headers.get("content-type") ?? "").split(";")[0]!.trim();
    if (!r.ok || !type.startsWith("image/")) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    return buf.length <= MAX_PROOF ? { bytes: buf, contentType: type } : null;
  } catch {
    return null;
  }
}

/**
 * The patient says they paid by InstaPay: we keep the screenshot and the address or phone they
 * paid from, let the AI read the receipt, and confirm when the clinic allows a clean match to
 * confirm itself. Otherwise staff confirm it in Finance > Online payments.
 */
export async function submitInstapayProof(input: {
  orgId: string;
  linkId?: string;
  token?: string;
  appointmentId?: string;
  amount?: number;
  senderHandle: string;
  image?: { bytes: Buffer; contentType: string };
  imageUrl?: string;
}): Promise<{ id: string; linkId: string; status: "pending_review" | "confirmed"; issues: string[] }> {
  let link: Link | null = null;
  if (input.token) link = (await linkByToken(input.token))?.link ?? null;
  else if (input.linkId) link = await linkById(input.orgId, input.linkId);
  else if (input.appointmentId) {
    const [l] = await db
      .select()
      .from(schema.paymentLink)
      .where(and(eq(schema.paymentLink.organizationId, input.orgId), eq(schema.paymentLink.appointmentId, input.appointmentId), inArray(schema.paymentLink.status, ["pending", "pending_review"])))
      .orderBy(desc(schema.paymentLink.createdAt))
      .limit(1);
    link = l ?? null;
    if (!link) {
      const created = await createPaymentLink({ orgId: input.orgId, purpose: "deposit", appointmentId: input.appointmentId, amount: input.amount, source: "kechat" });
      link = await linkById(input.orgId, created.id);
    }
  }
  if (!link || link.organizationId !== input.orgId) throw new DomainError("not_found", "Payment link not found.");
  if (link.status === "paid") throw new DomainError("already_paid", "This link is already paid.");
  if (link.status === "cancelled") throw new DomainError("expired", "This link was cancelled.");
  const accounts = await activeProviders(input.orgId, (await clinicOf(input.orgId)).country as Country);
  const ip = accounts.find((a) => a.provider === "instapay");
  if (!ip) throw new DomainError("provider_off", "InstaPay is not set up for this clinic.");
  const sender = input.senderHandle.trim().slice(0, 80);
  if (sender.length < 3) throw new DomainError("invalid", "Say which InstaPay address or phone the money came from.");

  const image = input.image ?? (input.imageUrl ? await fetchImage(input.imageUrl) : null);
  if (image && image.bytes.length > MAX_PROOF) throw new DomainError("too_large", "The screenshot is over 4 MB.");
  const read = image ? await readReceipt(input.orgId, image) : null;
  const seen = await db
    .select({ ref: schema.paymentAttempt.externalId })
    .from(schema.paymentAttempt)
    .where(and(eq(schema.paymentAttempt.organizationId, input.orgId), eq(schema.paymentAttempt.provider, "instapay"), isNotNull(schema.paymentAttempt.externalId), ne(schema.paymentAttempt.status, "rejected")));
  const issues = read
    ? instapayIssues(read, { amount: Number(link.amount), handles: [ip.config.ipa ?? "", ip.config.phone ?? ""], notBefore: link.createdAt, seenReferences: seen.map((s) => s.ref!).filter(Boolean) })
    : [image ? "not_checked" : "no_screenshot"];
  const reference = read?.reference?.trim() && !issues.includes("duplicate_reference") ? read.reference.trim().slice(0, 80) : null;
  const attemptId = await addPaymentAttempt(db, {
    organizationId: input.orgId,
    linkId: link.id,
    provider: "instapay",
    status: "pending_review",
    externalId: reference,
    amount: (read?.amount ?? input.amount ?? Number(link.amount)).toFixed(2),
    senderHandle: sender,
    proofType: image?.contentType ?? null,
    proofBytes: image?.bytes ?? null,
    check: { amount: read?.amount ?? null, receiver: read?.receiver ?? null, sender: read?.sender ?? null, reference: read?.reference ?? null, date: read?.date ?? null, looksEdited: read?.looksEdited, issues, model: read?.model },
  });
  await audit({ organizationId: input.orgId, userId: null, action: "payment.instapay_proof", entity: "payment_link", entityId: link.id, data: { issues } });
  if (ip.config.autoConfirm && read && issues.length === 0) {
    await settle(link, attemptId, "instapay", read.amount!, reference);
    return { id: attemptId, linkId: link.id, status: "confirmed", issues };
  }
  await db.update(schema.paymentLink).set({ status: "pending_review" }).where(and(eq(schema.paymentLink.id, link.id), eq(schema.paymentLink.status, "pending")));
  return { id: attemptId, linkId: link.id, status: "pending_review", issues };
}

/** Staff confirm or reject an InstaPay transfer after checking their bank app. */
export async function reviewInstapay(input: { orgId: string; attemptId: string; approve: boolean; userId: string; reason?: string }) {
  const [att] = await db
    .select()
    .from(schema.paymentAttempt)
    .where(and(eq(schema.paymentAttempt.id, input.attemptId), eq(schema.paymentAttempt.organizationId, input.orgId), eq(schema.paymentAttempt.provider, "instapay")))
    .limit(1);
  if (!att || att.status !== "pending_review") throw new DomainError("not_found");
  const link = await linkById(input.orgId, att.linkId);
  if (!link) throw new DomainError("not_found");
  if (input.approve) {
    await settle(link, att.id, "instapay", Math.max(Number(att.amount), Number(link.amount)), att.externalId, input.userId);
    return;
  }
  await db
    .update(schema.paymentAttempt)
    .set({ status: "rejected", reviewedByUserId: input.userId, reviewedAt: new Date(), rejectReason: input.reason?.slice(0, 200) ?? null })
    .where(eq(schema.paymentAttempt.id, att.id));
  const [other] = await db
    .select({ id: schema.paymentAttempt.id })
    .from(schema.paymentAttempt)
    .where(and(eq(schema.paymentAttempt.linkId, link.id), eq(schema.paymentAttempt.status, "pending_review")))
    .limit(1);
  if (!other && link.status === "pending_review") await db.update(schema.paymentLink).set({ status: "pending" }).where(eq(schema.paymentLink.id, link.id));
  await audit({ organizationId: input.orgId, userId: input.userId, action: "payment.instapay_rejected", entity: "payment_link", entityId: link.id, data: { reason: input.reason } });
}

export async function cancelLink(orgId: string, id: string, userId: string) {
  await db
    .update(schema.paymentLink)
    .set({ status: "cancelled" })
    .where(and(eq(schema.paymentLink.id, id), eq(schema.paymentLink.organizationId, orgId), inArray(schema.paymentLink.status, ["pending", "pending_review"])));
  await audit({ organizationId: orgId, userId, action: "payment.link_cancelled", entity: "payment_link", entityId: id });
}

/* ------------------------------------------------------------- expiry */

/** Worker step: closes expired links, and cancels online bookings whose deposit never came. */
export async function expireLinks() {
  const rows = await db
    .update(schema.paymentLink)
    .set({ status: "expired" })
    .where(and(eq(schema.paymentLink.status, "pending"), lte(schema.paymentLink.expiresAt, new Date())))
    .returning({ id: schema.paymentLink.id, orgId: schema.paymentLink.organizationId, appointmentId: schema.paymentLink.appointmentId, cancel: schema.paymentLink.cancelOnExpiry });
  for (const r of rows) {
    if (!r.cancel || !r.appointmentId) continue;
    const [a] = await db.select({ status: schema.appointment.status }).from(schema.appointment).where(eq(schema.appointment.id, r.appointmentId)).limit(1);
    if (a?.status !== "booked") continue;
    await changeAppointmentStatus(db, { organizationId: r.orgId, userId: null, appointmentId: r.appointmentId, status: "cancelled", reason: "deposit_unpaid" }).catch((e) => console.error("[payments] cancel unpaid", e));
  }
  return rows.length;
}

/* ------------------------------------------------------------- AI secretary */

// The WhatsApp AI secretary (server/secretary) offers payment links and InstaPay checks once this is registered.
setPaymentsAdapter({
  createPaymentLink: (i) => createPaymentLink({ ...i, source: i.source ?? "kechat" }),
  paymentStatus: async (i) => (await paymentStatus(i)) ?? "not_found",
  submitInstapayProof: (i) => submitInstapayProof(i),
});
