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

当前 `model_calls.live.jsonl` 包含 **4 条 Demo live 调用**（`memory_qa` ×2、`conflict_check`、`context_pack`，`deepseek-v4.1-flash-1017`，全部 HTTP 200，共 1902 tokens，约 7.2 s；冲突判定返回 `update` 并更新 M5）。另有 1 条已成功的真实冒烟调用（`smoke_test`，123 tokens，823 ms）记录在 `logs/model_calls.jsonl`。`demo_export.live.json` 保存了两次问答、冲突判定、Context Pack 与导出内容。估算成本约 ￥0.00465（4 次 Demo，按闲时单价），以平台账单为准。
