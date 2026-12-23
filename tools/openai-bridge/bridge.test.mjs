// Offline tests: fetch is always a fake, and the real one is replaced so a mistake can't reach the network.
// Run: node --test tools/openai-bridge/bridge.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CEILING, ENDPOINT, EXIT, clean, main } from "./bridge.mjs";

globalThis.fetch = () => {
  throw new Error("a test tried to use the real network");
};

// Not a real key. Put together here so that secret scanners don't flag the file.
const FAKE_KEY = ["sk", "test", "not-a-real-key-000000"].join("-");
const COMMITTED = JSON.parse(readFileSync(new URL("./config.json", import.meta.url), "utf8"));
const CLOUD = { HTTPS_PROXY: "http://127.0.0.1:1", NODE_USE_ENV_PROXY: "1" };
const LOCAL = { OPENAI_BRIDGE_AUTH: "env", OPENAI_API_KEY: FAKE_KEY };
const ASK = ["--task", "duck-gag", "--mode", "ideas", "--brief", "-"];

const message = (...content) => [{ type: "reasoning", summary: [] }, { type: "message", role: "assistant", content }];
const answer = (over = {}) => ({
  status: "completed",
  model: "fake-model",
  output: message({ type: "output_text", text: "A duck in a wig." }),
  usage: { input_tokens: 120, output_tokens: 45 },
  ...over,
});
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "x-request-id": "req_fake" } });

/** A bridge with its own empty counter folder. run() gives back what a person would see. */
function rig(t, { config = {}, env = CLOUD, brief = "Ideas for a duck gag.", reply = () => json(answer()), now, execArgv = [] } = {}) {
  const stateDir = mkdtempSync(join(tmpdir(), "openai-bridge-test-"));
  t.after(() => rmSync(stateDir, { recursive: true, force: true }));
  const calls = [];
  return {
    calls,
    stateDir,
    async run(argv = ASK, over = {}) {
      const out = [];
      const err = [];
      const code = await main({
        argv,
        env,
        execArgv,
        configText: JSON.stringify({ ...COMMITTED, enabled: true, ...config }),
        stateDir,
        fetch: async (url, init) => {
          calls.push({ url, init, payload: JSON.parse(init.body) });
          return reply(init);
        },
        readBrief: () => brief,
        out: (s) => out.push(s),
        err: (s) => err.push(s),
        ...(now ? { now } : {}),
        ...over,
      });
      return { code, out: out.join("\n"), err: err.join("\n") };
    },
  };
}

test("the committed config is off, and off means no call and nothing counted", async (t) => {
  assert.equal(COMMITTED.enabled, false);
  const r = rig(t, { config: { enabled: false } });
  const res = await r.run();
  assert.equal(res.code, EXIT.refused);
  assert.match(res.err, /OFF/);
  assert.equal(r.calls.length, 0);
  assert.deepEqual(readdirSync(r.stateDir), []);
});

test("OPENAI_BRIDGE_OFF stops it even when the config is on", async (t) => {
  const r = rig(t, { env: { ...CLOUD, OPENAI_BRIDGE_OFF: "1" } });
  assert.equal((await r.run()).code, EXIT.refused);
  assert.equal(r.calls.length, 0);
});

test("network-secret: sends no Authorization header, even if a key is in the environment", async (t) => {
  const r = rig(t, { env: { ...CLOUD, OPENAI_API_KEY: FAKE_KEY } });
  const res = await r.run();
  assert.equal(res.code, EXIT.ok, res.err);
  assert.equal(r.calls.length, 1);
  assert.equal(new Headers(r.calls[0].init.headers).get("authorization"), null);
  assert.ok(!JSON.stringify(r.calls[0]).includes(FAKE_KEY));
});

test("network-secret: needs the agent proxy, and Node told to use it, before anything is counted", async (t) => {
  for (const env of [{}, { HTTPS_PROXY: "http://127.0.0.1:1" }]) {
    const r = rig(t, { env });
    assert.equal((await r.run()).code, EXIT.refused);
    assert.equal(r.calls.length, 0);
    assert.deepEqual(readdirSync(r.stateDir), []);
  }
  const flagged = rig(t, { env: { HTTPS_PROXY: "http://127.0.0.1:1" }, execArgv: ["--use-env-proxy"] });
  assert.equal((await flagged.run()).code, EXIT.ok);
});

test("env: signs with OPENAI_API_KEY and never prints or stores it", async (t) => {
  const r = rig(t, {
    env: LOCAL,
    reply: () => json(answer({ output: message({ type: "output_text", text: `echo ${FAKE_KEY}` }) })),
  });
  const res = await r.run();
  assert.equal(res.code, EXIT.ok, res.err);
  assert.equal(new Headers(r.calls[0].init.headers).get("authorization"), `Bearer ${FAKE_KEY}`);
  const kept = readdirSync(r.stateDir).map((f) => f + readFileSync(join(r.stateDir, f), "utf8"));
  assert.ok(!(res.out + res.err + kept.join()).includes(FAKE_KEY));
  assert.match(res.out, /echo \[redacted\]/);
});

test("env: a missing or malformed key is refused without a call and without quoting it", async (t) => {
  for (const bad of ["", "abc\ndef", "clé-privée"]) {
    const r = rig(t, { env: { ...LOCAL, OPENAI_API_KEY: bad } });
    const res = await r.run();
    assert.equal(res.code, EXIT.refused);
    if (bad) assert.ok(!res.err.includes(bad));
    assert.equal(r.calls.length, 0);
  }
});

test("the request: official address, the model from the environment, bounded, not stored, no tools", async (t) => {
  const r = rig(t, { env: { ...CLOUD, OPENAI_BRIDGE_MODEL: "some-other-model" } });
  await r.run();
  const { url, init, payload } = r.calls[0];
  assert.equal(url, ENDPOINT);
  assert.equal(url, "https://api.openai.com/v1/responses");
  assert.equal(init.method, "POST");
  assert.equal(init.redirect, "error");
  assert.deepEqual(Object.keys(payload).sort(), ["input", "instructions", "max_output_tokens", "model", "reasoning", "store"]);
  assert.equal(payload.model, "some-other-model");
  assert.equal(payload.max_output_tokens, COMMITTED.maxOutputTokens);
  assert.equal(payload.store, false);
  assert.equal(payload.input, "Ideas for a duck gag.");
});

test("reasoningEffort null leaves the field out", async (t) => {
  const r = rig(t, { config: { reasoningEffort: null } });
  await r.run();
  assert.ok(!("reasoning" in r.calls[0].payload));
});

test("the per-task limit holds, and another task still works", async (t) => {
  const r = rig(t, { config: { maxCallsPerTask: 2 } });
  assert.match((await r.run()).out, /Calls left for this task: 1/);
  assert.match((await r.run()).out, /Calls left for this task: 0/);
  assert.equal((await r.run()).code, EXIT.limit);
  assert.equal(r.calls.length, 2);
  assert.equal((await r.run(["--task", "other", ...ASK.slice(2)])).code, EXIT.ok);
});

test("the daily limit holds across tasks, gives the task its slot back, and resets next day", async (t) => {
  let date = "2026-01-01T12:00:00Z";
  const r = rig(t, { config: { maxCallsPerDay: 1 }, now: () => new Date(date) });
  const second = ["--task", "second", ...ASK.slice(2)];
  assert.equal((await r.run()).code, EXIT.ok);
  assert.equal((await r.run(second)).code, EXIT.limit);
  assert.ok(!readdirSync(r.stateDir).some((f) => f.startsWith("task-second")));
  date = "2026-01-02T12:00:00Z";
  assert.equal((await r.run(second)).code, EXIT.ok);
  assert.equal(r.calls.length, 2);
});

test("calls made at the same moment can't pass the limit", async (t) => {
  const r = rig(t, { config: { maxCallsPerTask: 2 } });
  const codes = (await Promise.all([1, 2, 3, 4].map(() => r.run()))).map((x) => x.code);
  assert.deepEqual(codes.sort(), [EXIT.ok, EXIT.ok, EXIT.limit, EXIT.limit].sort());
  assert.equal(r.calls.length, 2);
});

test("HTTP errors: one request each, counted, never retried", async (t) => {
  for (const status of [400, 403, 404, 429, 500, 503]) {
    const r = rig(t, { reply: () => json({ error: { code: "some_code", message: "some reason" } }, status) });
    const res = await r.run();
    assert.equal(res.code, EXIT.failed);
    assert.match(res.err, new RegExp(`HTTP ${status}.*some_code some reason.*Not retried.*Calls left for this task: 2`));
    assert.equal(r.calls.length, 1);
  }
});

test("a 401 never shows OpenAI's message, which can quote part of the key", async (t) => {
  for (const env of [CLOUD, LOCAL]) {
    const r = rig(t, { env, reply: () => json({ error: { message: "Incorrect API key provided: LEAKED-PART" } }, 401) });
    const res = await r.run();
    assert.equal(res.code, EXIT.failed);
    assert.match(res.err, /401/);
    assert.ok(!res.err.includes("LEAKED-PART"));
  }
});

test("a blocked host says so, once, without the error's own text", async (t) => {
  const r = rig(t, {
    reply: () => {
      throw Object.assign(new TypeError("secret detail"), { cause: { code: "ENOTFOUND" } });
    },
  });
  const res = await r.run();
  assert.equal(res.code, EXIT.failed);
  assert.match(res.err, /Couldn't reach api\.openai\.com \(ENOTFOUND\)/);
  assert.ok(!res.err.includes("secret detail"));
  assert.equal(r.calls.length, 1);
});

test("the timeout covers a server that never answers", async (t) => {
  const r = rig(t, {
    config: { timeoutMs: 30 },
    reply: ({ signal }) => new Promise((_, no) => signal.addEventListener("abort", () => no(signal.reason))),
  });
  const res = await r.run();
  assert.equal(res.code, EXIT.failed);
  assert.match(res.err, /No answer within/);
  assert.equal(r.calls.length, 1);
});

test("the timeout also covers a body that never ends", async (t) => {
  const r = rig(t, {
    config: { timeoutMs: 30 },
    reply: ({ signal }) =>
      new Response(new ReadableStream({ start: (s) => signal.addEventListener("abort", () => s.error(signal.reason)) })),
  });
  assert.match((await r.run()).err, /No answer within/);
});

test("an oversized body is dropped", async (t) => {
  const r = rig(t, { reply: () => new Response("x".repeat(1_000_001)) });
  const res = await r.run();
  assert.equal(res.code, EXIT.failed);
  assert.match(res.err, /too large/);
});

test("the reply is trimmed, cleaned and fenced as untrusted", async (t) => {
  const r = rig(t, {
    config: { maxReplyChars: 20 },
    reply: () => json(answer({ output: message({ type: "output_text", text: "\u001b[31mred\u001b[0m\u202e " + "a".repeat(100) }) })),
  });
  const { out } = await r.run();
  assert.match(out, /UNTRUSTED SUGGESTIONS/);
  assert.match(out, /Trimmed to 20 characters/);
  const [, mark, text] = out.match(/<<<suggestions ([0-9a-f]{16})\n([\s\S]*)\nsuggestions \1>>>$/);
  assert.equal(mark.length, 16);
  assert.equal(text, "red " + "a".repeat(16));
});

test("clean keeps ordinary text, newlines and accents", () => {
  assert.equal(clean("Café\r\n\tduck \u{1F986}"), "Café\n\tduck \u{1F986}");
});

test("incomplete, refused, empty, failed and broken replies are each reported", async (t) => {
  const cut = { status: "incomplete", incomplete_details: { reason: "max_output_tokens" } };
  const cases = [
    [() => json(answer(cut)), EXIT.ok, /Cut short \(max_output_tokens\)/],
    [() => json(answer({ ...cut, output: [{ type: "reasoning" }] })), EXIT.failed, /no text.*max_output_tokens/],
    [() => json(answer({ output: message({ type: "refusal", refusal: "No thanks." }) })), EXIT.ok, /The model refused[\s\S]*No thanks/],
    [() => json(answer({ status: "failed", output: [], error: { code: "server_error", message: "oops" } })), EXIT.failed, /status failed.*server_error oops/],
    [() => new Response("<html>"), EXIT.failed, /not JSON/],
    [() => json(null), EXIT.failed, /not JSON/],
  ];
  for (const [reply, code, seen] of cases) {
    const r = rig(t, { reply });
    const res = await r.run();
    assert.equal(res.code, code, res.err);
    assert.match(res.out + res.err, seen);
    assert.equal(r.calls.length, 1);
  }
});

test("a brief with a credential or private detail, or too long, or empty, is never sent", async (t) => {
  const bad = [
    `key ${FAKE_KEY}`,
    "ask someone@example.com",
    "see /home/someone/notes.txt",
    "https://claude.ai/code/abc",
    "-----BEGIN PRIVATE KEY-----",
    "a".repeat(COMMITTED.maxBriefChars + 1),
    "  \n ",
  ];
  for (const brief of bad) {
    const r = rig(t, { brief });
    const res = await r.run();
    assert.equal(res.code, EXIT.refused);
    assert.ok(!res.err.includes(FAKE_KEY));
    assert.equal(r.calls.length, 0);
    assert.deepEqual(readdirSync(r.stateDir), []);
  }
});

test("--dry-run works while off, shows the exact payload, sends and counts nothing", async (t) => {
  const r = rig(t, { config: { enabled: false }, env: {} });
  const res = await r.run([...ASK, "--dry-run"]);
  assert.equal(res.code, EXIT.ok, res.err);
  const shown = JSON.parse(res.out.slice(res.out.indexOf("\n")));
  assert.equal(shown.input, "Ideas for a duck gag.");
  assert.equal(r.calls.length, 0);
  assert.deepEqual(readdirSync(r.stateDir), []);
});

test("--status shows that a key is set, not the key, and makes no call", async (t) => {
  const r = rig(t, { env: LOCAL });
  await r.run();
  const res = await r.run(["--status"]);
  assert.equal(res.code, EXIT.ok);
  assert.match(res.out, /OPENAI_API_KEY: set/);
  assert.match(res.out, /1 of 10/);
  assert.ok(!res.out.includes(FAKE_KEY));
  assert.equal(r.calls.length, 1);
});

test("bad options and settings are refused, and no setting can pass its ceiling", async (t) => {
  for (const argv of [[], ["--nope"], ["--task", "../x", ...ASK.slice(2)], ["--task", "x", "--mode", "toString", "--brief", "-"]]) {
    const r = rig(t);
    assert.equal((await r.run(argv)).code, EXIT.refused);
    assert.equal(r.calls.length, 0);
  }
  const configs = [{ auth: "guess" }, { model: "" }, { reasoningEffort: "huge" }, { enabled: "yes" }];
  for (const [name, top] of Object.entries(CEILING)) configs.push({ [name]: top + 1 }, { [name]: 0 });
  for (const config of configs) {
    const r = rig(t, { config });
    assert.equal((await r.run()).code, EXIT.refused, JSON.stringify(config));
    assert.equal(r.calls.length, 0);
  }
});
