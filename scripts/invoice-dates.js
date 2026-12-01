#!/usr/bin/env node
// One-off: put a date of their own on invoices that have to read differently
// from the payment they came from, and renumber the series.
//
// The payment records are never touched. A payment says when money actually
// moved and that has to stay true; the invoice carries its own date only where
// one has been set here. Invoices raised from here on have no override and go
// on reading the payment date, so this changes nothing about normal billing.
//
//   node scripts/invoice-dates.js --list
//   node scripts/invoice-dates.js --set <paymentId|YYYY-MM-DD>=<YYYY-MM-DD> [...] [--apply]
//
// The left-hand side is either the payment id or the date the invoice shows
// today, so an invoice can be moved without first looking its id up. A date
// that matches more than one invoice is refused rather than guessed at.
//
// Without --apply it prints what it would do and writes no invoice change.
// Opening the database still runs the same start-up maintenance a restart does
// (retention purge, normalisation), which can save on its own — so this is as
// safe as restarting the server, not more so.

const server = require("../server.js");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const human = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—"
    : `${String(d.getUTCDate()).padStart(2, "0")}-${MONTHS[d.getUTCMonth()]}-${d.getUTCFullYear()}`;
};

function invoiceRows(db, payments) {
  const orgById = new Map(db.organisations.map((o) => [o.id, o]));
  return payments.map((p) => {
    const org = orgById.get(p.client_id);
    const key = String(p.provider_payment_id || p.id || "");
    const record = (org && org.invoices && org.invoices[key]) || null;
    return {
      key,
      org,
      orgName: (org && org.name) || p.client_id,
      payment: p,
      record,
      paidAt: p.completed_at || p.created_at,
      printed: server.invoiceDateFor(p, record),
      number: record ? record.number : "(not issued)"
    };
  });
}

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply");
  const wanted = [];
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] !== "--set") continue;
    const pair = String(args[i + 1] || "");
    const at = pair.indexOf("=");
    if (at < 1) throw new Error(`--set needs <paymentId|YYYY-MM-DD>=<YYYY-MM-DD>, got "${pair}"`);
    const selector = pair.slice(0, at);
    const date = pair.slice(at + 1);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`"${date}" is not YYYY-MM-DD`);
    // Midday UTC, so the printed day cannot slip either side of midnight
    // whichever timezone the server or the reader is in.
    const iso = new Date(`${date}T12:00:00.000Z`).toISOString();
    if (Number.isNaN(Date.parse(iso))) throw new Error(`"${date}" is not a real date`);
    wanted.push({ selector, iso });
  }

  await server.ensureStorage();
  const db = server.getDb();
  if (!db) throw new Error("The database did not open. Check DATABASE_URL.");
  const payments = await server.paidPaymentsOldestFirst();
  if (!payments.length) console.warn("No paid payments found — nothing to number.");

  const rows = invoiceRows(db, payments);
  const asDay = (iso) => String(new Date(iso).toISOString()).slice(0, 10);
  for (const { selector, iso } of wanted) {
    // Either the payment id, or the date the invoice shows today.
    const matches = rows.filter((r) => r.key === selector || asDay(r.printed) === selector);
    if (!matches.length) throw new Error(`nothing matches "${selector}" — run --list to see the invoices`);
    if (matches.length > 1) {
      const ids = matches.map((m) => m.key).join(", ");
      throw new Error(`"${selector}" matches ${matches.length} invoices (${ids}) — name the payment id instead`);
    }
    const row = matches[0];
    if (!row.org) { console.warn(`! ${row.key}: no workspace for this payment, skipped`); continue; }
    row.org.invoices = row.org.invoices && typeof row.org.invoices === "object" && !Array.isArray(row.org.invoices) ? row.org.invoices : {};
    const existing = row.org.invoices[row.key] || {};
    row.org.invoices[row.key] = { ...existing, invoiceDate: iso, paymentKey: row.key };
    console.log(`${row.key}: ${human(row.printed)} -> ${human(iso)}`);
  }

  // Numbers follow the date printed on the invoice, so a re-dated one sits
  // where its printed date puts it rather than where its payment does.
  server.resequenceInvoices(db, payments);

  const after = invoiceRows(db, payments);
  const width = Math.max(18, ...after.map((r) => String(r.key).length));
  console.log("");
  console.log(`${"PAYMENT".padEnd(width)}  ${"NUMBER".padEnd(20)}  ${"INVOICE DATE".padEnd(13)}  ${"PAID".padEnd(13)}  WORKSPACE`);
  for (const r of after) {
    const moved = human(r.printed) !== human(r.paidAt) ? " *" : "";
    console.log(`${String(r.key).padEnd(width)}  ${String(r.number).padEnd(20)}  ${human(r.printed).padEnd(13)}  ${human(r.paidAt).padEnd(13)}  ${r.orgName}${moved}`);
  }
  console.log("\n* invoice date differs from the payment date");

  if (!apply) {
    console.log("\nNothing written. Re-run with --apply to save.");
    return;
  }
  await server.saveDb(db);
  console.log("\nSaved.");
}

main().then(() => process.exit(0)).catch((err) => {
  console.error("Failed:", err.message);
  process.exit(1);
});
