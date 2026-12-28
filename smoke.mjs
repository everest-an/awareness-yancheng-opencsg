// One-shot OpenCSG smoke test.
// Mock:  node hackathon/yancheng-opencsg/smoke.mjs --mock
// Live:  OPENCSG_API_KEY=gw-sk-... OPENCSG_MODEL=<model> node hackathon/yancheng-opencsg/smoke.mjs

import { chat, publicConfig } from "./opencsg.mjs";

const mock = process.argv.includes("--mock") || process.env.OPENCSG_MOCK === "1";
const cfg = publicConfig();
console.log("gateway:", cfg.baseUrl, "| model:", cfg.model, "| mode:", mock ? "mock" : cfg.hasKey ? "live" : "NO_KEY");

try {
  const res = await chat({
    feature: "smoke_test",
    temperature: 0,
    maxTokens: 80,
    mock,
    messages: [
      { role: "system", content: "你是测试助手，请用一句中文确认连接正常。" },
      { role: "user", content: "请回复：Awareness × OpenCSG 连接正常" },
    ],
    mockHandler: () => "Awareness × OpenCSG 连接正常（mock）",
  });
  console.log("reply:", res.content.replace(/\s+/g, " ").slice(0, 180));
  console.log("usage:", res.usage || "n/a");
  console.log("log:", JSON.stringify(res.log));
} catch (err) {
  console.error("smoke failed:", err.code || err.message);
  process.exitCode = 1;
}
