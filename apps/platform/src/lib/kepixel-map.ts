/**
 * Maps KeClinic outbox events to KePixel partner events (pure, unit tested).
 * KePixel forwards them to Meta, Google, TikTok and Snap; we only describe what happened.
 */
import { hashEmail, hashPhone } from "./integration-sign";

export type KePixelEventName = "lead" | "appointment_booked" | "appointment_attended" | "purchase" | "appointment_cancelled" | "no_show";

export const KEPIXEL_EVENT: Record<string, KePixelEventName | undefined> = {
  "lead.created": "lead",
  "appointment.created": "appointment_booked",
  "appointment.completed": "appointment_attended",
  "appointment.cancelled": "appointment_cancelled",
  "appointment.no_show": "no_show",
  "invoice.paid": "purchase",
};

/** Click ids and UTMs KePixel understands; anything else in the lead's utm is dropped. */
const ATTRIBUTION_KEYS = ["fbc", "fbp", "fbclid", "gclid", "gbraid", "wbraid", "ttclid", "sc_click_id", "ScCid", "ctwa_clid", "kp_ref", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];

export function pickAttribution(utm: Record<string, unknown> | null | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!utm) return out;
  for (const k of ATTRIBUTION_KEYS) {
    const v = utm[k];
    if (typeof v === "string" && v) out[k === "ScCid" ? "sc_click_id" : k] = v.slice(0, 500);
  }
  return out;
}

export interface MapInput {
  eventId: string;
  type: string;
  occurredAt: Date;
  country: "EG" | "SA";
  consent: boolean;
  phone: string | null;
  email?: string | null;
  patientId?: string | null;
  leadId?: string | null;
  appointmentId?: string | null;
  invoiceId?: string | null;
  value?: number | null;
  currency?: string | null;
  service?: string | null;
  doctor?: string | null;
  source?: string | null;
  utm?: Record<string, unknown> | null;
}

export function toKePixelEvent(i: MapInput) {
  const name = KEPIXEL_EVENT[i.type];
  if (!name) return null;
  const user_data: Record<string, unknown> = { external_id: i.patientId ?? i.leadId ?? undefined };
  if (i.phone) user_data.ph = hashPhone(i.phone, i.country);
  if (i.email) user_data.em = hashEmail(i.email);
  return {
    event_id: i.eventId,
    event_name: name,
    occurred_at: i.occurredAt.toISOString(),
    consent: i.consent ? "granted" : "denied",
    user_data,
    attribution: pickAttribution(i.utm),
    lead_id: i.leadId ?? undefined,
    patient_id: i.patientId ?? undefined,
    appointment_id: i.appointmentId ?? undefined,
    order_id: i.invoiceId ?? undefined,
    value: i.value ?? undefined,
    currency: i.currency ?? undefined,
    // service, doctor and source are never sent: free text near a clinic visit can reveal health information.
  };
}

/** Retry delays after a failed delivery, in seconds (same schedule KeChat uses). */
export const RETRY_DELAYS = [60, 300, 900, 3600, 10800, 21600, 43200, 86400];
export function nextAttempt(attempts: number, now = Date.now()): Date | null {
  const d = RETRY_DELAYS[attempts - 1];
  return d === undefined ? null : new Date(now + d * 1000);
}
