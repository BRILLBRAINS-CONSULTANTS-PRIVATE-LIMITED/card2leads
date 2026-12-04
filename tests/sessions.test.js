// One login, several phones: every device that signs in with the same
// credentials must stay signed in. Runs the real save path (readDb/saveDb and
// the row merge) against the local JSON store, never the live database.
process.env.DATABASE_URL = "";
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");

const DB_PATH = path.join(__dirname, "..", "data", "db.json");

test("four devices signed in with the same account all stay signed in", async () => {
  // The local db.json holds a development fixture; put it back afterwards.
  const backup = fs.existsSync(DB_PATH) ? fs.readFileSync(DB_PATH) : null;
  try {
    const { saveDb, readDb, getDb } = require("../server.js");
    const later = new Date(Date.now() + 30 * 86400000).toISOString();
    const session = (n) => ({ id: `ses_device${n}`, userId: "usr_multi", csrfToken: `csrf${n}`, createdAt: new Date().toISOString(), expiresAt: later });

    // Starting state, taken as complete (not from readDb).
    await saveDb({
      organisations: [{ id: "org_multi", name: "Multi", status: "active" }],
      users: [{ id: "usr_multi", organisationId: "org_multi", email: "multi@example.test", name: "Multi", status: "active" }],
      sessions: []
    });

    // A slow request on phone 1 (say, reading a card) starts before the
    // others sign in and saves after them - the case that used to drop them.
    const slowRequest = readDb();

    for (let n = 1; n <= 4; n += 1) {
      const signIn = readDb();
      signIn.sessions.push(session(n));
      await saveDb(signIn);
    }

    slowRequest.users[0].name = "Multi (edited on phone 1)";
    await saveDb(slowRequest);

    let ids = getDb().sessions.map((item) => item.id).sort();
    assert.deepEqual(ids, ["ses_device1", "ses_device2", "ses_device3", "ses_device4"], "every device keeps its session");
    assert.equal(getDb().users[0].name, "Multi (edited on phone 1)", "the slow request's own edit is kept too");

    // Two phones signing in at the same moment (both read before either saves).
    const fifth = readDb();
    const sixth = readDb();
    fifth.sessions.push(session(5));
    sixth.sessions.push(session(6));
    await Promise.all([saveDb(fifth), saveDb(sixth)]);
    ids = getDb().sessions.map((item) => item.id);
    assert.ok(ids.includes("ses_device5") && ids.includes("ses_device6"), "simultaneous sign-ins both survive");

    // Signing out on one phone signs out only that phone.
    const signOut = readDb();
    signOut.sessions = signOut.sessions.filter((item) => item.id !== "ses_device2");
    await saveDb(signOut);
    ids = getDb().sessions.map((item) => item.id).sort();
    assert.deepEqual(ids, ["ses_device1", "ses_device3", "ses_device4", "ses_device5", "ses_device6"]);
  } finally {
    if (backup) fs.writeFileSync(DB_PATH, backup);
    else if (fs.existsSync(DB_PATH)) fs.unlinkSync(DB_PATH);
  }
});

// Phones on one exhibition wifi share an IP. Successful sign-ins must not use
// up the sign-in limit; wrong passwords still must.
test("successful sign-ins from one IP never hit the sign-in limit", () => {
  const { rateLimit, refundRateLimit } = require("../server.js");
  const req = { headers: {}, socket: { remoteAddress: "203.0.113.7" }, connection: { remoteAddress: "203.0.113.7" } };
  const res = { statusCode: 0, setHeader() {}, writeHead(code) { this.statusCode = code; }, end() {} };
  for (let attempt = 1; attempt <= 20; attempt += 1) {
    assert.equal(rateLimit(req, res, "auth-login-test", 12, 60000), true, `successful sign-in ${attempt} was refused`);
    refundRateLimit(req, "auth-login-test");
  }
  let refused = false;
  for (let attempt = 1; attempt <= 13; attempt += 1) refused = !rateLimit(req, res, "auth-login-test", 12, 60000);
  assert.equal(refused, true, "the 13th wrong password is still refused");
});
