// Awareness x OpenCSG demo server (zero npm dependencies, Node 24+).
// Run: node hackathon/yancheng-opencsg/demo/server.mjs
// Live:  set OPENCSG_API_KEY=gw-sk-... OPENCSG_MODEL=<model-id>
// Mock:  set OPENCSG_MOCK=1  (offline demo, logs tagged mode:"mock")

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chat, publicConfig, readLogs, LOG_FILE } from "../opencsg.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_PATH = path.join(__dirname, "seed.json");
const HTML_PATH = path.join(__dirname, "index.html");
const PORT = Number(process.env.PORT || 4310);

let memories = [];
let nextId = 7;

function loadSeed() {
  memories = JSON.parse(fs.readFileSync(SEED_PATH, "utf8"));
  nextId = memories.length + 1;
}
loadSeed();

function json(res, status, body) {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(text);
}

function readBody(req, limit = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) { reject(new Error("BODY_TOO_LARGE")); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {}); }
      catch { reject(new Error("BAD_JSON")); }
    });
    req.on("error", reject);
  });
}

function tokens(text) {
  const s = String(text || "").toLowerCase();
  const out = new Set();
  for (const w of s.match(/[a-z0-9_.\-]{2,}/g) || []) out.add(w);
  const han = s.replace(/[^\u4e00-\u9fff]/g, "");
  for (let i = 0; i < han.length - 1; i++) out.add(han.slice(i, i + 2));
  return out;
}

function retrieve(query, limit = 3) {
  const q = tokens(query);
  if (!q.size) return [];
  return memories
    .map((m) => {
      const t = tokens(m.content);
      let score = 0;
      for (const tok of q) if (t.has(tok)) score += tok.length > 1 ? 3 : 1;
      return { m, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.m);
}

function materialize(text) {
  return String(text || "").replace(/\{([A-Za-z0-9_\u4e00-\u9fff-]+)\}/g, (_, id) => {
    const m = memories.find((x) => x.id === id);
    return m ? m.content : `[${id}]`;
  });
}

function extractJson(text) {
  const raw = String(text || "").trim();
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : raw;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try { return JSON.parse(candidate.slice(start, end + 1)); } catch { return null; }
}

function citationList(text, ids) {
  const found = new Set();
  for (const match of String(text || "").matchAll(/\[(M\d+)\]/g)) found.add(match[1]);
  if (!found.size) return ids;
  return [...found];
}

async function handleQA(body) {
  const query = String(body.query || "").trim();
  if (!query) return { error: "请输入问题" };
  if (query.length > 500) return { error: "问题过长" };
  const hits = retrieve(query, 3);
  const ids = hits.map((m) => m.id);
  const context = hits.map((m) => `[${m.id}] ${m.content}`).join("\n");
  const messages = [
    {
      role: "system",
      content:
        "你是 Awareness 记忆召回助手。只允许使用给定的记忆上下文回答；" +
        "每个结论后面必须标注来源编号，例如 [M1]；上下文没有的信息要回答“根据记忆无法确定”。",
    },
    { role: "user", content: `记忆上下文：\n${context}\n\n问题：${query}` },
  ];
  const mockHandler = () => {
    if (!hits.length) return "根据记忆无法确定。";
    return `根据记忆：\n` + hits.map((m) => `- [${m.id}] ${m.content}`).join("\n") + `\n\n（mock 模式演示回答；接入 OpenCSG 后由真实模型生成。）`;
  };
  try {
    const r = await chat({ messages, feature: "memory_qa", temperature: 0.1, maxTokens: 500, mockHandler });
    return { answer: r.content, citations: citationList(r.content, ids), retrieved: ids, mock: r.mock, log: r.log };
  } catch (err) {
    return { error: "模型调用失败", code: err.code || "ERROR" };
  }
}

function mockConflict(content) {
  const hasModel = /默认模型|deepseek|qwen/i.test(content);
  if (hasModel) {
    const target = memories.find((m) => /默认模型/.test(m.content));
    if (target) {
      const same = target.content.includes("deepseek") && /deepseek/i.test(content);
      return JSON.stringify({
        relation: same ? "duplicate" : "update",
        target_id: target.id,
        reason: "两条记忆都在描述演示环境的默认模型，新内容给出了不同的模型名称。",
        action: "update",
      });
    }
  }
  const exact = memories.find((m) => m.content === content);
  if (exact) return JSON.stringify({ relation: "duplicate", target_id: exact.id, reason: "与已有记忆完全相同。", action: "skip" });
  return JSON.stringify({ relation: "new", target_id: null, reason: "现有记忆中没有相关条目。", action: "add" });
}

async function handleConflict(body) {
  const content = String(body.content || "").trim();
  const source = String(body.source || "用户手动添加").trim().slice(0, 80);
  if (!content) return { error: "请输入新记忆" };
  if (content.length > 600) return { error: "内容过长" };
  const existing = memories.map((m) => `[${m.id}] ${m.content}`).join("\n");
  const messages = [
    {
      role: "system",
      content:
        "你是 Awareness 的记忆冲突判定器。比较“新记忆”与“已有记忆”，只能返回一个 JSON 对象，字段：" +
        "relation（new/update/duplicate/contradiction/irrelevant）、target_id（已有记忆编号或 null）、" +
        "reason（一句中文理由）、action（add/update/skip）。" +
        "注意：如果新记忆明确表示对已有记忆的替代或更新（例如“已改用/改为/不再是/最新是”），应选 update 并给出 target_id；" +
        "contradiction 仅用于两条记忆都声称当前有效且互相矛盾、无法判断哪条更新的情况。不要输出 JSON 以外的文字。",
    },
    { role: "user", content: `已有记忆：\n${existing}\n\n新记忆：${content}` },
  ];
  try {
    const r = await chat({ messages, feature: "conflict_check", temperature: 0, maxTokens: 300, mockHandler: () => mockConflict(content) });
    const parsed = extractJson(r.content) || { relation: "new", target_id: null, reason: "模型返回无法解析，按新记忆处理。", action: "add" };
    const relation = ["new", "update", "duplicate", "contradiction", "irrelevant"].includes(parsed.relation) ? parsed.relation : "new";
    const targetId = typeof parsed.target_id === "string" ? parsed.target_id : null;
    const target = targetId ? memories.find((m) => m.id === targetId) : null;
    let saved = null;
    let outcome = "skipped";
    if ((relation === "new" || relation === "contradiction") && !target) {
      saved = { id: `M${nextId++}`, content, source, created_at: new Date().toISOString(), ...(relation === "contradiction" ? { conflict_with: targetId } : {}) };
      memories.push(saved);
      outcome = "added";
    } else if (relation === "update" && target) {
      target.content = content;
      target.source = `${source}（更新，原 ${target.id}）`;
      target.updated_at = new Date().toISOString();
      saved = target;
      outcome = "updated";
    } else if (relation === "contradiction" && target) {
      saved = { id: `M${nextId++}`, content, source, created_at: new Date().toISOString(), conflict_with: target.id };
      memories.push(saved);
      outcome = "flagged";
    }
    return { relation, target_id: targetId, reason: parsed.reason || "", action: parsed.action || "", outcome, memory: saved, mock: r.mock, log: r.log };
  } catch (err) {
    return { error: "模型调用失败", code: err.code || "ERROR" };
  }
}

async function handleSummarize() {
  const context = memories.map((m) => `[${m.id}] ${m.content}`).join("\n");
  const messages = [
    {
      role: "system",
      content:
        "你是 Awareness 的 Context Pack 生成器。根据给定记忆生成简洁的上下文包，必须包含三节：" +
        "Facts、Evidence、Open Questions；每条事实标注来源 [M#]；只使用给定记忆，不要编造。",
    },
    { role: "user", content: `记忆库：\n${context}` },
  ];
  const mockHandler = () =>
    `Facts\n- 团队参加盐城站比赛，报名截止 2027-01-08 18:00，提交截止 2027-01-10 18:00。[M1]\n` +
    `- 演示用 OpenCSG 网关调用模型，日志必须脱敏。[M3][M4]\n` +
    `- 当前默认模型见 [M5]。\n\nEvidence\n- [M1] 赛程；[M3] 网关地址；[M4] 日志字段约定。\n\nOpen Questions\n- 决赛现场是否需要演示备用网络？\n- 真实调用成本与 token 用量需要补充记录。\n\n（mock 模式生成）`;
  try {
    const r = await chat({ messages, feature: "context_pack", temperature: 0.1, maxTokens: 600, mockHandler });
    return { pack: r.content, mock: r.mock, log: r.log };
  } catch (err) {
    return { error: "模型调用失败", code: err.code || "ERROR" };
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "127.0.0.1"}`);
  try {
    if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      res.end(fs.readFileSync(HTML_PATH));
      return;
    }
    if (req.method === "GET" && url.pathname === "/api/state") {
      const cfg = publicConfig();
      const logs = readLogs();
      return json(res, 200, {
        config: cfg,
        memories,
        logs: logs.slice(-40).reverse(),
        stats: { memories: memories.length, calls: logs.length, live: logs.filter((l) => l.mode === "live" && l.status === "ok").length },
      });
    }
    if (req.method === "POST" && url.pathname === "/api/qa") {
      return json(res, 200, await handleQA(await readBody(req)));
    }
    if (req.method === "POST" && url.pathname === "/api/conflict") {
      return json(res, 200, await handleConflict(await readBody(req)));
    }
    if (req.method === "POST" && url.pathname === "/api/summarize") {
      return json(res, 200, await handleSummarize());
    }
    if (req.method === "POST" && url.pathname === "/api/reset") {
      loadSeed();
      return json(res, 200, { ok: true, memories });
    }
    if (req.method === "GET" && url.pathname === "/api/export") {
      return json(res, 200, {
        exported_at: new Date().toISOString(),
        project: "Awareness x OpenCSG (Yancheng OPC Hackathon 2027)",
        config: publicConfig(),
        memories,
        model_calls: readLogs(),
      });
    }
    return json(res, 404, { error: "not found" });
  } catch (err) {
    return json(res, 400, { error: err.message || "bad request" });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  const cfg = publicConfig();
  console.log(`Awareness x OpenCSG demo: http://127.0.0.1:${PORT}`);
  console.log(`Mode: ${cfg.mock ? "MOCK (offline)" : cfg.hasKey ? "LIVE" : "NO_KEY (set OPENCSG_API_KEY)"}`);
  console.log(`Gateway: ${cfg.baseUrl} | model: ${cfg.model}`);
  console.log(`Log file: ${LOG_FILE}`);
});
