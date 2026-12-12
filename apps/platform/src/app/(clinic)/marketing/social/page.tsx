import Link from "next/link";
import { and, asc, eq, gte, lt } from "drizzle-orm";
import { ChevronLeft, ChevronRight, Share2 } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { PageHeader, Section } from "@/components/ui/page-header";
import { marketingDict } from "@/lib/dict-marketing";
import { getI18n } from "@/lib/i18n";
import { intlTag } from "@/lib/locale";
import { HEALTH_DAYS, ideasFor } from "@/lib/marketing/social-ideas";
import { siteSpecialty } from "@/lib/marketing/site-content";
import { can } from "@/lib/permissions";
import { todayIn } from "@/lib/time";
import { addPost, setPostStatus } from "@/server/actions/marketing";
import { requireTool } from "@/server/marketing";
import { CopyLink } from "../../doctor/copy-link";

export const metadata = { title: "Social planner" };

export default async function SocialPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const [ctx, { locale }, sp] = await Promise.all([requireTool("mkt_social"), getI18n(), searchParams]);
  const d = marketingDict[locale];
  const s = d.social;
  const lang = locale === "ar" ? "ar" : "en";
  const today = todayIn(ctx.settings.timezone);
  const month = /^\d{4}-\d{2}$/.test(sp.m ?? "") ? sp.m! : today.slice(0, 7);
  const [y, mo] = month.split("-").map(Number) as [number, number];
  const first = `${month}-01`;
  const nextM = new Date(Date.UTC(y, mo, 1)).toISOString().slice(0, 7);
  const prevM = new Date(Date.UTC(y, mo - 2, 1)).toISOString().slice(0, 7);
  const posts = await db
    .select()
    .from(schema.mktPost)
    .where(and(eq(schema.mktPost.organizationId, ctx.orgId), gte(schema.mktPost.day, first), lt(schema.mktPost.day, `${nextM}-01`)))
    .orderBy(asc(schema.mktPost.day));
  const specialty = siteSpecialty(undefined, ctx.settings.specialties);
  const ideas = ideasFor(specialty);
  const manage = can(ctx.role, "crm", "manage");
  const fmtDay = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(intlTag(locale), { ...o, timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

  // Health days in the next 60 days
  const now = new Date(`${today}T12:00:00Z`);
  const upcoming = HEALTH_DAYS.map((h) => {
    let dt = new Date(Date.UTC(now.getUTCFullYear(), h.m - 1, h.d, 12));
    if (dt < now) dt = new Date(Date.UTC(now.getUTCFullYear() + 1, h.m - 1, h.d, 12));
    return { ...h, iso: dt.toISOString().slice(0, 10), days: Math.round((dt.getTime() - now.getTime()) / 86_400_000) };
  })
    .filter((h) => h.days <= 60)
    .sort((a, b) => a.days - b.days);

  return (
    <div className="space-y-6">
      <PageHeader title={s.title} subtitle={s.sub} icon={Share2} />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Section
            title={`${s.calendar} · ${fmtDay(first, { month: "long", year: "numeric" })}`}
            action={
              <div className="flex gap-1">
                <Link href={`?m=${prevM}`} className="btn-ghost px-2 py-1" aria-label={s.prev}><ChevronRight className="size-4 ltr:rotate-180" /></Link>
                <Link href={`?m=${nextM}`} className="btn-ghost px-2 py-1" aria-label={s.next}><ChevronLeft className="size-4 ltr:rotate-180" /></Link>
              </div>
            }
          >
            {posts.length === 0 ? (
              <p className="p-5 text-sm text-muted">{s.empty}</p>
            ) : (
              <ul className="divide-y divide-line">
                {posts.map((p) => (
                  <li key={p.id} className="flex items-start gap-4 p-4">
                    <div className="w-14 shrink-0 rounded-xl bg-brand-50 py-1.5 text-center text-brand-800">
                      <p className="text-lg font-bold leading-none">{fmtDay(p.day, { day: "numeric" })}</p>
                      <p className="text-[11px]">{fmtDay(p.day, { weekday: "short" })}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{p.title}</p>
                      <p className="text-xs text-muted">{s.channels[p.channel as keyof typeof s.channels] ?? p.channel}</p>
                      {p.caption && <p className="mt-1 whitespace-pre-line text-sm text-muted">{p.caption}</p>}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className={`badge ${p.status === "posted" ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-700"}`}>{p.status === "posted" ? s.posted : s.planned}</span>
                      {manage && (
                        <form action={setPostStatus} className="flex gap-1">
                          <input type="hidden" name="id" value={p.id} />
                          {p.status !== "posted" && <button name="status" value="posted" className="btn-ghost px-2 py-0.5 text-xs">{s.markPosted}</button>}
                          <button name="delete" value="1" className="btn-ghost px-2 py-0.5 text-xs text-muted">{d.common.delete}</button>
                        </form>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>
          <Section title={s.ideas}>
            <ul className="grid gap-3 p-4 md:grid-cols-2">
              {ideas.map((i) => (
                <li key={i[lang].t} className="rounded-xl border border-line p-4">
                  <p className="font-semibold">{i[lang].t}</p>
                  <p className="mt-1 text-sm text-muted">{i[lang].c}</p>
                  <div className="mt-3"><CopyLink url={i[lang].c} label={d.common.copy} /></div>
                </li>
              ))}
            </ul>
          </Section>
        </div>
        <div className="space-y-6">
          {manage && (
            <section className="card p-5">
              <h2 className="mb-4 font-semibold">{s.plan}</h2>
              <ActionForm action={addPost} submitLabel={d.common.add} pendingLabel="…" errors={d.errors} className="grid gap-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="label" htmlFor="day">{s.day}</label>
                    <input id="day" name="day" type="date" required defaultValue={today} className="input" />
                  </div>
                  <div>
                    <label className="label" htmlFor="channel">{s.channel}</label>
                    <select id="channel" name="channel" className="input">{Object.entries(s.channels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor="title">{s.titleF}</label>
                  <input id="title" name="title" required maxLength={120} className="input" list="idea-titles" />
                  <datalist id="idea-titles">{ideas.map((i) => <option key={i[lang].t} value={i[lang].t} />)}</datalist>
                </div>
                <div>
                  <label className="label" htmlFor="caption">{s.caption}</label>
                  <textarea id="caption" name="caption" rows={4} maxLength={2200} className="input" />
                </div>
              </ActionForm>
            </section>
          )}
          <Section title={s.days}>
            <ul className="divide-y divide-line">
              {upcoming.map((h) => (
                <li key={h.iso} className={`flex items-center justify-between gap-3 px-5 py-3 ${h.for?.includes(specialty) ? "bg-brand-50/60" : ""}`}>
                  <span className="text-sm font-medium">{h[lang]}</span>
                  <span className="text-xs text-muted">{fmtDay(h.iso, { day: "numeric", month: "short" })}</span>
                </li>
              ))}
              {upcoming.length === 0 && <li className="p-5 text-sm text-muted">{d.common.none}</li>}
            </ul>
          </Section>
        </div>
      </div>
    </div>
  );
}
