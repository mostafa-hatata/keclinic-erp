import "server-only";
// registers the payments adapter (payment links, InstaPay) with the secretary
import "@/server/payments/links";
import { and, eq } from "drizzle-orm";
import { createLead, createTask, db, schema } from "@keclinic/db";
import { addDays, todayIn } from "@/lib/time";
import type { ApiContext } from "@/server/integrations/api";
import {
  availability,
  availableDays,
  cancelAppointment,
  confirmAppointment,
  createAppointment,
  rescheduleAppointment,
  upcomingForPhone,
} from "@/server/integrations/booking-api";
import { payments } from "./payments";

/**
 * What the AI's tools do. Every call is scoped to one clinic and one WhatsApp number:
 * the AI can only see and change that number's own appointments. In test mode (the in-app
 * tester) reads are real and writes are simulated.
 */
export type ToolScope = {
  ctx: ApiContext;
  conversationId: string;
  phone: string;
  patientId: string | null;
  test: boolean;
  handoffUserId: string | null;
  openFollowupId: string | null;
  onHandoff: (reason: string, urgent: boolean) => Promise<void>;
  onPatient: (patientId: string) => Promise<void>;
};

type Slot = { doctor_id: string; starts_at: string; local_time: string };

/** Simulated bookings of the in-app tester, per test conversation (memory only). */
const testBookings = new Map<string, { id: string; service_id: string; starts_at: string; local_time?: string; status: string }[]>();

const s = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export function toolHandler(scope: ToolScope) {
  const { ctx } = scope;
  const own = async (id: string) => {
    if (scope.test) {
      const b = testBookings.get(scope.conversationId)?.find((x) => x.id === id);
      if (!b) throw new Error("appointment_not_found: use an id from my_appointments");
      return b;
    }
    const list = await upcomingForPhone(ctx, scope.phone);
    const a = list.find((x) => x?.id === id);
    if (!a) throw new Error("appointment_not_found: use an id from my_appointments (only this number's upcoming bookings)");
    return a;
  };

  return async (name: string, input: Record<string, unknown>): Promise<unknown> => {
    switch (name) {
      case "find_slots": {
        const serviceId = s(input.service_id);
        const doctorId = s(input.doctor_id) || "any";
        let date = s(input.date);
        if (!date) {
          const days = await availableDays(ctx, { serviceId, doctorId, days: 10 });
          const first = days.days[0]?.date;
          if (!first) return { days: [], note: "No free times in the next 10 days. Offer to hand off to the front desk." };
          date = first;
          const day = await availability(ctx, { serviceId, doctorId, date });
          return { days: days.days.slice(0, 6), first_day: { date, slots: thin(day.slots) } };
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("date must be YYYY-MM-DD");
        if (date < todayIn(ctx.timezone) || date > addDays(todayIn(ctx.timezone), 90)) return { date, slots: [], note: "Pick a date from today to 90 days ahead." };
        const day = await availability(ctx, { serviceId, doctorId, date });
        return { date, slots: thin(day.slots), note: day.slots.length ? undefined : "No free times that day. Try find_slots without a date." };
      }
      case "book_appointment": {
        const body = { phone: scope.phone, name: s(input.patient_name) || null, service_id: s(input.service_id), starts_at: s(input.starts_at), doctor_id: s(input.doctor_id) || "any", source: "whatsapp_ai" };
        if (scope.test) {
          await availability(ctx, { serviceId: body.service_id, doctorId: body.doctor_id, date: body.starts_at.slice(0, 10) });
          const b = { id: `test_${Date.now().toString(36)}`, service_id: body.service_id, starts_at: body.starts_at, status: "booked" };
          testBookings.set(scope.conversationId, [...(testBookings.get(scope.conversationId) ?? []), b]);
          return { ...b, test: "simulated, nothing saved" };
        }
        const a = await createAppointment(ctx, body);
        await scope.onPatient(a.patient.id);
        return a;
      }
      case "my_appointments": {
        if (scope.test) return { appointments: testBookings.get(scope.conversationId) ?? [] };
        const list = await upcomingForPhone(ctx, scope.phone);
        return { appointments: list.map((a) => a && { id: a.id, status: a.status, local_date: a.local_date, local_time: a.local_time, doctor: a.doctor?.name ?? null, service: a.service?.name_ar ?? a.service?.name_en ?? null, price: a.price, currency: a.currency }) };
      }
      case "confirm_appointment": {
        const id = s(input.appointment_id);
        const b = await own(id);
        if (scope.test) return { ...b, status: "confirmed", test: "simulated" };
        return confirmAppointment(ctx, id);
      }
      case "cancel_appointment": {
        const id = s(input.appointment_id);
        const b = await own(id);
        if (scope.test) return { ...b, status: "cancelled", test: "simulated" };
        return cancelAppointment(ctx, id, `whatsapp_ai: ${s(input.reason)}`);
      }
      case "reschedule_appointment": {
        const id = s(input.appointment_id);
        const b = await own(id);
        if (scope.test) return { ...b, starts_at: s(input.starts_at), status: "booked", test: "simulated" };
        return rescheduleAppointment(ctx, id, { starts_at: s(input.starts_at), doctor_id: s(input.doctor_id) || undefined });
      }
      case "hand_off": {
        await scope.onHandoff(s(input.reason).slice(0, 300) || "Patient needs a person", input.urgent === true);
        return { ok: true, note: "A person from the clinic will answer. Tell the patient kindly; don't promise an exact time." };
      }
      case "flag_followup": {
        if (!scope.openFollowupId) return { ok: false, note: "No open follow-up for this patient." };
        const status = ["ok", "concern", "urgent"].includes(s(input.status)) ? s(input.status) : "concern";
        const summary = s(input.summary).slice(0, 400);
        const [f] = await db
          .update(schema.followupSend)
          .set({ replyFlag: status, replySummary: summary, repliedAt: new Date() })
          .where(and(eq(schema.followupSend.id, scope.openFollowupId), eq(schema.followupSend.organizationId, ctx.orgId)))
          .returning();
        if (f && status !== "ok" && !scope.test) {
          await createTask(db, {
            organizationId: ctx.orgId,
            title: `${status === "urgent" ? "🔴 " : "🟠 "}Follow-up: ${summary}`.slice(0, 200),
            dueAt: new Date(),
            type: "follow_up",
            patientId: f.patientId,
            assignedUserId: f.doctorUserId,
          });
        }
        return { ok: true };
      }
      case "send_payment_link": {
        const p = payments();
        if (!p) throw new Error("payments_not_available: hand off to the front desk");
        if (scope.test) return { url: "https://pay.example/test", amount: 0, test: "simulated" };
        const appointmentId = s(input.appointment_id) || undefined;
        if (appointmentId) await own(appointmentId);
        const purpose = (["deposit", "package", "balance"].includes(s(input.purpose)) ? s(input.purpose) : "deposit") as "deposit" | "package" | "balance";
        return p.createPaymentLink({ orgId: ctx.orgId, appointmentId, patientId: scope.patientId ?? undefined, purpose, source: "kechat" });
      }
      case "submit_instapay_proof": {
        const p = payments();
        if (!p) throw new Error("payments_not_available: hand off to the front desk");
        const appointmentId = s(input.appointment_id) || undefined;
        if (appointmentId && !scope.test) await own(appointmentId);
        let imageUrl: string | undefined;
        const mid = s(input.image_message_id);
        if (mid) {
          const [m] = await db
            .select({ body: schema.waMessage.body })
            .from(schema.waMessage)
            .where(and(eq(schema.waMessage.id, mid), eq(schema.waMessage.conversationId, scope.conversationId)))
            .limit(1);
          imageUrl = m?.body.match(/https?:\/\/\S+/)?.[0];
        }
        if (scope.test) return { id: "test", status: "pending_review", test: "simulated" };
        return p.submitInstapayProof({ orgId: ctx.orgId, appointmentId, amount: Number(input.amount) || 0, senderHandle: s(input.sender_handle).slice(0, 120), imageUrl });
      }
      default:
        throw new Error(`unknown tool ${name}`);
    }
  };
}

/** At most 12 times, spread over the day, so the reply stays short. */
function thin(slots: Slot[]) {
  const pick = slots.length <= 12 ? slots : slots.filter((_, i) => i % Math.ceil(slots.length / 12) === 0);
  return pick.map((x) => ({ doctor_id: x.doctor_id, starts_at: x.starts_at, local_time: x.local_time }));
}

/** An unknown number asked for a person: make sure the CRM has them as a lead. */
export async function leadFor(orgId: string, phone: string, name: string | null, text: string | null) {
  return createLead(db, { organizationId: orgId, fullName: name ?? phone, phone, source: "whatsapp", message: text?.slice(0, 1000) ?? null, utm: null });
}
