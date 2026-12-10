import { eq, sql } from "drizzle-orm";
import { DoorOpen, Cpu, LayoutGrid } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { MagicCard } from "@/components/ui/magic-card";
import { EmptyState, PageHeader } from "@/components/ui/page-header";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { dayRange, todayIn } from "@/lib/time";
import { cn } from "@/lib/utils";
import { createResourceAction, toggleResourceAction } from "@/server/actions/modules";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Rooms & devices" };

export default async function ResourcesPage() {
  const [ctx, { m, t }] = await Promise.all([requirePermission("service", "read"), getI18n()]);
  const r = m.resources;
  const { start, end } = dayRange(todayIn(ctx.settings.timezone), ctx.settings.timezone);
  const rows = await db
    .select({
      res: schema.resource,
      today: sql<number>`(select count(*)::int from appointment ap where ap.resource_id = "resource"."id" and ap.starts_at >= ${start.toISOString()}::timestamptz and ap.starts_at < ${end.toISOString()}::timestamptz and ap.status not in ('cancelled','no_show'))`,
    })
    .from(schema.resource)
    .where(eq(schema.resource.organizationId, ctx.orgId))
    .orderBy(schema.resource.kind, schema.resource.name);
  const manage = can(ctx.role, "service", "create");

  return (
    <div className="space-y-6">
      <PageHeader title={r.title} subtitle={r.subtitle} icon={LayoutGrid} />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        {rows.length === 0 ? (
          <section className="card overflow-hidden"><EmptyState icon={LayoutGrid} title={r.empty} hint={r.emptyHint} /></section>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map(({ res, today }) => {
              const Icon = res.kind === "room" ? DoorOpen : Cpu;
              return (
                <MagicCard key={res.id} className={cn("p-5", !res.active && "opacity-60")}>
                  <div className="flex items-center gap-3">
                    <span className={cn("grid size-11 place-items-center rounded-2xl", res.kind === "room" ? "bg-sky-50 text-sky-700" : "bg-violet-50 text-violet-700")}><Icon className="size-5" /></span>
                    <div>
                      <p className="font-semibold">{res.name}</p>
                      <p className="text-xs text-muted">{r.kinds[res.kind]}</p>
                    </div>
                  </div>
                  <p className="mt-4 text-sm"><b className="text-xl tabular-nums">{today}</b> <span className="text-muted">{r.bookingsToday}</span></p>
                  {manage && (
                    <form action={toggleResourceAction} className="mt-3 flex justify-end">
                      <input type="hidden" name="id" value={res.id} />
                      <input type="hidden" name="active" value={String(!res.active)} />
                      <button className="btn-ghost px-3 py-1.5 text-xs">{res.active ? t.common.inactive : t.common.active}</button>
                    </form>
                  )}
                </MagicCard>
              );
            })}
          </div>
        )}
        {manage && (
          <section className="card h-fit p-5">
            <h2 className="mb-4 font-semibold">{r.add}</h2>
            <ActionForm action={createResourceAction} submitLabel={t.common.save} pendingLabel={t.common.loading} errors={m.errors} className="grid gap-3">
              <input name="name" className="input" placeholder={r.name} required maxLength={80} />
              <select name="kind" className="input" defaultValue="device">
                <option value="device">{r.kinds.device}</option>
                <option value="room">{r.kinds.room}</option>
              </select>
            </ActionForm>
          </section>
        )}
      </div>
    </div>
  );
}
