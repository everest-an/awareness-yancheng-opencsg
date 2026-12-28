# 报名与账号注册（状态与操作）

## 已完成（2026-12-29）

- OpenCSG 账号注册成功：用户名 `everestan`、显示名 `ANMUNING`、邮箱 `everest9812@gmail.com`
- 已报名「盐城黑客松」：活动页显示「已报名」
- 已创建 API Key：名称 `Awareness-Hackathon-Yancheng`，掩码 `gk********80`（完整密钥只存在本机临时文件，不写入仓库）
- 已保存作品提交草稿：作品标题 + 作品简介 + 代码仓库链接（状态「未提交」）
- 公开代码仓：https://github.com/everest-an/awareness-yancheng-opencsg
- 静态预览（Pages）：https://everest-an.github.io/awareness-yancheng-opencsg/
- `smoke.mjs` 真实调用通过：模型 `deepseek-v4.1-flash-1017`，HTTP 200，55 prompt + 68 completion = 123 tokens，耗时 823 ms（账单显示 ￥0.0003597）
- 记录：`evidence/model_calls.live.jsonl`

## 实名认证与 live 调用（已完成）

- 已通过支付宝扫码完成实名认证，OpenCSG 页面显示「已实名」。
- `scripts/capture_evidence.mjs --live` 成功完成 4 次真实 Demo 调用（`memory_qa` ×2、`conflict_check`、`context_pack`），全部 HTTP 200：
  - 总 tokens：1902（prompt 1127 + completion 775），总耗时约 7.2 s
  - 冲突判定返回 `update`，目标 `M5`，已更新为 `deepseek-v4.1-flash-1017`
  - 估算成本：￥0.00465（闲时输入 ¥1.1/M、输出 ¥4.4/M）；加 1 次冒烟（123 tokens）合计约 ￥0.0050，以平台账单为准
- 证据：`evidence/model_calls.live.jsonl`、`evidence/demo_export.live.json`
- 复跑命令：
  ```powershell
  cd E:\Awareness\hackathon\yancheng-opencsg
  $env:OPENCSG_BASE_URL = "https://opencsg.com/aigateway/v1"
  $env:OPENCSG_MODEL    = "deepseek-v4.1-flash-1017"
  $env:OPENCSG_API_KEY  = "..."  # 本机临时保存的 key
  Remove-Item Env:OPENCSG_MOCK -ErrorAction SilentlyContinue
  node scripts\capture_evidence.mjs --live
  ```

## 比赛关键时间（北京时间，官方规则）

- 报名截止：**2027-01-08 18:00**（官方活动页顶部显示 1/8 10:00，是时区/展示差异；按更早的 1/8 10:00 前完成最稳）
- 报名材料补正截止：2027-01-09 12:00
- 正式作品提交：**2027-01-04 → 2027-01-10 18:00**
- 初赛评审 / 50 强：01-11 → 01-15
- 线上复赛：01-16 → 01-17
- 30 强公示：01-18 → 01-20
- 盐城线下决赛：01-23（前 10 到场）

## 报名表需要的信息

- 负责人及成员信息（个人或 2–4 人队）
- 学校或单位：`AwareLiquid / Everest Holdings Group Co., Limited`
- 项目简述 300–500 字：见 `SUBMISSION.md`（已写好）
- 绑定项目主账号（OpenCSG 账号）
- 赛程规则：每人限参加一支队伍、同一项目限报一次

## 注册后拿 API Key

1. 登录 https://opencsg.com
2. 右上角头像 → 账号设置 → 实名认证（奖励发放与合规要求）
3. 账号设置 → API Keys → 新建 Key，复制 `gw-sk-...`（只显示一次）
4. 顶部「模型 API」→ API 市场 → 选一个模型，复制调用示例的 `model` 值
5. 在本机 PowerShell 设置环境变量并运行 `smoke.mjs`（见 `README.md`）；不要把 Key 发给任何人或写进仓库
