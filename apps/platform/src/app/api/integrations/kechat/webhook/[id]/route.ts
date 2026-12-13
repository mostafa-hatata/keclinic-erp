import { and, eq, inArray } from "drizzle-orm";
import { createLead, db, logActivity, markMessage, schema } from "@keclinic/db";
import { e164, verifySignature } from "@/lib/integration-sign";
import { audit } from "@/server/audit";
import { decrypt } from "@/server/integrations/crypto";
import { recordInbound } from "@/server/secretary/inbox";

export const dynamic = "force-dynamic";

/**
 * KeChat -> KeClinic webhooks for one connection. Signed with the secret KeChat gave us
 * (X-KeChat-Signature: sha256=HMAC(secret, timestamp + "." + body)), deduped by X-KeChat-Event-Id.
 * Always answers fast; KeChat retries anything that is not 2xx.
 */
type Payload = {
  type?: string;
  event?: string;
  data?: Record<string, unknown>;
} & Record<string, unknown>;

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const raw = await req.text();
  const [conn] = await db
    .select({ c: schema.integrationConnection, country: schema.clinicSettings.country })
    .from(schema.integrationConnection)
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.integrationConnection.organizationId))
    .where(and(eq(schema.integrationConnection.id, id), eq(schema.integrationConnection.provider, "kechat")))
    .limit(1);
  const secret = conn && conn.c.status !== "disconnected" ? decrypt(conn.c.inboundSecretEnc) : null;
  if (!conn || !secret) return new Response("unknown connection", { status: 404 });
  const ok = verifySignature({ secret, timestamp: req.headers.get("x-kechat-timestamp"), signature: req.headers.get("x-kechat-signature"), body: raw });
  if (!ok) return new Response("bad signature", { status: 401 });

  const eventId = req.headers.get("x-kechat-event-id");
  let p: Payload;
  try {
    p = JSON.parse(raw) as Payload;
  } catch {
    return new Response("bad json", { status: 400 });
  }
  const type = req.headers.get("x-kechat-event") ?? str(p.type) ?? str(p.event) ?? "unknown";
  if (eventId) {
    const fresh = await db.insert(schema.integrationInbound).values({ id: `kechat:${eventId.slice(0, 120)}`, connectionId: id, type }).onConflictDoNothing().returning({ id: schema.integrationInbound.id });
    if (!fresh.length) return Response.json({ ok: true, duplicate: true });
  }

  const orgId = conn.c.organizationId;
  const d = (p.data ?? p) as Record<string, unknown>;
  const contact = (d.contact ?? {}) as Record<string, unknown>;
  const reference = str(d.reference);

  try {
    switch (type) {
      case "message.received": {
        const from = str(d.from) ?? str(contact.phone);
        if (!from) break;
        const phone = e164(from, conn.country);
        const local = phone.startsWith("+20") ? "0" + phone.slice(3) : phone.startsWith("+966") ? "0" + phone.slice(4) : phone;
        const [patient] = await db
          .select({ id: schema.patient.id })
          .from(schema.patient)
          .where(and(eq(schema.patient.organizationId, orgId), inArray(schema.patient.phone, [phone, local])))
          .limit(1);
        const text = str(d.text) ?? str((d.message as Record<string, unknown> | undefined)?.text);
        const media = (d.media ?? d.image ?? (d.message as Record<string, unknown> | undefined)?.media ?? {}) as Record<string, unknown>;
        // AI secretary: stores the message and answers in a few seconds when the clinic has it on
        await recordInbound({ orgId, connectionId: id, phone, text: text ?? "", contactName: str(contact.name) ?? str(d.name), externalId: eventId ?? str(d.id), mediaUrl: str(media.url) }).catch((e) => console.error("[secretary] inbound", e));
        if (patient) {
          if (text) await logActivity(db, { organizationId: orgId, patientId: patient.id, type: "whatsapp", body: text.slice(0, 1000) });
          break;
        }
        const referral = (d.referral ?? {}) as Record<string, unknown>;
        const utm: Record<string, string> = {};
        for (const k of ["ctwa_clid", "source_id", "source_url"]) if (str(referral[k])) utm[k] = str(referral[k])!.slice(0, 300);
        const kp = text?.match(/KP-[A-Z0-9]{6,12}/)?.[0];
        if (kp) utm.kp_ref = kp;
        await createLead(db, { organizationId: orgId, fullName: str(contact.name) ?? str(d.name) ?? phone, phone, source: "whatsapp", message: text?.slice(0, 1000) ?? null, utm: Object.keys(utm).length ? utm : null });
        break;
      }
      case "message.delivered":
      case "message.read":
        if (reference?.startsWith("msg_")) await markMessage(db, reference, "delivered");
        else if (reference?.startsWith("wam_")) await db.update(schema.waMessage).set({ status: type === "message.read" ? "read" : "delivered" }).where(and(eq(schema.waMessage.id, reference), eq(schema.waMessage.organizationId, orgId)));
        break;
      case "message.failed":
        if (reference?.startsWith("msg_")) await markMessage(db, reference, "failed", { error: (str(d.error) ?? "failed").slice(0, 300) });
        else if (reference?.startsWith("wam_")) await db.update(schema.waMessage).set({ status: "failed", error: (str(d.error) ?? "failed").slice(0, 300) }).where(and(eq(schema.waMessage.id, reference), eq(schema.waMessage.organizationId, orgId)));
        break;
      case "contact.opted_out":
        await audit({ organizationId: orgId, userId: null, action: "whatsapp.opted_out", entity: "contact", entityId: str(d.phone) ?? str(contact.phone), data: { connectionId: id } });
        break;
      default:
        // message.sent, button.clicked (KeChat's flows call our API for bookings), anything new
        break;
    }
  } catch (e) {
    console.error("[kechat webhook]", type, e);
    if (eventId) await db.delete(schema.integrationInbound).where(eq(schema.integrationInbound.id, `kechat:${eventId.slice(0, 120)}`)).catch(() => null);
    return new Response("error", { status: 500 });
  }
  return Response.json({ ok: true });
}
