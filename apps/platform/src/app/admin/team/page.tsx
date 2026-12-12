import { desc, inArray } from "drizzle-orm";
import { ShieldCheck, Trash2 } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { PageHeader, Section } from "@/components/ui/page-header";
import { env } from "@/lib/env";
import { getAdminI18n } from "@/server/admin";
import { adminAddMember, adminRemoveMember, adminSetMemberRole } from "@/server/actions/admin";
import { requireSuperAdmin } from "@/server/tenant";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin team" };

export default async function AdminTeam() {
  const [me, { a, d }] = await Promise.all([requireSuperAdmin("owner"), getAdminI18n()]);
  const t = a.team;
  const members = await db.select().from(schema.adminMember).orderBy(desc(schema.adminMember.createdAt));
  const emails = [...env.superAdminEmails, ...members.map((m) => m.email)];
  const users = emails.length
    ? await db.select({ email: schema.user.email, name: schema.user.name, image: schema.user.image }).from(schema.user).where(inArray(schema.user.email, emails))
    : [];
  const who = (email: string) => users.find((u) => u.email.toLowerCase() === email);
  const Avatar = ({ email }: { email: string }) => {
    const u = who(email);
    return (
      <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-brand-200 to-brand-400 text-xs font-bold text-night">
        {u?.image ? <img src={u.image} alt="" className="size-full object-cover" referrerPolicy="no-referrer" /> : (u?.name ?? email).charAt(0).toUpperCase()}
      </span>
    );
  };

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader title={t.title} subtitle={t.sub} icon={ShieldCheck} />

      <Section title={t.owners}>
        <ul className="divide-y divide-line">
          {env.superAdminEmails.map((email) => (
            <li key={email} className="flex items-center gap-3 px-5 py-3">
              <Avatar email={email} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{who(email)?.name ?? email}</span>
                <span className="block truncate text-xs text-muted" dir="ltr">{email}</span>
              </span>
              <span className="badge bg-night text-white">{t.owner}</span>
            </li>
          ))}
        </ul>
        <p className="border-t border-line px-5 py-2.5 text-xs text-muted">{t.ownersHint}</p>
      </Section>

      <Section title={t.add}>
        <form action={adminAddMember} className="grid gap-3 p-5 sm:grid-cols-[1fr_auto_auto]">
          <input type="email" name="email" required placeholder="name@gmail.com" dir="ltr" aria-label={t.email} className="input" />
          <select name="role" defaultValue="viewer" aria-label={t.role} className="input w-auto">
            {(["viewer", "admin"] as const).map((r) => <option key={r} value={r}>{t.roles[r]}</option>)}
          </select>
          <button className="btn-primary">{t.add}</button>
          <p className="text-xs text-muted sm:col-span-3">{t.roleHints.viewer} {t.roleHints.admin}</p>
        </form>
      </Section>

      <Section title={a.nav.team}>
        {members.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted">{t.empty}</p>
        ) : (
          <ul className="divide-y divide-line">
            {members.map((m) => (
              <li key={m.email} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <Avatar email={m.email} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{who(m.email)?.name ?? m.email}</span>
                  <span className="block truncate text-xs text-muted">
                    <span dir="ltr">{m.email}</span> · {who(m.email) ? t.signedIn : t.notYet} · {t.added(m.addedByEmail === me.user.email ? a.users.you : m.addedByEmail, d(m.createdAt))}
                  </span>
                </span>
                <form action={adminSetMemberRole} className="flex items-center gap-1.5">
                  <input type="hidden" name="email" value={m.email} />
                  <select name="role" defaultValue={m.role} aria-label={t.role} className="input w-auto py-1.5 text-xs">
                    {(["viewer", "admin"] as const).map((r) => <option key={r} value={r}>{t.roles[r]}</option>)}
                  </select>
                  <button className="btn-outline h-8 px-3 text-xs">{a.common.save}</button>
                </form>
                <form action={adminRemoveMember}>
                  <input type="hidden" name="email" value={m.email} />
                  <button title={t.remove} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50">
                    <Trash2 className="size-3.5" />
                    {t.remove}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
