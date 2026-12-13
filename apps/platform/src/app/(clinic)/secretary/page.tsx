import Link from "next/link";
import { redirect } from "next/navigation";
import { and, desc, eq, not, like, sql } from "drizzle-orm";
import { Bot, Headset, MessagesSquare } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { EmptyState } from "@/components/ui/page-header";
import { secretaryDict } from "@/lib/dict-secretary";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { cn, formatDateTime } from "@/lib/utils";
import { connectionsFor } from "@/server/integrations/connections";
import { requireClinic } from "@/server/tenant";
import { SecretaryHeader, SecretaryOffer } from "./_bits";

export const metadata = { title: "AI WhatsApp secretary" };

export default async function SecretaryChats({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const [ctx, { locale }, sp] = await Promise.all([requireClinic(), getI18n(), searchParams]);
  const d = secretaryDict[locale];
  const on = ctx.features.has("ai_secretary");
  if (on && !can(ctx.role, "appointment", "read_all")) redirect("/secretary/followups");
  const conns = await connectionsFor(ctx.orgId, "kechat");
  const onlyHuman = sp.f === "human";

  const C = schema.waConversation;
  const rows = on
    ? await db
        .select({
          c: C,
          patient: schema.patient.fullName,
          last: sql<string | null>`(select m.body from wa_message m where m.conversation_id = ${C.id} order by m.created_at desc limit 1)`,
        })
        .from(C)
        .leftJoin(schema.patient, eq(schema.patient.id, C.patientId))
        .where(and(eq(C.organizationId, ctx.orgId), not(like(C.phone, "test:%")), onlyHuman ? eq(C.mode, "human") : undefined))
        .orderBy(desc(C.urgent), desc(sql`${C.mode} = 'human'`), desc(C.lastMessageAt))
        .limit(100)
    : [];

  return (
    <div className="space-y-6">
      <SecretaryHeader ctx={ctx} locale={locale} />
      {!on ? (
        <SecretaryOffer ctx={ctx} locale={locale} hasKeChat={conns.length > 0} />
      ) : (
        <>
          <div className="flex gap-2 text-sm">
            <Link href="/secretary" className={cn("rounded-full px-3 py-1 ring-1 ring-line", !onlyHuman && "bg-ink text-white")}>{d.list.filterAll}</Link>
            <Link href="/secretary?f=human" className={cn("rounded-full px-3 py-1 ring-1 ring-line", onlyHuman && "bg-ink text-white")}>{d.list.filterHuman}</Link>
          </div>
          {rows.length === 0 ? (
            <EmptyState icon={MessagesSquare} title={d.list.empty} hint={d.list.emptyHint} />
          ) : (
            <ul className="card divide-y divide-line">
              {rows.map(({ c, patient, last }) => (
                <li key={c.id}>
                  <Link href={`/secretary/${c.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-zinc-50 dark:hover:bg-white/5">
                    <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", c.mode === "human" ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700")}>
                      {c.mode === "human" ? <Headset className="size-4" /> : <Bot className="size-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 font-medium">
                        <span className="truncate">{patient ?? c.contactName ?? d.list.unknown}</span>
                        <span className="text-xs text-muted" dir="ltr">{c.phone}</span>
                        {c.urgent && <span className="badge bg-red-50 text-red-700 ring-1 ring-red-200">{d.list.urgent}</span>}
                        {c.unread > 0 && <span className="badge bg-brand-500 text-white">{c.unread}</span>}
                      </p>
                      <p className="truncate text-sm text-muted">{c.mode === "human" && c.handoffReason ? `↪ ${c.handoffReason}` : (last ?? "")}</p>
                    </div>
                    <div className="text-end text-xs text-muted">
                      <p>{c.lastMessageAt ? formatDateTime(c.lastMessageAt, ctx.settings.timezone, locale) : ""}</p>
                      <p>{c.mode === "human" ? d.list.human : d.list.ai}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
