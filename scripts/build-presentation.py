"""Build the editable December 1 deck from native shapes and real local screenshots.

Requires python-pptx and Pillow. PDF export is a separate PowerPoint operation.
"""
from pathlib import Path
import json
from PIL import Image
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/06-deliverables'
EVIDENCE = ROOT / 'docs/05-evaluation/evidence/2026-11-27-presentation'
PPTX = OUT / 'presentation-2026-12-01.pptx'
BG, INK, MUTED = 'F5F4EF', '162A37', '5B6C76'
TEAL, BLUE, WHITE, LINE = '007D79', '255BDB', 'FFFFFF', 'D8DFDF'
PALE, AMBER = 'E5F1ED', '9B5F1B'
prs = Presentation()
prs.slide_width, prs.slide_height = Inches(13.333333), Inches(7.5)
prs.core_properties.title = 'DevCollab | Team15 | 1 December 2026'
prs.core_properties.subject = 'Five-minute presentation and live demonstration'
prs.core_properties.author = 'Team15 — prepared with coding-agent assistance; owner review pending'
prs.core_properties.keywords = 'DevCollab, Team15, collaboration, Kanban, local prototype'
notes = []

def rgb(color):
    return RGBColor.from_string(color)

def box(slide, x, y, w, h, fill=WHITE, border=None, radius=False):
    shape = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE,
                                  Inches(x), Inches(y), Inches(w), Inches(h))
    shape.fill.solid(); shape.fill.fore_color.rgb = rgb(fill)
    if border:
        shape.line.color.rgb = rgb(border)
    else:
        shape.line.fill.background()
    if radius:
        shape.adjustments[0] = 0.08
    return shape

def txt(slide, text, x, y, w, h, size=20, color=INK, bold=False, font='Segoe UI'):
    shape = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    frame = shape.text_frame
    frame.clear(); frame.word_wrap = True
    frame.margin_left = frame.margin_right = 0
    frame.margin_top = frame.margin_bottom = 0
    for i, line in enumerate(text.split('\n')):
        p = frame.paragraphs[0] if i == 0 else frame.add_paragraph()
        p.text = line
        p.font.name = font; p.font.size = Pt(size)
        p.font.bold = bold; p.font.color.rgb = rgb(color)
        p.space_after = Pt(8); p.line_spacing = 1.08
    return shape

def tag(slide, text, x, y, w, fill=PALE, color=TEAL):
    box(slide, x, y, w, .34, fill, radius=True)
    txt(slide, text, x+.12, y+.045, w-.24, .25, 10.5, color, True)

def arrow(slide, x, y, w=.55, h=.20, color=TEAL):
    return box_arrow(slide, x, y, w, h, color)

def box_arrow(slide, x, y, w, h, color):
    a = slide.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, Inches(x), Inches(y), Inches(w), Inches(h))
    a.fill.solid(); a.fill.fore_color.rgb = rgb(color); a.line.fill.background()
    return a

def picture(slide, name, x, y, w, h, crop=None):
    source = EVIDENCE / name
    if crop:
        target = OUT / 'validation' / ('pre-' + name)
        target.parent.mkdir(exist_ok=True)
        Image.open(source).crop(crop).save(target)
        source = target
    iw, ih = Image.open(source).size
    scale = min(w / iw, h / ih)
    pw, ph = iw * scale, ih * scale
    box(slide, x-.06, y-.06, w+.12, h+.12, WHITE, LINE, True)
    slide.shapes.add_picture(str(source), Inches(x+(w-pw)/2), Inches(y+(h-ph)/2),
                             width=Inches(pw), height=Inches(ph))

def slide(section, title, index, time=None, backup=False, subtitle=None):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    s.background.fill.solid(); s.background.fill.fore_color.rgb = rgb(BG)
    box(s, .55, .38, .44, .06, TEAL)
    txt(s, section.upper(), 1.10, .30, 10.8, .25, 11, TEAL, True)
    txt(s, title, .60, .83, 12.1, .85, 32, INK, True)
    if subtitle:
        txt(s, subtitle, .62, 1.65, 12.0, .42, 15, MUTED)
    box(s, .60, 7.02, 12.12, .012, LINE)
    txt(s, 'TEAM15  /  DEVCOLLAB  /  01 DEC 2026', .62, 7.13, 8.0, .22, 9.5, MUTED)
    label = f'BACKUP  {index - 5:02}' if backup else f'{time}   |   {index:02} / 05'
    txt(s, label, 9.35, 7.12, 3.37, .23, 10, MUTED)
    return s

def note(s, title, timing, english, actions, chinese):
    content = f'{title}\n时间：{timing}\n\nENGLISH TALK\n{english}\n\n中文讲稿\n{chinese}\n\n操作与提示\n{actions}'
    s.notes_slide.notes_text_frame.text = content
    notes.append({'slide': len(prs.slides), 'title': title, 'timing': timing,
                  'english': english, 'chinese': chinese, 'actions': actions})

# 1 — Problem and value
s = slide('01 / Problem & objective', 'From discussion to done.', 1, '00:00–00:30')
txt(s, 'DevCollab', .62, 2.06, 7.9, .80, 49, TEAL, True)
txt(s, 'A shared workspace for small software teams.', .65, 2.98, 10.8, .60, 26)
for x, n, title, body in [
    (.65, '01', 'Scattered notes', 'Decisions get separated\nfrom their context.'),
    (4.88, '02', 'Task follow-through', 'Actions need owners,\nstatus and due dates.'),
    (9.11, '03', 'Changing access', 'Shared work still needs\nclear editing permissions.')]:
    box(s, x, 4.12, 3.58, 2.04, WHITE, radius=True)
    txt(s, n, x+.22, 4.34, .50, .36, 17, TEAL, True)
    txt(s, title, x+.22, 4.85, 3.15, .38, 21, INK, True)
    txt(s, body, x+.22, 5.36, 3.15, .70, 15, MUTED)
tag(s, 'Shared editing  →  Visible tasks  →  Controlled access', .65, 6.35, 7.4)
note(s, 'Problem and objective', '00:00–00:30（30秒）',
     'Small software teams often discuss work in one place, keep notes in another, and track tasks somewhere else. DevCollab brings shared editing, a collaborative task board, and resource permissions into one workspace. Today we will show the integrated local prototype, then explain what our evaluation supports and what remains open.',
     '打开第1页；不要现场注册或介绍全部需求。30秒切到第2页。英文与中文二选一讲，不要重复翻译。',
     '小型软件团队常把讨论、会议纪要和任务放在不同工具里，信息容易脱节。DevCollab 把共享文档、团队看板和资源权限放进同一个工作区。今天展示可运行的本地原型，并说明评估结果及尚未完成的边界。')

# 2 — Architecture and contribution, with truthful Git attribution
s = slide('02 / Design & team contribution', 'Six workstreams, one integrated prototype.', 2, '00:30–01:15')
for x, title, body in [(.65, 'Vue + Tiptap + Yjs', 'Workspace, rich text and board'),
                        (5.00, 'Hocuspocus', 'Shared CRDT state over WebSocket'),
                        (9.10, 'SQLite', 'Persisted Yjs documents / boards')]:
    box(s, x, 2.10, 3.57 if x != 5 else 3.25, 1.33, WHITE, LINE, True)
    txt(s, title, x+.20, 2.32, 3.13, .40, 22, TEAL, True)
    txt(s, body, x+.20, 2.88, 3.13, .40, 13.5, MUTED)
arrow(s, 4.35, 2.65, .49); arrow(s, 8.43, 2.65, .49)
txt(s, 'REST: login, resources and membership', .68, 3.87, 4.1, .61, 16, MUTED)
for x, title, body in [(5.00, 'Spring Boot', 'Authorization + resource APIs'),
                        (9.10, 'H2 (local profile)', 'Accounts, metadata and roles')]:
    box(s, x, 3.76, 3.25 if x == 5 else 3.57, 1.03, PALE, radius=True)
    txt(s, title, x+.18, 3.91, 3.12, .35, 20, INK, True)
    txt(s, body, x+.18, 4.37, 3.12, .27, 12.5, MUTED)
arrow(s, 4.35, 4.15, .49); arrow(s, 8.43, 4.15, .49)
txt(s, 'Contribution by workstream — original author attribution retained', .67, 5.14, 11.9, .36, 17, INK, True)
items = [('A · Workspace / login', 'B · Authentication / security', 'C · Editor / integration'),
         ('D · Resource APIs / gateway', 'Git: Capybaza · CRDT / AI peer', 'F · Board / evaluation')]
for row, values in enumerate(items):
    for col, value in enumerate(values):
        x, y = .67 + 4.24 * col, 5.76 + row * .48
        txt(s, value, x, y, 4.03, .34, 14.5, MUTED)
note(s, 'Design and team contribution', '00:30–01:15（45秒）',
     'The frontend uses Vue, Tiptap and Yjs. Shared edits travel through Hocuspocus and are stored in SQLite. Spring Boot handles accounts, resources and membership; the local profile stores this metadata in H2. The work was divided across workspace, security, editor integration, backend APIs, CRDT and AI-peer support, and board evaluation. We retained original author attribution when integrating the modules. The demo uses this integrated branch.',
     '沿上方协作数据通道、下方业务权限通道各指一次。贡献按现有证据说明；Capybaza 与 E 的实名映射仍待确认，不临场编造。当前使用 H2/SQLite，本次没有验证 MySQL/Compose。',
     '前端使用 Vue、Tiptap 和 Yjs；文档与看板的共享修改经过 Hocuspocus，并存入 SQLite。Spring Boot 负责账号、资源和成员权限，本机业务数据使用 H2。团队分别完成工作区、安全、编辑器集成、业务接口、CRDT 与 AI peer、看板测试等模块；整合时保留了原作者记录。')

# 3 — Live demonstration
s = slide('03 / Live demonstration', 'One workflow. Two independent sessions.', 3, '01:15–03:30')
for y, n, title, body in [
    (2.13, '1', 'Edit together', 'Type in both sessions;\nobserve the remote caret.'),
    (3.47, '2', 'Manage a task', 'Create → edit → move → delete.\nRefresh to check retained state.'),
    (4.81, '3', 'Change access', 'Owner demotes the peer.\nThe peer becomes read-only.')]:
    tag(s, n, .68, y+.04, .42, TEAL, WHITE)
    txt(s, title, 1.27, y, 3.55, .45, 23, INK, True)
    txt(s, body, 1.27, y+.57, 3.60, .65, 15.5, MUTED)
picture(s, 'board.png', 5.18, 2.12, 7.45, 4.19, crop=(260, 515, 1180, 900))
txt(s, 'Actual local UI · captured 27 Nov 2026', 5.20, 6.49, 7.1, .24, 11, MUTED)
note(s, 'Live demonstration', '01:15–03:30（135秒）',
     'We are using two independent signed-in sessions. First, I add a decision to the document. The peer receives it and adds a follow-up; we can also see the remote caret. Now I create a task with an owner and due date. The peer edits it, and I move it to Done. A refresh retains the board state. Finally, the owner changes the peer to viewer. The existing session stops accepting writes, and a refresh confirms read-only access.',
     '1:15–1:50 文档35秒；1:50–3:05 看板75秒；3:05–3:30 降权25秒。已预登录，不展示密码。两个普通标签页共享 localStorage，必须使用独立会话。新增临时卡→改标题→拖到Done→刷新→确认删除临时卡；已有三张种子卡保留。降权最后做，不要求现场恢复。拖动卡住则“编辑→所属列”完成同一任务；单步故障超过10秒切备份截图并说明。',
     '这里是两个独立登录的会话。我先在文档中补一条决定，对方收到后再补一句，远端光标也能看到。随后创建一张有负责人和日期的卡片，由对方编辑，再移入 Done。刷新后内容和位置保留。最后把协作者降为只读，已有连接停止编辑，刷新后仍是只读。')

# 4 — Evaluation
s = slide('04 / Evaluation & limits', 'Evidence for the prototype we are showing.', 4, '03:30–04:30')
for i, (n, label) in enumerate([('63', 'Backend JUnit'), ('35', 'Board browser checks'), ('32', 'Editor / API / AI*'), ('20', 'Permission checks')]):
    x = .66 + 3.20 * i
    box(s, x, 2.09, 3.00, 1.43, WHITE, radius=True)
    txt(s, n, x+.20, 2.22, 2.58, .69, 41, TEAL, True)
    txt(s, label, x+.20, 3.02, 2.61, .30, 15, MUTED)
tag(s, '27 Nov: 13 default-stack demo checks passed', .67, 3.91, 7.16)
txt(s, 'What passed', .68, 4.57, 5.9, .42, 23, INK, True)
txt(s, 'Two-way sync, card CRUD and drag,\nreload retention, and role demotion.\nNo uncaught page errors in this run.', .68, 5.16, 5.62, 1.30, 19, MUTED)
txt(s, 'What these checks do not establish', 7.07, 4.57, 5.65, .42, 22, INK, True)
txt(s, 'Real AI usefulness or generation quality.\nCross-device latency or production load.\nCrash durability or human IME acceptance.', 7.07, 5.16, 5.60, 1.30, 18, MUTED)
txt(s, '29 Nov regression · *32 checks use a model stub. Separately: 4 real-provider requests / 5 checks. Categories overlap.', .68, 6.65, 11.9, .22, 10.5, MUTED)
note(s, 'Evaluation and limits', '03:30–04:30（60秒）',
     'On 29 November, 63 backend tests, 35 board checks, 32 editor, API and AI checks, and 20 permission checks passed. These categories overlap. Two-session concurrent editing also converged after reload. The 13 default-stack demo checks are from 27 November. Separately, four real-provider project requests passed five integration checks on 29 November. The 32-check suite uses a model stub. These results support the integration paths; they do not establish model quality, time savings, cross-device latency, production load or crash durability.',
     '当前63/35/32/20与双端并发是11/29未提交工作区实测；19项前端和3项peer另有记录。13项默认端口证据及界面截图保留11/27日期。4次真实项目调用属于11/29稍早API批次，随后增加3项流式限时/取消测试达到63；没有对最终代码再次付费调用。不要相加当独立样本，不引用历史毫秒数作为当前跨设备性能。',
     '11月29日本地回归通过后端63项、看板35项、编辑器/API/AI32项和权限20项，双端并发刷新后也收敛，类别交叉不能相加。13项默认栈演示检查来自11月27日。同日另有4次真实供应商请求完成5项链路检查；32项套件使用模型桩。它们证明接入链路，尚未证明模型质量、节时、跨设备性能或崩溃恢复。')

# 5 — Close
s = slide('05 / Takeaway & next steps', 'A working local collaboration loop.', 5, '04:30–05:00')
txt(s, 'Discuss together.\nTrack the next action.\nControl who can change it.', .68, 2.11, 11.9, 2.23, 35, TEAL, True)
box(s, .68, 4.92, 11.94, 1.28, WHITE, radius=True)
txt(s, 'Before final hand-in', .91, 5.12, 3.25, .40, 21, INK, True)
txt(s, 'Human rehearsal + review  ·  Final report / process evidence\nReal AI evaluation remains open', 4.30, 5.14, 7.9, .77, 18, MUTED)
txt(s, 'Questions', .70, 6.49, 9.3, .35, 19, INK, True)
note(s, 'Takeaway and next steps', '04:30–05:00（30秒）',
     'The result is a working local loop from shared discussion to visible tasks, with enforced access roles. The core demo is ready on this machine. The report and presentation have been updated for the first of December. Human rehearsal, member review and missing process records remain open. We also need a real evaluation before claiming AI benefits. Thank you. We are ready for questions.',
     '05:00结束主展示。Q&A仅在被问到时进入第6–10页。剩余2分钟问答、1分钟换场属于通知安排，不计入5分钟。',
     '目前已经形成共享讨论、任务跟踪和资源权限的本地闭环，这台电脑可以演示核心流程。报告和展示材料已按12月1日提交更新；仍需真人彩排、成员评审及缺少的过程记录。如果宣称AI收益，还需要真实评估。谢谢，下面欢迎提问。')

# 6–8 — Offline evidence, explicitly not live
for idx, title, name, detail, crop in [
    (6, 'Shared document · captured local UI', 'document.png', 'Two sessions, remote caret and shared rich text.', (190, 300, 1250, 755)),
    (7, 'Task board · captured local UI', 'board.png', 'Three retained seed cards; temporary demo card was deleted.', (260, 515, 1180, 900)),
    (8, 'Permission change · captured local UI', 'members.png', 'Owner changes the peer to viewer; the peer is revalidated.', (410, 218, 1030, 681))]:
    s = slide('Backup / offline evidence', title, idx, backup=True)
    tag(s, 'SCREENSHOT · 27 NOV 2026 · NOT A LIVE VIEW', .67, 1.78, 6.95)
    if idx == 8:
        picture(s, name, .72, 2.37, 5.55, 4.13, crop=crop)
        picture(s, 'readonly.png', 6.68, 2.37, 5.93, 2.13, crop=(260, 210, 1180, 450))
        txt(s, 'Existing peer session → read-only\nReload → still read-only\nWrite attempts → denied', 6.83, 4.89, 5.64, 1.20, 21, MUTED)
    else:
        picture(s, name, .72, 2.37, 11.90, 4.13, crop=crop)
    txt(s, detail, .74, 6.64, 11.7, .23, 11, MUTED)
    note(s, title, '备用，不进入5分钟默认流程',
         'This is a captured local verification screen from 27 November, not a live view. It records the state used to prepare the presentation.',
         '现场失败超过10秒时使用；明确告诉老师这是11/27的实测截图，不能称为当前实时连接或录像。可打开原始PNG放大。',
         '这是11月27日的本地验证截图，用来说明已验证的界面和状态；当前展示的是离线备份。')

# 9 — AI boundaries
s = slide('Backup / AI scope', 'AI integration is implemented; quality is unmeasured.', 9, backup=True)
for x, title, body in [(.68, 'Validated integration paths',
                      'Real API: preview, confirm / cancel\nReal API: source-linked task import\nStub: virtual peer direct-write'),
                     (7.02, 'Still open',
                      'Real-provider quality / benefit evaluation\nIndependent restricted AI identity\nGeneration-time revoke / durability edges')]:
    box(s, x, 2.23, 5.64, 2.91, WHITE, radius=True)
    txt(s, title, x+.24, 2.50, 5.16, .76, 22, TEAL if x < 1 else AMBER, True)
    txt(s, body, x+.24, 3.55, 5.15, 1.37, 19, MUTED)
txt(s, '29 Nov: 4 real-provider project requests passed 5 checks. Generation quality remains unmeasured.\nThe peer reuses the owner token. REST tasks and the Yjs board are separate stores.', .71, 5.72, 11.8, .92, 18, MUTED)
note(s, 'AI scope', '仅问答使用',
     'Four real-provider project requests passed five checks on 29 November: summary, preview cancellation, confirmed append with peer reload, and source-linked task import. Virtual peer direct-write remains supported by stub evidence. We have not measured real provider quality or benefits. The peer reuses the owner token; REST tasks and the shared board remain separate.',
     '本机已接入现有供应商，不投影凭据。可选AI展示用30秒替换看板时间，不额外叠加；网络超过10秒转11/29真实截图。若问提效、准确率或独立机器人身份，按本页边界回答。',
     '11月29日4次真实项目请求完成摘要、取消、确认后双端同步刷新和带来源任务导入等5项检查；虚拟peer直接写入仍为模拟证据。真实质量、提效和独立受限身份尚未验收，REST待办与Yjs看板没有自动互通。')

# 10 — Technical Q&A and evidence navigation
s = slide('Backup / Questions & evidence', 'Four answers we can defend.', 10, backup=True)
rows = [
    ('Why Yjs?', 'Shared document / board state can converge across concurrent clients.'),
    ('Where is access enforced?', 'Spring membership checks + collaboration authorization and rechecks.'),
    ('How fast is revocation?', 'Per-message and ~1-second idle checks have timing boundaries.'),
    ('What does reload prove?', 'The observed reload case; sync ACK is not SQLite flush.')]
for i, (question, answer) in enumerate(rows):
    y = 2.10 + i * .94
    box(s, .68, y, 11.94, .78, WHITE, radius=True)
    txt(s, question, .88, y+.17, 3.30, .42, 18, TEAL, True)
    txt(s, answer, 4.24, y+.18, 8.13, .46, 16, MUTED)
txt(s, 'Evidence: docs/05-evaluation/evidence/2026-11-29-submission/ and 2026-11-29-codex-api/\nScreenshots / default demo: docs/05-evaluation/evidence/2026-11-27-presentation/', .72, 6.17, 11.85, .60, 12, MUTED)
note(s, 'Questions and evidence', '仅问答使用',
     'Yjs supports convergence of shared client state. Authorization is enforced by backend membership checks and collaboration rechecks. Role change has detection latency and in-flight timing boundaries. A successful refresh does not establish crash durability, and a synchronization acknowledgement is not a database flush.',
     '证据目录和原始JSON均随仓库交付。历史性能实验如被问起，只能说11/21同机回环标记实验，不能说当前跨设备/DOM延迟。',
     'Yjs负责客户端共享状态的收敛，权限由业务接口和协同服务重新校验。撤权存在检测与在途时序边界，刷新成功不等于崩溃恢复，也不能把同步确认当作数据库落盘。')

prs.save(PPTX)
body = ['# 12月1日展示讲稿与幻灯片说明', '',
        '准备日期：2026-11-27；内容更新：2026-11-29。英文幻灯片，内置中文讲稿、英文口播和操作备注。两种口播任选一种，不重复翻译。', '',
        '**最新通知：2026-12-01（周二）09:30–12:20，AC5-515；每组5分钟展示与演示、2分钟问答、1分钟换场。** 本组具体时段仍须查邮件附件；本材料不推断发言语言或全员发言要求。', '',
        '默认只展示第1–5页，共300秒；第6–10页为问答/故障时的离线备份，不自动播放。', '',
        '[可编辑PPTX](presentation-2026-12-01.pptx) · [离线PDF](presentation-2026-12-01.pdf) · [详细演示流程](demo-runbook-2026-12-01.md)', '']
for n in notes:
    body.extend([f'## 第{n["slide"]}页：{n["title"]}', '', f'时间：{n["timing"]}', '',
                 '**英文口播**', '', n['english'], '', '**中文口播**', '', n['chinese'], '',
                 '**操作备注**', '', n['actions'], ''])
body.extend(['## 证据与版本', '',
             '- 11/29回归：[原始检查与哈希](../05-evaluation/evidence/2026-11-29-submission/README.md)。HEAD 693f2b4 + 工作区；后端63、前端19、peer3、启动器5、看板35、编辑器/API/模拟AI32、权限20，以及双端并发通过；本轮无新增付费调用或性能样本。',
             '- 真实AI：[11/29 API证据](../05-evaluation/evidence/2026-11-29-codex-api/README.md)，4次真实项目调用完成5项检查；随后新增流式限时/取消测试，没有重复付费验证。质量/节时仍未评估。',
             '- 默认端口演示：[11/27的13项检查](../05-evaluation/evidence/2026-11-27-presentation/demo-check.json)。截图均保留11/27实际日期。',
             '- [成员贡献与身份](../04-process/contributions.md)：B韩文健72611010，E朱门第72610208；Capybaza实名映射待确认，不直接归为朱门第。',
             '- 教师最终通知：12月1日23:59（北京时间UTC+8）前，每组一人向Canvas的Mini-project Report and Source Code上传一份PDF；首页须有GitHub链接及完整身份信息。见[通知核对](submission-notice-2026-11-29.md)。本组展示场次仍待查附件。',
             '- 没有录像、真人彩排或组员批准；本地脚本和导出成功不能替代这些记录。', '',
             '重建PPTX：`python scripts/build-presentation.py`（需要 python-pptx、Pillow）。PDF由本机PowerPoint另行导出。', ''])
(OUT / 'presentation-2026-12-01.md').write_text('\n'.join(body), encoding='utf-8')
(OUT / 'validation' / 'presentation-2026-12-01-structure.json').write_text(json.dumps({
    'slides': len(prs.slides), 'mainSlides': 5, 'backupSlides': 5,
    'mainDurationsSeconds': [30, 45, 135, 60, 30], 'totalMainSeconds': 300,
    'notesSlides': len(notes), 'screenshots': 'Actual default local stack, 2026-11-27',
    'editable': 'Text, diagrams and cards use native PowerPoint shapes; app screenshots are raster.',
    'humanRehearsal': 'not performed'}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(PPTX)
print(f'{len(prs.slides)} slides; 5 main / 5 backup; 300 seconds; bilingual notes embedded.')
