# Hosting: what we need and what it costs

Short answer: **no VPS needed today.** We need two different setups at two different times.

## Stage 1: building and demos (now → first real clinic)
Only demo data, no real patients.

| Item | Choice | Cost (approx.) |
|---|---|---|
| Website + dashboard previews | Vercel (Pro) | $20 / month |
| Database for demos | Managed Postgres (Neon or Supabase, free or starter tier) | $0–25 / month |
| Domain | keclinic domain (already owned by KeFamily?) | — |
| **Total** | | **about $20–45 / month** |

Every pull request gets its own preview link, so you can review screens without installing anything.

## Stage 2: production with real patient data
Health data is sensitive under Saudi PDPL (and Egypt's data protection law). The safe choice is to keep Saudi clinics' data **inside Saudi Arabia**.
In-Kingdom options (Oct 2026): Google Cloud Dammam, Oracle Cloud Riyadh and Jeddah, Alibaba Cloud Riyadh, Azure Saudi Arabia East (from Q4 2026), AWS Saudi region (launching Dec 2026).

| Item | Choice | Cost (rough estimate, to confirm with a quote) |
|---|---|---|
| App servers (2 for uptime) | Containers in a Saudi region | $80–150 / month |
| Managed PostgreSQL with backups | Same region | $100–200 / month |
| File storage (photos, X-rays) | Same region | $5–20 / month |
| Website (no patient data) | Can stay on Vercel | $20 / month |
| **Total at launch** | | **about $200–400 / month**, growing with clinics |

For Egyptian clinics: confirm with a lawyer whether data may be hosted in KSA or the EU, or must stay in Egypt; until then the Saudi region can serve both.

### Cheaper alternative: one VPS
A single VPS (e.g. Hetzner CPX32, 4 vCPU / 8 GB, about €36/month, EU only) can run everything with Docker.
Good for demos and a pilot with Egyptian clinics if allowed, **not** for Saudi patient data, and you carry backups, security updates and uptime yourself.

## What we need from the owner
1. A Vercel account (or team) connected to the GitHub repo — free to start.
2. Decision on Magic UI Pro ($199 one-time) — the owner buys it; we never enter payment details.
3. Later, before the first real clinic: a cloud account in a Saudi region, and legal confirmation for Egypt.
