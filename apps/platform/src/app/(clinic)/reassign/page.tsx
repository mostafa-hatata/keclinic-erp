import { ArrowLeftRight, Check, MessageCircle, X } from "lucide-react";
import { db, movableBookings, rankTargets, REASSIGN_REASONS } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { workflowDict } from "@/lib/dict-workflow";
import { waLink } from "@/lib/freelance";
import { getI18n } from "@/lib/i18n";
import { addDays, dayRange, isDateString, todayIn } from "@/lib/time";
import { canApproveMoves } from "@/lib/workflow";
import { cn, formatDateTime } from "@/lib/utils";
import { decideMove, requestMoves } from "@/server/actions/workflow";
import { lookupProviders, lookupServices } from "@/server/lookups";
import { requirePermission } from "@/server/tenant";
import { pendingMoves, targetInfo } from "@/server/workflow";

export const metadata = { title: "Move bookings" };

export default async function ReassignPage({ searchParams }: { searchParams: Promise<{ doctor?: string; from?: string; to?: string; error?: string }> }) {
  const [ctx, { locale }, sp] = await Promise.all([requirePermission("appointment", "update"), getI18n(), searchParams]);
  const w = workflowDict[locale];
  const r = w.reassign;
  const tz = ctx.settings.timezone;
  const today = todayIn(tz);
  const from = isDateString(sp.from) ? sp.from : today;
  const to = isDateString(sp.to) ? sp.to : addDays(from, 30);
  const [providers, services, requests] = await Promise.all([lookupProviders(ctx.orgId), lookupServices(ctx.orgId, locale), pendingMoves(ctx.orgId)]);
  const doctor = providers.find((p) => p.id === sp.doctor);
  const bookings = doctor ? await movableBookings(db, ctx.orgId, doctor.id, dayRange(from, tz).start, dayRange(to, tz).end) : [];
  const others = providers.filter((p) => p.id !== doctor?.id);
  const dayOf = (d: Date) => todayIn(tz, d);
  const info = await targetInfo(ctx.orgId, bookings, others.map((o) => o.id), dayOf);
  // the best single doctor for the whole batch: free for the most bookings
  const score = new Map(others.map((o) => [o.id, 0]));
  for (const b of bookings) {
    const ranked = rankTargets((info.get(b.id) ?? []).map((x) => ({ ...x, name: others.find((o) => o.id === x.userId)?.name ?? "" })));
    ranked.forEach((x, i) => score.set(x.userId, (score.get(x.userId) ?? 0) + (x.busy ? 0 : 3) + (x.doesService ? 1 : 0) - i * 0.01));
  }
  const best = [...score.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const approve = canApproveMoves(ctx.role);
  const pending = requests.filter((x) => x.r.status === "pending");
  const done = requests.filter((x) => x.r.status !== "pending").slice(0, 30);
  const svc = (id: string | null) => services.find((s) => s.id === id)?.name ?? "";
  const nameOf = (id: string) => providers.find((p) => p.id === id)?.name ?? "";

  return (
    <div className="space-y-6">
      <PageHeader title={r.title} subtitle={r.subtitle} icon={ArrowLeftRight} />
      {sp.error && <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{w.errors[sp.error] ?? w.errors.default}</p>}

      {pending.length > 0 && (
        <Section title={`${r.pending} (${pending.length})`}>
          {!approve && <p className="px-5 pt-3 text-xs text-muted">{r.canApprove}</p>}
          <ul>
            {pending.map(({ r: q, a, patient, phone, fromName, toName }) => (
              <li key={q.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 first:border-t-0">
                <div>
                  <p className="font-medium">{patient} · {formatDateTime(a.startsAt, tz, locale)}</p>
                  <p className="text-xs text-muted">{fromName ?? "—"} → <b className="text-ink">{toName}</b> · {r.reasons[q.reason] ?? q.reason}{q.note && ` · ${q.note}`}</p>
                </div>
                {approve && (
                  <div className="flex items-center gap-2">
                    <form action={decideMove}>
                      <input type="hidden" name="id" value={q.id} />
                      <input type="hidden" name="approve" value="1" />
                      <button className="btn-primary text-sm"><Check className="size-4" />{r.approve}</button>
                    </form>
                    <form action={decideMove} className="flex items-center gap-1">
                      <input type="hidden" name="id" value={q.id} />
                      <input type="hidden" name="approve" value="0" />
                      <input name="note" placeholder={r.rejectNote} className="input h-8 w-32 text-xs" />
                      <button className="btn-ghost text-sm text-red-700"><X className="size-4" />{r.reject}</button>
                    </form>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title={r.pick}>
        <form className="grid gap-3 p-5 sm:grid-cols-4 sm:items-end">
          <label className="block space-y-1 text-sm">
            <span className="font-medium">{r.pick}</span>
            <select name="doctor" defaultValue={doctor?.id ?? ""} className="input" required>
              <option value="">—</option>
              {providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label className="block space-y-1 text-sm"><span className="font-medium">{r.from}</span><input type="date" name="from" defaultValue={from} className="input" /></label>
          <label className="block space-y-1 text-sm"><span className="font-medium">{r.to}</span><input type="date" name="to" defaultValue={to} className="input" /></label>
          <button className="btn-secondary">{r.show}</button>
        </form>
        {doctor && (bookings.length === 0 ? (
          <EmptyState icon={ArrowLeftRight} title={r.none} />
        ) : (
          <ActionForm action={requestMoves} submitLabel={r.request} pendingLabel={w.saving} success={w.saved} errors={w.errors} okNotices={{ requested: r.requested(Number.NaN).replace("NaN", "{n}") }} className="space-y-4 border-t border-line p-5">
            <ul className="divide-y divide-line rounded-xl border border-line">
              {bookings.map((b) => {
                const rows = rankTargets((info.get(b.id) ?? []).map((x) => ({ ...x, name: nameOf(x.userId) })));
                return (
                  <li key={b.id} className="flex flex-wrap items-center gap-3 px-4 py-2 text-sm">
                    <input type="checkbox" name="ids" value={b.id} defaultChecked />
                    <span className="font-medium">{formatDateTime(b.startsAt, tz, locale)}</span>
                    <span className="text-muted">{svc(b.serviceId)}</span>
                    <span className="ms-auto flex flex-wrap gap-1 text-xs">
                      {rows.slice(0, 3).map((x) => (
                        <span key={x.userId} className={cn("rounded px-1.5 py-0.5", x.busy ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700")}>
                          {x.name}: {x.busy ? r.busy : r.free}{x.doesService ? ` · ${r.doesService}` : ""}
                        </span>
                      ))}
                    </span>
                  </li>
                );
              })}
            </ul>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block space-y-1 text-sm">
                <span className="font-medium">{r.target}</span>
                <select name="toUserId" defaultValue={best} className="input" required>
                  {others.map((o) => <option key={o.id} value={o.id}>{o.name}{o.id === best ? ` (${r.best})` : ""}</option>)}
                </select>
              </label>
              <label className="block space-y-1 text-sm">
                <span className="font-medium">{r.reason}</span>
                <select name="reason" className="input">{REASSIGN_REASONS.map((x) => <option key={x} value={x}>{r.reasons[x]}</option>)}</select>
              </label>
              <label className="block space-y-1 text-sm"><span className="font-medium">{r.note}</span><input name="note" className="input" /></label>
            </div>
          </ActionForm>
        ))}
      </Section>

      {done.length > 0 && (
        <Section title={r.history}>
          <ul>
            {done.map(({ r: q, a, patient, phone, toName }) => {
              const link = q.status === "approved" ? waLink(phone, r.tellText(patient.split(" ")[0] ?? patient, toName ?? "", formatDateTime(a.startsAt, tz, locale))) : null;
              return (
                <li key={q.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-2.5 text-sm first:border-t-0">
                  <span>{patient} · {formatDateTime(a.startsAt, tz, locale)} → {toName}</span>
                  <span className="flex items-center gap-2">
                    <span className={cn("rounded px-1.5 py-0.5 text-xs", q.status === "approved" ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-muted")}>{r[q.status as "approved" | "rejected" | "cancelled"]}{q.decisionNote ? ` · ${q.decisionNote}` : ""}</span>
                    {link && <a href={link} target="_blank" rel="noreferrer" className="btn-ghost text-xs"><MessageCircle className="size-3.5" />{r.tellPatient}</a>}
                  </span>
                </li>
              );
            })}
          </ul>
        </Section>
      )}
    </div>
  );
}
