// Reproduce sample evidence. Mock by default; pass --live with OPENCSG_API_KEY to capture real calls.
// Run: node hackathon/yancheng-opencsg/scripts/capture_evidence.mjs
// Run: node hackathon/yancheng-opencsg/scripts/capture_evidence.mjs --live
// Writes: evidence/model_calls.sample.jsonl + demo_export.sample.json (mock)
//         evidence/model_calls.live.jsonl + demo_export.live.json (live)

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const EVIDENCE = path.join(ROOT, "evidence");
const LIVE = process.argv.includes("--live");
const PREFIX = LIVE ? "live" : "sample";
fs.mkdirSync(EVIDENCE, { recursive: true });
const tmpLog = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "awareness-opencsg-evidence-")), "calls.jsonl");
const port = LIVE ? 4313 : 4312;

const childEnv = { ...process.env, PORT: String(port), OPENCSG_LOG_FILE: tmpLog };
if (LIVE) delete childEnv.OPENCSG_MOCK; else childEnv.OPENCSG_MOCK = "1";
const child = spawn(process.execPath, [path.join(ROOT, "demo", "server.mjs")], {
  env: childEnv,
  stdio: ["ignore", "pipe", "pipe"],
});

function onceListening() {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("server start timeout")), 8000);
    child.stdout.on("data", (d) => {
      if (String(d).includes("Awareness x OpenCSG demo")) { clearTimeout(timer); resolve(); }
    });
    child.on("exit", (code) => reject(new Error("server exited " + code)));
  });
}

async function post(url, body) {
  const res = await fetch(`http://127.0.0.1:${port}${url}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return res.json();
}

try {
  await onceListening();
  const qa1 = await post("/api/qa", { query: "盐城站什么时候截止报名和提交作品？" });
  const qa2 = await post("/api/qa", { query: "演示环境默认用什么模型？" });
  const conflict = await post("/api/conflict", { content: "演示环境已改用 deepseek-v4.1-flash-1017 作为默认模型。", source: "2026-12-29 技术会议" });
  const pack = await post("/api/summarize");
  const exported = await (await fetch(`http://127.0.0.1:${port}/api/export`)).json();
  const logs = fs.readFileSync(tmpLog, "utf8").trim().split(/\r?\n/).filter(Boolean);
  fs.writeFileSync(path.join(EVIDENCE, `model_calls.${PREFIX}.jsonl`), logs.join("\n") + "\n", "utf8");
  fs.writeFileSync(path.join(EVIDENCE, `demo_export.${PREFIX}.json`), JSON.stringify({
    note: LIVE
      ? "LIVE OpenCSG gateway calls captured through the local demo (sanitized logs; no keys/prompts)."
      : "MOCK MODE sample (not live OpenCSG calls). Real call logs must be captured after setting OPENCSG_API_KEY and removing OPENCSG_MOCK.",
    qa1: { citations: qa1.citations, retrieved: qa1.retrieved, answer: qa1.answer, log: qa1.log },
    qa2: { citations: qa2.citations, retrieved: qa2.retrieved, answer: qa2.answer, log: qa2.log },
    conflict: { relation: conflict.relation, target_id: conflict.target_id, outcome: conflict.outcome, reason: conflict.reason, log: conflict.log },
    pack: pack.pack,
    exported,
  }, null, 2), "utf8");
  console.log("evidence written:", EVIDENCE);
  console.log("mode:", LIVE ? "live" : "mock", "| calls:", logs.length, "| qa1 citations:", qa1.citations.join(","), "| conflict:", conflict.relation, conflict.outcome);
} finally {
  child.kill();
}
