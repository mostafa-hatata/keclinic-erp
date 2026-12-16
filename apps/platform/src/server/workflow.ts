import "server-only";
import { and, asc, desc, eq, gte, inArray, isNull, lte, sql } from "drizzle-orm";
import { CASE_SHEET_TEMPLATES, LAB_TESTS, cancellationStats, db, expireOpenContainers, newId, schema, type CaseSection } from "@keclinic/db";
import { audit } from "@/server/audit";

/* ------------------------------------------------------------ settings */

export async function securityFor(orgId: string) {
  const [s] = await db.select().from(schema.securitySetting).where(eq(schema.securitySetting.organizationId, orgId)).limit(1);
  return s ?? { organizationId: orgId, idleMinutes: 30, logRecordViews: true, exportReason: false, patientUploads: true, updatedAt: new Date(0) };
}

export async function printLayoutFor(orgId: string) {
  const [s] = await db.select().from(schema.printLayout).where(eq(schema.printLayout.organizationId, orgId)).limit(1);
  return (
    s ?? {
      organizationId: orgId,
      paper: "A4" as const,
      letterhead: false,
      marginTopMm: 12,
      marginBottomMm: 12,
      showLogo: true,
      showDoctorSignature: true,
      showPatientPhone: false,
      fontScale: 100,
      headerNote: null,
      footerNote: null,
      updatedAt: new Date(0),
    }
  );
}

/** Logs that someone opened a patient's record (HIPAA-style access log), at most once per person per patient every 10 minutes. */
export async function logRecordView(orgId: string, userId: string, patientId: string, where: string) {
  const s = await securityFor(orgId);
  if (!s.logRecordViews) return;
  const [recent] = await db
    .select({ id: schema.auditLog.id })
    .from(schema.auditLog)
    .where(
      and(
        eq(schema.auditLog.organizationId, orgId),
        eq(schema.auditLog.userId, userId),
        eq(schema.auditLog.action, "patient.viewed"),
        eq(schema.auditLog.entityId, patientId),
        gte(schema.auditLog.createdAt, new Date(Date.now() - 10 * 60_000)),
      ),
    )
    .limit(1);
  if (recent) return;
  await audit({ organizationId: orgId, userId, action: "patient.viewed", entity: "patient", entityId: patientId, data: { where } });
}

export async function recordViews(orgId: string, patientId: string, limit = 15) {
  return db
    .select({ at: schema.auditLog.createdAt, name: schema.user.name, data: schema.auditLog.data })
    .from(schema.auditLog)
    .leftJoin(schema.user, eq(schema.user.id, schema.auditLog.userId))
    .where(and(eq(schema.auditLog.organizationId, orgId), eq(schema.auditLog.action, "patient.viewed"), eq(schema.auditLog.entityId, patientId)))
    .orderBy(desc(schema.auditLog.createdAt))
    .limit(limit);
}

/* --------------------------------------------------------- case sheets */

/** Copies the built-in sheets for the clinic's specialties (plus general) once; safe to call on every visit. */
export async function ensureBuiltinSheets(orgId: string, specialties: string[]) {
  const want = CASE_SHEET_TEMPLATES.filter((t) => t.specialty === "general" || specialties.includes(t.specialty));
  if (!want.length) return;
  const services = await db.select({ id: schema.service.id, ar: schema.service.nameAr, en: schema.service.nameEn }).from(schema.service).where(eq(schema.service.organizationId, orgId));
  await db
    .insert(schema.caseSheetTemplate)
    .values(
      want.map((t) => ({
        id: newId("cst"),
        organizationId: orgId,
        builtinKey: t.key,
        name: t.name.ar === t.name.en ? t.name.en : `${t.name.ar} · ${t.name.en}`,
        specialty: t.specialty,
        sections: t.sections,
        serviceIds: services.filter((s) => t.serviceMatch.some((m) => `${s.ar} ${s.en}`.toLowerCase().includes(m.toLowerCase()))).map((s) => s.id),
      })),
    )
    .onConflictDoNothing();
}

export async function sheetTemplates(orgId: string, activeOnly = true) {
  return db
    .select()
    .from(schema.caseSheetTemplate)
    .where(and(eq(schema.caseSheetTemplate.organizationId, orgId), activeOnly ? eq(schema.caseSheetTemplate.active, true) : undefined))
    .orderBy(asc(schema.caseSheetTemplate.specialty), asc(schema.caseSheetTemplate.name));
}

/** Parses the simple line format of a clinic's own template: "section | field | type | options". */
export function parseTemplateLines(text: string): CaseSection[] {
  const sections: CaseSection[] = [];
  const types = new Set(["text", "textarea", "number", "select", "multi", "checkbox", "date"]);
  let n = 0;
  for (const line of text.split(/\r?\n/)) {
    const parts = line.split("|").map((p) => p.trim());
    if (parts.length < 2 || !parts[1]) continue;
    const [secName, fieldName, rawType = "text", rawOpts = ""] = parts;
    const type = (types.has(rawType) ? rawType : "text") as CaseSection["fields"][number]["type"];
    const title = secName || "—";
    let s = sections.find((x) => x.title.ar === title);
    if (!s) {
      s = { key: `s${sections.length + 1}`, title: { ar: title, en: title }, fields: [] };
      sections.push(s);
    }
    const options = rawOpts ? rawOpts.split(/[,،]/).map((o) => o.trim()).filter(Boolean).map((o) => ({ ar: o, en: o })) : undefined;
    s.fields.push({ key: `f${++n}`, label: { ar: fieldName!, en: fieldName! }, type, ...(options?.length ? { options } : {}), ...(/units|وحد|\bml\b|مل/i.test(fieldName!) && type === "number" ? { usesProduct: true } : {}) });
    if (n >= 80) break;
  }
  return sections;
}

/* ------------------------------------------------------------- patient */

/** What the doctor sees first: visits, no-shows, cancellations, balance, allergies, alert. */
export async function patientSnapshot(orgId: string, patientId: string) {
  const [visits, profile, balanceRow, p] = await Promise.all([
    db
      .select({ status: schema.appointment.status, startsAt: schema.appointment.startsAt, changedAt: schema.appointment.updatedAt, reason: schema.appointment.statusReason })
      .from(schema.appointment)
      .where(and(eq(schema.appointment.organizationId, orgId), eq(schema.appointment.patientId, patientId))),
    db.select().from(schema.medicalProfile).where(eq(schema.medicalProfile.patientId, patientId)).limit(1),
    db
      .select({ due: sql<string>`coalesce(sum(${schema.invoice.total} - ${schema.invoice.paid}) filter (where ${schema.invoice.status} <> 'void'), 0)` })
      .from(schema.invoice)
      .where(and(eq(schema.invoice.organizationId, orgId), eq(schema.invoice.patientId, patientId))),
    db.select().from(schema.patient).where(and(eq(schema.patient.id, patientId), eq(schema.patient.organizationId, orgId))).limit(1),
  ]);
  const stats = cancellationStats(visits);
  return { patient: p[0] ?? null, profile: profile[0] ?? null, stats, visits: stats.kept, due: Number(balanceRow[0]?.due ?? 0) };
}

/** Cancellation level for many patients at once (reception cards, booking form). */
export async function cancelLevels(orgId: string, patientIds: string[]) {
  if (!patientIds.length) return new Map<string, ReturnType<typeof cancellationStats>>();
  const rows = await db
    .select({ patientId: schema.appointment.patientId, status: schema.appointment.status, startsAt: schema.appointment.startsAt, changedAt: schema.appointment.updatedAt, reason: schema.appointment.statusReason })
    .from(schema.appointment)
    .where(and(eq(schema.appointment.organizationId, orgId), inArray(schema.appointment.patientId, patientIds), inArray(schema.appointment.status, ["cancelled", "no_show", "completed"])));
  const by = new Map<string, typeof rows>();
  for (const r of rows) by.set(r.patientId, [...(by.get(r.patientId) ?? []), r]);
  return new Map([...by.entries()].map(([id, list]) => [id, cancellationStats(list)]));
}

/* -------------------------------------------------------------- stock */

export async function openVials(orgId: string) {
  await db.transaction((tx) => expireOpenContainers(tx, orgId));
  return db
    .select({ c: schema.openContainer, product: schema.product.name, unit: schema.product.unit, patient: schema.patient.fullName })
    .from(schema.openContainer)
    .innerJoin(schema.product, eq(schema.product.id, schema.openContainer.productId))
    .leftJoin(schema.patient, eq(schema.patient.id, schema.openContainer.patientId))
    .where(and(eq(schema.openContainer.organizationId, orgId), isNull(schema.openContainer.closedAt)))
    .orderBy(asc(schema.openContainer.useBy));
}

export async function wasteSince(orgId: string, since: Date) {
  return db
    .select({
      productId: schema.stockMovement.productId,
      name: schema.product.name,
      unit: schema.product.unit,
      units: sql<string>`-sum(${schema.stockMovement.quantity})`,
      cost: sql<string>`-sum(${schema.stockMovement.quantity} * coalesce(${schema.stockMovement.unitCost}, 0))`,
    })
    .from(schema.stockMovement)
    .innerJoin(schema.product, eq(schema.product.id, schema.stockMovement.productId))
    .where(and(eq(schema.stockMovement.organizationId, orgId), eq(schema.stockMovement.type, "waste"), gte(schema.stockMovement.createdAt, since)))
    .groupBy(schema.stockMovement.productId, schema.product.name, schema.product.unit);
}

/* --------------------------------------------------------------- labs */

export async function ensureLabCatalog(orgId: string) {
  await db
    .insert(schema.labTest)
    .values(
      LAB_TESTS.map((t) => ({
        id: newId("lbt"),
        organizationId: orgId,
        code: t.code,
        name: t.name,
        kind: t.kind,
        panels: t.panels,
        unit: t.unit ?? null,
        refLow: t.low === undefined ? null : String(t.low),
        refHigh: t.high === undefined ? null : String(t.high),
        refText: t.refText ?? null,
        refBySex: t.bySex ?? null,
        specimen: t.specimen ?? null,
        patientInstructions: t.instructions ?? null,
      })),
    )
    .onConflictDoNothing();
}

/** Every earlier result of the same test for a patient, oldest first (for trends). */
export async function labHistory(orgId: string, patientId: string) {
  return db
    .select({ name: schema.labOrderItem.name, value: schema.labOrderItem.value, valueText: schema.labOrderItem.valueText, unit: schema.labOrderItem.unit, flag: schema.labOrderItem.flag, at: schema.labOrderItem.resultAt })
    .from(schema.labOrderItem)
    .where(and(eq(schema.labOrderItem.organizationId, orgId), eq(schema.labOrderItem.patientId, patientId), sql`${schema.labOrderItem.resultAt} is not null`))
    .orderBy(asc(schema.labOrderItem.name), asc(schema.labOrderItem.resultAt));
}

/* ------------------------------------------------------------ reassign */

export async function pendingMoves(orgId: string) {
  const from = sql<string>`(select name from "user" u where u.id = ${schema.appointmentReassign.fromUserId})`;
  const to = sql<string>`(select name from "user" u where u.id = ${schema.appointmentReassign.toUserId})`;
  return db
    .select({ r: schema.appointmentReassign, a: schema.appointment, patient: schema.patient.fullName, phone: schema.patient.phone, fromName: from, toName: to })
    .from(schema.appointmentReassign)
    .innerJoin(schema.appointment, eq(schema.appointment.id, schema.appointmentReassign.appointmentId))
    .innerJoin(schema.patient, eq(schema.patient.id, schema.appointment.patientId))
    .where(eq(schema.appointmentReassign.organizationId, orgId))
    .orderBy(sql`case when ${schema.appointmentReassign.status} = 'pending' then 0 else 1 end`, desc(schema.appointmentReassign.createdAt))
    .limit(150);
}

export async function pendingMoveCount(orgId: string) {
  const [r] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.appointmentReassign)
    .where(and(eq(schema.appointmentReassign.organizationId, orgId), eq(schema.appointmentReassign.status, "pending")));
  return r?.n ?? 0;
}

/** For each booking, which doctors are free then, on leave, or already did that service. */
export async function targetInfo(orgId: string, bookings: { id: string; startsAt: Date; endsAt: Date; serviceId: string | null }[], doctorIds: string[], dayOf: (d: Date) => string) {
  if (!bookings.length || !doctorIds.length) return new Map<string, { userId: string; busy: boolean; onLeave: boolean; doesService: boolean; loadThatDay: number }[]>();
  const min = new Date(Math.min(...bookings.map((b) => b.startsAt.getTime())) - 864e5);
  const max = new Date(Math.max(...bookings.map((b) => b.endsAt.getTime())) + 864e5);
  const [theirs, leave, done] = await Promise.all([
    db
      .select({ p: schema.appointment.providerUserId, s: schema.appointment.startsAt, e: schema.appointment.endsAt })
      .from(schema.appointment)
      .where(and(eq(schema.appointment.organizationId, orgId), inArray(schema.appointment.providerUserId, doctorIds), gte(schema.appointment.startsAt, min), lte(schema.appointment.startsAt, max), sql`${schema.appointment.status} not in ('cancelled','no_show')`)),
    db.select().from(schema.doctorTimeOff).where(and(eq(schema.doctorTimeOff.organizationId, orgId), inArray(schema.doctorTimeOff.userId, doctorIds))),
    db
      .selectDistinct({ p: schema.appointment.providerUserId, s: schema.appointment.serviceId })
      .from(schema.appointment)
      .where(and(eq(schema.appointment.organizationId, orgId), inArray(schema.appointment.providerUserId, doctorIds), eq(schema.appointment.status, "completed"))),
  ]);
  const out = new Map<string, { userId: string; busy: boolean; onLeave: boolean; doesService: boolean; loadThatDay: number }[]>();
  for (const b of bookings) {
    const day = dayOf(b.startsAt);
    out.set(
      b.id,
      doctorIds.map((u) => ({
        userId: u,
        busy: theirs.some((x) => x.p === u && x.s < b.endsAt && x.e > b.startsAt),
        onLeave: leave.some((l) => l.userId === u && l.startsOn <= day && l.endsOn >= day),
        doesService: !!b.serviceId && done.some((d) => d.p === u && d.s === b.serviceId),
        loadThatDay: theirs.filter((x) => x.p === u && dayOf(x.s) === day).length,
      })),
    );
  }
  return out;
}
