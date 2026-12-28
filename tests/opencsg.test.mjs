import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "awareness-opencsg-test-"));
const LOG_FILE = path.join(TMP, "model_calls.jsonl");

test("mock chat writes sanitized log (no prompt, no secret)", async () => {
  process.env.OPENCSG_LOG_FILE = LOG_FILE;
  process.env.OPENCSG_MOCK = "1";
  process.env.OPENCSG_API_KEY = "gw-sk-SECRET-SHOULD-NOT-LEAK";
  const { chat, readLogs } = await import("../opencsg.mjs");
  const secretPrompt = "PROMPT-CONTENT-SHOULD-NOT-LEAK";
  const res = await chat({
    feature: "unit_test",
    messages: [{ role: "user", content: secretPrompt }],
    mockHandler: () => "ok [M1]",
  });
  assert.equal(res.content, "ok [M1]");
  assert.equal(res.mock, true);
  const logs = readLogs();
  assert.equal(logs.length >= 1, true);
  assert.equal(logs.at(-1).mode, "mock");
  assert.equal(logs.at(-1).status, "ok");
  assert.equal(logs.at(-1).feature, "unit_test");
  const raw = fs.readFileSync(LOG_FILE, "utf8");
  assert.equal(raw.includes("SECRET"), false);
  assert.equal(raw.includes("PROMPT-CONTENT"), false);
  assert.equal(raw.includes("ok [M1]"), false);
});

test("live mode without key fails cleanly and logs NO_KEY", async () => {
  process.env.OPENCSG_MOCK = "0";
  delete process.env.OPENCSG_API_KEY;
  const { chat, readLogs } = await import("../opencsg.mjs");
  await assert.rejects(
    () => chat({ feature: "no_key_test", messages: [{ role: "user", content: "hi" }] }),
    (err) => err.code === "NO_KEY"
  );
  const last = readLogs().at(-1);
  assert.equal(last.status, "error");
  assert.equal(last.error_type, "NO_KEY");
});

test("demo server: QA + conflict + export (mock E2E)", async () => {
  const port = 4391;
  const env = {
    ...process.env,
    PORT: String(port),
    OPENCSG_MOCK: "1",
    OPENCSG_LOG_FILE: path.join(TMP, "e2e_calls.jsonl"),
  };
  const child = spawn(process.execPath, [path.join(ROOT, "demo", "server.mjs")], { env, stdio: ["ignore", "pipe", "pipe"] });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("server start timeout")), 8000);
      child.stdout.on("data", (d) => {
        if (String(d).includes("Awareness x OpenCSG demo")) { clearTimeout(timer); resolve(); }
      });
      child.on("exit", (code) => reject(new Error("server exited " + code)));
    });
    const base = `http://127.0.0.1:${port}`;
    const state = await (await fetch(base + "/api/state")).json();
    assert.equal(state.config.mock, true);
    assert.equal(state.memories.length, 6);

    const qa = await (await fetch(base + "/api/qa", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: "盐城站什么时候截止报名和提交作品？" }),
    })).json();
    assert.match(qa.answer, /\[M1\]/);
    assert.equal(qa.log.mode, "mock");

    const conflict = await (await fetch(base + "/api/conflict", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: "演示环境已改用 deepseek-v4.1-flash-1017 作为默认模型。" }),
    })).json();
    assert.equal(conflict.relation, "update");
    assert.equal(conflict.outcome, "updated");
    assert.equal(conflict.target_id, "M5");

    const pack = await (await fetch(base + "/api/summarize", { method: "POST" })).json();
    assert.match(pack.pack, /Facts/);

    const exported = await (await fetch(base + "/api/export")).json();
    assert.equal(exported.model_calls.length >= 3, true);
    assert.equal(JSON.stringify(exported).includes("OPENCSG_API_KEY"), false);
  } finally {
    child.kill();
  }
});
