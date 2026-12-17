import { pick } from "@/lib/locale";
import { and, count, eq, gt, gte, inArray, lt, lte, sql } from "drizzle-orm";
import { db, getOpenCashSession, schema, stockLevels } from "@keclinic/db";
import { cookies } from "next/headers";
import { AssistantDock } from "@/components/ai/assistant-dock";
import { AppShell, type QuickAction, type ShellAlert } from "@/components/shell/app-shell";
import { KeChatPromo, PROMO_COOKIE } from "@/components/kechat-promo";
import { ClinicAnnouncements } from "@/components/admin/announcement-banner";
import { kechat } from "@/server/integrations/config";
import { connectionsFor } from "@/server/integrations/connections";
import type { NavGroup } from "@/components/sidebar-nav";
import { crmDictionaries } from "@/lib/dict-crm";
import { extraDictionaries } from "@/lib/dict-extra";
import { careDictionaries } from "@/lib/dict-care";
import { noShowRxDict } from "@/lib/dict-noshow-rx";
import { freelanceDict } from "@/lib/dict-freelance";
import { roleHas } from "@/lib/freelance";
import { integrationsDict } from "@/lib/dict-integrations";
import { accountDict } from "@/lib/dict-account";
import { insightsDict } from "@/lib/dict-insights";
import { marketingDict } from "@/lib/dict-marketing";
import { secretaryDict } from "@/lib/dict-secretary";
import { secretaryBadge } from "@/server/secretary/badge";
import { aiDict } from "@/lib/dict-ai";
import { aiConfigured } from "@/lib/env";
import { askScopes } from "@/server/assistant-tools";
import { MARKETING_TOOLS } from "@/lib/marketing/tools";
import { getTheme } from "@/lib/theme";
import { shellDictionaries } from "@/lib/dict-shell";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { dayRange, todayIn } from "@/lib/time";
import { FREE_LAUNCH } from "@/server/plans";
import { requireClinic } from "@/server/tenant";
import { workflowDict } from "@/lib/dict-workflow";
import { pendingMoveCount, printLayoutFor, securityFor } from "@/server/workflow";
import { IdleLock } from "@/components/workflow/idle-lock";
import { PrintStyle } from "@/components/workflow/print-style";

export default async function ClinicLayout({ children }: { children: React.ReactNode }) {
  const [ctx, { t, m, f: front, locale }, theme] = await Promise.all([requireClinic(), getI18n(), getTheme()]);
  const ad = accountDict[locale];
  const sd = shellDictionaries[locale];
  const fd = front;
  const f = ctx.features;
  const r = ctx.role;
  const daysLeft =
    !FREE_LAUNCH && ctx.plan === "trial" && ctx.settings.trialEndsAt
      ? Math.max(0, Math.ceil((ctx.settings.trialEndsAt.getTime() - Date.now()) / 86_400_000))
      : null;

  const showInventory = f.has("inventory") && can(r, "inventory", "read");
  const showBilling = f.has("billing") && can(r, "billing", "read");
  const showCrm = f.has("crm") && can(r, "crm", "read");
  const cd = crmDictionaries[locale];
  const soon = new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10);
  const { start: dayStart, end: dayEnd } = dayRange(todayIn(ctx.settings.timezone), ctx.settings.timezone);
  const readAllVisits = can(r, "appointment", "read_all");
  const [lowItems, [unpaid], [expiring], cashSession, [crmDue], [waitingNow], [extraDue], [invites], secBadge, movesWaiting, showPromo] = await Promise.all([
    showInventory ? stockLevels(db, ctx.orgId).then((l) => l.filter((x) => x.low)) : Promise.resolve([]),
    showBilling
      ? db.select({ n: sql<number>`count(*)::int` }).from(schema.invoice).where(and(eq(schema.invoice.organizationId, ctx.orgId), inArray(schema.invoice.status, ["issued", "partial"])))
      : Promise.resolve([{ n: 0 }]),
    showInventory
      ? db.select({ n: count() }).from(schema.stockBatch).where(and(eq(schema.stockBatch.organizationId, ctx.orgId), gt(schema.stockBatch.quantity, "0"), lte(schema.stockBatch.expiresAt, soon)))
      : Promise.resolve([{ n: 0 }]),
    showBilling ? getOpenCashSession(db, ctx.orgId) : Promise.resolve(null),
    showCrm
      ? db
          .select({
            tasks: sql<number>`(select count(*)::int from crm_task t where t.organization_id = ${ctx.orgId} and t.status = 'open' and t.due_at < now() + interval '12 hours')`,
            recalls: sql<number>`(select count(*)::int from crm_recall c where c.organization_id = ${ctx.orgId} and c.status = 'due' and c.due_at <= now())`,
            leads: sql<number>`(select count(*)::int from crm_lead l where l.organization_id = ${ctx.orgId} and l.stage = 'new')`,
          })
          .from(sql`(select 1) x`)
      : Promise.resolve([{ tasks: 0, recalls: 0, leads: 0 }]),
    db
      .select({ n: count() })
      .from(schema.appointment)
      .where(
        and(
          eq(schema.appointment.organizationId, ctx.orgId),
          eq(schema.appointment.status, "arrived"),
          gte(schema.appointment.startsAt, dayStart),
          lt(schema.appointment.startsAt, dayEnd),
          readAllVisits ? undefined : eq(schema.appointment.providerUserId, ctx.user.id),
        ),
      ),
    db
      .select({
        waiting: sql<number>`(select count(*)::int from waitlist_entry w where w.organization_id = ${ctx.orgId} and w.status = 'waiting')`,
        labsLate: sql<number>`(select count(*)::int from lab_order o where o.organization_id = ${ctx.orgId} and o.status = 'sent' and o.due_on < current_date)`,
        claims: sql<number>`(select count(*)::int from insurance_claim c where c.organization_id = ${ctx.orgId} and c.status in ('submitted','approved'))`,
      })
      .from(sql`(select 1) x`),
    db
      .select({ n: count() })
      .from(schema.clinicInvite)
      .where(and(eq(schema.clinicInvite.doctorUserId, ctx.user.id), eq(schema.clinicInvite.status, "pending"))),
    f.has("appointments") && f.has("ai_secretary") ? secretaryBadge(ctx.orgId, ctx.user.id, readAllVisits) : Promise.resolve(undefined),
    // Invite owners/admins to connect WhatsApp until they do; hidden for a week after closing it.
    f.has("appointments") && can(r, "appointment", "update") ? pendingMoveCount(ctx.orgId) : Promise.resolve(0),
    f.has("appointments") && can(r, "settings", "update")
      ? cookies().then(async (c) => !c.get(PROMO_COOKIE) && !(await connectionsFor(ctx.orgId, "kechat")).length)
      : Promise.resolve(false),
  ]);
  const [security, printLayout] = await Promise.all([securityFor(ctx.orgId), printLayoutFor(ctx.orgId)]);
  const lowStock = lowItems.length;
  const xd = extraDictionaries[locale];
  const showMedical = can(r, "medical", "read");
  const fl = freelanceDict[locale];
  const invitesWaiting = invites?.n ?? 0;
  const showDoctorHub = ctx.memberships.some((mb) => roleHas(mb.role, "doctor")) || invitesWaiting > 0;

  const groups: NavGroup[] = [
    {
      items: [
        { href: "/dashboard", label: t.nav.dashboard, icon: "dashboard" },
        // AI assistant: everyone once the add-on is on; before that, only people who can turn it on.
        ...(f.has("ai_assistant") || can(r, "settings", "update") ? [{ href: "/assistant", label: aiDict[locale].nav, icon: "assistant" as const }] : []),
      ],
    },
    ...(showDoctorHub
      ? [
          {
            label: fl.nav.group,
            items: [
              { href: "/doctor", label: fl.nav.hub, icon: "doctorHub" as const, badge: invitesWaiting },
              { href: "/doctor/earnings", label: fl.nav.earnings, icon: "earnings" as const },
              { href: "/doctor/places", label: fl.nav.places, icon: "places" as const },
              { href: "/doctor/shared", label: fl.nav.shared, icon: "shared" as const },
            ],
          },
        ]
      : []),
    {
      label: m.groups.front,
      items: [
        ...(f.has("appointments")
          ? [
              { href: "/reception", label: can(r, "appointment", "read_all") ? fd.nav.reception : fd.nav.myDay, icon: "reception" as const, badge: waitingNow?.n },
              { href: "/appointments", label: m.nav.calendar, icon: "appointments" as const },
              { href: "/waitlist", label: xd.nav.waitlist, icon: "waitlist" as const, badge: extraDue?.waiting },
              ...(f.has("ai_secretary") || can(r, "settings", "update")
                ? [{ href: can(r, "appointment", "read_all") ? "/secretary" : "/secretary/followups", label: secretaryDict[locale].nav, icon: "secretary" as const, badge: secBadge }]
                : []),
              ...(can(r, "appointment", "read_all") ? [{ href: "/no-show", label: noShowRxDict[locale].nav.risk, icon: "noShow" as const }] : []),
              { href: "/time-off", label: careDictionaries[locale].nav.timeOff, icon: "timeOff" as const },
              ...(can(r, "appointment", "update") ? [{ href: "/reassign", label: workflowDict[locale].nav.reassign, icon: "reassign" as const, badge: movesWaiting }] : []),
            ]
          : []),
        { href: "/patients", label: t.nav.patients, icon: "patients" },
        ...(can(r, "report", "read") ? [{ href: "/feedback", label: careDictionaries[locale].nav.feedback, icon: "feedback" as const }] : []),
      ],
    },
    {
      label: xd.groups.clinical,
      items: [
        { href: "/plans", label: xd.nav.plans, icon: "plans" as const },
        { href: "/consents", label: xd.nav.consents, icon: "consents" as const },
        ...(showMedical ? [{ href: "/case-sheets", label: workflowDict[locale].nav.sheets, icon: "caseSheets" as const }] : []),
        ...(showMedical ? [{ href: "/labs", label: xd.nav.labs, icon: "labs" as const, badge: extraDue?.labsLate }] : []),
        ...(showMedical ? [{ href: "/labs/tests", label: workflowDict[locale].nav.labTests, icon: "labTests" as const }] : []),
        ...(showMedical ? [{ href: "/photos", label: insightsDict[locale].photos.nav, icon: "photos" as const }] : []),
      ],
    },
    ...(showCrm
      ? [
          {
            label: cd.group,
            items: [
              { href: "/crm", label: cd.nav.overview, icon: "crm" as const },
              { href: "/crm/leads", label: cd.nav.leads, icon: "leads" as const, badge: crmDue?.leads },
              { href: "/crm/tasks", label: cd.nav.tasks, icon: "tasks" as const, badge: crmDue?.tasks },
              { href: "/crm/recalls", label: cd.nav.recalls, icon: "recalls" as const, badge: crmDue?.recalls },
              { href: "/crm/campaigns", label: cd.nav.campaigns, icon: "campaigns" as const },
            ],
          },
        ]
      : []),
    ...(showBilling
      ? [
          {
            label: m.groups.finance,
            items: [
              { href: "/finance/invoices", label: m.nav.invoices, icon: "invoices" as const, badge: unpaid?.n },
              { href: "/finance/cash", label: m.nav.cash, icon: "cash" as const },
              ...(can(r, "billing", "manage") ? [{ href: "/finance/expenses", label: m.nav.expenses, icon: "expenses" as const }] : []),
              ...(f.has("reports") && can(r, "report", "read") ? [{ href: "/finance/reports", label: m.nav.reports, icon: "reports" as const }] : []),
              ...(f.has("reports") && can(r, "report", "read") ? [{ href: "/benchmarks", label: insightsDict[locale].bench.nav, icon: "benchmarks" as const }] : []),
              ...(can(r, "report", "read") ? [{ href: "/finance/commissions", label: fd.nav.commissions, icon: "commissions" as const }] : []),
              { href: "/insurance", label: xd.nav.insurance, icon: "insurance" as const, badge: extraDue?.claims },
            ],
          },
          {
            label: xd.groups.growth,
            items: [
              { href: "/promos", label: xd.nav.promos, icon: "promos" as const },
              { href: "/loyalty", label: xd.nav.loyalty, icon: "loyalty" as const },
            ],
          },
        ]
      : []),
    ...(can(r, "crm", "read") || can(r, "settings", "update")
      ? [
          {
            label: marketingDict[locale].group,
            items: [
              { href: "/marketing", label: marketingDict[locale].hubNav, icon: "marketing" as const },
              ...MARKETING_TOOLS.filter((x) => f.has(x.key)).map((x) => ({ href: x.href, label: marketingDict[locale].tools[x.key].name, icon: x.key })),
            ],
          },
        ]
      : []),
    ...(showInventory
      ? [
          {
            label: m.groups.inventory,
            items: [
              { href: "/inventory", label: m.nav.stock, icon: "stock" as const, badge: lowStock },
              { href: "/inventory/vials", label: workflowDict[locale].nav.vials, icon: "vials" as const },
              ...(can(r, "inventory", "manage") ? [{ href: "/inventory/purchases", label: m.nav.purchases, icon: "purchases" as const }] : []),
            ],
          },
        ]
      : []),
    {
      label: m.groups.setup,
      items: [
        { href: "/services", label: t.nav.services, icon: "services" },
        ...(f.has("packages") ? [{ href: "/packages", label: m.nav.packages, icon: "packages" as const }] : []),
        { href: "/resources", label: m.nav.resources, icon: "resources" },
        ...(can(r, "report", "read") ? [{ href: "/reports", label: workflowDict[locale].nav.reports, icon: "allReports" as const }] : []),
        ...(can(r, "team", "manage") ? [{ href: "/activity", label: careDictionaries[locale].nav.activity, icon: "activity" as const }] : []),
        { href: "/integrations", label: integrationsDict[locale].title, icon: "integrations" },
      ],
    },
  ];

  const sep = locale === "ar" ? "، " : ", ";
  const alerts: ShellAlert[] = [
    ...(lowStock ? [{ icon: "stock" as const, text: `${m.dash.lowStock}: ${lowItems.slice(0, 3).map((l) => l.name).join(sep)}${lowStock > 3 ? "…" : ""}`, href: "/inventory?f=low", tone: "red" as const }] : []),
    ...(expiring && expiring.n > 0 ? [{ icon: "expiry" as const, text: `${m.dash.expiringSoon}: ${expiring.n}`, href: "/inventory", tone: "amber" as const }] : []),
    ...(unpaid && unpaid.n > 0 ? [{ icon: "unpaid" as const, text: `${m.dash.unpaid}: ${unpaid.n}`, href: "/finance/invoices?s=unpaid", tone: "amber" as const }] : []),
    ...(showBilling && !cashSession ? [{ icon: "cash" as const, text: m.dash.cashClosed, href: "/finance/cash", tone: "zinc" as const }] : []),
  ];
  const quick: QuickAction[] = [
    ...(f.has("appointments") && can(r, "appointment", "create") ? [{ label: front.desk.walkIn, href: "/reception", icon: "reception" as const }] : []),
    ...(f.has("appointments") && can(r, "appointment", "create") ? [{ label: sd.newBooking, href: "/appointments#new", icon: "newBooking" as const }] : []),
    ...(showCrm && can(r, "crm", "manage") ? [{ label: cd.newLead, href: "/crm/leads?new=1", icon: "newLead" as const }] : []),
    ...(can(r, "patient", "create") ? [{ label: sd.newPatient, href: "/patients?new=1", icon: "newPatient" as const }] : []),
    ...(showBilling && can(r, "billing", "collect") ? [{ label: sd.newInvoice, href: "/finance/invoices/new", icon: "newInvoice" as const }] : []),
    ...(showBilling && can(r, "billing", "manage") ? [{ label: sd.newExpense, href: "/finance/expenses", icon: "newExpense" as const }] : []),
  ];

  const scopes = askScopes(ctx);

  return (
    <AppShell
      locale={locale}
      groups={groups}
      clinicName={ctx.clinicName}
      planLabel={t.settings.plans[ctx.plan]}
      trialDaysLeft={daysLeft}
      user={{ name: ctx.user.name, email: ctx.user.email, image: ctx.user.image }}
      alerts={alerts}
      quick={quick}
      langLabel={t.common.language}
      signOutLabel={t.common.signOut}
      account={{
        role: r.split(",").map((x) => ad.profile.roles[x.trim()] ?? x).join(locale === "ar" ? "، " : ", "),
        languageTitle: ad.settings.language,
        themeTitle: ad.settings.appearance,
        links: [
          { href: "/profile", label: ad.nav.profile, icon: "profile" },
          { href: "/clinic", label: ctx.settings.kind === "solo" ? ad.clinic.titleSolo : ad.nav.clinic, icon: "clinic" },
          ...(can(r, "team", "read") ? [{ href: "/team", label: fd.nav.team, icon: "team" as const }] : []),
          { href: "/settings", label: t.nav.settings, icon: "settings" },
          ...(can(r, "settings", "update") ? [{ href: "/billing", label: ad.nav.billing, icon: "billing" as const }] : []),
        ],
      }}
      theme={theme}
      themeLabels={ad.theme}
      dock={
        f.has("ai_assistant") || can(r, "settings", "update") ? (
          <AssistantDock
            locale={locale}
            country={ctx.settings.country}
            on={f.has("ai_assistant") && aiConfigured}
            canTurnOn={can(r, "settings", "update")}
            suggestions={[
              ...(scopes.money ? aiDict[locale].chat.suggestions.money : []),
              ...(scopes.visits ? aiDict[locale].chat.suggestions.visits : []),
              ...(scopes.patients && scopes.allVisits ? aiDict[locale].chat.suggestions.patients : []),
            ]}
            scopes={scopes}
          />
        ) : undefined
      }
      helpHref={`https://wa.me/201119811153?text=${encodeURIComponent(pick(locale, { ar: "محتاج مساعدة في كي كلينك", en: "I need help with KeClinic", ru: "Мне нужна помощь с KeClinic", de: "Ich brauche Hilfe mit KeClinic" }))}`}
    >
      <IdleLock minutes={security.idleMinutes} />
      <PrintStyle layout={printLayout} />
      <ClinicAnnouncements country={ctx.settings.country} locale={locale} />
      <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">{children}</main>
      {showPromo && <KeChatPromo text={integrationsDict[locale].promo} live={kechat.live} href={kechat.live ? "/integrations/kechat/connect" : "/integrations/kechat"} dir={locale === "ar" ? "rtl" : "ltr"} />}
    </AppShell>
  );
}
