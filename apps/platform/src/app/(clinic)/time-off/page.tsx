import Link from "next/link";
import { and, asc, desc, eq, gte, lt } from "drizzle-orm";
import { CalendarOff, Trash2 } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { workflowDict } from "@/lib/dict-workflow";
import { PageHeader, Section } from "@/components/ui/page-header";
import { daysBetween } from "@/lib/care";
import { colorOf } from "@/lib/colors";
import { careDictionaries } from "@/lib/dict-care";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { todayIn } from "@/lib/time";
import { cn, formatDate } from "@/lib/utils";
import { deleteTimeOff, saveTimeOff } from "@/server/actions/care";
import { clashingVisits } from "@/server/care";
import { lookupProviders } from "@/server/lookups";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Time off" };

export default async function TimeOffPage() {
  const [ctx, { locale }] = await Promise.all([requirePermission("appointment", "read"), getI18n()]);
  const d = careDictionaries[locale];
  const tz = ctx.settings.timezone;
  const today = todayIn(tz);
  const manager = can(ctx.role, "team", "manage");
  const providers = await lookupProviders(ctx.orgId);
  const [upcoming, past] = await Promise.all([
    db.select().from(schema.doctorTimeOff).where(and(eq(schema.doctorTimeOff.organizationId, ctx.orgId), gte(schema.doctorTimeOff.endsOn, today))).orderBy(asc(schema.doctorTimeOff.startsOn)),
    db.select().from(schema.doctorTimeOff).where(and(eq(schema.doctorTimeOff.organizationId, ctx.orgId), lt(schema.doctorTimeOff.endsOn, today))).orderBy(desc(schema.doctorTimeOff.startsOn)).limit(20),
  ]);
  const clashes = await Promise.all(upcoming.map((o) => clashingVisits(ctx.orgId, o.userId, o.startsOn < today ? today : o.startsOn, o.endsOn, tz)));
  const who = (id: string) => providers.find((p) => p.id === id);
  const choices = manager ? providers : providers.filter((p) => p.id === ctx.user.id);
  const fd = (x: string) => formatDate(x, tz, locale);

  const Row = ({ o, clash }: { o: (typeof upcoming)[number]; clash?: number }) => {
    const p = who(o.userId);
    const mine = manager || o.userId === ctx.user.id;
    return (
      <li className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 first:border-t-0">
        <div>
          <p className="flex items-center gap-2 font-medium">{p && <span className={cn("size-2.5 rounded-full", colorOf(p.color).dot)} />}{p?.name ?? "—"}</p>
          <p className="text-sm text-muted">{fd(o.startsOn)}{o.endsOn !== o.startsOn && ` – ${fd(o.endsOn)}`} · {d.timeOff.days(daysBetween(o.startsOn, o.endsOn))}{o.reason && ` · ${o.reason}`}</p>
          {!!clash && <p className="mt-1 text-xs font-medium text-red-700">{d.timeOff.clash(clash)}</p>}
          {!!clash && can(ctx.role, "appointment", "update") && (
            <Link href={`/reassign?doctor=${o.userId}&from=${o.startsOn < today ? today : o.startsOn}&to=${o.endsOn}`} className="mt-1 inline-block text-xs font-medium text-brand-700 hover:underline">{workflowDict[locale].reassign.title} →</Link>
          )}
        </div>
        {mine && clash !== undefined && (
          <form action={deleteTimeOff}>
            <input type="hidden" name="id" value={o.id} />
            <button className="btn-ghost text-sm text-red-700"><Trash2 className="size-4" />{d.timeOff.remove}</button>
          </form>
        )}
      </li>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader title={d.timeOff.title} subtitle={d.timeOff.subtitle} icon={CalendarOff} />
      {choices.length > 0 ? (
        <Section title={d.timeOff.add}>
          <ActionForm action={saveTimeOff} submitLabel={d.save} pendingLabel={d.saving} errors={d.errors} className="grid gap-4 p-5 sm:grid-cols-4">
            <label className="block space-y-1 text-sm">
              <span className="font-medium">{d.timeOff.doctor}</span>
              <select name="userId" className="input" defaultValue={choices.some((c) => c.id === ctx.user.id) ? ctx.user.id : choices[0]!.id}>
                {choices.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
            <label className="block space-y-1 text-sm"><span className="font-medium">{d.timeOff.from}</span><input type="date" name="startsOn" min={today} defaultValue={today} required className="input" /></label>
            <label className="block space-y-1 text-sm"><span className="font-medium">{d.timeOff.to}</span><input type="date" name="endsOn" min={today} defaultValue={today} required className="input" /></label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">{d.timeOff.reason}</span>
              <input name="reason" list="off-reasons" className="input" />
              <datalist id="off-reasons">{d.timeOff.reasons.map((r) => <option key={r} value={r} />)}</datalist>
            </label>
          </ActionForm>
        </Section>
      ) : (
        <p className="text-sm text-muted">{d.timeOff.ownOnly}</p>
      )}
      <Section title={d.timeOff.upcoming}>
        {upcoming.length === 0 ? <p className="px-5 py-8 text-center text-sm text-muted">{d.none}</p> : <ul>{upcoming.map((o, i) => <Row key={o.id} o={o} clash={clashes[i]} />)}</ul>}
      </Section>
      {past.length > 0 && (
        <Section title={d.timeOff.past}>
          <ul className="opacity-70">{past.map((o) => <Row key={o.id} o={o} />)}</ul>
        </Section>
      )}
    </div>
  );
}
