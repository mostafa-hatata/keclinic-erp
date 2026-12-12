# Admin dashboard (admin.keclinic.online)

The platform owner's console. Same `apps/platform` app; `proxy.ts` serves `admin.<domain>/*` from `/admin/*`, and
`requireSuperAdmin()` returns 404 to anyone whose verified email is not in `SUPER_ADMIN_EMAILS`.

Languages: Arabic, English, Russian, German (`lib/dict-admin.ts`), picked from the sidebar. It sets the shared `lang` cookie.

| Page | What it does |
| --- | --- |
| Overview `/admin` | Clinics, active this week, monthly value at list prices (per currency), AI cost, users, patients, appointments; new clinics per week; specialties; newest clinics; clinics that need a follow-up (no use for 7+ days) |
| Clinics `/admin/clinics` | Search by clinic, owner, email or phone; filter by country, plan, type and activity |
| Clinic `/admin/clinics/[id]` | Usage, plan and plan type, add 14 days, suspend or reactivate, per-clinic feature switches and reset, team with last seen, integrations, private notes (pin, delete), recent activity |
| Users `/admin/users` | Every account, sign-in method, clinics, last seen, devices; sign a user out everywhere |
| Revenue `/admin/revenue` | Monthly and yearly value at list prices, by plan type, flexible-plan modules, AI add-on, per clinic, current price list |
| Usage `/admin/usage` | AI cost and summaries this month (per clinic), module adoption, appointments per week, integrations, online booking, patient portal |
| Features `/admin/features` | Each feature: how many clinics have it, your overrides; turn on or off for all clinics, or reset to plans. Core modules (appointments, patients, services, team) and opt-in AI have no bulk switch |
| Announcements `/admin/announcements` | Banner at the top of every clinic's app, per language, tone, country, start and end (Cairo time), pause or delete |
| Activity log `/admin/activity` | Audit log across clinics, filter by action group; never shows the payload (medical details stay in the clinic) |
| System `/admin/system` | Which integrations and keys are configured, launch-period flag, version, uptime, database size and biggest tables |

"Monthly value" uses the same math as the clinic's own Plan & billing page (`lib/admin-metrics.ts`, `monthlyListPrice`).
While `FREE_LAUNCH` is on nobody is charged; the dashboard says so in a banner.

Data: `admin_note` and `announcement` tables (`packages/db/src/schema-admin.ts`, migration 0011). Every admin action is
written to `audit_log` with an `admin.*` action.
