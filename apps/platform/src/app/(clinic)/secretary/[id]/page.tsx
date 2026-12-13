import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { ArrowLeft, ArrowRight, Bot, Headset, UserRound } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { secretaryDict } from "@/lib/dict-secretary";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { formatDateTime } from "@/lib/utils";
import { markConversationRead, setConversationMode, staffReply } from "@/server/actions/secretary";
import { requireClinic } from "@/server/tenant";
import { Bubble } from "../_chat";

export const metadata = { title: "WhatsApp chat" };

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const [ctx, { locale }, { id }] = await Promise.all([requireClinic(), getI18n(), params]);
  if (!ctx.features.has("ai_secretary")) redirect("/secretary");
  if (!can(ctx.role, "appointment", "read_all")) redirect("/secretary/followups");
  const d = secretaryDict[locale];
  const Back = locale === "ar" ? ArrowRight : ArrowLeft;
  const [row] = await db
    .select({ c: schema.waConversation, patient: schema.patient.fullName })
    .from(schema.waConversation)
    .leftJoin(schema.patient, eq(schema.patient.id, schema.waConversation.patientId))
    .where(and(eq(schema.waConversation.id, id), eq(schema.waConversation.organizationId, ctx.orgId)))
    .limit(1);
  if (!row) notFound();
  const c = row.c;
  const msgs = await db.select().from(schema.waMessage).where(eq(schema.waMessage.conversationId, c.id)).orderBy(asc(schema.waMessage.createdAt)).limit(300);
  if (c.unread) await markConversationRead(c.id);
  const human = c.mode === "human";

  return (
    <div className="space-y-4">
      <Link href="/secretary" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><Back className="size-4" />{d.chat.back}</Link>
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <p className="text-lg font-bold">{row.patient ?? c.contactName ?? d.list.unknown}</p>
          <p className="text-sm text-muted" dir="ltr">{c.phone}</p>
          {c.patientId && <Link href={`/patients/${c.patientId}`} className="mt-1 inline-flex items-center gap-1 text-sm text-brand-700 hover:underline"><UserRound className="size-3.5" />{d.chat.patient}</Link>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={human ? "badge bg-amber-50 text-amber-800 ring-1 ring-amber-200" : "badge bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"}>
            {human ? <Headset className="me-1 inline size-3.5" /> : <Bot className="me-1 inline size-3.5" />}
            {human ? d.list.human : d.list.ai}
          </span>
          <form action={setConversationMode}>
            <input type="hidden" name="id" value={c.id} />
            <input type="hidden" name="mode" value={human ? "ai" : "human"} />
            <button className="btn-outline px-3 py-1.5 text-sm">{human ? d.chat.handBack : d.chat.takeOver}</button>
          </form>
        </div>
      </div>
      {human && <p className="rounded-xl bg-amber-50 px-4 py-2 text-sm text-amber-900 ring-1 ring-amber-200">{c.handoffReason ? `${d.chat.handoff}: ${c.handoffReason}. ` : ""}{d.chat.humanNote}</p>}

      <div className="card space-y-2 p-4">
        {msgs.map((m) => (
          <Bubble key={m.id} out={m.direction === "out"} who={d.chat.who[m.author as keyof typeof d.chat.who] ?? m.author} body={m.body} at={formatDateTime(m.createdAt, ctx.settings.timezone, locale)} failed={m.status === "failed" ? d.chat.failed : null} author={m.author} />
        ))}
      </div>

      <ActionForm action={staffReply} submitLabel={d.chat.send} pendingLabel={d.chat.sending} errors={d.errors} notices={["not_connected"]} className="card grid gap-3 p-4">
        <input type="hidden" name="conversationId" value={c.id} />
        <textarea name="text" rows={3} className="input" placeholder={d.chat.reply} required maxLength={2000} />
      </ActionForm>
    </div>
  );
}
