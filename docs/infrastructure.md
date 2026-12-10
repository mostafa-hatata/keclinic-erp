# Infrastructure setup log (no secrets here, ever)

Passwords, keys and tokens live only in the owner's password manager, never in this repo or in chat.

## Server (VPS)
- Provider: Hostinger, plan KVM 2 (server name `srv2258075.hstgr.cloud`), location Paris, France.
- OS: **Ubuntu 24.04 with Coolify** (Hostinger template, reinstalled 9 Dec 2026). Coolify panel: `http://189.105.59.72:8000` (admin account created by the owner).
- Hostinger firewall `keclinic-web` active: accept TCP 22, 80, 443, 8000, 6001-6002; drop everything else.
- Monarx malware scanner: to install from hPanel > Security.
- Root password: set by the owner. SSH key: to add (owner's own public key), then disable password login.
- Public IP: `189.105.59.72` (status Running since 9 Dec 2026).
- Note: the account also has an older VPS (`srv1979245`), not used by this project and not touched.

## Domain and DNS
The domain stays registered and renewed at Hostinger. Only DNS management moves to Cloudflare (free: DDoS protection, SSL, hidden server IP, caching, R2 in the same account). Optional: DNS can stay at Hostinger with three A records if preferred.

- Domain: **keclinic.online** (registered at Hostinger, previously parked, no site or email on it).
- Cloudflare: added to the owner's Cloudflare account on the **Free** plan (9 Dec 2026).
  - "Share site and page insights" turned off; AI crawler defaults kept.
  - Records (all proxied): `A @`, `A app`, `A admin` → `189.105.59.72`; `CNAME www → keclinic.online`.
- Cloudflare nameservers `carioca.ns.cloudflare.com`, `ernest.ns.cloudflare.com` set at Hostinger (9 Dec 2026).

## Planned subdomains
| Host | Purpose |
|---|---|
| `keclinic.online`, `www` | Marketing website |
| `app.keclinic.online` | Clinic dashboard (customers) |
| `admin.keclinic.online` | KeClinic owner admin panel (all clinics, plans, billing) |
| `api.keclinic.online` | API (if split out) |
| `deploy.keclinic.online` | Coolify panel (behind Cloudflare Access or IP allow-list) |

## Next steps
1. ~~Owner finishes VPS setup~~ done. Add an SSH public key, then disable password login.
2. ~~Point `@`, `app`, `admin` to the VPS~~ done. Set SSL mode **Full (strict)** once Coolify serves certificates.
3. ~~Coolify install~~ done via Hostinger template. Firewall done in hPanel. Optional extra hardening on the server: [`infra/bootstrap-server.sh`](../infra/bootstrap-server.sh) steps 1-4 (fail2ban, unattended upgrades).
4. ~~Create the Coolify admin account~~ done. Next: back up `/data/coolify/source/.env` to the password manager; connect the GitHub repo; enable preview deployments.
5. PostgreSQL in Coolify with nightly encrypted backups to Cloudflare R2; monthly restore test.
