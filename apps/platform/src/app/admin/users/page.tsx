import Link from "next/link";
import { sql } from "drizzle-orm";
import { BadgeCheck, LogOut, UserRound } from "lucide-react";
import { db } from "@keclinic/db";
import { PageHeader } from "@/components/ui/page-header";
import { Search } from "@/components/admin/ui";
import { isSuperAdmin } from "@/lib/env";
import { getAdminI18n } from "@/server/admin";
import { adminRevokeSessions } from "@/server/actions/admin";
import { requireSuperAdmin } from "@/server/tenant";

export const dynamic = "force-dynamic";
export const metadata = { title: "Users" };

type Row = {
  id: string;
  name: string;
  email: string;
  email_verified: boolean;
  image: string | null;
  created_at: Date;
  providers: string[];
  clinics: { id: string; name: string; role: string }[] | null;
  last_seen: Date | null;
  sessions: number;
};

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const [me, { a, n, d, dt, list }, { q = "" }] = await Promise.all([requireSuperAdmin(), getAdminI18n(), searchParams]);
  const u = a.users;
  const term = q.trim().toLowerCase().replace(/[%_]/g, "");
  const rows = (await db.execute(sql`
    select u.id, u.name, u.email, u.email_verified, u.image, u.created_at,
      (select coalesce(array_agg(distinct ac.provider_id), '{}') from account ac where ac.user_id = u.id) as providers,
      (select json_agg(json_build_object('id', o.id, 'name', o.name, 'role', m.role) order by m.created_at) from member m join organization o on o.id = m.organization_id where m.user_id = u.id) as clinics,
      (select max(s.updated_at) from session s where s.user_id = u.id) as last_seen,
      (select count(*)::int from session s where s.user_id = u.id and s.expires_at > now()) as sessions
    from "user" u
    ${term ? sql`where lower(u.name) like ${"%" + term + "%"} or lower(u.email) like ${"%" + term + "%"}` : sql``}
    order by u.created_at desc limit 500
  `)) as unknown as Row[];

  return (
    <div className="space-y-6">
      <PageHeader title={u.title} subtitle={u.sub} icon={UserRound} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Search defaultValue={q} placeholder={u.search}>
          <button className="btn-dark h-10">{a.common.search}</button>
        </Search>
        <p className="text-sm text-muted">{a.common.showing(n(rows.length))}</p>
      </div>
      <div className="card overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>{u.name}</th>
              <th>{u.clinics}</th>
              <th>{u.method}</th>
              <th>{u.lastSeen}</th>
              <th>{u.joined}</th>
              <th className="text-end">{u.sessions}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-muted">{u.empty}</td></tr>}
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-brand-200 to-brand-400 text-xs font-bold text-night">
                      {r.image ? <img src={r.image} alt="" className="size-full object-cover" referrerPolicy="no-referrer" /> : r.name.trim().charAt(0)}
                    </span>
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 font-medium">
                        {r.name}
                        {r.email_verified && <BadgeCheck className="size-3.5 text-sky-600" aria-label={u.verified} />}
                        {isSuperAdmin(r.email) && <span className="badge ms-1 bg-night py-0 text-[10px] text-white">{a.title}</span>}
                        {r.id === me.user.id && <span className="badge ms-1 bg-brand-100 py-0 text-[10px] text-brand-800">{u.you}</span>}
                      </p>
                      <p className="text-xs text-muted" dir="ltr">{r.email}</p>
                    </div>
                  </div>
                </td>
                <td>
                  {r.clinics?.length ? (
                    <div className="flex max-w-64 flex-wrap gap-1">
                      {r.clinics.map((c) => (
                        <Link key={c.id} href={`/admin/clinics/${c.id}`} className="badge bg-zinc-100 text-zinc-700 hover:bg-brand-100" title={list(c.role.split(",").map((x) => a.roles[x.trim()] ?? x))}>
                          {c.name}
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-muted">{u.noClinic}</span>
                  )}
                </td>
                <td className="text-xs">{list(r.providers.map((p) => (p === "google" ? u.google : p === "credential" ? u.password : p)))}</td>
                <td className="whitespace-nowrap text-xs text-muted">{r.last_seen ? dt(new Date(r.last_seen)) : "—"}</td>
                <td className="whitespace-nowrap text-xs text-muted">{d(new Date(r.created_at))}</td>
                <td className="text-end tabular-nums">{n(r.sessions)}</td>
                <td className="text-end">
                  {r.sessions > 0 && r.id !== me.user.id && (
                    <form action={adminRevokeSessions}>
                      <input type="hidden" name="userId" value={r.id} />
                      <button title={u.signOutAll} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50">
                        <LogOut className="size-3.5" />
                        <span className="hidden xl:inline">{u.signOutAll}</span>
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
