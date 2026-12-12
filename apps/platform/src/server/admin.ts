import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { sql } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { asAdminLocale, intlTag, monthKey, monthlyListPrice, type AdminLocale } from "@/lib/admin-metrics";
import { adminT } from "@/lib/dict-admin";
import { roleHas } from "@/lib/freelance";
import type { Country } from "@/lib/pricing";
import { requireSuperAdmin } from "./tenant";
import { FLEX_KEY, OPTIONAL_MODULES, resolveFeatures, type Plan } from "./plans";

/** The admin's language: any of ar/en/ru/de from the shared `lang` cookie. */
export const getAdminI18n = cache(async () => {
  // Every admin page reads its strings here, so this is also each page's own access check
  // (a layout alone is not an auth boundary in the App Router).
  await requireSuperAdmin();
  const locale: AdminLocale = asAdminLocale((await cookies()).get("lang")?.value);
  const tag = intlTag(locale);
  const nf = new Intl.NumberFormat(tag);
  const date = new Intl.DateTimeFormat(tag, { dateStyle: "medium" });
  const dateTime = new Intl.DateTimeFormat(tag, { dateStyle: "medium", timeStyle: "short" });
  const listFmt = new Intl.ListFormat(tag, { style: "long", type: "conjunction" });
  return {
    locale,
    tag,
    dir: (locale === "ar" ? "rtl" : "ltr") as "rtl" | "ltr",
    a: adminT(locale),
    n: (v: number) => nf.format(v),
    d: (v: Date | null | undefined) => (v ? date.format(v) : "—"),
    dt: (v: Date | null | undefined) => (v ? dateTime.format(v) : "—"),
    money: (v: number, currency: string) => new Intl.NumberFormat(tag, { style: "currency", currency, maximumFractionDigits: 0 }).format(v),
    list: (xs: string[]) => listFmt.format(xs),
    usd: (v: number) => new Intl.NumberFormat(tag, { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(v),
  };
});

export type AdminClinic = {
  id: string;
  name: string;
  slug: string | null;
  createdAt: Date;
  country: Country;
  currency: string;
  kind: "clinic" | "solo";
  plan: Plan;
  planType: "fixed" | "flex";
  trialEndsAt: Date | null;
  onboardedAt: Date | null;
  specialties: string[];
  onlineBooking: boolean;
  city: string | null;
  phone: string | null;
  ownerName: string | null;
  ownerEmail: string | null;
  members: number;
  doctors: number;
  patients: number;
  appts30: number;
  lastActive: Date | null;
  features: Set<string>;
  overrides: { feature: string; enabled: boolean }[];
  price: { plan: number; ai: number; total: number; currency: string };
  modules: string[];
};

const toDate = (v: unknown) => (v ? new Date(v as string) : null);

/** Every clinic with its owner, counts, last activity, effective features and list-price value. */
export const listClinics = cache(async (): Promise<AdminClinic[]> => {
  const rows = (await db.execute(sql`
    select o.id, o.name, o.slug, o.created_at, s.country, s.currency, s.kind, s.plan, s.trial_ends_at, s.onboarded_at,
      s.specialties, s.online_booking, s.city, s.phone,
      ow.name as owner_name, ow.email as owner_email,
      (select count(*)::int from member m where m.organization_id = o.id) as members,
      (select coalesce(array_agg(m.role), '{}') from member m where m.organization_id = o.id) as roles,
      (select count(*)::int from patient p where p.organization_id = o.id) as patients,
      (select count(*)::int from appointment a where a.organization_id = o.id and a.starts_at >= now() - interval '30 days' and a.starts_at < now() + interval '1 day') as appts30,
      greatest(
        (select max(ss.updated_at) from session ss join member m on m.user_id = ss.user_id where m.organization_id = o.id),
        (select max(l.created_at) from audit_log l where l.organization_id = o.id and l.action not like 'admin.%'),
        (select max(a.created_at) from appointment a where a.organization_id = o.id)
      ) as last_active
    from organization o
    join clinic_settings s on s.organization_id = o.id
    left join lateral (
      select u.name, u.email from member m join "user" u on u.id = m.user_id
      where m.organization_id = o.id and m.role like '%owner%' order by m.created_at limit 1
    ) ow on true
    order by o.created_at desc
  `)) as unknown as Record<string, unknown>[];
  const overrides = await db.select().from(schema.clinicFeature);
  return rows.map((r) => {
    const id = r.id as string;
    const ov = overrides.filter((o) => o.organizationId === id).map((o) => ({ feature: o.feature, enabled: o.enabled }));
    const plan = r.plan as Plan;
    const planType = ov.some((o) => o.feature === FLEX_KEY && o.enabled) ? "flex" : "fixed";
    const features = resolveFeatures(plan, ov) as Set<string>;
    const roles = (r.roles as string[]) ?? [];
    const doctors = roles.filter((x) => roleHas(x, "doctor")).length;
    const modules = OPTIONAL_MODULES.filter((m) => features.has(m));
    const kind = r.kind as "clinic" | "solo";
    const country = r.country as Country;
    return {
      id,
      name: r.name as string,
      slug: (r.slug as string) ?? null,
      createdAt: new Date(r.created_at as string),
      country,
      currency: r.currency as string,
      kind,
      plan,
      planType,
      trialEndsAt: toDate(r.trial_ends_at),
      onboardedAt: toDate(r.onboarded_at),
      specialties: (r.specialties as string[]) ?? [],
      onlineBooking: !!r.online_booking,
      city: (r.city as string) ?? null,
      phone: (r.phone as string) ?? null,
      ownerName: (r.owner_name as string) ?? null,
      ownerEmail: (r.owner_email as string) ?? null,
      members: Number(r.members),
      doctors,
      patients: Number(r.patients),
      appts30: Number(r.appts30),
      lastActive: toDate(r.last_active),
      features,
      overrides: ov,
      modules,
      price: monthlyListPrice({ country, kind, plan, planType, modules, aiOn: features.has("ai_assistant"), doctors, features }),
    };
  });
});

/** AI spend (USD) and summary count per clinic for a month. */
export const aiUsage = cache(async (month = monthKey()) => {
  const rows = (await db.execute(sql`
    select organization_id,
      coalesce(sum(value) filter (where key like 'ai$:%' and key like ${"%:" + month}), 0)::bigint as micro,
      coalesce(sum(value) filter (where key = ${"ai:" + month}), 0)::int as calls
    from counter where key like 'ai%' group by organization_id
  `)) as unknown as { organization_id: string; micro: string | number; calls: number }[];
  return new Map(rows.map((r) => [r.organization_id, { usd: Number(r.micro) / 1_000_000, calls: Number(r.calls) }]));
});

export async function platformCounts() {
  const [r] = (await db.execute(sql`
    select (select count(*)::int from "user") as users,
      (select count(*)::int from patient) as patients,
      (select count(*)::int from appointment where starts_at >= now() - interval '30 days' and starts_at < now() + interval '1 day') as appts30,
      (select count(*)::int from integration_connection where status = 'active') as integrations,
      (select count(*)::int from patient where portal_token is not null) as portal
  `)) as unknown as { users: number; patients: number; appts30: number; integrations: number; portal: number }[];
  return r!;
}

/** Recent audit entries with clinic name and user email. Medical payloads are never returned. */
export async function recentAudit(opts: { orgId?: string; action?: string; limit?: number } = {}) {
  const limit = Math.min(opts.limit ?? 100, 500);
  const rows = (await db.execute(sql`
    select l.id, l.created_at, l.action, l.entity, l.organization_id, o.name as clinic, u.email as user_email, u.name as user_name
    from audit_log l
    left join organization o on o.id = l.organization_id
    left join "user" u on u.id = l.user_id
    where true
      ${opts.orgId ? sql`and l.organization_id = ${opts.orgId}` : sql``}
      ${opts.action ? sql`and l.action like ${opts.action.replace(/[%_]/g, "") + "%"}` : sql``}
    order by l.created_at desc limit ${limit}
  `)) as unknown as { id: string; created_at: string; action: string; entity: string; organization_id: string | null; clinic: string | null; user_email: string | null; user_name: string | null }[];
  return rows.map((r) => ({ ...r, createdAt: new Date(r.created_at) }));
}
