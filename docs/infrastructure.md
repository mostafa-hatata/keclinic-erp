# Infrastructure setup log (no secrets here, ever)

Passwords, keys and tokens live only in the owner's password manager, never in this repo or in chat.

## Server (VPS)
- Provider: Hostinger, plan KVM 2 (server name `srv2258075.hstgr.cloud`), location Paris, France.
- OS: **Ubuntu 24.04 LTS** (plain, no control panel) — switched from AlmaLinux 10 during setup because Coolify is best tested on Ubuntu.
- Options: Monarx malware scanner on; Hostinger "Docker Manager" off (Coolify installs and manages Docker).
- Root password: set by the owner. SSH key: to add (owner's own public key), then disable password login.
- Public IP: _to fill after setup_.
- Note: the account also has an older VPS (`srv1979245`), not used by this project and not touched.

## Domain and DNS
The domain stays registered and renewed at Hostinger. Only DNS management moves to Cloudflare (free: DDoS protection, SSL, hidden server IP, caching, R2 in the same account). Optional: DNS can stay at Hostinger with three A records if preferred.

- Domain: **keclinic.online** (registered at Hostinger, previously parked, no site or email on it).
- Cloudflare: added to the owner's Cloudflare account on the **Free** plan (9 Dec 2026).
  - "Share site and page insights" turned off; AI crawler defaults kept.
  - Imported records: `A @ → 2.57.91.91` (Hostinger parking, to replace with the VPS IP) and `CNAME www → keclinic.online`.
- Cloudflare nameservers: `carioca.ns.cloudflare.com`, `ernest.ns.cloudflare.com` (to set at Hostinger in place of the dns-parking ones).

## Planned subdomains
| Host | Purpose |
|---|---|
| `keclinic.online`, `www` | Marketing website |
| `app.keclinic.online` | Clinic dashboard (customers) |
| `admin.keclinic.online` | KeClinic owner admin panel (all clinics, plans, billing) |
| `api.keclinic.online` | API (if split out) |
| `deploy.keclinic.online` | Coolify panel (behind Cloudflare Access or IP allow-list) |

## Next steps
1. Owner finishes VPS setup (root password) and adds an SSH public key.
2. Point `A @` and `app` to the VPS IP in Cloudflare (proxied), SSL mode **Full (strict)**.
3. Harden the server: non-root user, SSH keys only, UFW (22 limited, 80, 443), unattended upgrades, fail2ban.
4. Install Coolify; connect the GitHub repo; enable preview deployments.
5. PostgreSQL in Coolify with nightly encrypted backups to Cloudflare R2; monthly restore test.
