// List refreshes that send only what changed (sendList). A client following
// the protocol - send back `sync` as `since`, merge the reply - must always end
// up with exactly the full list the server would have sent.
process.env.DATABASE_URL = "";
const crypto = require("node:crypto");
const test = require("node:test");
const assert = require("node:assert/strict");

const { sendList } = require("../server.js");

const secret = process.env.SESSION_SECRET || "dev-secret-change-me";
const cookieFor = (sessionId) => `session=${sessionId}.${crypto.createHmac("sha256", secret).update(sessionId).digest("hex")}`;

function call(items, { session = "ses_list_a", since = "", key = "contacts|", field = "contacts" } = {}) {
  const req = { url: `/api/x${since ? `?since=${encodeURIComponent(since)}` : ""}`, headers: session ? { cookie: cookieFor(session) } : {} };
  let body = "";
  const res = { writeHead() {}, end(payload) { body = String(payload); } };
  sendList(req, res, key, field, items);
  return { reply: JSON.parse(body), bytes: body.length };
}

// The same merge the website and the app use.
function merge(held, reply, field = "contacts") {
  const incoming = reply[field];
  if (!reply.delta) return incoming;
  if (!held || held.token !== reply.base) return null;
  const byId = new Map(held.items.map((item) => [item.id, item]));
  if (reply.order) {
    for (const item of incoming) byId.set(item.id, item);
    const list = reply.order.map((id) => byId.get(id));
    return list.every(Boolean) ? list : null;
  }
  if (!incoming.every((item) => byId.has(item.id))) return null;
  for (const item of incoming) byId.set(item.id, item);
  return held.items.map((item) => byId.get(item.id));
}

const row = (n, extra = {}) => ({ id: `c${n}`, name: `Person ${n}`, notes: "x".repeat(400), ...extra });

test("first reply is the full list with a sync token", () => {
  const items = [row(1), row(2)];
  const { reply } = call(items);
  assert.deepEqual(reply.contacts, items);
  assert.equal(typeof reply.sync, "string");
  assert.equal(reply.delta, undefined);
});

test("an unchanged list comes back empty, an edit comes back alone", () => {
  const items = Array.from({ length: 200 }, (_, i) => row(i));
  const first = call(items);
  const same = call(items, { since: first.reply.sync });
  assert.equal(same.reply.delta, true);
  assert.deepEqual(same.reply.contacts, []);
  assert.equal(same.reply.order, undefined);
  assert.ok(same.bytes < 200, `unchanged reply was ${same.bytes} bytes`);

  const edited = items.map((item) => (item.id === "c7" ? { ...item, name: "Renamed" } : item));
  const delta = call(edited, { since: same.reply.sync });
  assert.deepEqual(delta.reply.contacts.map((item) => item.id), ["c7"]);
  assert.equal(delta.reply.order, undefined);
  assert.deepEqual(merge({ token: same.reply.sync, items }, delta.reply), edited);
  assert.ok(delta.bytes * 20 < first.bytes, "an edit sends a small part of the list");
});

test("added, removed and reordered items rebuild to the exact list", () => {
  let items = Array.from({ length: 30 }, (_, i) => row(i));
  let held = { token: call(items).reply.sync, items };
  const steps = [
    (list) => [row(100), ...list],
    (list) => list.filter((item) => item.id !== "c5"),
    (list) => [...list].reverse(),
    (list) => list.map((item, i) => (i % 3 ? item : { ...item, notes: "changed" })),
    () => [],
    () => [row(1), row(2)]
  ];
  for (const step of steps) {
    items = step(items);
    const { reply } = call(items, { since: held.token });
    const merged = merge(held, reply);
    assert.deepEqual(merged, items);
    held = { token: reply.sync, items: merged };
  }
});

test("a token from another session, list or search gets the full list", () => {
  const items = [row(1), row(2)];
  const mine = call(items).reply.sync;
  assert.equal(call(items, { session: "ses_list_b", since: mine }).reply.delta, undefined);
  assert.equal(call(items, { since: mine, key: "contacts|riya" }).reply.delta, undefined);
  assert.equal(call(items, { since: mine, key: "cards", field: "cards" }).reply.delta, undefined);
  assert.equal(call(items, { since: "made-up" }).reply.delta, undefined);
});

test("a reply for an older copy is refused by the merge", () => {
  const items = [row(1)];
  const t0 = call(items).reply.sync;
  const r1 = call([row(1, { name: "a" })], { since: t0 }).reply;
  const r2 = call([row(1, { name: "b" })], { since: t0 }).reply;
  const held = { token: r1.sync, items: merge({ token: t0, items }, r1) };
  assert.equal(merge(held, r2), null);
});

test("only the newest few tokens per session are kept", () => {
  const items = [row(1)];
  const oldest = call(items, { session: "ses_list_c" }).reply.sync;
  for (let i = 0; i < 4; i += 1) call(items, { session: "ses_list_c" });
  assert.equal(call(items, { session: "ses_list_c", since: oldest }).reply.delta, undefined);
});

test("signed out, or items without ids: plain full list, no token", () => {
  assert.equal(call([row(1)], { session: "" }).reply.sync, undefined);
  assert.equal(call([{ name: "no id" }]).reply.sync, undefined);
  assert.equal(call([row(1), row(1)]).reply.sync, undefined);
});
