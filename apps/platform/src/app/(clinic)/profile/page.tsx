import { intlTag } from "@/lib/locale";
import { and, eq, gt } from "drizzle-orm";
import { BadgeCheck, Building2, KeyRound, MonitorSmartphone, Palette, UserRound } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { LanguagePicker } from "@/components/language-picker";
import { ThemePicker } from "@/components/theme-toggle";
import { PageHeader, Section } from "@/components/ui/page-header";
import { accountDict } from "@/lib/dict-account";
import { getI18n } from "@/lib/i18n";
import { getTheme } from "@/lib/theme";
import { changeMyPassword, setMyLocale, signOutOtherDevices, updateMyName } from "@/server/actions/account";
import { requireClinic } from "@/server/tenant";

export const metadata = { title: "My account" };

export default async function ProfilePage() {
  const [ctx, { locale }, theme] = await Promise.all([requireClinic(), getI18n(), getTheme()]);
  const a = accountDict[locale];
  const p = a.profile;
  const u = ctx.user;
  const [accounts, sessions] = await Promise.all([
    db.select({ provider: schema.account.providerId }).from(schema.account).where(eq(schema.account.userId, u.id)),
    db.select({ id: schema.session.id }).from(schema.session).where(and(eq(schema.session.userId, u.id), gt(schema.session.expiresAt, new Date()))),
  ]);
  const hasPassword = accounts.some((x) => x.provider === "credential");
  const nf = new Intl.NumberFormat(intlTag(locale));
  const initials = u.name.split(/\s+/).map((w) => w.charAt(0)).slice(0, 2).join("");
  const roleName = (r: string) => r.split(",").map((x) => p.roles[x.trim()] ?? x).join("، ");

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title={p.title} subtitle={p.sub} icon={UserRound} />

      <Section title={p.personal}>
        <div className="flex flex-wrap items-start gap-5 p-5">
          <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-brand-200 to-brand-400 text-xl font-bold text-night">
            {u.image ? <img src={u.image} alt="" className="size-full object-cover" referrerPolicy="no-referrer" /> : initials}
          </span>
          <ActionForm action={updateMyName} submitLabel={a.common.save} pendingLabel={a.common.saving} success={a.common.saved} errors={{ default: a.common.error }} className="grid min-w-64 flex-1 gap-4">
            <div><label className="label" htmlFor="name">{p.name}</label><input className="input" id="name" name="name" defaultValue={u.name} required minLength={2} maxLength={80} /></div>
            <div>
              <span className="label">{p.email}</span>
              <p className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-line px-3.5 py-2.5 text-sm" dir="ltr">
                {u.email}
                <span className={u.emailVerified ? "badge bg-emerald-50 text-emerald-700" : "badge bg-amber-50 text-amber-800"}>{u.emailVerified ? <><BadgeCheck className="me-1 size-3" />{p.verified}</> : p.notVerified}</span>
              </p>
              <p className="mt-1 text-xs text-muted">{p.emailHint}</p>
            </div>
          </ActionForm>
        </div>
      </Section>

      <Section title={<span className="flex items-center gap-2"><Building2 className="size-4 text-brand-600" />{p.clinics}</span>}>
        <ul className="divide-y divide-line">
          {ctx.memberships.map((m) => (
            <li key={m.orgId} className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="font-medium">{m.name}</span>
              <span className="flex items-center gap-2 text-sm text-muted">
                {roleName(m.role)}
                {m.orgId === ctx.orgId && <span className="badge bg-brand-50 text-brand-700">{p.current}</span>}
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={<span className="flex items-center gap-2"><Palette className="size-4 text-brand-600" />{p.prefs}</span>}>
        <div className="space-y-5 p-5">
          <ThemePicker initial={theme} labels={a.theme} />
          <div>
            <p className="label">{p.language}</p>
            <LanguagePicker value={locale} action={setMyLocale} />
          </div>
        </div>
      </Section>

      <Section title={<span className="flex items-center gap-2"><KeyRound className="size-4 text-brand-600" />{p.password}</span>}>
        <div className="p-5">
          {hasPassword ? (
            <ActionForm
              action={changeMyPassword}
              submitLabel={p.change}
              pendingLabel={a.common.saving}
              success={p.passwordChanged}
              errors={{ default: a.common.error, wrongPassword: p.wrongPassword, weakPassword: p.weakPassword }}
              className="grid gap-4 sm:grid-cols-2"
            >
              <div><label className="label" htmlFor="current">{p.current_password}</label><input className="input" id="current" name="current" type="password" autoComplete="current-password" required dir="ltr" /></div>
              <div><label className="label" htmlFor="next">{p.new_password}</label><input className="input" id="next" name="next" type="password" autoComplete="new-password" required minLength={10} maxLength={128} dir="ltr" /></div>
              <p className="text-xs text-muted sm:col-span-2">{p.passwordHint}</p>
            </ActionForm>
          ) : (
            <p className="text-sm text-muted">{p.googleOnly}</p>
          )}
        </div>
      </Section>

      <Section title={<span className="flex items-center gap-2"><MonitorSmartphone className="size-4 text-brand-600" />{p.sessions}</span>}>
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-sm text-muted">{p.sessionsHint(nf.format(sessions.length))}</p>
          {sessions.length > 1 && (
            <ActionForm action={signOutOtherDevices} submitLabel={p.signOutOthers} pendingLabel={a.common.saving} success={p.doneOthers} errors={{ default: a.common.error }} />
          )}
        </div>
      </Section>
    </div>
  );
}
