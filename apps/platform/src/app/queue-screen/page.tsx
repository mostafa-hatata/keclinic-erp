import { and, asc, eq, gte, inArray, lt } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { AutoRefresh } from "@/components/auto-refresh";
import { getI18n } from "@/lib/i18n";
import { dayRange, todayIn } from "@/lib/time";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Queue" };

/** Waiting-room TV: queue numbers and first names only (no phones, no services). */
export default async function QueueScreen() {
  const [ctx, { f }] = await Promise.all([requirePermission("appointment", "read"), getI18n()]);
  const tz = ctx.settings.timezone;
  const { start, end } = dayRange(todayIn(tz), tz);
  const rows = await db
    .select({ n: schema.appointment.queueNumber, status: schema.appointment.status, startedAt: schema.appointment.startedAt, patient: schema.patient.fullName, doctor: schema.user.name })
    .from(schema.appointment)
    .innerJoin(schema.patient, eq(schema.patient.id, schema.appointment.patientId))
    .leftJoin(schema.user, eq(schema.user.id, schema.appointment.providerUserId))
    .where(and(eq(schema.appointment.organizationId, ctx.orgId), gte(schema.appointment.startsAt, start), lt(schema.appointment.startsAt, end), inArray(schema.appointment.status, ["arrived", "in_session"])))
    .orderBy(asc(schema.appointment.queueNumber));
  const first = (n: string) => n.split(/\s+/)[0];
  const inside = rows.filter((r) => r.status === "in_session").sort((a, b) => (b.startedAt?.getTime() ?? 0) - (a.startedAt?.getTime() ?? 0));
  const waiting = rows.filter((r) => r.status === "arrived");
  return (
    <main className="min-h-dvh bg-zinc-950 p-8 text-white">
      <AutoRefresh seconds={10} />
      <h1 className="mb-8 text-center text-3xl font-bold text-white/80">{ctx.clinicName}</h1>
      <div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
        <section>
          <h2 className="mb-4 text-2xl font-semibold text-emerald-300">{f.screen.now}</h2>
          <ul className="space-y-4">
            {inside.map((r, i) => (
              <li key={i} className="flex items-center justify-between rounded-3xl bg-emerald-500/15 p-6 ring-1 ring-emerald-400/30">
                <span className="text-7xl font-black tabular-nums text-emerald-300">#{r.n ?? "-"}</span>
                <span className="text-end">
                  <span className="block text-3xl font-bold">{first(r.patient)}</span>
                  {r.doctor && <span className="block text-xl text-white/60">{f.screen.room} {r.doctor}</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="mb-4 text-2xl font-semibold text-amber-300">{f.screen.waiting} · {waiting.length}</h2>
          <ul className="grid grid-cols-3 gap-3">
            {waiting.map((r, i) => (
              <li key={i} className="rounded-2xl bg-white/5 p-4 text-center ring-1 ring-white/10">
                <span className="block text-4xl font-black tabular-nums text-amber-300">#{r.n ?? "-"}</span>
                <span className="block truncate text-lg text-white/70">{first(r.patient)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
