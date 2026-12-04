// Hindi speech must come back in Devanagari, never in Urdu (Arabic) script.
process.env.DATABASE_URL = "";
process.env.OPENAI_API_KEY = process.env.OPENAI_API_KEY || "test-key";
const test = require("node:test");
const assert = require("node:assert/strict");

const URDU = "مجھے سونے کا ہار چاہیے، بجٹ دو لاکھ";
const HINDI = "मुझे सोने का हार चाहिए, बजट दो लाख";

function mockFetch(handlers) {
  const calls = [];
  const original = global.fetch;
  global.fetch = async (url, options) => {
    const kind = String(url).includes("/audio/transcriptions") ? "stt" : "chat";
    const prompt = kind === "stt" ? options.body.get("prompt") : null;
    calls.push({ kind, prompt });
    const body = handlers[kind](calls.filter((c) => c.kind === kind).length, prompt);
    return { ok: true, json: async () => body };
  };
  return { calls, restore: () => { global.fetch = original; } };
}

test("wrong-script check", () => {
  const { transcriptInWrongScript } = require("../server.js");
  assert.equal(transcriptInWrongScript(URDU, "hi"), true);
  assert.equal(transcriptInWrongScript(HINDI, "hi"), false);
  assert.equal(transcriptInWrongScript("Budget 2 lakh, gold necklace", "en"), false);
  assert.equal(transcriptInWrongScript("", "hi"), false);
});

test("Urdu-script result is asked again with a Devanagari hint", async () => {
  const { transcribeAudio } = require("../server.js");
  const mock = mockFetch({ stt: (n) => ({ text: n === 1 ? URDU : HINDI }), chat: () => ({}) });
  try {
    const result = await transcribeAudio(Buffer.alloc(4000), "audio/m4a", "hi-IN");
    assert.equal(result.transcript, HINDI);
    assert.equal(mock.calls.filter((c) => c.kind === "stt").length, 2);
    assert.match(mock.calls[1].prompt, /[ऀ-ॿ]/, "the retry carries a Devanagari prompt");
  } finally {
    mock.restore();
  }
});

test("still Urdu after the retry: transliterated to Devanagari", async () => {
  const { transcribeAudio } = require("../server.js");
  const mock = mockFetch({
    stt: () => ({ text: URDU }),
    chat: () => ({ choices: [{ message: { content: JSON.stringify({ text: HINDI }) } }] })
  });
  try {
    const result = await transcribeAudio(Buffer.alloc(4000), "audio/m4a", "hi-IN");
    assert.equal(result.transcript, HINDI);
  } finally {
    mock.restore();
  }
});

test("a Devanagari first answer makes no extra calls", async () => {
  const { transcribeAudio } = require("../server.js");
  const mock = mockFetch({ stt: () => ({ text: HINDI }), chat: () => ({}) });
  try {
    const result = await transcribeAudio(Buffer.alloc(4000), "audio/m4a", "hi-IN");
    assert.equal(result.transcript, HINDI);
    assert.equal(mock.calls.length, 1);
  } finally {
    mock.restore();
  }
});
