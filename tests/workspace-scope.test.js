// Workspace-sized copies: a signed-in request copies and saves only its own
// workspace's rows. Runs the real save path against the local JSON store
// (never the live database) and puts the development fixture back afterwards.
process.env.DATABASE_URL = "";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const test = require("node:test");
const assert = require("node:assert/strict");

const DB_PATH = path.join(__dirname, "..", "data", "db.json");
const backup = fs.existsSync(DB_PATH) ? fs.readFileSync(DB_PATH) : null;
test.after(() => {
  if (backup) fs.writeFileSync(DB_PATH, backup);
});

const server = require("../server.js");
const { saveDb, readDb, getDb, requestDataScope } = server;

const at = (n) => new Date(Date.UTC(2026, 0, 1, 0, 0, n)).toISOString();
const contact = (id, org, collection, n) => ({
  id, organisationId: org, collectionId: collection, name: `Person ${id}`,
  companyName: `Company ${id}`, mobileNumber: `98000000${String(n).padStart(2, "0")}`,
  createdAt: at(n), updatedAt: at(n)
});

// Two workspaces whose contacts are interleaved, newest first, the way rows
// from different customers sit side by side in the real tables.
async function seed() {
  await saveDb({
    organisations: [
      { id: "org_a", name: "Workspace A", status: "active" },
      { id: "org_b", name: "Workspace B", status: "active" }
    ],
    users: [
      { id: "usr_a", organisationId: "org_a", email: "a@example.test", name: "User A", status: "active" },
      { id: "usr_b", organisationId: "org_b", email: "b@example.test", name: "User B", status: "active" }
    ],
    sessions: [],
    collections: [
      { id: "col_a", organisationId: "org_a", name: "Event A", status: "active", createdAt: at(1) },
      { id: "col_b", organisationId: "org_b", name: "Event B", status: "active", createdAt: at(2) }
    ],
    contacts: [
      contact("b2", "org_b", "col_b", 14),
      contact("a2", "org_a", "col_a", 13),
      contact("b1", "org_b", "col_b", 12),
      contact("a1", "org_a", "col_a", 11)
    ],
    syncRecords: [
      { id: "sync_a1", contactId: "a1", collectionId: "col_a", syncStatus: "synced" },
      { id: "sync_b1", contactId: "b1", collectionId: "col_b", syncStatus: "synced" }
    ],
    auditLogs: [
      { id: "log_a", organisationId: "org_a", action: "seed", createdAt: at(1) },
      { id: "log_b", organisationId: "org_b", action: "seed", createdAt: at(2) }
    ]
  });
}

const ids = (rows) => rows.map((row) => row.id);
const byId = (rows, id) => rows.find((row) => row.id === id);

test("a workspace copy holds that workspace's rows and the shared tables only", async () => {
  await seed();
  const copy = readDb("org_a");
  assert.deepEqual(ids(copy.contacts), ["a2", "a1"]);
  assert.deepEqual(ids(copy.collections), ["col_a"]);
  assert.deepEqual(ids(copy.syncRecords), ["sync_a1"]);
  assert.deepEqual(ids(copy.auditLogs), ["log_a"]);
  // Sign-in and plan checks read these, so they stay whole.
  assert.deepEqual(ids(copy.organisations).sort(), ["org_a", "org_b"]);
  assert.deepEqual(ids(copy.users).sort(), ["usr_a", "usr_b"]);
  // A copy for no workspace has no workspace rows at all.
  const none = readDb("\u0000no-workspace");
  assert.equal(none.contacts.length, 0);
  assert.equal(none.users.length, 2);
});

test("saving a workspace copy changes that workspace only, and keeps every row's place", async () => {
  await seed();
  const otherBefore = JSON.stringify(getDb().contacts.filter((row) => row.organisationId === "org_b"));
  const copy = readDb("org_a");
  byId(copy.contacts, "a2").name = "Edited A2";
  copy.contacts.unshift(contact("a3", "org_a", "col_a", 15));
  copy.contacts = copy.contacts.filter((row) => row.id !== "a1");
  copy.syncRecords = copy.syncRecords.filter((row) => row.contactId !== "a1");
  await saveDb(copy);

  const after = getDb();
  assert.deepEqual(ids(after.contacts), ["a3", "b2", "a2", "b1"]);
  assert.equal(byId(after.contacts, "a2").name, "Edited A2");
  assert.equal(JSON.stringify(after.contacts.filter((row) => row.organisationId === "org_b")), otherBefore);
  assert.deepEqual(ids(after.syncRecords), ["sync_b1"]);
  // What was written to disk matches the cache.
  const onDisk = JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
  assert.deepEqual(ids(onDisk.contacts), ["a3", "b2", "a2", "b1"]);
});

test("overlapping saves from two workspaces and a full copy never undo each other", async () => {
  await seed();
  const firstA = readDb("org_a");
  const secondA = readDb("org_a");
  const workspaceB = readDb("org_b");
  const full = readDb();

  byId(firstA.contacts, "a1").name = "A1 from the first request";
  await saveDb(firstA);

  workspaceB.contacts.unshift(contact("b3", "org_b", "col_b", 16));
  byId(workspaceB.contacts, "b1").name = "B1 edited";
  await saveDb(workspaceB);

  byId(secondA.contacts, "a2").name = "A2 from the second request";
  secondA.contacts.unshift(contact("a4", "org_a", "col_a", 17));
  await saveDb(secondA);

  full.organisations.find((row) => row.id === "org_b").name = "Workspace B renamed";
  await saveDb(full);

  const after = getDb();
  assert.equal(byId(after.contacts, "a1").name, "A1 from the first request");
  assert.equal(byId(after.contacts, "a2").name, "A2 from the second request");
  assert.equal(byId(after.contacts, "b1").name, "B1 edited");
  assert.ok(byId(after.contacts, "a4"));
  assert.ok(byId(after.contacts, "b3"));
  assert.equal(after.organisations.find((row) => row.id === "org_b").name, "Workspace B renamed");
  assert.equal(after.contacts.length, 6);
});

test("a row deleted by another request is not brought back by an older copy", async () => {
  await seed();
  const older = readDb("org_a");
  const deleter = readDb("org_a");
  deleter.contacts = deleter.contacts.filter((row) => row.id !== "a2");
  await saveDb(deleter);

  byId(older.contacts, "a1").name = "A1 edited by the older copy";
  await saveDb(older);

  const after = getDb();
  assert.equal(byId(after.contacts, "a2"), undefined);
  assert.equal(byId(after.contacts, "a1").name, "A1 edited by the older copy");
});

test("a copy saved twice treats only the second round of edits as new", async () => {
  await seed();
  const copy = readDb("org_a");
  byId(copy.contacts, "a1").name = "First save";
  await saveDb(copy);

  const other = readDb("org_a");
  byId(other.contacts, "a2").name = "Edited elsewhere";
  await saveDb(other);

  byId(copy.contacts, "a1").name = "Second save";
  await saveDb(copy);

  const after = getDb();
  assert.equal(byId(after.contacts, "a1").name, "Second save");
  assert.equal(byId(after.contacts, "a2").name, "Edited elsewhere");
});

test("a workspace copy cannot attach a row to another workspace's records", async () => {
  await seed();
  const copy = readDb("org_a");
  copy.contacts.unshift(contact("bad", "org_a", "col_b", 18));
  await assert.rejects(saveDb(copy), /Tenant integrity violation/);
  assert.equal(byId(getDb().contacts, "bad"), undefined);
});

test("requests are given the right copy", async () => {
  await seed();
  const secret = process.env.SESSION_SECRET || "dev-secret-change-me";
  const cookieFor = (sessionId) => `session=${sessionId}.${crypto.createHmac("sha256", secret).update(sessionId).digest("hex")}`;
  const signIn = readDb("\u0000no-workspace");
  signIn.sessions.push({ id: "ses_scope_a", userId: "usr_a", csrfToken: "c", createdAt: at(1), expiresAt: new Date(Date.now() + 86400000).toISOString() });
  await saveDb(signIn);

  const req = (cookie) => ({ headers: cookie ? { cookie } : {} });
  assert.equal(requestDataScope(req(cookieFor("ses_scope_a")), "/api/contacts"), "org_a");
  assert.equal(requestDataScope(req(cookieFor("ses_scope_a")), "/api/me"), "org_a");
  // OAuth returns, payments and hand-offs keep the full copy.
  assert.equal(requestDataScope(req(cookieFor("ses_scope_a")), "/api/google/callback"), undefined);
  assert.equal(requestDataScope(req(null), "/api/contacts/bulk-update-web"), undefined);
  assert.equal(requestDataScope(req(cookieFor("ses_scope_a")), "/api/webhooks/razorpay"), undefined);
  // No user, a forged cookie or the WhatsApp webhook: shared tables only.
  assert.equal(requestDataScope(req(null), "/api/contacts"), "\u0000no-workspace");
  assert.equal(requestDataScope(req("session=ses_scope_a.forged"), "/api/contacts"), "\u0000no-workspace");
  assert.equal(requestDataScope(req(null), "/api/webhooks/whatsapp"), "\u0000no-workspace");
  // Sign-in reads only the shared tables.
  assert.equal(requestDataScope(req(null), "/api/auth/login"), "\u0000no-workspace");
  assert.equal(requestDataScope(req(cookieFor("ses_scope_a")), "/api/auth/logout"), "\u0000no-workspace");
});

// Tables are copied on first use, not up front. A table first read after
// another request has saved must still show the state this request began
// with, and saving it must keep that other request's change.
test("a table first read after another save is the snapshot the request began with", async () => {
  await seed();
  const slow = readDb("org_a"); // touches nothing yet
  const other = readDb("org_a");
  byId(other.contacts, "a1").name = "Saved elsewhere first";
  await saveDb(other);

  assert.equal(byId(slow.contacts, "a1").name, "Person a1", "the late copy is the state when the request began");
  byId(slow.contacts, "a2").name = "Mine";
  await saveDb(slow);
  const after = getDb();
  assert.equal(byId(after.contacts, "a1").name, "Saved elsewhere first", "the other request's save is kept");
  assert.equal(byId(after.contacts, "a2").name, "Mine");
  assert.deepEqual(ids(after.contacts.filter((row) => row.organisationId === "org_b")), ["b2", "b1"], "other workspaces untouched");
});

test("a copy whose workspace tables were never read saves without touching them", async () => {
  await seed();
  const copy = readDb("org_a");
  byId(copy.users, "usr_a").name = "Renamed";
  const other = readDb("org_a");
  byId(other.contacts, "a2").name = "Edited elsewhere";
  await saveDb(other);
  await saveDb(copy);
  const after = getDb();
  assert.equal(byId(after.users, "usr_a").name, "Renamed");
  assert.equal(byId(after.contacts, "a2").name, "Edited elsewhere");
  assert.deepEqual(ids(after.contacts), ["b2", "a2", "b1", "a1"], "order kept");
});

test("assigning a whole table on a copy replaces it, as before", async () => {
  await seed();
  const copy = readDb("org_a");
  copy.contacts = copy.contacts.filter((row) => row.id !== "a2");
  assert.deepEqual(ids(copy.contacts), ["a1"]);
  await saveDb(copy);
  assert.deepEqual(ids(getDb().contacts), ["b2", "b1", "a1"]);
});
