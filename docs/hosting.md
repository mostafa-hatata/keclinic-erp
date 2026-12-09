# Hosting: one small server, $20–30 a month all-in

Owner's rule (9 Dec 2026): total cost **under $20–30/month, everything included**, and it must carry **up to ~40 clinics**.
Saudi can wait a little or use a cheaper alternative.

## The plan: one VPS runs everything
| Part | How | Cost / month |
|---|---|---|
| Server: 4 vCPU, 8 GB RAM, 80 GB disk | Hetzner CX33 (Germany/Finland) or an equivalent | ~€9 (~$10) |
| Server snapshots (daily, 7 kept) | Provider backup add-on | ~€2 |
| Off-site database backups (encrypted) | Nightly `pg_dump` to Cloudflare R2 | $0 (free up to 10 GB) |
| Photos and X-rays | Cloudflare R2 | $0 up to 10 GB, then $0.015/GB |
| Deploys + preview link per pull request | Coolify (open source, self-hosted on the same server) | $0 |
| Website, dashboard, API, PostgreSQL, job queue | Docker containers on the same server | $0 |
| CDN, SSL, DDoS protection, DNS | Cloudflare free plan | $0 |
| Uptime alerts | UptimeRobot / Better Stack free tier | $0 |
| Domain | — | ~$1 |
| **Total** | | **about $13–15 / month** |

That leaves room in the $30 budget to move to a bigger server (8 vCPU / 16 GB, about €16–21) without changing anything else.

Note: Hetzner's cheapest plans were often "sold out" in autumn 2026. If CX33 can't be ordered on the day, take the closest plan with 4 vCPU / 8 GB from Hetzner or another reputable provider at a similar price. The setup is Docker, so it moves anywhere.

## Why one server is enough for 40 clinics
- 40 clinics × ~60 appointments a day = ~2,400 appointments a day. For PostgreSQL that is a very small load.
- Dozens of receptionists and doctors online at the same time is light work for 4 vCPU / 8 GB.
- Heavy files (photos, X-rays) live in R2, not on the server disk.
- Upgrade signal: CPU over 70% most of the day, or more than ~60–80 clinics. Then upgrade the server first, and split the database out later.

## Not included in the $30
- **WhatsApp message fees** (Meta charges per conversation through KeChat). These are per clinic and should be passed into the clinic's subscription price.
- Paid UI templates (Magic UI Pro $199 one-time, optional).

## Saudi Arabia
Health data is sensitive under Saudi PDPL. Storing it outside the Kingdom needs a transfer risk assessment, and some clinics or regulators will insist on in-Kingdom hosting.
- **Plan A (recommended): start with Egypt.** Launch and pilot with Egyptian clinics on the server above. Confirm with a lawyer whether Egyptian patient data may be hosted in the EU (Egypt's Personal Data Protection Law also controls cross-border transfer).
- **Plan B (cheap Saudi option, fits the budget): a VPS inside Saudi Arabia.** Example: LightNode Riyadh, 4 vCPU / 8 GB at about $27.70/month. It is in-Kingdom, but the provider is less proven and backups must be checked. Run a one-month trial before putting real patients on it.
- **Plan C (later, when revenue allows):** a big cloud region in KSA (Google Dammam, Oracle Riyadh/Jeddah, AWS, Azure), about $200–400/month.

Saudi clinics should only get real patient data once Plan B or C is live. Saudi demos can run on the main server with sample data.

## Security basics (free, must-have)
Firewall (only 80/443 open, SSH by key), automatic security updates, database not exposed to the internet,
encrypted backups, restore test once a month, admin logins with 2-step verification, audit log in the app.
