# 开放引力 OPC 先锋挑战赛·盐城站 2027 — 提交材料

## 项目

- **作品名称**：Awareness × OpenCSG — 跨工具 AI Agent 记忆库
- **一句话**：给 AI Agent 一个跨工具的记忆库；多个 Agent 共用同一份记忆，核心能力接入开放盐城 OPC 社区平台模型。
- **团队 / 单位**：AwareLiquid / Everest Holdings Group Co., Limited
- **项目仓库（公开，本作品独立仓）**：https://github.com/everest-an/awareness-yancheng-opencsg
- **静态预览（GitHub Pages，mock 数据）**：https://everest-an.github.io/awareness-yancheng-opencsg/
- **母项目仓库**：https://github.com/everest-an/Awareness （本目录：`hackathon/yancheng-opencsg/`）
- **产品站**：https://awareness.market
- **联系**：everest9812@gmail.com
- **Demo（本地运行）**：`node hackathon/yancheng-opencsg/demo/server.mjs` → http://127.0.0.1:4310
- **PPT**：`PPT-Awareness-OpenCSG.pptx`（8 页）

## 报名简述（300–500 字，可直接粘贴）

```text
Awareness 是面向 AI Agent 的跨工具记忆数据库。目标用户是同时使用 Cursor、Claude Code、Codex、OpenCode 等工具的开发者、学生和小团队。痛点是每个 AI 工具各自保存会话记忆，切换工具就要重复交代背景，个人经验与团队决策无法复用。核心功能：本地优先的记忆库，通过 MCP 让多个 Agent 读写同一份记忆；支持混合检索、结构化 handoff、CAS 并发认领、任务看板、冲突判定与 Context Pack。赛期新增：将记忆问答、冲突分类和 Context Pack 生成等核心功能接入开放盐城 OPC 社区平台模型（OpenCSG 网关，OpenAI 兼容接口），并完成脱敏调用日志与 Web Demo。已有基础：LongMemEval_S R@5 96.0%，支持 13+ IDE/Agent，npx 一键安装。开发计划：第 1 周完成 OpenCSG 接入、真实调用日志与 2 条以上测试记录；第 2 周完成 Demo、6–10 页 PPT 与成本说明，1 月 10 日 18:00 前提交。
```

## 已有基础 vs 赛期新增（评审要求如实标注）

| 类别 | 内容 |
|---|---|
| **原有基础（赛前已存在）** | Awareness 本地优先记忆库；SQLite + 混合检索；MCP 接入 13+ IDE/Agent；LongMemEval_S R@5 96.0%（500 题，无 LLM 检索）；CAS 并发认领 / 结构化 handoff / 任务看板；`npx @awareness.market/setup` |
| **赛期新增（本次比赛开发）** | OpenCSG 网关客户端（`opencsg.mjs`）；记忆问答、冲突判定、Context Pack 接入开放盐城 OPC 社区平台模型；脱敏调用日志（`logs/model_calls.jsonl`）与 JSON 导出；可演示 Web Demo（`demo/`）；自动化 E2E 测试与证据导出；本 PPT 与提交材料 |

## 核心功能与模型接入

- **至少一项核心功能通过开放盐城 OPC 社区平台调用模型**：Demo 的「记忆召回问答」「冲突判定 / 写入」「Context Pack」三项核心功能均经 OpenCSG 网关 `/v1/chat/completions` 调用平台模型；`opencsg.mjs` 统一封装并落盘脱敏日志。
- **接入方式**：
  - Base URL：`https://opencsg.com/aigateway/v1`
  - API Key：`OPENCSG_API_KEY`（`gw-sk-...`，仅环境变量）
  - Model：`OPENCSG_MODEL`（从 OpenCSG API 市场复制具体 model 值）
- **脱敏调用记录**：只记录 `id, ts, mode, feature, model, status, http_status, latency_ms, prompt_chars, response_chars, prompt_tokens, completion_tokens, total_tokens, error_type`；不记录 prompt、回答全文、密钥、个人信息。

## 提交材料清单与状态

| 材料 | 位置 | 状态 |
|---|---|---|
| 报名简述 | 本文档 | ✅ 可粘贴 |
| 8 页 PPT | `PPT-Awareness-OpenCSG.pptx` | ✅ 已生成（真实调用数据待接入后更新第 6 页状态） |
| PPT 大纲 | `PPT-OUTLINE.md` | ✅ |
| Demo 源码 + 运行说明 | `demo/`、`README.md` | ✅ 本地 mock E2E 通过（3/3 tests） |
| Demo 静态预览（GitHub Pages） | `docs/index.html` | ✅ 浏览器内 mock 演示（不冒充真实调用） |
| 脱敏调用日志（样例，mock） | `evidence/model_calls.sample.jsonl` | ✅ 样例（`mode:"mock"`，不能当真实调用） |
| 脱敏调用日志（真实 live） | `evidence/model_calls.live.jsonl` | ✅ 4 条 Demo + 1 条 `smoke_test`，全部 HTTP 200（共 2025 tokens） |
| 真实 Demo 导出与测试记录 | `evidence/demo_export.live.json` | ✅ 问答引用、冲突 `update` 更新 M5、Context Pack、日志导出 |
| 运行成本说明 | 第 7 页 + live 日志 token | ✅ 4 次 Demo 1902 tokens ≈ ￥0.00465；含冒烟共 2025 tokens ≈ ￥0.0050（闲时估算，以账单为准） |

## 提交前检查

- [x] OpenCSG 注册 + 报名成功（账号 `everestan`；活动页状态「已报名」）
- [x] 实名认证完成（账号显示「已实名」）
- [x] 创建 API Key 并跑通 `smoke.mjs` 真实调用
- [x] 跑通 4 条 Demo live 调用（QA ×2、冲突判定、Context Pack）
- [x] 公开代码仓库 / 演示链接 / 作品材料链接写入提交表单
- [x] 保存作品提交草稿（标题 + 简介 + 链接）
- [x] 确认提交材料不含真实密钥、个人数据、商业秘密
- [x] **正式提交完成**（2026-12-29，页面提示「作品已提交」；早于 1 月 10 日 18:00 截止）
