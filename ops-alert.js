// Emails the team when something is wrong on the server: the database cannot
// be reached, or the nightly backup failed. Sent through the same Resend /
// SendGrid account the app already uses for account email, so it needs no new
// setup. Recipients: ALERT_EMAIL (comma-separated), else SUPPORT_INBOX.
//
// Each problem has a key. An alert for a key is sent at most once every 30
// minutes, so a server stuck restarting does not flood the inbox, and when the
// problem clears a single "resolved" email follows. The state is kept in
// data/ops-alerts.json so it survives restarts.
//
// Test it on the server:  node ops-alert.js --test
const fs = require("fs");
const os = require("os");
const path = require("path");

const DEFAULT_STATE_FILE = path.join(__dirname, "data", "ops-alerts.json");
const DEFAULT_INTERVAL_MS = 30 * 60 * 1000;

function recipients() {
  return String(process.env.ALERT_EMAIL || process.env.SUPPORT_INBOX || "tech@brillbrainsconsultants.com")
    .split(",").map((s) => s.trim()).filter(Boolean);
}

function readState(file) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")) || {}; } catch { return {}; }
}

function writeState(file, state) {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(state, null, 2));
  } catch (err) {
    console.error("[ops-alert] could not save alert state:", err.message);
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function deliver({ subject, lines }, fetchImpl = fetch) {
  const to = recipients();
  const from = process.env.EMAIL_FROM || "no-reply@easysave.local";
  const html = `<p>${lines.map(escapeHtml).join("<br>")}</p><p style="color:#666">Server: ${escapeHtml(os.hostname())} · ${new Date().toISOString()}</p>`;
  const signal = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined;
  if (process.env.RESEND_API_KEY) {
    const response = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, html }),
      signal
    });
    if (!response.ok) throw new Error(`Alert email failed (${response.status}).`);
    return true;
  }
  if (process.env.SENDGRID_API_KEY) {
    const response = await fetchImpl("https://api.sendgrid.com/v3/mail/send", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.SENDGRID_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ personalizations: [{ to: to.map((email) => ({ email })) }], from: { email: from }, subject, content: [{ type: "text/html", value: html }] }),
      signal
    });
    if (!response.ok) throw new Error(`Alert email failed (${response.status}).`);
    return true;
  }
  console.error(`[ops-alert] no email provider configured; alert not sent: ${subject} - ${lines.join(" ")}`);
  return false;
}

// Raise an alert for `key`. Returns "sent", "skipped" (one went out recently)
// or "failed". Never throws: an alert must not take the app down.
async function raise(key, subject, lines, { stateFile = DEFAULT_STATE_FILE, minIntervalMs = DEFAULT_INTERVAL_MS, fetchImpl, now = Date.now() } = {}) {
  console.error(`[ops-alert] ${subject} - ${lines.join(" ")}`);
  const state = readState(stateFile);
  const entry = state[key];
  if (entry && entry.lastSentAt && now - entry.lastSentAt < minIntervalMs) {
    state[key] = { ...entry, open: true };
    writeState(stateFile, state);
    return "skipped";
  }
  try {
    await deliver({ subject: `[Card2Leads ALERT] ${subject}`, lines }, fetchImpl);
    state[key] = { open: true, lastSentAt: now, since: entry?.open ? entry.since : now };
    writeState(stateFile, state);
    return "sent";
  } catch (err) {
    console.error("[ops-alert] sending failed:", err.message);
    state[key] = { ...(entry || {}), open: true, since: entry?.since || now };
    writeState(stateFile, state);
    return "failed";
  }
}

// The problem behind `key` is over. Emails once, only if an alert was raised.
async function resolve(key, subject, lines, { stateFile = DEFAULT_STATE_FILE, fetchImpl, now = Date.now() } = {}) {
  const state = readState(stateFile);
  if (!state[key]?.open) return "none";
  const since = state[key].since;
  delete state[key];
  writeState(stateFile, state);
  const minutes = since ? Math.round((now - since) / 60000) : null;
  try {
    await deliver({ subject: `[Card2Leads OK] ${subject}`, lines: minutes != null ? [...lines, `The problem lasted about ${minutes} minute(s).`] : lines }, fetchImpl);
    return "sent";
  } catch (err) {
    console.error("[ops-alert] sending failed:", err.message);
    return "failed";
  }
}

module.exports = { raise, resolve, recipients, deliver };

if (require.main === module && process.argv.includes("--test")) {
  require("dotenv").config({ path: path.join(__dirname, ".env"), quiet: true });
  deliver({ subject: "[Card2Leads TEST] Alerts are working", lines: ["This is a test of the Card2Leads server alerts.", "If you got this, you will be emailed if the database goes down or a backup fails."] })
    .then((sent) => { console.log(sent ? `Test alert sent to ${recipients().join(", ")}` : "No email provider configured (RESEND_API_KEY or SENDGRID_API_KEY)."); process.exit(sent ? 0 : 1); })
    .catch((err) => { console.error("Test alert failed:", err.message); process.exit(1); });
}
