#!/usr/bin/env bash
# Nightly Card2Leads backup: database + card images/voice notes.
#
# Run as the app user (card2leads) from cron, e.g.
#   30 2 * * * /home/card2leads/app/card2leads/deploy/backup.sh >> /home/card2leads/backups/backup.log 2>&1
#
# What it keeps on this server (in $BACKUP_DIR, default ~/backups):
#   db/daily    one database dump per day,    last 7
#   db/weekly   Sunday's dump,                 last 4
#   db/monthly  dump from the 1st of the month, last 12
#   files       a full copy of private_storage + data, taken on Sundays, last 2
#
# Off-server copy (strongly recommended): install rclone, configure a remote
# (ideally an encrypted "crypt" remote on Cloudflare R2 or Backblaze B2), and
# set BACKUP_REMOTE, e.g. BACKUP_REMOTE=c2l-crypt:card2leads in .env or cron.
# The database dumps are copied up, and the image folders are synced
# incrementally (only new files are sent).
#
# The script reads DATABASE_URL from the app's .env and never prints it.

set -euo pipefail
umask 077

APP_DIR="${APP_DIR:-$(cd "$(dirname "$0")/.." && pwd)}"
BACKUP_DIR="${BACKUP_DIR:-$HOME/backups}"
STAMP="$(date +%F)"
DOW="$(date +%u)"   # 7 = Sunday
DOM="$(date +%d)"

log() { echo "[$(date '+%F %T')] $*"; }
fail() { log "BACKUP FAILED: $*"; exit 1; }

# One run at a time.
mkdir -p "$BACKUP_DIR"
if command -v flock >/dev/null; then
  exec 9>"$BACKUP_DIR/.lock"
  flock -n 9 || fail "another backup is still running"
fi

env_value() {
  # Read KEY from .env without echoing it; strips surrounding quotes.
  grep -E "^$1=" "$APP_DIR/.env" 2>/dev/null | tail -n 1 | cut -d= -f2- \
    | sed -e 's/^"\(.*\)"$/\1/' -e "s/^'\(.*\)'$/\1/" || true
}

DATABASE_URL="${DATABASE_URL:-$(env_value DATABASE_URL)}"
BACKUP_REMOTE="${BACKUP_REMOTE:-$(env_value BACKUP_REMOTE)}"
[ -n "$DATABASE_URL" ] || fail "DATABASE_URL not found in $APP_DIR/.env"
command -v pg_dump >/dev/null || fail "pg_dump not installed (apt install postgresql-client)"

mkdir -p "$BACKUP_DIR"/db/{daily,weekly,monthly} "$BACKUP_DIR/files"

# 1. Database ---------------------------------------------------------------
DUMP="$BACKUP_DIR/db/daily/db-$STAMP.dump"
log "dumping database"
pg_dump "$DATABASE_URL" --format=custom --compress=9 --no-owner --file="$DUMP.part" \
  || { rm -f "$DUMP.part"; fail "pg_dump failed"; }
# A dump that pg_restore can't list is not a backup.
pg_restore --list "$DUMP.part" >/dev/null || { rm -f "$DUMP.part"; fail "dump is unreadable"; }
mv "$DUMP.part" "$DUMP"
log "database ok: $(du -h "$DUMP" | cut -f1)"

[ "$DOW" = "7" ] && cp "$DUMP" "$BACKUP_DIR/db/weekly/"
[ "$DOM" = "01" ] && cp "$DUMP" "$BACKUP_DIR/db/monthly/"

# 2. Card images, voice notes, local data (weekly full copy on this server) --
if [ "$DOW" = "7" ] || [ -z "$(ls -A "$BACKUP_DIR/files" 2>/dev/null)" ]; then
  FILES="$BACKUP_DIR/files/files-$STAMP.tar.gz"
  log "archiving private_storage + data"
  tar -C "$APP_DIR" -czf "$FILES.part" private_storage data || { rm -f "$FILES.part"; fail "tar failed"; }
  mv "$FILES.part" "$FILES"
  log "files ok: $(du -h "$FILES" | cut -f1)"
fi

# 3. Retention ---------------------------------------------------------------
prune() { # dir keep
  ls -1t "$1" 2>/dev/null | tail -n +"$(( $2 + 1 ))" | while read -r f; do rm -f "$1/$f"; done
}
prune "$BACKUP_DIR/db/daily" 7
prune "$BACKUP_DIR/db/weekly" 4
prune "$BACKUP_DIR/db/monthly" 12
prune "$BACKUP_DIR/files" 2

# 4. Off-server copy -----------------------------------------------------------
if [ -n "$BACKUP_REMOTE" ]; then
  command -v rclone >/dev/null || fail "BACKUP_REMOTE is set but rclone is not installed"
  log "copying to off-server storage"
  rclone copy "$BACKUP_DIR/db" "$BACKUP_REMOTE/db" --quiet || fail "rclone copy of db failed"
  # Incremental: only new/changed images are uploaded. Deleted files are kept
  # remotely (copy, not sync) so an accidental delete here can be recovered.
  rclone copy "$APP_DIR/private_storage" "$BACKUP_REMOTE/private_storage" --quiet \
    || fail "rclone copy of private_storage failed"
  rclone copy "$APP_DIR/data" "$BACKUP_REMOTE/data" --quiet || fail "rclone copy of data failed"
  log "off-server copy ok"
else
  log "WARNING: BACKUP_REMOTE not set - backups exist on this server only"
fi

log "backup complete"
