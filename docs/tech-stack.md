# Tech stack (proposal, 9 Dec 2026)

Chosen to match the UI libraries the owner picked (all are React + Tailwind + Motion), and to keep one language end to end.

| Layer | Choice | Why |
|---|---|---|
| Language | TypeScript everywhere | One language for web, dashboard, API and later mobile |
| Repo | Turborepo monorepo (pnpm) | Website, dashboard and shared UI in one place |
| Web framework | Next.js (App Router) | Required by Magic UI Pro, Vengeance UI and Uilora templates; SEO for the website |
| Styling | Tailwind CSS v4 with logical properties (`ms-`, `pe-`, `start-`) | Native right-to-left support without a second stylesheet |
| Components | shadcn/ui (Radix) | The base the other libraries build on; we own the code |
| Motion | Motion (Framer Motion) via Animate UI and Magic UI | See [design-system.md](design-system.md) |
| Arabic/English | next-intl, `dir="rtl"` by locale; fonts: IBM Plex Sans Arabic + Inter | Arabic first |
| Database | PostgreSQL | Relational data (appointments, invoices, packages), strong for reports |
| ORM | Drizzle ORM | Typed SQL, simple migrations |
| Auth | Better Auth (email, phone OTP), roles per clinic | Self-hosted: patient data stays in our region |
| Multi-tenant | One database, `clinic_id` on every row + Postgres row-level security | Simple to run, safe separation; a big chain can get its own database later |
| Jobs | pg-boss (queue in Postgres) | Reminders, WhatsApp sends, reports, without extra services (keeps hosting on one server) |
| Files | Cloudflare R2 (S3-compatible, free up to 10 GB) | Before/after photos, X-rays, consent PDFs |
| Integrations | KeChat (WhatsApp), KePixel (lead source), ZATCA, Egyptian e-receipt (later) | Our edge |
| Mobile (later) | Expo (React Native) | Uilora has React Native components; shares TypeScript types |
| Tests | Vitest + Playwright | Unit and end-to-end, including an RTL check |
| CI | GitHub Actions | Lint, type check, tests on every pull request |

## Repository layout (planned)
```
apps/
  web/         marketing website (Next.js)
  dashboard/   the clinic app (Next.js)
packages/
  ui/          shared components (shadcn + animated wrappers), RTL-ready
  db/          Drizzle schema, migrations, seed data per specialty
  config/      eslint, tsconfig, tailwind preset
docs/          brief, PRD, research, decisions
```
