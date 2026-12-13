import { ApiError, body, json, withApi } from "@/server/integrations/api";
import { createPaymentLink, linkJson } from "@/server/payments/links";

export const dynamic = "force-dynamic";

const PURPOSES = ["deposit", "package", "balance", "custom"] as const;

/**
 * Creates a payment link the patient opens to pay (card, wallet, installments, Fawry, InstaPay).
 * { purpose, appointment_id?, patient_id?, invoice_id?, package_id?, amount?, description?, hours? }
 * A second deposit link for the same visit returns the open one.
 */
export const POST = withApi(async (req, ctx) => {
  const b = await body<Record<string, unknown>>(req);
  const purpose = String(b.purpose ?? "deposit") as (typeof PURPOSES)[number];
  if (!PURPOSES.includes(purpose)) throw new ApiError("invalid_purpose", "purpose is deposit, package, balance or custom.");
  const str = (k: string) => (typeof b[k] === "string" && (b[k] as string).trim() ? (b[k] as string).trim().slice(0, 200) : undefined);
  const num = (k: string) => (b[k] === undefined || b[k] === null ? undefined : Number(b[k]));
  const amount = num("amount");
  if (amount !== undefined && !(amount > 0)) throw new ApiError("invalid_amount", "amount must be a positive number.");
  const link = await createPaymentLink({
    orgId: ctx.orgId,
    purpose,
    appointmentId: str("appointment_id"),
    patientId: str("patient_id"),
    invoiceId: str("invoice_id"),
    packageId: str("package_id"),
    amount,
    description: str("description"),
    hours: num("hours"),
    source: ctx.connectionId ? "kechat" : "api",
  });
  return json(await linkJson(ctx.orgId, link.id), 201);
});
