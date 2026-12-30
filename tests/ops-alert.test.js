const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");

const opsAlert = require("../ops-alert");
const { pgEnv, pruneOld } = require("../scripts/backup-db");

function tmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "c2l-alert-"));
}

function fakeFetch() {
  const calls = [];
  const fn = async (url, init) => { calls.push({ url, body: JSON.parse(init.body) }); return { ok: true, status: 200 }; };
  fn.calls = calls;
  return fn;
}

test("an alert emails once, repeats are held back for 30 minutes, and recovery emails once", async () => {
  const saved = process.env.RESEND_API_KEY;
  process.env.RESEND_API_KEY = "test-key";
  try {
    const stateFile = path.join(tmpDir(), "ops-alerts.json");
    const fetchImpl = fakeFetch();
    const t0 = 1_000_000_000_000;
    assert.equal(await opsAlert.raise("database-startup", "DB down", ["x"], { stateFile, fetchImpl, now: t0 }), "sent");
    // pm2 restarts the app every couple of minutes while Postgres is down: no flood.
    assert.equal(await opsAlert.raise("database-startup", "DB down", ["x"], { stateFile, fetchImpl, now: t0 + 2 * 60000 }), "skipped");
    assert.equal(fetchImpl.calls.length, 1);
    assert.match(fetchImpl.calls[0].body.subject, /^\[Card2Leads ALERT\] DB down/);
    // Still down half an hour later: a reminder goes out.
    assert.equal(await opsAlert.raise("database-startup", "DB down", ["x"], { stateFile, fetchImpl, now: t0 + 31 * 60000 }), "sent");
    // Back up: one "OK" email that says how long it lasted, then nothing more.
    assert.equal(await opsAlert.resolve("database-startup", "DB back", ["y"], { stateFile, fetchImpl, now: t0 + 40 * 60000 }), "sent");
    assert.match(fetchImpl.calls[2].body.subject, /^\[Card2Leads OK\] DB back/);
    assert.match(fetchImpl.calls[2].body.html, /about 40 minute/);
    assert.equal(await opsAlert.resolve("database-startup", "DB back", ["y"], { stateFile, fetchImpl, now: t0 + 41 * 60000 }), "none");
    assert.equal(fetchImpl.calls.length, 3);
  } finally {
    if (saved === undefined) delete process.env.RESEND_API_KEY; else process.env.RESEND_API_KEY = saved;
  }
});

test("a normal startup with no earlier alert sends nothing", async () => {
  const fetchImpl = fakeFetch();
  const stateFile = path.join(tmpDir(), "ops-alerts.json");
  assert.equal(await opsAlert.resolve("database-startup", "DB back", ["y"], { stateFile, fetchImpl }), "none");
  assert.equal(fetchImpl.calls.length, 0);
});

test("a failed email does not throw, and the alert stays open", async () => {
  const saved = process.env.RESEND_API_KEY;
  process.env.RESEND_API_KEY = "test-key";
  try {
    const stateFile = path.join(tmpDir(), "ops-alerts.json");
    const failing = async () => ({ ok: false, status: 500 });
    assert.equal(await opsAlert.raise("backup", "Backup failed", ["x"], { stateFile, fetchImpl: failing }), "failed");
    assert.equal(JSON.parse(fs.readFileSync(stateFile, "utf8")).backup.open, true);
  } finally {
    if (saved === undefined) delete process.env.RESEND_API_KEY; else process.env.RESEND_API_KEY = saved;
  }
});

test("backup: the password goes in the environment, not on the command line", () => {
  const env = pgEnv("postgresql://card2leads:p%40ss@127.0.0.1:5432/card2leads?sslmode=disable");
  assert.equal(env.PGHOST, "127.0.0.1");
  assert.equal(env.PGPORT, "5432");
  assert.equal(env.PGUSER, "card2leads");
  assert.equal(env.PGPASSWORD, "p@ss");
  assert.equal(env.PGDATABASE, "card2leads");
  assert.equal(env.PGSSLMODE, "disable");
});

test("backup: only our dumps older than the keep window are deleted", () => {
  const dir = tmpDir();
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const make = (name, ageDays) => {
    const file = path.join(dir, name);
    fs.writeFileSync(file, "x");
    const t = new Date(now - ageDays * day);
    fs.utimesSync(file, t, t);
  };
  make("card2leads-20261201-2130.dump", 29);
  make("card2leads-20261220-2130.dump", 10);
  make("card2leads-20261229-2130.dump", 1);
  make("manual-before-upgrade.dump", 60);
  const removed = pruneOld(dir, 14, now);
  assert.deepEqual(removed, ["card2leads-20261201-2130.dump"]);
  assert.deepEqual(fs.readdirSync(dir).sort(), ["card2leads-20261220-2130.dump", "card2leads-20261229-2130.dump", "manual-before-upgrade.dump"]);
});
