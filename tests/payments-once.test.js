// A Razorpay payment is recorded once per outcome, even when the checkout
// confirmation and the webhook arrive together or Razorpay re-sends a webhook.
// Runs recordPayment against a stand-in for Postgres that honours the
// advisory lock the way the real one does.
process.env.DATABASE_URL = "";
const test = require("node:test");
const assert = require("node:assert/strict");

const server = require("../server.js");
const { recordPayment, uniquePayments, setPgPoolForTests } = server;

function fakePool() {
  const rows = [];
  const locks = new Map(); // key -> tail of the queue of holders
  return {
    rows,
    async connect() {
      const held = [];
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      return {
        async query(sql, params = []) {
          if (/^begin$/i.test(sql)) return {};
          if (/^(commit|rollback)$/i.test(sql)) { held.splice(0).forEach((release) => release()); return {}; }
          if (/pg_advisory_xact_lock/.test(sql)) {
            const before = locks.get(params[0]) || Promise.resolve();
            let release;
            const mine = new Promise((resolve) => { release = resolve; });
            locks.set(params[0], before.then(() => mine));
            held.push(release);
            await before;
            return {};
          }
          if (/^select 1 from payments/.test(sql)) {
            const found = rows.some((row) => row.provider_payment_id === params[0] && row.status === params[1]);
            return { rowCount: found ? 1 : 0, rows: found ? [{}] : [] };
          }
          if (/^insert into payments/.test(sql.trim())) {
            await wait(5); // a slow write: the race needs a window
            rows.push({ id: params[0], client_id: params[1], status: params[6], provider_payment_id: params[8] });
            return {};
          }
          throw new Error(`unexpected query: ${sql}`);
        },
        release() {}
      };
    }
  };
}

test("checkout confirmation and webhook arriving together record the payment once", async () => {
  const pool = fakePool();
  setPgPoolForTests(pool);
  const payment = { clientId: "org_k", amountPaise: 129900, plan: "quarterly", status: "paid", providerPaymentId: "pay_dec" };
  const written = await Promise.all([recordPayment(payment), recordPayment(payment)]);
  assert.deepEqual(written.sort(), [false, true]);
  assert.equal(pool.rows.length, 1);
  setPgPoolForTests(null);
});

test("a re-sent failure webhook adds nothing; different outcomes and id-less rows still record", async () => {
  const pool = fakePool();
  setPgPoolForTests(pool);
  const failed = { clientId: "org_b", amountPaise: 1800000, status: "failed", providerPaymentId: "pay_fail" };
  for (let i = 0; i < 5; i += 1) await recordPayment(failed);
  assert.equal(pool.rows.filter((row) => row.provider_payment_id === "pay_fail").length, 1);
  await recordPayment({ ...failed, providerPaymentId: "pay_x", status: "failed" });
  await recordPayment({ ...failed, providerPaymentId: "pay_x", status: "paid" });
  assert.equal(pool.rows.filter((row) => row.provider_payment_id === "pay_x").length, 2);
  await recordPayment({ clientId: "org_b", status: "paid" });
  await recordPayment({ clientId: "org_b", status: "paid" });
  assert.equal(pool.rows.filter((row) => !row.provider_payment_id).length, 2);
  setPgPoolForTests(null);
});

test("existing duplicates are shown once, keeping the earliest row and the given order", () => {
  const rows = [
    { id: "b", provider_payment_id: "pay_dec", status: "paid", created_at: "2026-12-02T06:00:01.000Z" },
    { id: "a", provider_payment_id: "pay_dec", status: "paid", created_at: "2026-12-02T06:00:00.000Z" },
    { id: "c", provider_payment_id: "pay_nov", status: "paid", created_at: "2026-11-19T06:00:00.000Z" },
    { id: "d", provider_payment_id: null, status: "paid", created_at: "2026-11-01T06:00:00.000Z" },
    { id: "e", provider_payment_id: null, status: "paid", created_at: "2026-11-01T06:00:00.000Z" }
  ];
  assert.deepEqual(uniquePayments(rows).map((row) => row.id), ["a", "c", "d", "e"]);
});
