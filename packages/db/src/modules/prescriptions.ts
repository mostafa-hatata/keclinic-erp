import { randomBytes } from "node:crypto";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { newId } from "../ids";
import { medicalEntry, prescription } from "../schema";
import type { RxLine } from "../schema-care";
import { nextNumber, type Conn } from "./common";

/** Short public code for the prescription QR (no look-alike characters). */
export function prescriptionCode(): string {
  const abc = "23456789abcdefghjkmnpqrstuvwxyz";
  return Array.from(randomBytes(12), (b) => abc[b % abc.length]).join("");
}

export type IssueRxInput = {
  organizationId: string;
  patientId: string;
  /** The doctor; null when issued by an integration */
  userId: string | null;
  lines: RxLine[];
  notes?: string | null;
  /** YYYY-MM-DD follow-up date, becomes a recall */
  followUp?: string | null;
  appointmentId?: string | null;
  /** manual | voice | ai | api */
  source?: string;
};

/**
 * Issues a prescription: the medicine lines in the medical record plus the
 * numbered record with its QR code. Used by the doctor's form and by voice/AI dictation.
 * The caller checks permissions, the patient's clinic and allergies.
 */
export async function issuePrescription(db: Conn, input: IssueRxInput): Promise<{ id: string; rxId: string; code: string; number: number }> {
  if (input.lines.length === 0) throw new Error("empty_rx");
  const rxId = newId("rx");
  const now = new Date();
  return db.transaction(async (tx) => {
    await tx.insert(medicalEntry).values(
      input.lines.map((l, i) => ({
        id: newId("med"),
        organizationId: input.organizationId,
        patientId: input.patientId,
        appointmentId: input.appointmentId ?? null,
        specialty: "general",
        kind: "prescription" as const,
        title: l.drug,
        notes: i === 0 ? (input.notes ?? null) : null,
        data: { rxId, dose: l.dose, frequency: l.frequency, duration: l.duration, line: i },
        occurredAt: now,
        nextDueOn: i === 0 ? (input.followUp ?? null) : null,
        providerUserId: input.userId,
        createdByUserId: input.userId,
      })),
    );
    const number = await nextNumber(tx, input.organizationId, "prescription");
    const id = newId("rxp");
    const code = prescriptionCode();
    await tx.insert(prescription).values({
      id,
      organizationId: input.organizationId,
      patientId: input.patientId,
      rxId,
      number,
      code,
      appointmentId: input.appointmentId ?? null,
      issuedByUserId: input.userId,
      items: input.lines,
      source: input.source ?? "manual",
      issuedAt: now,
    });
    return { id, rxId, code, number };
  });
}

/** The QR record of a prescription; created on first use for sheets written before QR codes existed. */
export async function ensurePrescription(db: Conn, organizationId: string, patientId: string, rxId: string) {
  const find = () =>
    db
      .select()
      .from(prescription)
      .where(and(eq(prescription.organizationId, organizationId), eq(prescription.rxId, rxId), eq(prescription.patientId, patientId)))
      .limit(1);
  const [found] = await find();
  if (found) return found;
  const lines = await db
    .select()
    .from(medicalEntry)
    .where(
      and(
        eq(medicalEntry.organizationId, organizationId),
        eq(medicalEntry.patientId, patientId),
        eq(medicalEntry.kind, "prescription"),
        isNull(medicalEntry.voidedAt),
        sql`${medicalEntry.data}->>'rxId' = ${rxId}`,
      ),
    )
    .orderBy(asc(sql`(${medicalEntry.data}->>'line')::int`));
  if (lines.length === 0) return null;
  const items: RxLine[] = lines.map((l) => {
    const d = l.data as { dose?: string; frequency?: string; duration?: string };
    return Object.fromEntries(Object.entries({ drug: l.title, dose: d.dose, frequency: d.frequency, duration: d.duration }).filter(([, v]) => v)) as RxLine;
  });
  await db.transaction(async (tx) => {
    const number = await nextNumber(tx, organizationId, "prescription");
    await tx
      .insert(prescription)
      .values({
        id: newId("rxp"),
        organizationId,
        patientId,
        rxId,
        number,
        code: prescriptionCode(),
        appointmentId: lines[0]!.appointmentId,
        issuedByUserId: lines[0]!.providerUserId,
        items,
        issuedAt: lines[0]!.occurredAt,
      })
      .onConflictDoNothing();
  });
  const [made] = await find();
  return made ?? null;
}
