#!/bin/sh
# Daily logical backup of the KeClinic database.
#  - runs once at start (so a fresh deploy has a backup) and then every day at BACKUP_HOUR_UTC
#  - keeps KEEP_DAYS days locally in the `backups` volume
#  - uploads to Cloudflare R2 when R2_* variables are set
# Restore: gunzip -c keclinic-<date>.sql.gz | psql "$DATABASE_URL"
set -eu

run_backup() {
  ts=$(date -u +%Y-%m-%dT%H%M)
  file="/backups/keclinic-$ts.sql.gz"
  echo "[backup] dumping to $file"
  pg_dump --no-owner --no-privileges --clean --if-exists | gzip -9 > "$file.tmp"
  mv "$file.tmp" "$file"
  # sanity check: dump must not be empty and must contain the clinics table
  if [ "$(gunzip -c "$file" | grep -c 'CREATE TABLE public.organization')" -lt 1 ]; then
    echo "[backup] ERROR: dump looks incomplete" >&2
    return 1
  fi
  find /backups -name 'keclinic-*.sql.gz' -mtime +"$KEEP_DAYS" -delete
  if [ -n "${R2_ACCESS_KEY_ID:-}" ] && [ -n "${R2_ACCOUNT_ID:-}" ]; then
    RCLONE_CONFIG_R2_TYPE=s3 RCLONE_CONFIG_R2_PROVIDER=Cloudflare \
    RCLONE_CONFIG_R2_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY" \
    RCLONE_CONFIG_R2_ENDPOINT="https://$R2_ACCOUNT_ID.r2.cloudflarestorage.com" RCLONE_CONFIG_R2_NO_CHECK_BUCKET=true \
      rclone copy "$file" "r2:$R2_BUCKET/daily/" && echo "[backup] uploaded to R2"
  else
    echo "[backup] R2 not configured: kept on server only"
  fi
  echo "[backup] done $(ls -1 /backups | wc -l) files on server"
}

run_backup || echo "[backup] first run failed" >&2
while true; do
  now=$(date -u +%s)
  next=$(date -u -d "$(date -u +%Y-%m-%d) $(printf %02d "$BACKUP_HOUR_UTC"):00:00" +%s 2>/dev/null || echo 0)
  [ "$next" -le "$now" ] && next=$((next + 86400))
  [ "$next" -le "$now" ] && next=$((now + 86400))
  sleep $((next - now))
  run_backup || echo "[backup] run failed" >&2
done
