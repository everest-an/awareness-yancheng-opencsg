# -*- coding: utf-8 -*-
"""Generate the 8-slide hackathon PPT for Awareness x OpenCSG (Yancheng 2027)."""
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn
from pathlib import Path

OUT = Path(__file__).with_name("PPT-Awareness-OpenCSG.pptx")
prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]

BG = RGBColor(0xF4, 0xF1, 0xEA)
PANEL = RGBColor(0xFF, 0xFF, 0xFF)
INK = RGBColor(0x15, 0x15, 0x13)
MUTED = RGBColor(0x6B, 0x68, 0x60)
ACCENT = RGBColor(0xFF, 0x5A, 0x36)
ACCENT_SOFT = RGBColor(0xFF, 0xE6, 0xDD)
LINE = RGBColor(0xDF, 0xDB, 0xD0)
GREEN = RGBColor(0x1D, 0x8A, 0x5A)
GREEN_SOFT = RGBColor(0xE3, 0xF4, 0xEB)
FONT = "Microsoft YaHei"
MONO = "Consolas"


def set_font(run, name=FONT, size=14, bold=False, color=INK):
    run.font.name = name
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = color
    r = run._r
    rPr = r.get_or_add_rPr()
    ea = rPr.find(qn("a:ea"))
    if ea is None:
        ea = rPr.makeelement(qn("a:ea"), {})
        rPr.append(ea)
    ea.set("typeface", name)


def rect(slide, x, y, w, h, fill=PANEL, line=LINE, radius=True, line_width=0.75):
    shape_type = MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE
    shp = slide.shapes.add_shape(shape_type, Inches(x), Inches(y), Inches(w), Inches(h))
    shp.fill.solid()
    shp.fill.fore_color.rgb = fill
    if line is None:
        shp.line.fill.background()
    else:
        shp.line.color.rgb = line
        shp.line.width = Pt(line_width)
    if radius:
        try:
            shp.adjustments[0] = 0.08
        except Exception:
            pass
    shp.shadow.inherit = False
    return shp


def text(slide, x, y, w, h, runs, size=14, color=INK, bold=False, align=PP_ALIGN.LEFT,
         anchor=MSO_ANCHOR.TOP, line_spacing=1.12, font=FONT, margins=(0.02, 0.02, 0.02, 0.02)):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = Inches(margins[0]); tf.margin_right = Inches(margins[1])
    tf.margin_top = Inches(margins[2]); tf.margin_bottom = Inches(margins[3])
    if isinstance(runs, str):
        runs = [[(runs, {})]]
    first = True
    for para in runs:
        p = tf.paragraphs[0] if first else tf.add_paragraph()
        first = False
        p.alignment = align
        p.line_spacing = line_spacing
        p.space_after = Pt(3)
        if isinstance(para, str):
            para = [(para, {})]
        for item in para:
            if isinstance(item, str):
                item = (item, {})
            txt, opt = item
            r = p.add_run()
            r.text = txt
            set_font(r, opt.get("font", font), opt.get("size", size), opt.get("bold", bold), opt.get("color", color))
    return tb


def bullets(slide, x, y, w, h, items, size=13, color=INK, gap=5, bullet_color=ACCENT):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = 0; tf.margin_right = 0; tf.margin_top = 0; tf.margin_bottom = 0
    first = True
    for item in items:
        p = tf.paragraphs[0] if first else tf.add_paragraph()
        first = False
        p.line_spacing = 1.12
        p.space_after = Pt(gap)
        r0 = p.add_run(); r0.text = "• "
        set_font(r0, FONT, size, True, bullet_color)
        if isinstance(item, str):
            item = [(item, {})]
        for txt, opt in item:
            r = p.add_run(); r.text = txt
            set_font(r, opt.get("font", FONT), opt.get("size", size), opt.get("bold", False), opt.get("color", color))
    return tb


def base(title, kicker=None, page=None, title_size=25):
    s = prs.slides.add_slide(BLANK)
    s.background.fill.solid(); s.background.fill.fore_color.rgb = BG
    # top accent bar
    bar = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(13.333), Inches(0.09))
    bar.fill.solid(); bar.fill.fore_color.rgb = ACCENT; bar.line.fill.background(); bar.shadow.inherit = False
    if kicker:
        text(s, 0.62, 0.34, 11.8, 0.3, [[(kicker, {"size": 10.5, "bold": True, "color": ACCENT, "font": MONO})]])
    text(s, 0.6, 0.62, 12.1, 0.7, [[(title, {"size": title_size, "bold": True})]])
    # footer
    text(s, 0.62, 7.1, 8.5, 0.25, [[("Awareness × OpenCSG · 开放引力 OPC 先锋挑战赛 · 盐城站 2027", {"size": 8.5, "color": MUTED})]])
    if page is not None:
        text(s, 12.2, 7.1, 0.5, 0.25, [[(f"{page:02d}", {"size": 9, "color": MUTED, "font": MONO})]], align=PP_ALIGN.RIGHT)
    return s


def pill(slide, x, y, w, txt, fill=ACCENT_SOFT, color=ACCENT, size=10):
    rect(slide, x, y, w, 0.3, fill=fill, line=None)
    text(slide, x, y + 0.04, w, 0.22, [[(txt, {"size": size, "bold": True, "color": color})]], align=PP_ALIGN.CENTER)


# 1. Cover
s = prs.slides.add_slide(BLANK)
s.background.fill.solid(); s.background.fill.fore_color.rgb = BG
block = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(0.28), Inches(7.5))
block.fill.solid(); block.fill.fore_color.rgb = ACCENT; block.line.fill.background(); block.shadow.inherit = False
text(s, 0.95, 1.15, 10.5, 0.35, [[("开放引力 OPC 先锋挑战赛 · 盐城站 2027  /  AI 应用共创", {"size": 12, "bold": True, "color": ACCENT, "font": MONO})]])
text(s, 0.9, 1.65, 11.8, 1.35, [[("Awareness × OpenCSG", {"size": 58, "bold": True})]])
text(s, 0.95, 3.0, 11.5, 0.65, [[("给 AI Agent 一个跨工具的记忆库", {"size": 27, "color": INK})]])
text(s, 0.95, 3.75, 11.6, 0.5, [[("本地优先 · 多个 Agent 共享同一份记忆 · 核心能力接入开放盐城 OPC 社区平台模型", {"size": 14, "color": MUTED})]])
# memory chips
chips = [("M1", "赛程与决策"), ("M2", "跨工具召回"), ("M4", "脱敏日志"), ("M5", "模型配置")]
x = 0.95
for mid, label in chips:
    rect(s, x, 4.75, 2.35, 0.72, fill=PANEL, line=LINE)
    text(s, x + 0.15, 4.86, 0.6, 0.3, [[(f"[{mid}]", {"size": 11, "bold": True, "color": ACCENT, "font": MONO})]])
    text(s, x + 0.72, 4.86, 1.5, 0.3, [[(label, {"size": 11.5, "color": INK})]])
    x += 2.55
text(s, 0.95, 6.25, 11.2, 0.35, [[("AwareLiquid  /  Everest Holdings Group Co., Limited", {"size": 12.5, "bold": True})]])
text(s, 0.95, 6.62, 11.2, 0.35, [[("项目：Awareness（awareness.market）· 联系：everest9812@gmail.com", {"size": 11, "color": MUTED})]])

# 2. Problem
s = base("AI 工具各自记，切换就失忆", "01 / PROBLEM & USERS", 2)
cards = [
    ("工具割裂", "Cursor、Claude Code、Codex、OpenCode 各自存会话，换一个工具就要从头交代背景。"),
    ("重复劳动", "同一个项目、同一份偏好、同一个决策，被不同 Agent 反复询问、反复总结。"),
    ("无法审计", "Agent 依据哪些记忆做出判断说不清；团队决策无法复用，也无法追溯来源。"),
]
x = 0.62
for i, (t, d) in enumerate(cards):
    rect(s, x, 1.75, 3.85, 2.05, fill=PANEL)
    text(s, x + 0.25, 1.95, 3.3, 0.35, [[(f"0{i+1}", {"size": 12, "bold": True, "color": ACCENT, "font": MONO})]])
    text(s, x + 0.25, 2.28, 3.3, 0.4, [[(t, {"size": 18, "bold": True})]])
    text(s, x + 0.25, 2.78, 3.35, 0.9, [[(d, {"size": 12, "color": MUTED})]])
    x += 4.07
rect(s, 0.62, 4.15, 12.1, 2.45, fill=PANEL)
text(s, 0.9, 4.35, 4.0, 0.35, [[("目标用户", {"size": 14, "bold": True, "color": ACCENT})]])
users = [
    ("开发者", "同时用多个 AI 编程工具的工程师；希望项目规范、决策只讲一次。"),
    ("学生 / 研究者", "跨工具查资料、写代码、做笔记；希望知识点与上下文可复用。"),
    ("小团队 / OPC", "没有专职知识管理；需要团队共享记忆、经验可交接、结果可追溯。"),
]
x = 0.9
for t, d in users:
    rect(s, x, 4.8, 3.75, 1.5, fill=BG, line=LINE)
    text(s, x + 0.2, 4.95, 3.35, 0.35, [[(t, {"size": 15, "bold": True})]])
    text(s, x + 0.2, 5.36, 3.35, 0.8, [[(d, {"size": 11.5, "color": MUTED})]])
    x += 3.95

# 3. Solution
s = base("同一个记忆库，多个 Agent 共用", "02 / SOLUTION", 3)
nodes_left = [("Cursor", "MCP"), ("Claude Code", "MCP"), ("Codex", "MCP"), ("OpenCode", "MCP")]
y = 1.75
for name, _ in nodes_left:
    rect(s, 0.65, y, 2.25, 0.72, fill=PANEL)
    text(s, 0.65, y + 0.2, 2.25, 0.32, [[(name, {"size": 13, "bold": True})]], align=PP_ALIGN.CENTER)
    y += 0.95
rect(s, 3.35, 1.75, 2.35, 3.5, fill=ACCENT_SOFT, line=ACCENT_SOFT)
text(s, 3.5, 2.05, 2.05, 0.4, [[("MCP / REST", {"size": 11, "bold": True, "color": ACCENT, "font": MONO})]], align=PP_ALIGN.CENTER)
text(s, 3.5, 2.5, 2.05, 0.45, [[("Awareness", {"size": 19, "bold": True})]], align=PP_ALIGN.CENTER)
text(s, 3.5, 3.05, 2.05, 0.35, [[("本地优先记忆库", {"size": 13})]], align=PP_ALIGN.CENTER)
text(s, 3.5, 3.6, 2.05, 1.3, [[("混合检索\n结构化 handoff\nCAS 并发认领\n冲突判定 / Context Pack", {"size": 11, "color": MUTED})]], align=PP_ALIGN.CENTER)
rect(s, 6.25, 1.75, 2.55, 3.5, fill=PANEL)
text(s, 6.45, 2.0, 2.15, 0.35, [[("OpenCSG 网关", {"size": 12, "bold": True, "color": ACCENT, "font": MONO})]], align=PP_ALIGN.CENTER)
text(s, 6.45, 2.45, 2.15, 0.4, [[("开放盐城 OPC\n社区平台模型", {"size": 15, "bold": True})]], align=PP_ALIGN.CENTER)
text(s, 6.45, 3.45, 2.15, 1.2, [[("OpenAI 兼容接口\n• 记忆抽取 / 摘要\n• 冲突分类\n• 问答 / Context Pack", {"size": 11, "color": MUTED})]], align=PP_ALIGN.CENTER)
# arrows
for y0 in (2.05, 3.0, 3.95, 4.9):
    ar = s.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, Inches(2.95), Inches(y0 - 0.07), Inches(0.35), Inches(0.16))
    ar.fill.solid(); ar.fill.fore_color.rgb = ACCENT; ar.line.fill.background(); ar.shadow.inherit = False
ar = s.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, Inches(5.75), Inches(3.35), Inches(0.42), Inches(0.22))
ar.fill.solid(); ar.fill.fore_color.rgb = ACCENT; ar.line.fill.background(); ar.shadow.inherit = False

rect(s, 9.2, 1.75, 3.5, 3.5, fill=PANEL)
text(s, 9.45, 1.95, 3.0, 0.35, [[("已有基础（真实数据）", {"size": 13, "bold": True, "color": ACCENT})]])
bullets(s, 9.45, 2.38, 3.05, 2.6, [
    [("LongMemEval_S R@5 ", {}), ("96.0%", {"bold": True}), ("（500 题，无 LLM 检索）", {"size": 11, "color": MUTED})],
    [("13+ IDE / Agent", {"bold": True}), (" 支持（MCP）", {})],
    [("npx ", {"font": MONO}), ("@awareness.market/setup", {"font": MONO, "size": 10.5}), (" 一键安装", {})],
    [("本地优先：", {"bold": True}), ("SQLite + 混合检索；数据可不出本机", {})],
], size=12, gap=7)
rect(s, 0.65, 5.55, 12.05, 1.05, fill=PANEL)
text(s, 0.9, 5.72, 11.6, 0.7, [[("一句话：", {"bold": True, "color": ACCENT}), ("Awareness 是 AI Agent 的记忆层——无论你在哪个工具里，记忆、偏好、决策和来源都在同一个地方，并可被新的 Agent 继承。", {"size": 13})]])

# 4. Features + model integration
s = base("核心功能与 OpenCSG 模型接入", "03 / PRODUCT & INTEGRATION", 4)
rect(s, 0.62, 1.72, 5.95, 4.95, fill=PANEL)
text(s, 0.88, 1.92, 5.4, 0.35, [[("核心功能", {"size": 15, "bold": True, "color": ACCENT})]])
bullets(s, 0.88, 2.38, 5.45, 4.0, [
    [("跨工具记忆召回：", {"bold": True}), ("多个 Agent 读写同一份记忆；检索结果带来源编号", {})],
    [("多 Agent 协作：", {"bold": True}), ("CAS 并发认领、结构化 handoff、任务看板", {})],
    [("冲突判定：", {"bold": True}), ("新记忆与旧记忆比较，分类为 new/update/duplicate/contradiction/irrelevant", {})],
    [("Context Pack：", {"bold": True}), ("自动压缩 Facts + Evidence + Open Questions，方便另一个 Agent 接手", {})],
    [("赛期新增：", {"bold": True, "color": ACCENT}), ("OpenCSG 网关接入、脱敏调用日志、Web Demo、端到端测试记录", {"color": ACCENT})],
], size=12.5, gap=8)
rect(s, 6.78, 1.72, 5.92, 4.95, fill=PANEL)
text(s, 7.04, 1.92, 5.3, 0.35, [[("模型接入：OpenCSG 网关", {"size": 15, "bold": True, "color": ACCENT})]])
text(s, 7.04, 2.38, 5.35, 0.35, [[("OpenAI 兼容 · 只需改 Base URL、Key、Model", {"size": 12, "color": MUTED})]])
rect(s, 7.04, 2.85, 5.35, 1.45, fill=BG, line=LINE)
text(s, 7.2, 2.98, 5.05, 1.25, [[
    ("OPENCSG_BASE_URL", {"font": MONO, "size": 11, "color": ACCENT}), ("=https://opencsg.com/aigateway/v1\n", {"font": MONO, "size": 11}),
    ("OPENCSG_API_KEY", {"font": MONO, "size": 11, "color": ACCENT}), ("=gw-sk-…   # 只放环境变量\n", {"font": MONO, "size": 11}),
    ("OPENCSG_MODEL", {"font": MONO, "size": 11, "color": ACCENT}), ("=<API 市场中的 model 值>", {"font": MONO, "size": 11}),
]])
bullets(s, 7.04, 4.5, 5.4, 1.95, [
    [("调用入口：", {"bold": True}), ("/v1/chat/completions；模型名从 OpenCSG API 市场复制", {})],
    [("核心功能调用：", {"bold": True}), ("记忆问答、冲突判定、Context Pack 均由平台模型生成", {})],
    [("脱敏日志：", {"bold": True}), ("记录时间、模型、功能、耗时、状态、token；不记 prompt、密钥、个人数据", {})],
], size=12, gap=7)

# 5. Existing vs new
s = base("原有基础 vs 赛期新增（如实标注）", "04 / EXISTING BASE & NEW WORK", 5)
rect(s, 0.62, 1.72, 5.9, 4.95, fill=PANEL)
pill(s, 0.88, 1.9, 2.2, "原有基础 / 已上线", fill=RGBColor(0xEC, 0xE9, 0xE1), color=MUTED)
bullets(s, 0.88, 2.38, 5.35, 4.0, [
    [("Awareness 产品：", {"bold": True}), ("AI Agent 记忆库，本地优先，SQLite + 混合检索", {})],
    [("多工具接入：", {"bold": True}), ("MCP 协议，支持 13+ IDE / Agent", {})],
    [("基准：", {"bold": True}), ("LongMemEval_S R@5 96.0%（500 题，无 LLM）", {})],
    [("多 Agent 机制：", {"bold": True}), ("CAS 并发认领、结构化 handoff、任务看板", {})],
    [("安装：", {"bold": True}), ("npx @awareness.market/setup；awareness.market", {})],
    [("代码来源：", {"bold": True}), ("Awareness 自有代码；无第三方 fork 代码", {})],
], size=12.3, gap=7)
rect(s, 6.78, 1.72, 5.92, 4.95, fill=PANEL)
pill(s, 7.04, 1.9, 2.2, "赛期新增 / 本次开发", fill=ACCENT_SOFT, color=ACCENT)
bullets(s, 7.04, 2.38, 5.35, 4.0, [
    [("OpenCSG 接入：", {"bold": True}), ("新增网关客户端、密钥环境变量隔离、模型可配置", {})],
    [("核心功能改接平台：", {"bold": True}), ("记忆问答 / 冲突判定 / Context Pack 走开放盐城 OPC 社区平台模型", {})],
    [("脱敏调用日志：", {"bold": True}), ("JSONL 记录与 JSON 导出，供复赛核验", {})],
    [("可演示 Web Demo：", {"bold": True}), ("记忆列表、召回问答、冲突写入、Context Pack、日志页", {})],
    [("测试与证据：", {"bold": True}), ("3 项 E2E 自测；复赛前补真实调用记录与 ≥2 条测试记录", {})],
    [("材料：", {"bold": True}), ("本 PPT、Demo 源码、SUBMISSION.md", {})],
], size=12.3, gap=7, bullet_color=ACCENT)

# 6. Demo & tests
s = base("Demo 流程与测试记录", "05 / DEMO & TESTS", 6)
steps = ["① 向记忆助手提问", "② 本地检索 Top 记忆", "③ OpenCSG 模型生成回答", "④ 新记忆触发冲突判定", "⑤ 脱敏日志导出"]
x = 0.62
for i, st in enumerate(steps):
    rect(s, x, 1.72, 2.28, 0.62, fill=PANEL if i < 4 else ACCENT_SOFT, line=LINE if i < 4 else ACCENT_SOFT)
    text(s, x + 0.08, 1.88, 2.12, 0.32, [[(st, {"size": 10.5, "bold": True, "color": INK if i < 4 else ACCENT})]], align=PP_ALIGN.CENTER)
    x += 2.38
rect(s, 0.62, 2.65, 7.55, 3.95, fill=PANEL)
text(s, 0.86, 2.83, 7.0, 0.35, [[("演示脚本（约 3 分钟）", {"size": 14, "bold": True, "color": ACCENT})]])
bullets(s, 0.86, 3.25, 7.0, 3.1, [
    [("T1 赛程召回：", {"bold": True}), ("问「盐城站什么时候截止报名和提交作品？」→ 检索 [M1]，回答引用 [M1]；", {})],
    [("T2 默认模型：", {"bold": True}), ("问「演示环境默认用什么模型？」→ 命中 [M5]；随后写入「已改用 deepseek-v4.1-flash-1017」，冲突判定返回 ", {}), ("update", {"font": MONO, "bold": True}), (" 并更新 [M5]；", {})],
    [("T3 Context Pack：", {"bold": True}), ("一键生成 Facts / Evidence / Open Questions，引用 [M1][M3][M4]；", {})],
    [("T4 日志导出：", {"bold": True}), ("导出 JSON，核对只包含脱敏字段（无 prompt / key / 个人数据）。", {})],
    [("当前状态：", {"bold": True, "color": ACCENT}), ("自动化测试 3/3 通过；真实 OpenCSG 调用 4/4 通过（HTTP 200 · 1902 tokens · 约 7.2 s），另有 1 条冒烟调用（123 tokens）。", {"color": MUTED})],
], size=12, gap=7)
rect(s, 8.45, 2.65, 4.25, 3.95, fill=PANEL)
text(s, 8.68, 2.83, 3.8, 0.35, [[("自动化测试（node --test）", {"size": 14, "bold": True, "color": ACCENT})]])
rows = [
    ("mock 日志脱敏", "PASS"),
    ("无 key 失败路径", "PASS"),
    ("Demo E2E（QA/冲突/Pack/导出）", "PASS"),
]
y = 3.32
for name, status in rows:
    rect(s, 8.68, y, 3.78, 0.52, fill=BG, line=LINE)
    text(s, 8.82, y + 0.12, 2.8, 0.3, [[(name, {"size": 10.5})]])
    text(s, 11.75, y + 0.12, 0.55, 0.3, [[(status, {"size": 10, "bold": True, "color": GREEN, "font": MONO})]])
    y += 0.63
text(s, 8.68, 5.35, 3.8, 1.05, [[("真实 live 记录：evidence/model_calls.live.jsonl\n4 条 Demo + 1 条 smoke；全部 HTTP 200\n4 次 Demo 估算成本 ￥0.0047（以账单为准）", {"size": 10.5, "color": MUTED})]])

# 7. Cost & compliance
s = base("运行成本与合规", "06 / COST & COMPLIANCE", 7)
rect(s, 0.62, 1.72, 5.9, 4.95, fill=PANEL)
text(s, 0.88, 1.92, 5.3, 0.35, [[("成本记录（复赛需附）", {"size": 15, "bold": True, "color": ACCENT})]])
bullets(s, 0.88, 2.38, 5.35, 2.2, [
    [("计费口径：", {"bold": True}), ("按 OpenCSG 网关返回的 usage 与平台账单计", {})],
    [("单次调用：", {"bold": True}), ("只发送检索到的 Top 3 记忆 + 问题，控制上下文长度", {})],
    [("日志：", {"bold": True}), ("记录 model、feature、latency_ms、status、tokens，可导出 JSON", {})],
    [("预算：", {"bold": True}), ("Token 券额度与有效期以平台页面为准", {})],
], size=12.3, gap=7)
rect(s, 0.88, 4.95, 5.35, 1.45, fill=BG, line=LINE)
text(s, 1.04, 5.08, 5.03, 1.25, [[("实测（4 次 Demo live）\nprompt 1127 + completion 775 = 1902 tokens；按闲时输入 ¥1.1/M、输出 ¥4.4/M 估算 ￥0.00465；加 1 次冒烟（123 tokens）合计约 ￥0.0050。以平台账单为准。", {"size": 10.5, "color": MUTED})]])
rect(s, 6.78, 1.72, 5.92, 4.95, fill=PANEL)
text(s, 7.04, 1.92, 5.3, 0.35, [[("合规与安全", {"size": 15, "bold": True, "color": ACCENT})]])
bullets(s, 7.04, 2.38, 5.35, 4.0, [
    [("密钥：", {"bold": True}), ("只从环境变量读取；不写代码、不提交仓库、不放进提交材料", {})],
    [("脱敏：", {"bold": True}), ("调用日志不记录 prompt、回答全文、个人信息或密钥", {})],
    [("数据：", {"bold": True}), ("演示只用自造样例记忆；不使用真实客户或个人数据", {})],
    [("第三方：", {"bold": True}), ("使用 Node 24 内置模块与 python-pptx 生成材料；无第三方模型权重或未授权素材", {})],
    [("生成式 AI：", {"bold": True}), ("用于代码与文案辅助；团队已逐项审阅并对真实性负责", {})],
    [("安全：", {"bold": True}), ("Demo 默认只监听 127.0.0.1；CORS 同源，无外链、无追踪脚本", {})],
], size=12.3, gap=7)

# 8. Timeline & team
s = base("赛程、团队与下一步", "07 / TIMELINE & TEAM", 8)
rect(s, 0.62, 1.72, 7.5, 4.95, fill=PANEL)
text(s, 0.88, 1.92, 6.8, 0.35, [[("关键时间（北京时间）", {"size": 15, "bold": True, "color": ACCENT})]])
timeline = [
    ("2027-01-08 18:00", "报名截止（1 月 9 日 12:00 前可补正材料）"),
    ("01-04 → 01-10 18:00", "提交 6–10 页 PPT 或可访问 Demo（含模型接入与赛期进展）"),
    ("01-11 → 01-15", "初赛评审，公示 50 强"),
    ("01-16 → 01-17", "线上复赛：可运行原型 + 平台调用记录 + ≥2 条测试 + 成本说明"),
    ("01-18 → 01-20", "30 强公示；01-23 盐城线下决赛（前 10 到场）"),
]
y = 2.42
for date, desc in timeline:
    rect(s, 0.88, y, 1.95, 0.6, fill=ACCENT_SOFT, line=None)
    text(s, 0.95, y + 0.14, 1.82, 0.3, [[(date, {"size": 9.5, "bold": True, "color": ACCENT, "font": MONO})]], align=PP_ALIGN.CENTER)
    text(s, 3.0, y + 0.12, 4.9, 0.45, [[(desc, {"size": 11.5})]])
    y += 0.78
rect(s, 8.4, 1.72, 4.3, 4.95, fill=PANEL)
text(s, 8.66, 1.92, 3.8, 0.35, [[("团队与链接", {"size": 15, "bold": True, "color": ACCENT})]])
bullets(s, 8.66, 2.4, 3.8, 2.6, [
    [("团队：", {"bold": True}), ("AwareLiquid / Everest Holdings Group Co., Limited", {})],
    [("项目：", {"bold": True}), ("Awareness — AI memory database for agents", {})],
    [("产品：", {"bold": True}), ("awareness.market", {})],
    [("联系：", {"bold": True}), ("everest9812@gmail.com", {"font": MONO, "size": 10.5})],
], size=11.5, gap=8)
rect(s, 8.66, 5.15, 3.78, 1.25, fill=BG, line=LINE)
text(s, 8.82, 5.3, 3.5, 1.0, [[("下一步\n1. OpenCSG 注册 + API Key\n2. 真实调用记录与测试\n3. 补全成本说明并提交", {"size": 11, "color": MUTED})]])

prs.save(OUT)
print("saved", OUT)
