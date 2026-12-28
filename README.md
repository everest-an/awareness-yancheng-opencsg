# Awareness × OpenCSG — 开放引力 OPC 先锋挑战赛·盐城站 2027

面向 **开放引力 OPC 先锋挑战赛（盐城站）** 的参赛子项目：把 Awareness 的「跨工具 AI Agent 记忆库」核心功能接入 **开放盐城 OPC 社区平台**（OpenCSG 网关，OpenAI 兼容），并做出可演示的 Web Demo 与脱敏调用日志。

> 比赛硬性要求：作品至少有一项核心功能通过开放盐城 OPC 社区平台调用模型；已有项目可参赛，但须标清「原有基础」与「赛期新增」。

- 独立公开仓：https://github.com/everest-an/awareness-yancheng-opencsg
- 静态预览（GitHub Pages，浏览器内 mock）：https://everest-an.github.io/awareness-yancheng-opencsg/

## 目录

| 路径 | 说明 |
|---|---|
| `README.md` | 本文件：运行、接入、验收 |
| `SUBMISSION.md` | 报名简述（300–500 字）、已有/新增说明、提交清单 |
| `REGISTRATION.md` | OpenCSG 注册/报名步骤与当前状态 |
| `PPT-Awareness-OpenCSG.pptx` | 8 页初赛 PPT（`make_ppt.py` 可重新生成） |
| `PPT-OUTLINE.md` | PPT 逐页大纲 |
| `opencsg.mjs` | OpenCSG 网关客户端 + 脱敏日志（只允许白名单字段） |
| `smoke.mjs` | 一次性连通性测试（mock / live） |
| `demo/` | 零依赖 Web Demo（记忆列表、召回问答、冲突写入、Context Pack、日志导出） |
| `tests/opencsg.test.mjs` | `node:test` 自动化测试（日志脱敏、无 key、Demo E2E） |
| `scripts/capture_evidence.mjs` | 生成 mock 样例证据（`evidence/`） |
| `evidence/` | mock 样例导出（真实 live 记录需拿 key 后生成） |

## 1. 离线 Demo（现在就能看界面）

PowerShell：

```powershell
cd E:\Awareness\hackathon\yancheng-opencsg
$env:OPENCSG_MOCK = "1"
node demo\server.mjs
# 打开 http://127.0.0.1:4310
```

页面会标注 **MOCK 离线模式**；可演示：提问「盐城站什么时候截止报名和提交作品？」→ 回答带 `[M1]` 引用；在「冲突判定 / 写入」点预设按钮 → `update` 并更新 `[M5]`；生成 Context Pack；导出 JSON。

## 2. 接真实 OpenCSG 模型

1. 在 https://opencsg.com 注册、实名；在 API Keys 创建 `gw-sk-...` 密钥（见 `REGISTRATION.md`）。
2. 在 OpenCSG 顶部「模型 API / API 市场」选一个模型，复制调用示例里的 `model` 值（文档示例为 `deepseek-v4.1-flash-1017`）。
3. 设置环境变量并启动（**密钥不要写入代码或提交到 git**）：

```powershell
cd E:\Awareness\hackathon\yancheng-opencsg
Remove-Item Env:OPENCSG_MOCK -ErrorAction SilentlyContinue
$env:OPENCSG_BASE_URL = "https://opencsg.com/aigateway/v1"
$env:OPENCSG_MODEL    = "deepseek-v4.1-flash-1017"   # 换成 API 市场里的实际 model 值
$env:OPENCSG_API_KEY  = "gw-sk-..."                  # 只在本机终端设置
node smoke.mjs          # 应输出 mode: live 和 usage
node demo\server.mjs    # http://127.0.0.1:4310，页面显示 LIVE · OpenCSG
```

真实调用会写入 `logs/model_calls.jsonl`（`mode:"live"`，包含 token 用量），用于复赛的「平台模型成功调用记录 + 测试记录 + 成本说明」。

## 3. 自动化测试

```powershell
cd E:\Awareness\hackathon\yancheng-opencsg
node --test tests\opencsg.test.mjs
```

当前 3 项全部通过：mock 日志脱敏（不泄露 prompt/key/回答全文）、无 key 失败路径、Demo E2E（QA / 冲突 update / Context Pack / 导出）。

## 4. 重新生成证据与 PPT

```powershell
node scripts\capture_evidence.mjs          # evidence/model_calls.sample.jsonl 等（mock）
E:\Python311\python.exe -X utf8 make_ppt.py  # 重新生成 8 页 PPT
```

## 5. 设计与合规要点

- **核心功能真实走平台**：记忆问答、冲突判定、Context Pack 三个核心功能都通过 `opencsg.mjs` 调用 OpenCSG `/v1/chat/completions`。
- **脱敏日志**：`opencsg.mjs` 的 `appendLog()` 只允许白名单字段；不记录消息内容、密钥或个人信息。测试用例专门断言这一点。
- **密钥隔离**：只读环境变量；日志不写 key；`logs/` 和 `.env*` 不应提交真实密钥。
- **本地优先**：Demo 只监听 `127.0.0.1`，无外链脚本、无追踪；样例记忆为自造数据。
- **原有 / 新增边界**：见 `SUBMISSION.md` 的「已有基础 vs 赛期新增」表；PPT 第 5 页同步标注。

## 当前状态（2026-12-29）

- [x] 代码、Demo、mock 证据、8 页 PPT、报名简述
- [x] OpenCSG 账号注册（`everestan`）并完成盐城黑客松报名（状态：已报名）
- [x] 实名认证完成（支付宝扫码，账号显示「已实名」）
- [x] 创建 API Key `Awareness-Hackathon-Yancheng`（`gk********80`，密钥只存本机临时文件）
- [x] `smoke.mjs` 真实调用通过（`mode:"live"`，HTTP 200，123 tokens）
- [x] `scripts/capture_evidence.mjs --live` 跑通 4 条 Demo live 调用（HTTP 200，1902 tokens，约 7.2 s；冲突判定返回 `update` 并更新 M5）
- [x] 更新 `evidence/model_calls.live.jsonl`、`evidence/demo_export.live.json` 与 PPT 第 6/7 页
- [x] 公开代码仓：https://github.com/everest-an/awareness-yancheng-opencsg
- [x] GitHub Pages 静态预览：https://everest-an.github.io/awareness-yancheng-opencsg/
- [x] 作品提交表单已填：标题、简介、演示链接、代码仓库、作品材料链接
- [x] **作品已正式提交**（OpenCSG 页面提示「作品已提交」，2026-12-29；截止 2027-01-10 18:00）

> 成本实测：4 次 Demo live 调用 prompt 1127 + completion 775 = 1902 tokens，按闲时单价估算约 ￥0.00465；含 1 次冒烟（123 tokens）合计约 ￥0.0050，实际以平台账单为准。
