import Link from "next/link";
import { and, desc, eq, isNull, like, lt, or } from "drizzle-orm";
import { History } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { PageHeader, Section } from "@/components/ui/page-header";
import { careDictionaries } from "@/lib/dict-care";
import { getI18n } from "@/lib/i18n";
import { cn, formatDateTime } from "@/lib/utils";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Activity log" };
const PAGE = 100;
/** Which audit actions belong to each filter. */
const AREAS: Record<string, string[]> = {
  appointment: ["appointment."],
  invoice: ["invoice.", "cash."],
  payment: ["payment."],
  medical: ["medical.", "ai.", "record_share."],
  patient: ["patient.", "feedback."],
  team: ["team.", "doctor."],
  stock: ["stock.", "purchase.", "product."],
  settings: ["settings.", "clinic.", "service.", "integration.", "plan.", "specialty."],
};

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ u?: string; a?: string; before?: string }> }) {
  const [ctx, { locale }, sp] = await Promise.all([requirePermission("team", "manage"), getI18n(), searchParams]);
  const d = careDictionaries[locale];
  const tz = ctx.settings.timezone;
  const before = sp.before && !Number.isNaN(Date.parse(sp.before)) ? new Date(sp.before) : undefined;
  const area = sp.a && AREAS[sp.a] ? sp.a : undefined;
  const people = await db
    .select({ id: schema.user.id, name: schema.user.name })
    .from(schema.member)
    .innerJoin(schema.user, eq(schema.user.id, schema.member.userId))
    .where(eq(schema.member.organizationId, ctx.orgId));
  const userFilter = sp.u === "system" ? isNull(schema.auditLog.userId) : sp.u && people.some((p) => p.id === sp.u) ? eq(schema.auditLog.userId, sp.u) : undefined;
  const rows = await db
    .select({ l: schema.auditLog, who: schema.user.name })
    .from(schema.auditLog)
    .leftJoin(schema.user, eq(schema.user.id, schema.auditLog.userId))
    .where(
      and(
        eq(schema.auditLog.organizationId, ctx.orgId),
        userFilter,
        area ? or(...AREAS[area]!.map((p) => like(schema.auditLog.action, `${p}%`))) : undefined,
        before ? lt(schema.auditLog.createdAt, before) : undefined,
      ),
    )
    .orderBy(desc(schema.auditLog.createdAt))
    .limit(PAGE);

  const q = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(Object.entries({ u: sp.u, a: area, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `?${next}`;
  };
  const chip = (on: boolean) => cn("badge py-1.5", on ? "bg-brand-600 text-white" : "bg-white ring-1 ring-line");
  const label = (action: string) => d.activity.actions[action] ?? action;
  const link = (l: (typeof rows)[number]["l"]) => {
    const data = (l.data ?? {}) as { patientId?: string };
    if (l.entity === "patient" && l.entityId) return `/patients/${l.entityId}`;
    if (l.entity === "invoice" && l.entityId) return `/finance/invoices/${l.entityId}`;
    if (data.patientId) return `/patients/${data.patientId}`;
    return null;
  };

  return (
    <div className="space-y-6">
      <PageHeader title={d.activity.title} subtitle={d.activity.subtitle} icon={History} />
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted">{d.activity.filterArea}</span>
          <Link href={q({ a: undefined, before: undefined })} className={chip(!area)}>{d.activity.all}</Link>
          {Object.keys(AREAS).map((k) => <Link key={k} href={q({ a: k, before: undefined })} className={chip(area === k)}>{d.activity.areas[k]}</Link>)}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted">{d.activity.filterUser}</span>
          <Link href={q({ u: undefined, before: undefined })} className={chip(!sp.u)}>{d.activity.all}</Link>
          {people.map((p) => <Link key={p.id} href={q({ u: p.id, before: undefined })} className={chip(sp.u === p.id)}>{p.name}</Link>)}
          <Link href={q({ u: "system", before: undefined })} className={chip(sp.u === "system")}>{d.activity.system}</Link>
        </div>
      </div>
      <Section>
        {rows.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted">{d.none}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr><th>{d.activity.when}</th><th>{d.activity.who}</th><th>{d.activity.what}</th></tr>
              </thead>
              <tbody>
                {rows.map(({ l, who }) => {
                  const href = link(l);
                  return (
                    <tr key={l.id}>
                      <td className="whitespace-nowrap text-xs text-muted">{formatDateTime(l.createdAt, tz, locale)}</td>
                      <td className="whitespace-nowrap font-medium">{who ?? d.activity.system}</td>
                      <td>{href ? <Link href={href} className="hover:text-brand-700 hover:underline">{label(l.action)}</Link> : label(l.action)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>
      {rows.length === PAGE && (
        <div className="flex justify-center">
          <Link href={q({ before: rows[rows.length - 1]!.l.createdAt.toISOString() })} className="btn-outline">{d.activity.more}</Link>
        </div>
      )}
    </div>
  );
}
