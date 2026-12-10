/**
 * CRM domain logic. Pages and integrations call these; nothing here knows about
 * HTTP or the UI. Integrations (WhatsApp inbox, website forms, ad pixels) push
 * leads with createLead() and deliver queued messages with markMessage().
 */
import { and, desc, eq, gt, inArray, isNull, notInArray, or, sql } from "drizzle-orm";
import type { DB } from "../client";
import { newId } from "../ids";
import type { Conn } from "../modules/common";
import { DomainError } from "../modules/money";
import {
  appointment,
  clinicSettings,
  crmActivity,
  crmCampaign,
  crmLead,
  crmMessage,
  crmRecall,
  crmRecallRule,
  crmTask,
  patient,
  patientPackage,
  payment,
  service,
} from "../schema";
import { normalizePhone, recallTemplatesFor, renderTemplate, type LeadStage, type SegmentFilters } from "./templates";

export * from "./templates";

/* ================================================================ leads */

export interface CreateLeadInput {
  organizationId: string;
  fullName: string;
  phone: string;
  email?: string | null;
  gender?: "female" | "male" | null;
  source?: string | null;
  campaignId?: string | null;
  /** utm_source / utm_medium / utm_campaign / fbclid... from the website or ads */
  utm?: Record<string, string> | null;
  specialty?: string | null;
  serviceId?: string | null;
  value?: number | null;
  ownerUserId?: string | null;
  message?: string | null;
  notes?: string | null;
  userId?: string | null;
  /** Create a "call back" task due in this many minutes (default 30; null for none) */
  followUpInMinutes?: number | null;
}

/**
 * Adds a lead, or returns the open lead with the same phone (and logs that they
 * came back through another channel). Links it to a campaign by id or utm_campaign,
 * and to an existing patient with the same phone.
 */
export async function createLead(db: DB, input: CreateLeadInput): Promise<{ id: string; created: boolean }> {
  const phone = normalizePhone(input.phone);
  if (phone.replace("+", "").length < 6) throw new DomainError("invalid_phone");
  const name = input.fullName.trim() || phone;
  return db.transaction(async (tx) => {
    const [open] = await tx
      .select({ id: crmLead.id })
      .from(crmLead)
      .where(and(eq(crmLead.organizationId, input.organizationId), eq(crmLead.phone, phone), notInArray(crmLead.stage, ["converted", "lost"])))
      .limit(1);
    if (open) {
      await tx.insert(crmActivity).values({
        id: newId("act"),
        organizationId: input.organizationId,
        leadId: open.id,
        type: "system",
        body: input.message ?? null,
        data: { event: "lead.repeat", source: input.source ?? null, utm: input.utm ?? null },
        userId: input.userId ?? null,
      });
      await tx.update(crmLead).set({ lastContactAt: new Date() }).where(eq(crmLead.id, open.id));
      return { id: open.id, created: false };
    }

    let campaignId = input.campaignId ?? null;
    if (campaignId) {
      const [c] = await tx.select({ id: crmCampaign.id }).from(crmCampaign).where(and(eq(crmCampaign.id, campaignId), eq(crmCampaign.organizationId, input.organizationId)));
      campaignId = c?.id ?? null;
    } else if (input.utm?.utm_campaign) {
      const [c] = await tx
        .select({ id: crmCampaign.id })
        .from(crmCampaign)
        .where(and(eq(crmCampaign.organizationId, input.organizationId), eq(crmCampaign.utmCampaign, input.utm.utm_campaign)))
        .limit(1);
      campaignId = c?.id ?? null;
    }
    const [existingPatient] = await tx
      .select({ id: patient.id })
      .from(patient)
      .where(and(eq(patient.organizationId, input.organizationId), eq(patient.phone, phone)))
      .limit(1);

    const id = newId("lead");
    const now = new Date();
    const follow = input.followUpInMinutes === undefined ? 30 : input.followUpInMinutes;
    await tx.insert(crmLead).values({
      id,
      organizationId: input.organizationId,
      fullName: name,
      phone,
      email: input.email?.trim() || null,
      gender: input.gender ?? null,
      source: input.source || "other",
      campaignId,
      utm: input.utm ?? null,
      specialty: input.specialty ?? null,
      serviceId: input.serviceId ?? null,
      value: input.value != null ? String(input.value) : null,
      ownerUserId: input.ownerUserId ?? null,
      patientId: existingPatient?.id ?? null,
      firstMessage: input.message ?? null,
      notes: input.notes ?? null,
      nextFollowUpAt: follow != null ? new Date(now.getTime() + follow * 60_000) : null,
    });
    await tx.insert(crmActivity).values({
      id: newId("act"),
      organizationId: input.organizationId,
      leadId: id,
      type: "system",
      body: input.message ?? null,
      data: { event: "lead.created", source: input.source ?? null },
      userId: input.userId ?? null,
    });
    if (follow != null) {
      await tx.insert(crmTask).values({
        id: newId("tsk"),
        organizationId: input.organizationId,
        leadId: id,
        title: name,
        type: input.source === "whatsapp" ? "whatsapp" : "call",
        dueAt: new Date(now.getTime() + follow * 60_000),
        assignedUserId: input.ownerUserId ?? null,
        createdByUserId: input.userId ?? null,
      });
    }
    return { id, created: true };
  });
}

async function getLead(tx: Conn, organizationId: string, leadId: string) {
  const [lead] = await tx.select().from(crmLead).where(and(eq(crmLead.id, leadId), eq(crmLead.organizationId, organizationId))).for("update");
  if (!lead) throw new DomainError("not_found");
  return lead;
}

export async function setLeadStage(
  db: DB,
  input: { organizationId: string; leadId: string; stage: LeadStage; lostReason?: string | null; userId?: string | null },
) {
  if (input.stage === "lost" && !input.lostReason?.trim()) throw new DomainError("reason_required");
  if (input.stage === "converted") throw new DomainError("use_convert");
  return db.transaction(async (tx) => {
    const lead = await getLead(tx, input.organizationId, input.leadId);
    if (lead.stage === input.stage) return;
    await tx
      .update(crmLead)
      .set({
        stage: input.stage,
        lostReason: input.stage === "lost" ? input.lostReason!.trim() : null,
        lastContactAt: input.stage === "new" ? lead.lastContactAt : new Date(),
        nextFollowUpAt: input.stage === "lost" ? null : lead.nextFollowUpAt,
      })
      .where(eq(crmLead.id, lead.id));
    await tx.insert(crmActivity).values({
      id: newId("act"),
      organizationId: input.organizationId,
      leadId: lead.id,
      type: "stage",
      body: input.stage === "lost" ? input.lostReason ?? null : null,
      data: { from: lead.stage, to: input.stage },
      userId: input.userId ?? null,
    });
    if (input.stage === "lost") {
      await tx
        .update(crmTask)
        .set({ status: "cancelled", completedAt: new Date() })
        .where(and(eq(crmTask.leadId, lead.id), eq(crmTask.status, "open")));
    }
  });
}

/**
 * Turns a lead into a patient (or links the patient with the same phone),
 * keeping the lead's source and campaign on the patient for ROI.
 */
export async function convertLead(db: DB, input: { organizationId: string; leadId: string; userId?: string | null }): Promise<{ patientId: string }> {
  return db.transaction(async (tx) => {
    const lead = await getLead(tx, input.organizationId, input.leadId);
    let patientId = lead.patientId;
    if (!patientId) {
      const [same] = await tx
        .select({ id: patient.id })
        .from(patient)
        .where(and(eq(patient.organizationId, input.organizationId), eq(patient.phone, lead.phone)))
        .limit(1);
      patientId = same?.id ?? null;
    }
    if (!patientId) {
      patientId = newId("pat");
      await tx.insert(patient).values({
        id: patientId,
        organizationId: input.organizationId,
        fullName: lead.fullName,
        phone: lead.phone,
        email: lead.email,
        gender: lead.gender === "female" || lead.gender === "male" ? lead.gender : null,
        source: lead.source,
        notes: lead.notes,
      });
    }
    await tx
      .update(crmLead)
      .set({ stage: "converted", patientId, convertedAt: lead.convertedAt ?? new Date(), nextFollowUpAt: null })
      .where(eq(crmLead.id, lead.id));
    await tx.insert(crmActivity).values({
      id: newId("act"),
      organizationId: input.organizationId,
      leadId: lead.id,
      patientId,
      type: "stage",
      data: { from: lead.stage, to: "converted" },
      userId: input.userId ?? null,
    });
    await tx
      .update(crmTask)
      .set({ status: "done", completedAt: new Date(), outcome: "converted" })
      .where(and(eq(crmTask.leadId, lead.id), eq(crmTask.status, "open")));
    return { patientId };
  });
}

/**
 * Marks open leads as converted when their phone now has a booked or completed
 * visit (e.g. reception booked them from the calendar directly).
 */
export async function syncLeadsWithBookings(db: Conn, organizationId: string) {
  await db.execute(sql`
    update crm_lead l set
      patient_id = p.id,
      stage = case when exists (select 1 from appointment a where a.patient_id = p.id and a.status = 'completed' and a.created_at >= l.created_at) then 'converted'::crm_lead_stage else 'booked'::crm_lead_stage end,
      converted_at = case when exists (select 1 from appointment a where a.patient_id = p.id and a.status = 'completed' and a.created_at >= l.created_at) then coalesce(l.converted_at, now()) else l.converted_at end
    from patient p
    where l.organization_id = ${organizationId}
      and p.organization_id = l.organization_id
      and p.phone = l.phone
      and l.stage in ('new','contacted','interested','booked')
      and exists (select 1 from appointment a where a.patient_id = p.id and a.status not in ('cancelled','no_show') and a.created_at >= l.created_at)
  `);
}

/* ============================================================ activity */

export async function logActivity(
  db: Conn,
  input: { organizationId: string; leadId?: string | null; patientId?: string | null; type: string; outcome?: string | null; body?: string | null; userId?: string | null },
) {
  if (!input.leadId && !input.patientId) throw new DomainError("invalid");
  await db.insert(crmActivity).values({
    id: newId("act"),
    organizationId: input.organizationId,
    leadId: input.leadId ?? null,
    patientId: input.patientId ?? null,
    type: input.type,
    outcome: input.outcome ?? null,
    body: input.body ?? null,
    userId: input.userId ?? null,
  });
  if (input.leadId && ["call", "whatsapp", "sms"].includes(input.type)) {
    const [lead] = await db.select({ stage: crmLead.stage }).from(crmLead).where(and(eq(crmLead.id, input.leadId), eq(crmLead.organizationId, input.organizationId)));
    await db
      .update(crmLead)
      .set({ lastContactAt: new Date(), ...(lead?.stage === "new" ? { stage: "contacted" as const } : {}) })
      .where(and(eq(crmLead.id, input.leadId), eq(crmLead.organizationId, input.organizationId)));
  }
}

/* ================================================================ tasks */

export async function createTask(
  db: Conn,
  input: {
    organizationId: string;
    title: string;
    dueAt: Date;
    type?: string;
    leadId?: string | null;
    patientId?: string | null;
    recallId?: string | null;
    assignedUserId?: string | null;
    userId?: string | null;
  },
) {
  const id = newId("tsk");
  await db.insert(crmTask).values({
    id,
    organizationId: input.organizationId,
    title: input.title.trim(),
    dueAt: input.dueAt,
    type: input.type ?? "call",
    leadId: input.leadId ?? null,
    patientId: input.patientId ?? null,
    recallId: input.recallId ?? null,
    assignedUserId: input.assignedUserId ?? null,
    createdByUserId: input.userId ?? null,
  });
  if (input.leadId) {
    await db
      .update(crmLead)
      .set({ nextFollowUpAt: input.dueAt })
      .where(and(eq(crmLead.id, input.leadId), eq(crmLead.organizationId, input.organizationId)));
  }
  return id;
}

export async function completeTask(
  db: DB,
  input: { organizationId: string; taskId: string; outcome?: string | null; note?: string | null; status?: "done" | "cancelled"; userId?: string | null },
) {
  return db.transaction(async (tx) => {
    const [task] = await tx.select().from(crmTask).where(and(eq(crmTask.id, input.taskId), eq(crmTask.organizationId, input.organizationId))).for("update");
    if (!task) throw new DomainError("not_found");
    if (task.status !== "open") return;
    await tx
      .update(crmTask)
      .set({ status: input.status ?? "done", completedAt: new Date(), outcome: input.outcome ?? null })
      .where(eq(crmTask.id, task.id));
    if ((input.status ?? "done") === "done" && (task.leadId || task.patientId)) {
      await logActivity(tx, {
        organizationId: input.organizationId,
        leadId: task.leadId,
        patientId: task.patientId,
        type: task.type === "whatsapp" ? "whatsapp" : task.type === "call" ? "call" : "task",
        outcome: input.outcome ?? null,
        body: input.note?.trim() || task.title,
        userId: input.userId ?? null,
      });
    }
    if (task.leadId) {
      const [next] = await tx
        .select({ dueAt: crmTask.dueAt })
        .from(crmTask)
        .where(and(eq(crmTask.leadId, task.leadId), eq(crmTask.status, "open")))
        .orderBy(crmTask.dueAt)
        .limit(1);
      await tx.update(crmLead).set({ nextFollowUpAt: next?.dueAt ?? null }).where(eq(crmLead.id, task.leadId));
    }
    if (task.recallId && (input.status ?? "done") === "done") {
      await tx
        .update(crmRecall)
        .set({ status: input.outcome === "booked" ? "booked" : "contacted", contactedAt: new Date() })
        .where(and(eq(crmRecall.id, task.recallId), eq(crmRecall.status, "due")));
    }
  });
}

/* ============================================================== recalls */

/**
 * Loads the recall rules of the clinic's specialties (once per rule key).
 * Safe to call on every CRM page load.
 */
export async function ensureCrmDefaults(db: Conn, organizationId: string, specialties: string[], locale: "ar" | "en" = "ar") {
  const rows = recallTemplatesFor(specialties).map((t) => ({
    id: newId("rr"),
    organizationId,
    key: t.key,
    specialty: t.specialty,
    name: locale === "ar" ? t.nameAr : t.nameEn,
    serviceCategory: t.serviceCategory ?? null,
    serviceKeyword: t.serviceKeyword ?? null,
    kind: t.kind,
    intervalDays: t.intervalDays,
    message: locale === "ar" ? t.messageAr : t.messageEn,
  }));
  if (rows.length) await db.insert(crmRecallRule).values(rows).onConflictDoNothing();
}

/**
 * Creates recalls from completed visits that match a rule (the latest visit per
 * patient and rule only), and closes recalls whose patient already booked again.
 * Idempotent; called when the recall list opens.
 */
export async function refreshRecalls(db: Conn, organizationId: string, lookbackDays = 730) {
  // 1. New recalls: latest completed visit per (patient, rule) in the lookback window.
  await db.execute(sql`
    insert into crm_recall (id, organization_id, patient_id, rule_id, source_appointment_id, service_id, due_at, status)
    select 'rc_' || replace(gen_random_uuid()::text, '-', ''), x.organization_id, x.patient_id, x.rule_id, x.appointment_id, x.service_id,
           x.ends_at + make_interval(days => x.interval_days), 'due'
    from (
      select distinct on (a.patient_id, r.id)
        a.organization_id, a.patient_id, r.id as rule_id, a.id as appointment_id, a.service_id, a.ends_at, r.interval_days, r.kind
      from appointment a
      join service s on s.id = a.service_id
      join crm_recall_rule r on r.organization_id = a.organization_id and r.active
        and (
          r.service_id = s.id
          or (r.service_id is null and (r.specialty is null or s.specialty is null or r.specialty = s.specialty)
              and ((r.service_category is not null and s.category = r.service_category)
                or (r.service_keyword is not null and (s.name_en ilike '%' || r.service_keyword || '%' or s.name_ar ilike '%' || r.service_keyword || '%'))))
        )
      where a.organization_id = ${organizationId}
        and a.status = 'completed'
        and a.ends_at > now() - make_interval(days => ${lookbackDays})
      order by a.patient_id, r.id, a.ends_at desc
    ) x
    -- an aftercare check-in only makes sense right after the visit
    where (x.kind <> 'aftercare' or x.ends_at + make_interval(days => x.interval_days) > now() - interval '7 days')
      and not exists (
      select 1 from crm_recall c
      where c.rule_id = x.rule_id and c.patient_id = x.patient_id and c.status in ('due','contacted')
    )
    on conflict (rule_id, source_appointment_id) do nothing
  `);
  // 2. A newer visit for the same patient (booked after the source visit) closes the recall as booked.
  await db.execute(sql`
    with nb as (
      select c.id as recall_id, (
        select a.id from appointment a
        where a.patient_id = c.patient_id and a.organization_id = c.organization_id
          and a.id <> c.source_appointment_id
          and a.starts_at > src.ends_at
          and a.status not in ('cancelled','no_show')
        order by a.starts_at limit 1
      ) as next_id
      from crm_recall c
      join crm_recall_rule r on r.id = c.rule_id and r.kind = 'recall'
      join appointment src on src.id = c.source_appointment_id
      where c.organization_id = ${organizationId} and c.status in ('due','contacted')
    )
    update crm_recall c set status = 'booked', booked_appointment_id = nb.next_id, updated_at = now()
    from nb where nb.recall_id = c.id and nb.next_id is not null
  `);
}

export async function setRecallStatus(
  db: DB,
  input: { organizationId: string; recallId: string; status: "due" | "contacted" | "dismissed" | "booked"; note?: string | null; userId?: string | null },
) {
  const [rc] = await db.select().from(crmRecall).where(and(eq(crmRecall.id, input.recallId), eq(crmRecall.organizationId, input.organizationId)));
  if (!rc) throw new DomainError("not_found");
  await db
    .update(crmRecall)
    .set({ status: input.status, note: input.note?.trim() || rc.note, contactedAt: input.status === "contacted" ? new Date() : rc.contactedAt })
    .where(eq(crmRecall.id, rc.id));
  if (input.status === "contacted") {
    await logActivity(db, { organizationId: input.organizationId, patientId: rc.patientId, type: "whatsapp", body: input.note ?? null, userId: input.userId ?? null });
  }
}

/* ============================================================== outbox */

export async function queueMessage(
  db: Conn,
  input: {
    organizationId: string;
    toPhone: string;
    body: string;
    channel?: "whatsapp" | "sms";
    leadId?: string | null;
    patientId?: string | null;
    campaignId?: string | null;
    recallId?: string | null;
    userId?: string | null;
  },
) {
  const id = newId("msg");
  await db.insert(crmMessage).values({
    id,
    organizationId: input.organizationId,
    channel: input.channel ?? "whatsapp",
    toPhone: normalizePhone(input.toPhone),
    body: input.body,
    leadId: input.leadId ?? null,
    patientId: input.patientId ?? null,
    campaignId: input.campaignId ?? null,
    recallId: input.recallId ?? null,
    createdByUserId: input.userId ?? null,
  });
  return id;
}

/** For messaging integrations: queued messages, oldest first. */
export async function pendingMessages(db: Conn, limit = 100, organizationId?: string) {
  return db
    .select()
    .from(crmMessage)
    .where(and(eq(crmMessage.status, "queued"), organizationId ? eq(crmMessage.organizationId, organizationId) : undefined))
    .orderBy(crmMessage.createdAt)
    .limit(limit);
}

/** For messaging integrations: record the delivery result of a queued message. */
export async function markMessage(
  db: Conn,
  id: string,
  status: "sent" | "delivered" | "failed" | "cancelled",
  extra: { providerMessageId?: string | null; error?: string | null } = {},
) {
  await db
    .update(crmMessage)
    .set({
      status,
      providerMessageId: extra.providerMessageId ?? undefined,
      error: extra.error ?? null,
      sentAt: status === "sent" || status === "delivered" ? new Date() : undefined,
    })
    .where(eq(crmMessage.id, id));
}

/* ============================================================= segments */

/** Patients matching a segment, with what the CRM needs to contact them. */
export async function segmentPatients(db: Conn, organizationId: string, f: SegmentFilters, limit = 500) {
  const conds = [sql`p.organization_id = ${organizationId}`];
  if (f.source) conds.push(sql`p.source ilike ${f.source + "%"}`);
  if (f.gender) conds.push(sql`p.gender = ${f.gender}`);
  if (f.lastVisitMinDays != null) conds.push(sql`v.last_visit is not null and v.last_visit < now() - make_interval(days => ${f.lastVisitMinDays})`);
  if (f.lastVisitMaxDays != null) conds.push(sql`v.last_visit >= now() - make_interval(days => ${f.lastVisitMaxDays})`);
  if (f.neverVisited) conds.push(sql`v.last_visit is null`);
  if (f.serviceKeyword || f.specialty) {
    const kw = f.serviceKeyword ? `%${f.serviceKeyword}%` : null;
    conds.push(sql`exists (
      select 1 from appointment a join service s on s.id = a.service_id
      where a.patient_id = p.id and a.status = 'completed'
        ${kw ? sql`and (s.name_en ilike ${kw} or s.name_ar ilike ${kw} or s.category ilike ${kw})` : sql``}
        ${f.specialty ? sql`and s.specialty = ${f.specialty}` : sql``}
    )`);
  }
  if (f.hasUnusedPackage) {
    conds.push(sql`exists (select 1 from patient_package pp where pp.patient_id = p.id and pp.status = 'active' and pp.sessions_used < pp.sessions_total and (pp.expires_at is null or pp.expires_at > now()))`);
  }
  if (f.noUpcoming) {
    conds.push(sql`not exists (select 1 from appointment a where a.patient_id = p.id and a.starts_at > now() and a.status in ('booked','confirmed','arrived'))`);
  }
  if (f.minNoShows) conds.push(sql`v.no_shows >= ${f.minNoShows}`);
  if (f.minSpend) conds.push(sql`coalesce(sp.spent, 0) >= ${f.minSpend}`);

  const rows = await db.execute<{ id: string; full_name: string; phone: string; gender: string | null; source: string | null; last_visit: string | null; no_shows: number; spent: string | null }>(sql`
    select p.id, p.full_name, p.phone, p.gender, p.source, v.last_visit::text as last_visit, coalesce(v.no_shows, 0)::int as no_shows, sp.spent::text as spent
    from patient p
    left join lateral (
      select max(a.ends_at) filter (where a.status = 'completed') as last_visit,
             count(*) filter (where a.status = 'no_show') as no_shows
      from appointment a where a.patient_id = p.id
    ) v on true
    left join lateral (select sum(py.amount) as spent from payment py where py.patient_id = p.id) sp on true
    where ${sql.join(conds, sql` and `)}
    order by v.last_visit desc nulls last
    limit ${limit}
  `);
  return [...rows].map((r) => ({
    id: r.id,
    fullName: r.full_name,
    phone: r.phone,
    gender: r.gender,
    source: r.source,
    lastVisit: r.last_visit ? new Date(r.last_visit) : null,
    noShows: Number(r.no_shows),
    spent: Number(r.spent ?? 0),
  }));
}

/**
 * Queues one personalised message per patient of a segment, tagged with the campaign.
 * Skips patients who already got a message from this campaign.
 */
export async function sendToSegment(
  db: DB,
  input: { organizationId: string; campaignId: string; filters: SegmentFilters; message: string; clinicName: string; userId?: string | null; limit?: number },
) {
  const people = await segmentPatients(db, input.organizationId, input.filters, input.limit ?? 1000);
  if (people.length === 0) return { queued: 0 };
  return db.transaction(async (tx) => {
    const already = await tx
      .select({ patientId: crmMessage.patientId })
      .from(crmMessage)
      .where(and(eq(crmMessage.campaignId, input.campaignId), inArray(crmMessage.patientId, people.map((p) => p.id))));
    const skip = new Set(already.map((a) => a.patientId));
    const rows = people
      .filter((p) => !skip.has(p.id))
      .map((p) => ({
        id: newId("msg"),
        organizationId: input.organizationId,
        channel: "whatsapp",
        toPhone: normalizePhone(p.phone),
        body: renderTemplate(input.message, { name: p.fullName.split(/\s+/)[0], clinic: input.clinicName }),
        patientId: p.id,
        campaignId: input.campaignId,
        createdByUserId: input.userId ?? null,
      }));
    if (rows.length) await tx.insert(crmMessage).values(rows);
    return { queued: rows.length };
  });
}

/* ========================================================= work lists */

/** Active packages with sessions left and no upcoming booking: money the clinic is owed a visit for. */
export async function unfinishedPackages(db: Conn, organizationId: string, idleDays = 21) {
  return db
    .select({
      id: patientPackage.id,
      patientId: patientPackage.patientId,
      patientName: patient.fullName,
      phone: patient.phone,
      name: patientPackage.name,
      sessionsTotal: patientPackage.sessionsTotal,
      sessionsUsed: patientPackage.sessionsUsed,
      price: patientPackage.price,
      expiresAt: patientPackage.expiresAt,
      purchasedAt: patientPackage.purchasedAt,
      lastVisit: sql<string | null>`(select max(a.ends_at)::text from appointment a where a.patient_package_id = ${patientPackage.id} and a.status = 'completed')`,
    })
    .from(patientPackage)
    .innerJoin(patient, eq(patient.id, patientPackage.patientId))
    .where(
      and(
        eq(patientPackage.organizationId, organizationId),
        eq(patientPackage.status, "active"),
        sql`${patientPackage.sessionsUsed} < ${patientPackage.sessionsTotal}`,
        or(isNull(patientPackage.expiresAt), gt(patientPackage.expiresAt, new Date())),
        sql`not exists (select 1 from appointment a where a.patient_id = ${patientPackage.patientId} and a.starts_at > now() and a.status in ('booked','confirmed','arrived'))`,
        sql`coalesce((select max(a.ends_at) from appointment a where a.patient_package_id = ${patientPackage.id} and a.status = 'completed'), ${patientPackage.purchasedAt}) < now() - make_interval(days => ${idleDays})`,
      ),
    )
    .orderBy(patientPackage.purchasedAt)
    .limit(300);
}

/** No-shows and cancellations in the last N days whose patient has not booked again. */
export async function missedToRebook(db: Conn, organizationId: string, days = 30) {
  return db
    .select({
      id: appointment.id,
      patientId: appointment.patientId,
      patientName: patient.fullName,
      phone: patient.phone,
      status: appointment.status,
      reason: appointment.statusReason,
      startsAt: appointment.startsAt,
      serviceAr: service.nameAr,
      serviceEn: service.nameEn,
    })
    .from(appointment)
    .innerJoin(patient, eq(patient.id, appointment.patientId))
    .leftJoin(service, eq(service.id, appointment.serviceId))
    .where(
      and(
        eq(appointment.organizationId, organizationId),
        inArray(appointment.status, ["no_show", "cancelled"]),
        gt(appointment.startsAt, new Date(Date.now() - days * 86_400_000)),
        sql`not exists (select 1 from appointment b where b.patient_id = ${appointment.patientId} and b.created_at > ${appointment.updatedAt} and b.status not in ('cancelled','no_show'))`,
      ),
    )
    .orderBy(desc(appointment.startsAt))
    .limit(300);
}

/** Cancel and no-show counts by reason, for the retention report. */
export async function lossReasons(db: Conn, organizationId: string, since: Date) {
  const rows = await db
    .select({ status: appointment.status, reason: appointment.statusReason, n: sql<number>`count(*)::int` })
    .from(appointment)
    .where(and(eq(appointment.organizationId, organizationId), inArray(appointment.status, ["no_show", "cancelled"]), gt(appointment.startsAt, since)))
    .groupBy(appointment.status, appointment.statusReason)
    .orderBy(desc(sql`count(*)`));
  return rows.map((r) => ({ ...r, n: Number(r.n) }));
}

/* ================================================================= ROI */

export interface RoiRow {
  key: string;
  campaignId: string | null;
  source: string;
  name: string | null;
  leads: number;
  converted: number;
  revenue: number;
  spend: number;
}

/**
 * Leads, conversions and collected revenue by campaign and source since a date.
 * Revenue = payments from converted patients after their lead came in.
 */
export async function leadRoi(db: Conn, organizationId: string, sinceDate: Date): Promise<RoiRow[]> {
  const since = sinceDate.toISOString();
  const rows = await db.execute<{ campaign_id: string | null; source: string; name: string | null; leads: number; converted: number; revenue: string | null; spend: string | null }>(sql`
    with l as (
      select l.* from crm_lead l where l.organization_id = ${organizationId} and l.created_at >= ${since}
    ),
    rev as (
      select l.id, coalesce((select sum(py.amount) from payment py where py.patient_id = l.patient_id and py.received_at >= l.created_at), 0) as revenue
      from l where l.stage = 'converted' and l.patient_id is not null
    )
    select l.campaign_id, l.source, c.name, count(*)::int as leads,
           count(*) filter (where l.stage = 'converted')::int as converted,
           coalesce(sum(rev.revenue), 0)::text as revenue,
           max(c.spend)::text as spend
    from l
    left join rev on rev.id = l.id
    left join crm_campaign c on c.id = l.campaign_id
    group by l.campaign_id, l.source, c.name
    union all
    select c.id, c.channel, c.name, 0, 0, '0', c.spend::text
    from crm_campaign c
    where c.organization_id = ${organizationId}
      and not exists (select 1 from l where l.campaign_id = c.id)
      and (c.ends_on is null or c.ends_on >= ${since})
      and c.spend > 0
  `);
  return [...rows].map((r) => ({
    key: `${r.campaign_id ?? "-"}:${r.source}`,
    campaignId: r.campaign_id,
    source: r.source,
    name: r.name,
    leads: Number(r.leads),
    converted: Number(r.converted),
    revenue: Number(r.revenue ?? 0),
    spend: Number(r.spend ?? 0),
  }));
}

/** Patients and collected revenue by the source written on the patient (covers patients added without a lead). */
export async function patientSourceRevenue(db: Conn, organizationId: string, since: Date) {
  const rows = await db
    .select({
      source: sql<string>`coalesce(split_part(${patient.source}, ':', 1), 'unknown')`,
      patients: sql<number>`count(distinct ${patient.id})::int`,
      revenue: sql<string>`coalesce(sum(${payment.amount}), 0)::text`,
    })
    .from(patient)
    .leftJoin(payment, and(eq(payment.patientId, patient.id), gt(payment.receivedAt, since)))
    .where(and(eq(patient.organizationId, organizationId), gt(patient.createdAt, since)))
    .groupBy(sql`1`)
    .orderBy(desc(sql`3`));
  return rows.map((r) => ({ source: r.source || "unknown", patients: Number(r.patients), revenue: Number(r.revenue) }));
}

/** Specialties and default locale of a clinic, for loading CRM defaults. */
export async function crmClinicInfo(db: Conn, organizationId: string) {
  const [s] = await db
    .select({ specialties: clinicSettings.specialties, locale: clinicSettings.defaultLocale })
    .from(clinicSettings)
    .where(eq(clinicSettings.organizationId, organizationId));
  return { specialties: s?.specialties ?? [], locale: (s?.locale === "en" ? "en" : "ar") as "ar" | "en" };
}
