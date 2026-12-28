# PPT 大纲（8 页）

对应文件：`PPT-Awareness-OpenCSG.pptx`（16:9，`make_ppt.py` 生成）。按初赛要求覆盖：目标用户、核心功能、模型接入方式、测试计划/结果、赛期进展。

1. **封面** — Awareness × OpenCSG：给 AI Agent 一个跨工具的记忆库；开放引力 OPC 挑战赛·盐城站 2027；团队 AwareLiquid / Everest Holdings。
2. **问题与目标用户** — 工具割裂、重复劳动、无法审计；目标用户：开发者 / 学生研究者 / 小团队与 OPC。
3. **方案** — Cursor / Claude Code / Codex / OpenCode → MCP → Awareness 本地优先记忆库 → OpenCSG 网关；已有基础：LongMemEval_S R@5 96.0%、13+ IDE、npx 一键安装。
4. **核心功能与模型接入** — 跨工具召回、CAS/handoff、冲突判定、Context Pack；OpenCSG Base URL / API Key / Model 环境变量；核心功能调用 + 脱敏日志。
5. **原有基础 vs 赛期新增** — 如实区分赛前已有产品与本次新增的 OpenCSG 接入、日志、Demo、测试。
6. **Demo 流程与测试记录** — 5 步演示脚本；T1 赛程召回 [M1]、T2 默认模型冲突 update [M5]、T3 Context Pack、T4 日志导出；自动化测试 3/3 通过（mock）；真实调用记录接入后追加。
7. **运行成本与合规** — token 计费口径与成本说明模板；密钥环境变量、日志脱敏、自造样例数据、第三方来源与生成式 AI 使用说明。
8. **赛程、团队与下一步** — 报名/提交/复赛/决赛时间；团队与链接；下一步：OpenCSG 注册 → API Key → live 调用记录 → 更新材料并提交。

> 待 live 接入后更新第 6 页状态与第 7 页成本数字，再重新生成或手动编辑。
