import { desc } from "drizzle-orm";
import { Megaphone, Trash2 } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { PageHeader, Section } from "@/components/ui/page-header";
import { AnnouncementBar } from "@/components/admin/announcement-banner";
import { ADMIN_LOCALES, pickText } from "@/lib/admin-metrics";
import { LOCALE_NAMES } from "@/lib/dict-admin";
import { getAdminI18n } from "@/server/admin";
import { adminCreateAnnouncement, adminDeleteAnnouncement, adminToggleAnnouncement } from "@/server/actions/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Announcements" };

export default async function AdminAnnouncements() {
  const [{ a, dt, locale }, rows] = await Promise.all([getAdminI18n(), db.select().from(schema.announcement).orderBy(desc(schema.announcement.createdAt)).limit(100)]);
  const t = a.announcements;
  const now = new Date();
  const status = (r: (typeof rows)[number]) =>
    !r.active ? "paused" : r.endsAt && r.endsAt <= now ? "ended" : r.startsAt > now ? "scheduled" : "live";
  const statusCls = { live: "bg-emerald-50 text-emerald-700", scheduled: "bg-sky-50 text-sky-700", ended: "bg-zinc-100 text-zinc-500", paused: "bg-amber-50 text-amber-800" };

  return (
    <div className="space-y-6">
      <PageHeader title={t.title} subtitle={t.sub} icon={Megaphone} />
      <div className="grid gap-6 lg:grid-cols-5">
        <Section title={t.new} className="lg:col-span-2">
          <form action={adminCreateAnnouncement} className="space-y-4 p-5">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted">{t.message}</p>
              {ADMIN_LOCALES.map((l) => (
                <div key={l} className="flex items-start gap-2">
                  <span className="mt-2.5 w-16 shrink-0 text-xs font-medium text-muted">{LOCALE_NAMES[l]}</span>
                  <textarea name={`m_${l}`} rows={2} maxLength={400} dir={l === "ar" ? "rtl" : "ltr"} className="input resize-y py-2" />
                </div>
              ))}
              <p className="text-[11px] text-muted">{t.messageHint}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="text-xs font-semibold text-muted">{t.tone}</span>
                <select name="tone" className="input py-2">
                  {Object.entries(t.tones).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold text-muted">{t.country}</span>
                <select name="country" className="input py-2">
                  <option value="">{t.everyone}</option>
                  {Object.entries(a.countries).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold text-muted">{t.starts}</span>
                <input type="datetime-local" name="startsAt" className="input py-2" />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold text-muted">{t.ends}</span>
                <input type="datetime-local" name="endsAt" className="input py-2" />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-muted">{t.link}</span>
              <input type="url" name="href" placeholder="https://keclinic.online/…" dir="ltr" className="input py-2" />
            </label>
            <button className="btn-primary w-full">{t.publish}</button>
          </form>
        </Section>

        <div className="space-y-3 lg:col-span-3">
          {rows.length === 0 && <p className="card p-10 text-center text-sm text-muted">{t.empty}</p>}
          {rows.map((r) => {
            const s = status(r);
            return (
              <div key={r.id} className="card overflow-hidden">
                <AnnouncementBar text={pickText(r.message, locale)} tone={r.tone} href={r.href} />
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs text-muted">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`badge ${statusCls[s]}`}>{t[s]}</span>
                    <span>{dt(r.startsAt)}{r.endsAt ? ` → ${dt(r.endsAt)}` : ""}</span>
                    <span>· {r.country ? a.countries[r.country as "EG" | "SA"] : t.everyone}</span>
                    <span>· {Object.keys(r.message).map((l) => l.toUpperCase()).join(" ")}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <form action={adminToggleAnnouncement}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="active" value={String(!r.active)} />
                      <button className="rounded-lg px-2.5 py-1.5 font-semibold text-ink hover:bg-black/5">{r.active ? t.pause : t.resume}</button>
                    </form>
                    <form action={adminDeleteAnnouncement}>
                      <input type="hidden" name="id" value={r.id} />
                      <button title={a.common.delete} className="grid size-8 place-items-center rounded-lg hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></button>
                    </form>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
