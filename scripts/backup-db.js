// Nightly PostgreSQL backup for Card2Leads.
//
//   node scripts/backup-db.js
//
// Writes a pg_dump (custom format, compressed) to BACKUP_DIR (default
// ~/backups), checks the file can be read back with pg_restore --list, and
// deletes backups older than BACKUP_KEEP_DAYS (default 14). If anything fails,
// it emails the team through ops-alert.js; a backup that succeeds after a
// failed one emails that backups are working again.
//
// Read-only on the database. Run it from cron as the card2leads user, e.g.
//   30 21 * * * cd /home/card2leads/app/card2leads && /usr/bin/node scripts/backup-db.js >> /home/card2leads/backups/backup.log 2>&1
// (21:30 UTC = 03:00 IST).
//
// To restore (into an EMPTY database, after stopping the app):
//   pg_restore --clean --if-exists --no-owner -d "$DATABASE_URL" <file>.dump
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
require("dotenv").config({ path: path.join(ROOT, ".env"), quiet: true });
const opsAlert = require(path.join(ROOT, "ops-alert"));

const BACKUP_DIR = process.env.BACKUP_DIR || path.join(os.homedir(), "backups");
const KEEP_DAYS = Math.max(1, Number(process.env.BACKUP_KEEP_DAYS) || 14);
// A dump smaller than this is almost certainly not the real database.
const MIN_BYTES = Number(process.env.BACKUP_MIN_BYTES) || 20 * 1024;

// The password goes to pg_dump in its environment, never on the command line
// where any user on the machine could read it with `ps`.
function pgEnv(databaseUrl) {
  const url = new URL(databaseUrl);
  return {
    ...process.env,
    PGHOST: url.hostname,
    PGPORT: url.port || "5432",
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGDATABASE: decodeURIComponent(url.pathname.replace(/^\//, "")),
    ...(url.searchParams.get("sslmode") ? { PGSSLMODE: url.searchParams.get("sslmode") } : {})
  };
}

function stamp(date = new Date()) {
  return date.toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-");
}

function pruneOld(dir, keepDays, now = Date.now()) {
  const cutoff = now - keepDays * 24 * 60 * 60 * 1000;
  const removed = [];
  for (const name of fs.readdirSync(dir)) {
    if (!/^card2leads-\d{8}-\d{4}\.dump$/.test(name)) continue;
    const file = path.join(dir, name);
    if (fs.statSync(file).mtimeMs < cutoff) {
      fs.unlinkSync(file);
      removed.push(name);
    }
  }
  return removed;
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is not set in .env");
  fs.mkdirSync(BACKUP_DIR, { recursive: true, mode: 0o700 });
  const file = path.join(BACKUP_DIR, `card2leads-${stamp()}.dump`);
  const partial = `${file}.partial`;
  const env = pgEnv(databaseUrl);

  execFileSync("pg_dump", ["--format=custom", "--compress=6", "--no-owner", "--file", partial], { env, stdio: ["ignore", "inherit", "pipe"] });
  const bytes = fs.statSync(partial).size;
  if (bytes < MIN_BYTES) throw new Error(`the dump is only ${bytes} bytes - expected the full database`);
  // Prove the file is a readable backup and that it holds the contacts table.
  const listing = execFileSync("pg_restore", ["--list", partial], { env, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (!/TABLE DATA \S+ contacts\b/.test(listing)) throw new Error("the dump does not contain the contacts table");
  fs.renameSync(partial, file);
  fs.chmodSync(file, 0o600);

  const removed = pruneOld(BACKUP_DIR, KEEP_DAYS);
  console.log(`${new Date().toISOString()} backup ok: ${path.basename(file)} (${(bytes / 1024 / 1024).toFixed(1)} MB); removed ${removed.length} older than ${KEEP_DAYS} days`);
  await opsAlert.resolve("backup", "Card2Leads backups are working again", [`Latest backup: ${path.basename(file)} (${(bytes / 1024 / 1024).toFixed(1)} MB).`]);
}

if (require.main === module) {
  main().catch(async (err) => {
    const detail = String((err.stderr && err.stderr.toString()) || err.message || err).replace(/postgres(ql)?:\/\/\S+/g, "<database url>").slice(0, 600);
    console.error(`${new Date().toISOString()} backup FAILED: ${detail}`);
    for (const name of fs.existsSync(BACKUP_DIR) ? fs.readdirSync(BACKUP_DIR) : []) {
      if (name.endsWith(".partial")) fs.rmSync(path.join(BACKUP_DIR, name), { force: true });
    }
    await opsAlert.raise("backup", "Card2Leads nightly database backup FAILED", [
      "Tonight's PostgreSQL backup did not complete, so the newest backup is older than expected.",
      `Error: ${detail}`,
      `On the VPS: node scripts/backup-db.js (to retry and see the error), and ls -lh ${BACKUP_DIR}.`
    ], { minIntervalMs: 0 });
    process.exit(1);
  });
}

module.exports = { pgEnv, stamp, pruneOld };
