import assert from "node:assert/strict";
import { test } from "node:test";
import { nextAttempt, pickAttribution, toKePixelEvent } from "./kepixel-map";

const base = { eventId: "iev_1", occurredAt: new Date("2026-12-10T10:00:00Z"), country: "EG" as const, consent: true, phone: "01001234567" };

test("maps KeClinic events to KePixel names", () => {
  assert.equal(toKePixelEvent({ ...base, type: "lead.created" })?.event_name, "lead");
  assert.equal(toKePixelEvent({ ...base, type: "appointment.created" })?.event_name, "appointment_booked");
  assert.equal(toKePixelEvent({ ...base, type: "appointment.completed" })?.event_name, "appointment_attended");
  assert.equal(toKePixelEvent({ ...base, type: "appointment.no_show" })?.event_name, "no_show");
  assert.equal(toKePixelEvent({ ...base, type: "invoice.paid", value: 1500, currency: "EGP", invoiceId: "inv_1" })?.order_id, "inv_1");
  assert.equal(toKePixelEvent({ ...base, type: "appointment.updated" }), null);
});

test("hashes identity, keeps only known click ids, and carries consent", () => {
  const e = toKePixelEvent({ ...base, type: "lead.created", consent: false, email: " A@B.com ", utm: { fbclid: "x", utm_campaign: "botox", secret: "no", ScCid: "snap" } })!;
  assert.equal(e.consent, "denied");
  assert.match(String(e.user_data.ph), /^[0-9a-f]{64}$/);
  assert.match(String(e.user_data.em), /^[0-9a-f]{64}$/);
  assert.deepEqual(e.attribution, { fbclid: "x", utm_campaign: "botox", sc_click_id: "snap" });
  assert.deepEqual(pickAttribution(null), {});
  const appt = toKePixelEvent({ ...base, type: "appointment.created", service: "Botox", doctor: "Dr. X", source: "whatsapp" })!;
  assert.ok(!("service" in appt) && !("doctor" in appt) && !("source" in appt));
});

test("retries back off like KeChat's schedule, then stop", () => {
  const now = 0;
  assert.equal(nextAttempt(1, now)!.getTime(), 60_000);
  assert.equal(nextAttempt(8, now)!.getTime(), 86_400_000);
  assert.equal(nextAttempt(9, now), null);
});
