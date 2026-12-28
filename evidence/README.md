# Evidence

- `model_calls.sample.jsonl` — mock 模式（`OPENCSG_MOCK=1`）生成的脱敏调用日志样例，共 4 条：`memory_qa` ×2、`conflict_check` ×1、`context_pack` ×1。**不是真实 OpenCSG 调用**，`mode` 字段为 `mock`。
- `demo_export.sample.json` — mock Demo 的导出样例：两次问答的引用与检索结果、冲突判定（`update` → 更新 M5）、Context Pack、完整导出。

真实调用（`mode:"live"`）需要配置 `OPENCSG_API_KEY`（本机环境变量）后运行：

```powershell
cd E:\Awareness\hackathon\yancheng-opencsg
node smoke.mjs
node scripts\capture_evidence.mjs --live
node demo\server.mjs
```

当前 `model_calls.live.jsonl` 包含 1 条已成功的真实冒烟调用（`smoke_test`，`deepseek-v4.1-flash-1017`，HTTP 200，123 tokens，823 ms）。完整 Demo 四项 live 调用因账户余额不足（HTTP 402）暂未完成；实名认证领取 Token 券后重跑 `capture_evidence.mjs --live` 即可覆盖为完整记录，并更新 PPT 第 6 页状态。
