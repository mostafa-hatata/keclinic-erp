"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { DomainError, createLead, db, newId, queueMessage, schema } from "@keclinic/db";
import { HEX, SITE_SPECIALTIES, SITE_TEMPLATES } from "@/lib/marketing/site-content";
import { audit } from "@/server/audit";
import { connectionsFor } from "@/server/integrations/connections";
import { composeMessage, logEvent, saveMarketingSettings, type Kind } from "@/server/marketing";
import { MARKETING_FEATURES, type MarketingFeature } from "@/server/plans";
import { requireClinic, requirePermission } from "@/server/tenant";
import type { ActionResult } from "./clinic";

const ok: ActionResult = { ok: true };
const fail = (error: string): ActionResult => ({ ok: false, error });
const check = (v: FormDataEntryValue | null) => v === "on" || v === "true" || v === "1";
const str = (form: FormData, k: string, max: number) => {
  const v = form.get(k);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
};
const id = z.string().min(1).max(64);

async function requireToolAction(key: MarketingFeature, manage = true) {
  const ctx = manage ? await requirePermission("crm", "manage") : await requireClinic();
  if (!ctx.features.has(key)) throw new DomainError("forbidden");
  return ctx;
}

/* ============================================================ add-ons */

/** Switch one marketing add-on (or all of them with key "all") on or off. Owner/admin only. */
export async function setAddon(form: FormData) {
  const ctx = await requirePermission("settings", "update");
  const key = z.enum([...MARKETING_FEATURES, "all"]).parse(form.get("key"));
  const enabled = check(form.get("on"));
  const keys = key === "all" ? [...MARKETING_FEATURES] : [key];
  for (const k of keys) {
    await db
      .insert(schema.clinicFeature)
      .values({ organizationId: ctx.orgId, feature: k, enabled })
      .onConflictDoUpdate({ target: [schema.clinicFeature.organizationId, schema.clinicFeature.feature], set: { enabled } });
  }
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: enabled ? "marketing.addon_on" : "marketing.addon_off", entity: "organization", entityId: ctx.orgId, data: { keys } });
  revalidatePath("/", "layout");
}

/* ============================================================ website */

export async function saveSite(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("settings", "update");
  if (!ctx.features.has("mkt_website")) return fail("forbidden");
  const p = z
    .object({
      template: z.enum(SITE_TEMPLATES),
      primary: z.string().regex(HEX),
      accent: z.string().regex(HEX),
      specialty: z.enum(SITE_SPECIALTIES),
      lang: z.enum(["ar", "en"]),
    })
    .safeParse({ template: form.get("template"), primary: form.get("primary"), accent: form.get("accent"), specialty: form.get("specialty"), lang: form.get("lang") });
  if (!p.success) return fail("invalid");
  const content = {
    specialty: p.data.specialty,
    lang: p.data.lang,
    headline: str(form, "headline", 120) || undefined,
    subheadline: str(form, "subheadline", 240) || undefined,
    about: str(form, "about", 1200) || undefined,
    show: { prices: check(form.get("show_prices")), doctors: check(form.get("show_doctors")), hours: check(form.get("show_hours")), faq: check(form.get("show_faq")), form: check(form.get("show_form")), cases: check(form.get("show_cases")) },
  };
  const values = { template: p.data.template, primaryColor: p.data.primary.toLowerCase(), accentColor: p.data.accent.toLowerCase(), content };
  await db.insert(schema.clinicSite).values({ organizationId: ctx.orgId, ...values }).onConflictDoUpdate({ target: schema.clinicSite.organizationId, set: values });
  revalidatePath("/marketing/website");
  return ok;
}

export async function publishSite(form: FormData) {
  const ctx = await requirePermission("settings", "update");
  if (!ctx.features.has("mkt_website")) return;
  const published = check(form.get("on"));
  await db
    .insert(schema.clinicSite)
    .values({ organizationId: ctx.orgId, published, publishedAt: published ? new Date() : null })
    .onConflictDoUpdate({ target: schema.clinicSite.organizationId, set: { published, publishedAt: published ? new Date() : null } });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: published ? "marketing.site_published" : "marketing.site_unpublished", entity: "organization", entityId: ctx.orgId });
  revalidatePath("/marketing/website");
}

/** Public: the contact form on a clinic website, or a lead form (/f/<id>). Creates a CRM lead. */
export async function submitPublicLead(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  if (str(form, "website_url", 200)) return ok; // honeypot: bots fill every field
  const kind = form.get("kind") === "form" ? "form" : "site";
  const ref = str(form, "ref", 64);
  let orgId: string | null = null;
  let formId: string | null = null;
  if (kind === "site") {
    const [row] = await db
      .select({ id: schema.organization.id, published: schema.clinicSite.published })
      .from(schema.organization)
      .innerJoin(schema.clinicSite, eq(schema.clinicSite.organizationId, schema.organization.id))
      .where(eq(schema.organization.slug, ref))
      .limit(1);
    if (!row?.published) return fail("not_found");
    orgId = row.id;
  } else {
    const [f] = await db.select({ id: schema.mktForm.id, orgId: schema.mktForm.organizationId, active: schema.mktForm.active }).from(schema.mktForm).where(eq(schema.mktForm.id, ref)).limit(1);
    if (!f?.active) return fail("not_found");
    orgId = f.orgId;
    formId = f.id;
  }
  const name = str(form, "name", 120);
  const phone = str(form, "phone", 30);
  if (!name || phone.replace(/\D/g, "").length < 8) return fail("invalid_phone");
  const serviceId = str(form, "serviceId", 64) || null;
  let svc: string | null = null;
  if (serviceId) {
    const [s] = await db.select({ id: schema.service.id }).from(schema.service).where(and(eq(schema.service.id, serviceId), eq(schema.service.organizationId, orgId))).limit(1);
    svc = s?.id ?? null;
  }
  const utm: Record<string, string> = {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign"]) {
    const v = str(form, k, 80);
    if (v) utm[k] = v;
  }
  if (formId) utm.form = formId;
  try {
    await createLead(db, {
      organizationId: orgId,
      fullName: name,
      phone,
      email: str(form, "email", 120) || null,
      source: "website",
      utm,
      serviceId: svc,
      message: str(form, "message", 1000) || null,
    });
  } catch (e) {
    if (e instanceof DomainError) return fail(e.code === "invalid_phone" ? "invalid_phone" : "invalid");
    throw e;
  }
  await logEvent(orgId, kind === "form" ? "form_submit" : "site_lead", { refId: formId, source: utm.utm_source ?? null });
  if (formId) await db.update(schema.mktForm).set({ submissions: sql`${schema.mktForm.submissions} + 1` }).where(eq(schema.mktForm.id, formId));
  return ok;
}

/* ============================================================ reviews */

export async function saveReviewSettings(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requireToolAction("mkt_reviews");
  const url = str(form, "googleReviewUrl", 500);
  if (url && !/^https:\/\/[^\s]+$/.test(url)) return fail("invalid");
  await saveMarketingSettings(ctx.orgId, { googleReviewUrl: url || undefined, reviewMessage: str(form, "reviewMessage", 600) || undefined });
  revalidatePath("/marketing/reviews");
  return ok;
}

export async function markReviewHandled(form: FormData) {
  const ctx = await requireToolAction("mkt_reviews");
  await db
    .update(schema.mktReview)
    .set({ handledAt: new Date() })
    .where(and(eq(schema.mktReview.id, id.parse(form.get("id"))), eq(schema.mktReview.organizationId, ctx.orgId)));
  revalidatePath("/marketing/reviews");
}

/** Public review page: saves the stars (and a private note for low ones). Returns where to go next. */
export async function submitRating(_: { rating: number; sent?: boolean } | null, form: FormData): Promise<{ rating: number; sent?: boolean; reviewId?: string }> {
  const slug = str(form, "slug", 60);
  const rating = z.coerce.number().int().min(1).max(5).catch(0).parse(form.get("rating"));
  const [org] = await db.select({ id: schema.organization.id }).from(schema.organization).where(eq(schema.organization.slug, slug)).limit(1);
  if (!org || !rating) return { rating: 0 };
  const pid = str(form, "p", 64);
  let patientId: string | null = null;
  if (pid) {
    const [p] = await db.select({ id: schema.patient.id }).from(schema.patient).where(and(eq(schema.patient.id, pid), eq(schema.patient.organizationId, org.id))).limit(1);
    patientId = p?.id ?? null;
  }
  const reviewId = str(form, "reviewId", 64);
  const comment = str(form, "comment", 1500);
  if (reviewId && comment) {
    await db
      .update(schema.mktReview)
      .set({ comment, name: str(form, "name", 120) || null, phone: str(form, "phone", 30) || null })
      .where(and(eq(schema.mktReview.id, reviewId), eq(schema.mktReview.organizationId, org.id)));
    await logEvent(org.id, "review_private");
    return { rating, sent: true, reviewId };
  }
  const newReview = newId("rev");
  await db.insert(schema.mktReview).values({ id: newReview, organizationId: org.id, patientId, rating });
  return { rating, reviewId: newReview };
}

/** Public: the patient tapped "Review us on Google". */
export async function markSentToGoogle(form: FormData) {
  const reviewId = str(form, "reviewId", 64);
  const [r] = await db.select({ orgId: schema.mktReview.organizationId }).from(schema.mktReview).where(eq(schema.mktReview.id, reviewId)).limit(1);
  if (!r) return;
  await db.update(schema.mktReview).set({ sentToGoogle: true }).where(eq(schema.mktReview.id, reviewId));
  await logEvent(r.orgId, "review_google");
}

/* ============================================================ links */

const CHANNELS = ["instagram", "facebook", "tiktok", "google", "whatsapp", "flyer", "ads", "other"] as const;
const TARGETS = ["site", "booking", "whatsapp", "review", "form", "custom"] as const;

export async function addLink(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requireToolAction("mkt_links");
  const p = z
    .object({ name: z.string().trim().min(1).max(80), target: z.enum(TARGETS), channel: z.enum(CHANNELS), url: z.string().trim().max(500).optional(), formId: z.string().max(64).optional() })
    .safeParse({ name: form.get("name"), target: form.get("target"), channel: form.get("channel"), url: form.get("url") || undefined, formId: form.get("formId") || undefined });
  if (!p.success) return fail("invalid");
  let url: string | null = null;
  if (p.data.target === "custom") {
    if (!p.data.url || !/^https?:\/\/\S+$/.test(p.data.url)) return fail("invalid");
    url = p.data.url;
  }
  if (p.data.target === "form") {
    const [f] = await db.select({ id: schema.mktForm.id }).from(schema.mktForm).where(and(eq(schema.mktForm.id, p.data.formId ?? ""), eq(schema.mktForm.organizationId, ctx.orgId))).limit(1);
    if (!f) return fail("invalid");
    url = f.id;
  }
  const code = randomBytes(5).toString("base64url").replace(/[-_]/g, "x").slice(0, 7);
  await db.insert(schema.mktLink).values({ id: newId("lnk"), organizationId: ctx.orgId, code, name: p.data.name, target: p.data.target, url, channel: p.data.channel, createdByUserId: ctx.user.id });
  revalidatePath("/marketing/links");
  return ok;
}

export async function toggleLink(form: FormData) {
  const ctx = await requireToolAction("mkt_links");
  await db
    .update(schema.mktLink)
    .set({ active: check(form.get("on")) })
    .where(and(eq(schema.mktLink.id, id.parse(form.get("id"))), eq(schema.mktLink.organizationId, ctx.orgId)));
  revalidatePath("/marketing/links");
}

/* ============================================================ forms */

export async function addForm(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requireToolAction("mkt_forms");
  const name = str(form, "name", 80);
  const title = str(form, "title", 120);
  const color = str(form, "color", 7);
  if (!name || !title || !HEX.test(color)) return fail("invalid");
  await db.insert(schema.mktForm).values({
    id: newId("frm"),
    organizationId: ctx.orgId,
    name,
    title,
    askEmail: check(form.get("askEmail")),
    askService: check(form.get("askService")),
    askMessage: check(form.get("askMessage")),
    thanks: str(form, "thanks", 300) || null,
    color: color.toLowerCase(),
  });
  revalidatePath("/marketing/forms");
  return ok;
}

export async function toggleForm(form: FormData) {
  const ctx = await requireToolAction("mkt_forms");
  await db
    .update(schema.mktForm)
    .set({ active: check(form.get("on")) })
    .where(and(eq(schema.mktForm.id, id.parse(form.get("id"))), eq(schema.mktForm.organizationId, ctx.orgId)));
  revalidatePath("/marketing/forms");
}

/* ============================================================ social */

export async function addPost(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requireToolAction("mkt_social");
  const p = z
    .object({
      day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      channel: z.enum(["instagram", "facebook", "tiktok", "whatsapp_status", "google"]),
      title: z.string().trim().min(1).max(120),
      caption: z.string().trim().max(2200).optional(),
    })
    .safeParse({ day: form.get("day"), channel: form.get("channel"), title: form.get("title"), caption: form.get("caption") || undefined });
  if (!p.success) return fail("invalid");
  await db.insert(schema.mktPost).values({ id: newId("pst"), organizationId: ctx.orgId, ...p.data, caption: p.data.caption ?? null });
  revalidatePath("/marketing/social");
  return ok;
}

export async function setPostStatus(form: FormData) {
  const ctx = await requireToolAction("mkt_social");
  const postId = id.parse(form.get("id"));
  const where = and(eq(schema.mktPost.id, postId), eq(schema.mktPost.organizationId, ctx.orgId));
  if (form.get("delete")) await db.delete(schema.mktPost).where(where);
  else await db.update(schema.mktPost).set({ status: form.get("status") === "posted" ? "posted" : "planned" }).where(where);
  revalidatePath("/marketing/social");
}

/* ============================================================ messages */

export async function saveMessageTemplate(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const which = z.enum(["birthdayMessage", "winbackMessage"]).safeParse(form.get("which"));
  if (!which.success) return fail("invalid");
  const ctx = await requireToolAction(which.data === "birthdayMessage" ? "mkt_occasions" : "mkt_winback");
  const patch: Record<string, unknown> = { [which.data]: str(form, "message", 600) || undefined };
  if (which.data === "winbackMessage") {
    const m = Number(form.get("months"));
    if ([3, 6, 12].includes(m)) patch.winbackMonths = m;
  }
  await saveMarketingSettings(ctx.orgId, patch);
  revalidatePath(which.data === "birthdayMessage" ? "/marketing/occasions" : "/marketing/winback");
  return ok;
}

const KIND_TOOL: Record<Kind, MarketingFeature> = { birthday: "mkt_occasions", occasion: "mkt_occasions", winback: "mkt_winback", review: "mkt_reviews" };

/** Queue a tool's message to many patients through KeChat (when connected). */
export async function queueBulk(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const kind = z.enum(["birthday", "occasion", "winback", "review"]).safeParse(form.get("kind"));
  if (!kind.success) return fail("invalid");
  const ctx = await requireToolAction(KIND_TOOL[kind.data]);
  if (!(await connectionsFor(ctx.orgId, "kechat")).length) return fail("forbidden");
  const ids = z.array(id).max(500).safeParse(String(form.get("ids") ?? "").split(",").filter(Boolean));
  if (!ids.success || ids.data.length === 0) return fail("invalid");
  const override = kind.data === "occasion" ? str(form, "message", 600) : undefined;
  const pts = await db
    .select({ id: schema.patient.id, fullName: schema.patient.fullName, phone: schema.patient.phone })
    .from(schema.patient)
    .where(and(eq(schema.patient.organizationId, ctx.orgId), inArray(schema.patient.id, ids.data)));
  for (const p of pts) {
    if (!p.phone) continue;
    const body = await composeMessage(ctx.orgId, kind.data, p, override);
    await queueMessage(db, { organizationId: ctx.orgId, toPhone: p.phone, body, patientId: p.id, userId: ctx.user.id });
    await db.insert(schema.mktOutreach).values({ id: newId("out"), organizationId: ctx.orgId, patientId: p.id, kind: kind.data, via: "queued", createdByUserId: ctx.user.id });
  }
  revalidatePath("/marketing", "layout");
  return { ok: true, notice: String(pts.length) };
}
