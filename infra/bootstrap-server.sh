#!/usr/bin/env bash
# KeClinic server bootstrap: Ubuntu 24.04, run once as root.
# Hardens the server and installs Coolify. Contains no secrets.
set -euo pipefail

echo "==> 1/5 System updates"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get upgrade -y
apt-get install -y ufw fail2ban unattended-upgrades curl ca-certificates

echo "==> 2/5 Automatic security updates"
dpkg-reconfigure -f noninteractive unattended-upgrades

echo "==> 3/5 Firewall (SSH, web, Coolify panel)"
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp     # SSH
ufw allow 80/tcp     # HTTP (website, certificates)
ufw allow 443/tcp    # HTTPS
ufw allow 8000/tcp   # Coolify panel (close after it moves to a domain)
ufw allow 6001/tcp   # Coolify realtime
ufw allow 6002/tcp   # Coolify terminal
ufw --force enable

echo "==> 4/5 Block repeated SSH login attempts"
systemctl enable --now fail2ban

echo "==> 5/5 Install Coolify (official installer)"
curl -fsSL https://cdn.coollabs.io/coolify/install.sh | bash

echo
echo "DONE. Open http://$(curl -fsS4 https://ifconfig.me || echo SERVER_IP):8000 NOW"
echo "and create the admin account within 10 minutes."
