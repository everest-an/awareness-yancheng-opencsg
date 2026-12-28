// OpenCSG (开放盐城 OPC 社区平台) client for Awareness hackathon demo.
// OpenAI-compatible gateway: https://opencsg.com/aigateway/v1
// Env:
//   OPENCSG_API_KEY   gw-sk-... (never commit)
//   OPENCSG_BASE_URL  default https://opencsg.com/aigateway/v1
//   OPENCSG_MODEL     model id from OpenCSG API Market
//   OPENCSG_MOCK=1    offline mock mode (clearly tagged mode:"mock" in logs)

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = __dirname;
export const LOG_FILE = process.env.OPENCSG_LOG_FILE
  ? path.resolve(process.env.OPENCSG_LOG_FILE)
  : path.join(ROOT, "logs", "model_calls.jsonl");
export const LOG_DIR = path.dirname(LOG_FILE);

export function getConfig() {
  const baseUrl = (process.env.OPENCSG_BASE_URL || "https://opencsg.com/aigateway/v1").replace(/\/+$/, "");
  return {
    baseUrl,
    apiKey: process.env.OPENCSG_API_KEY || "",
    model: process.env.OPENCSG_MODEL || "deepseek-v4.1-flash-1017",
    mock: process.env.OPENCSG_MOCK === "1",
  };
}

export function publicConfig() {
  const c = getConfig();
  let host = "";
  try { host = new URL(c.baseUrl).host; } catch {}
  return {
    baseUrl: c.baseUrl,
    host,
    model: c.model,
    mock: c.mock,
    hasKey: Boolean(c.apiKey),
  };
}

function summarize(record) {
  // Strictly allow-listed fields: never include prompts, messages, keys, raw errors.
  return {
    id: record.id,
    ts: record.ts,
    mode: record.mode,
    feature: record.feature,
    model: record.model,
    status: record.status,
    http_status: record.http_status ?? null,
    latency_ms: record.latency_ms,
    prompt_chars: record.prompt_chars,
    response_chars: record.response_chars,
    prompt_tokens: record.prompt_tokens ?? null,
    completion_tokens: record.completion_tokens ?? null,
    total_tokens: record.total_tokens ?? null,
    error_type: record.error_type ?? null,
  };
}

export function appendLog(record) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
  const safe = summarize(record);
  fs.appendFileSync(LOG_FILE, JSON.stringify(safe) + "\n", "utf8");
  return safe;
}

export function readLogs() {
  if (!fs.existsSync(LOG_FILE)) return [];
  return fs.readFileSync(LOG_FILE, "utf8")
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => { try { return JSON.parse(line); } catch { return null; } })
    .filter(Boolean);
}

function promptSize(messages) {
  try {
    return (messages || []).reduce((n, m) => n + String(m?.content ?? "").length, 0);
  } catch { return 0; }
}

/**
 * Call the OpenCSG gateway (or mock handler in mock mode).
 * @param {object} opts
 * @param {Array<{role:string,content:string}>} opts.messages
 * @param {string} opts.feature  e.g. "memory_qa", "conflict_check", "summarize"
 * @param {string} [opts.model]
 * @param {number} [opts.temperature]
 * @param {number} [opts.maxTokens]
 * @param {boolean} [opts.mock]
 * @param {(messages:any[], opts:any)=>Promise<string>|string} [opts.mockHandler]
 */
export async function chat(opts) {
  const cfg = getConfig();
  const mock = opts.mock ?? cfg.mock;
  const model = opts.model || cfg.model;
  const started = Date.now();
  const baseRecord = {
    id: crypto.randomUUID(),
    ts: new Date().toISOString(),
    mode: mock ? "mock" : "live",
    feature: opts.feature || "chat",
    model,
    prompt_chars: promptSize(opts.messages),
    response_chars: 0,
  };

  if (mock) {
    try {
      const content = await (opts.mockHandler
        ? opts.mockHandler(opts.messages || [], opts)
        : "【mock】请配置 OPENCSG_API_KEY 进行真实调用。");
      Object.assign(baseRecord, {
        status: "ok",
        http_status: null,
        latency_ms: Date.now() - started,
        response_chars: String(content).length,
      });
      const log = appendLog(baseRecord);
      return { content: String(content), usage: null, mock: true, log };
    } catch (err) {
      Object.assign(baseRecord, {
        status: "error",
        latency_ms: Date.now() - started,
        error_type: err?.name || "MockError",
      });
      appendLog(baseRecord);
      throw err;
    }
  }

  if (!cfg.apiKey) {
    const err = new Error("OPENCSG_API_KEY is not set");
    err.code = "NO_KEY";
    Object.assign(baseRecord, {
      status: "error",
      latency_ms: Date.now() - started,
      error_type: "NO_KEY",
    });
    appendLog(baseRecord);
    throw err;
  }

  const url = `${cfg.baseUrl}/chat/completions`;
  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: opts.messages,
        temperature: opts.temperature ?? 0.2,
        max_tokens: opts.maxTokens ?? 800,
        stream: false,
      }),
    });
  } catch (err) {
    Object.assign(baseRecord, {
      status: "error",
      http_status: null,
      latency_ms: Date.now() - started,
      error_type: err?.name || "NetworkError",
    });
    appendLog(baseRecord);
    const wrapped = new Error("OpenCSG network error");
    wrapped.code = "NETWORK";
    throw wrapped;
  }

  const latency = Date.now() - started;
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch {}

  if (!res.ok) {
    Object.assign(baseRecord, {
      status: "error",
      http_status: res.status,
      latency_ms: latency,
      error_type: "HTTP_" + res.status,
    });
    appendLog(baseRecord);
    const err = new Error(`OpenCSG HTTP ${res.status}`);
    err.code = "HTTP_" + res.status;
    throw err;
  }

  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    Object.assign(baseRecord, {
      status: "error",
      http_status: res.status,
      latency_ms: latency,
      error_type: "EMPTY_REPLY",
    });
    appendLog(baseRecord);
    const err = new Error("OpenCSG returned empty content");
    err.code = "EMPTY_REPLY";
    throw err;
  }

  const usage = data?.usage || null;
  Object.assign(baseRecord, {
    status: "ok",
    http_status: res.status,
    latency_ms: latency,
    response_chars: content.length,
    prompt_tokens: usage?.prompt_tokens ?? null,
    completion_tokens: usage?.completion_tokens ?? null,
    total_tokens: usage?.total_tokens ?? null,
  });
  const log = appendLog(baseRecord);
  return { content, usage, mock: false, log };
}
