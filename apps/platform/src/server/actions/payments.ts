"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, DomainError, schema } from "@keclinic/db";
import type { PaymentAccountConfig, PaymentProvider } from "@keclinic/db/schema";
import { PROVIDERS_BY_COUNTRY, type Country } from "@/lib/payments";
import { audit } from "@/server/audit";
import { saveAccount, savePaymentRules } from "@/server/payments/accounts";
import { cancelLink, createPaymentLink, reviewInstapay, startFawry, startPaymob, submitInstapayProof } from "@/server/payments/links";
import { ProviderError } from "@/server/payments/providers";
import { findOrCreatePatient, normalizePhone } from "@/server/portal";
import { requirePermission } from "@/server/tenant";
import { publicClinic } from "@/server/booking";
import { paymentRules } from "@/server/payments/accounts";
import type { ActionResult } from "./clinic";

export type PayResult = { ok: true; url?: string; status?: string } | { ok: false; error: string } | null;

const code = (e: unknown) => (e instanceof DomainError || e instanceof ProviderError ? e.code : (console.error("[payments]", e), "default"));
const tokenOk = (t: string) => /^[A-Za-z0-9_-]{16,40}$/.test(t);

/* ------------------------------------------------------------ patient side (public) */

export async function payWithPaymob(_: PayResult, form: FormData): Promise<PayResult> {
  const token = String(form.get("token") ?? "");
  if (!tokenOk(token)) return { ok: false, error: "not_found" };
  let url: string;
  try {
    url = await startPaymob(token);
  } catch (e) {
    return { ok: false, error: code(e) };
  }
  redirect(url);
}

export async function payWithFawry(_: PayResult, form: FormData): Promise<PayResult> {
  const token = String(form.get("token") ?? "");
  if (!tokenOk(token)) return { ok: false, error: "not_found" };
  try {
    await startFawry(token);
  } catch (e) {
    return { ok: false, error: code(e) };
  }
  redirect(`/pay/${token}?m=fawry`);
}

const MAX = 3 * 1024 * 1024;

export async function sendInstapayProof(_: PayResult, form: FormData): Promise<PayResult> {
  const token = String(form.get("token") ?? "");
  const sender = String(form.get("sender") ?? "").trim();
  const file = form.get("file");
  if (!tokenOk(token)) return { ok: false, error: "not_found" };
  if (sender.length < 3 || sender.length > 80) return { ok: false, error: "invalid" };
  let image: { bytes: Buffer; contentType: string } | undefined;
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX) return { ok: false, error: "too_large" };
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return { ok: false, error: "invalid" };
    image = { bytes: Buffer.from(await file.arrayBuffer()), contentType: file.type };
  }
  if (!image) return { ok: false, error: "invalid" };
  const [l] = await db.select({ orgId: schema.paymentLink.organizationId }).from(schema.paymentLink).where(eq(schema.paymentLink.token, token)).limit(1);
  if (!l) return { ok: false, error: "not_found" };
  try {
    await submitInstapayProof({ orgId: l.orgId, token, senderHandle: sender, image });
  } catch (e) {
    return { ok: false, error: code(e) };
  }
  redirect(`/pay/${token}`);
}

/** Booking page: a patient buys one of the clinic's packages online. */
export async function buyPackageOnline(_: PayResult, form: FormData): Promise<PayResult> {
  const p = z
    .object({
      slug: z.string().min(3).max(60),
      packageId: z.string().min(1).max(64),
      name: z.string().trim().min(2).max(120),
      phone: z.string().trim().regex(/^\+?[\d\s-]{8,20}$/),
      website: z.string().max(0).optional(),
    })
    .safeParse(Object.fromEntries(form));
  if (!p.success) return { ok: false, error: "invalid" };
  const clinic = await publicClinic(p.data.slug);
  if (!clinic?.open || !(await paymentRules(clinic.id)).sellPackagesOnline) return { ok: false, error: "not_found" };
  let url: string;
  try {
    const patient = await findOrCreatePatient(clinic.id, p.data.name, normalizePhone(p.data.phone), "online");
    const link = await createPaymentLink({ orgId: clinic.id, purpose: "package", packageId: p.data.packageId, patientId: patient.id, source: "booking" });
    url = `/pay/${link.token}`;
  } catch (e) {
    return { ok: false, error: code(e) };
  }
  redirect(url);
}

/* ------------------------------------------------------------ clinic side */

const PAGE = "/finance/online";

export async function createLinkAction(_: PayResult, form: FormData): Promise<PayResult> {
  const ctx = await requirePermission("billing", "collect");
  const p = z
    .object({
      purpose: z.enum(["deposit", "package", "balance", "custom"]),
      patientId: z.string().max(64).optional(),
      phone: z.string().trim().max(20).optional(),
      name: z.string().trim().max(120).optional(),
      packageId: z.string().max(64).optional(),
      invoiceNo: z.coerce.number().int().positive().optional(),
      amount: z.coerce.number().positive().max(1_000_000).optional(),
      description: z.string().trim().max(200).optional(),
      hours: z.coerce.number().positive().max(720).optional(),
    })
    .safeParse(Object.fromEntries([...form.entries()].filter(([, v]) => v !== "")));
  if (!p.success) return { ok: false, error: "invalid" };
  const d = p.data;
  try {
    let patientId = d.patientId;
    let invoiceId: string | undefined;
    if (d.purpose === "balance") {
      const [inv] = await db.select({ id: schema.invoice.id, patientId: schema.invoice.patientId }).from(schema.invoice).where(and(eq(schema.invoice.organizationId, ctx.orgId), eq(schema.invoice.number, d.invoiceNo ?? -1))).limit(1);
      if (!inv) return { ok: false, error: "not_found" };
      invoiceId = inv.id;
      patientId = inv.patientId;
    }
    if (!patientId && d.phone) {
      const phone = normalizePhone(d.phone);
      const [found] = await db.select({ id: schema.patient.id }).from(schema.patient).where(and(eq(schema.patient.organizationId, ctx.orgId), eq(schema.patient.phone, phone))).limit(1);
      patientId = found?.id ?? (d.name && d.name.length >= 2 ? (await findOrCreatePatient(ctx.orgId, d.name, phone, "walk_in")).id : undefined);
    }
    if (!patientId) return { ok: false, error: "no_patient" };
    const link = await createPaymentLink({ orgId: ctx.orgId, purpose: d.purpose, patientId, invoiceId, packageId: d.packageId, amount: d.purpose === "package" ? undefined : d.amount, description: d.description, hours: d.hours, userId: ctx.user.id });
    revalidatePath(PAGE);
    return { ok: true, url: link.url };
  } catch (e) {
    return { ok: false, error: code(e) };
  }
}

/** From a patient's page or an appointment: makes (or reuses) a link and opens Online payments with it. */
export async function quickLinkAction(form: FormData) {
  const ctx = await requirePermission("billing", "collect");
  const purpose = String(form.get("purpose") ?? "deposit") as "deposit" | "balance";
  const appointmentId = String(form.get("appointmentId") ?? "") || undefined;
  const invoiceId = String(form.get("invoiceId") ?? "") || undefined;
  let to = PAGE;
  try {
    const link = await createPaymentLink({ orgId: ctx.orgId, purpose, appointmentId, invoiceId, userId: ctx.user.id });
    to = `${PAGE}?link=${link.id}`;
  } catch (e) {
    to = `${PAGE}?e=${code(e)}`;
  }
  redirect(to);
}

export async function reviewAction(form: FormData) {
  const ctx = await requirePermission("billing", "collect");
  const id = String(form.get("attemptId") ?? "");
  const approve = form.get("approve") === "1";
  let e = "";
  try {
    await reviewInstapay({ orgId: ctx.orgId, attemptId: id, approve, userId: ctx.user.id, reason: String(form.get("reason") ?? "") || undefined });
  } catch (err) {
    e = code(err);
  }
  revalidatePath(PAGE);
  redirect(e ? `${PAGE}?e=${e}` : PAGE);
}

export async function cancelLinkAction(form: FormData) {
  const ctx = await requirePermission("billing", "collect");
  await cancelLink(ctx.orgId, String(form.get("id") ?? ""), ctx.user.id);
  revalidatePath(PAGE);
}

/* ------------------------------------------------------------ settings */

const SETTINGS = "/integrations/payments";

export async function savePaymentAccount(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("settings", "update");
  const provider = String(form.get("provider") ?? "") as PaymentProvider;
  if (!PROVIDERS_BY_COUNTRY[ctx.settings.country as Country].includes(provider)) return { ok: false, error: "invalid" };
  const s = (k: string, max = 300) => String(form.get(k) ?? "").trim().slice(0, max);
  const enabled = form.get("enabled") === "on";
  let config: PaymentAccountConfig = {};
  let secrets: Record<string, string> = {};
  if (provider === "paymob") {
    const ids = s("integrationIds")
      .split(/[\s,،]+/)
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0)
      .slice(0, 20);
    config = { publicKey: s("publicKey"), integrationIds: ids };
    secrets = { secretKey: s("secretKey", 500), hmacSecret: s("hmacSecret", 500) };
    if (enabled && config.publicKey && !/^[a-z]{2,4}_pk_/.test(config.publicKey)) return { ok: false, error: "invalid" };
  } else if (provider === "fawry") {
    config = { merchantCode: s("merchantCode", 80), sandbox: form.get("sandbox") === "on" };
    secrets = { secureKey: s("secureKey", 200) };
  } else {
    const ipa = s("ipa", 80).toLowerCase();
    const link = s("link", 300);
    if (ipa && !/^[a-z0-9._-]+@instapay$/.test(ipa)) return { ok: false, error: "invalid" };
    if (link && !/^https:\/\//.test(link)) return { ok: false, error: "invalid" };
    config = { ipa: ipa || undefined, phone: s("phone", 20) || undefined, accountName: s("accountName", 80) || undefined, link: link || undefined, autoConfirm: form.get("autoConfirm") === "on" };
  }
  await saveAccount({ orgId: ctx.orgId, userId: ctx.user.id, provider, enabled, config, secrets });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "payment.settings", entity: "payment_account", entityId: provider, data: { enabled } });
  revalidatePath(SETTINGS);
  return { ok: true };
}

export async function saveRulesAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("settings", "update");
  const p = z
    .object({
      depositMode: z.enum(["none", "fixed", "percent"]),
      depositValue: z.coerce.number().min(0).max(1_000_000).default(0),
      bookingLinkHours: z.coerce.number().min(0.25).max(72).default(2),
      linkHours: z.coerce.number().min(1).max(720).default(24),
    })
    .safeParse(Object.fromEntries(form));
  if (!p.success || (p.data.depositMode === "percent" && p.data.depositValue > 100)) return { ok: false, error: "invalid" };
  await savePaymentRules(ctx.orgId, { ...p.data, cancelUnpaid: form.get("cancelUnpaid") === "on", sellPackagesOnline: form.get("sellPackagesOnline") === "on" });
  revalidatePath(SETTINGS);
  return { ok: true };
}
