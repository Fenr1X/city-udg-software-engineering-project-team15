"""Build the editable five-minute deck and bilingual presenter cues.

Requires python-pptx and Pillow. Uses local evidence only. PDF export is separate.
Edit the deliverable JSON for cue text; all cue formats share that source.
"""
from html import escape
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile
import argparse
import json

from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.xmlchemy import OxmlElement
from pptx.util import Inches, Pt

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/06-deliverables'
VALID = OUT / 'validation/presentation-nfr-2026-11-30'
EVIDENCE = ROOT / 'docs/05-evaluation/evidence/2026-11-27-presentation'
PPTX = OUT / 'presentation-2026-12-01.pptx'
CUE_SOURCE = OUT / 'presentation-cues-2026-12-01.json'
REPO = 'https://github.com/Fenr1X/city-udg-software-engineering-project-team15'
CI = REPO + '/actions/runs/46251519065'
DATA = json.loads(CUE_SOURCE.read_text(encoding='utf-8'))
parser = argparse.ArgumentParser(description=__doc__)
update_mode = parser.add_mutually_exclusive_group()
update_mode.add_argument('--slide4-only', action='store_true',
                         help='Preserve the current deck except slide 4 and notes 3–4; refresh cue files.')
update_mode.add_argument('--slide5-only', action='store_true',
                         help='Preserve the current deck except slide 5 and its notes; refresh cue files.')
update_mode.add_argument('--notes-only', type=int, choices=range(1, 11), metavar='SLIDE',
                         help='Update only the selected slide speaker notes; refresh cue files.')
parser.add_argument('--target', type=Path,
                    help='Existing PPTX to update; requires a partial-update mode.')
ARGS = parser.parse_args()
if ARGS.target:
    if not (ARGS.slide4_only or ARGS.slide5_only or ARGS.notes_only):
        parser.error('--target requires a partial-update mode')
    PPTX = ARGS.target.resolve()
assert [n['slide'] for n in DATA['slides']] == list(range(1, 11))
assert sum(DATA['mainDurationsSeconds']) == 300
VALID.mkdir(parents=True, exist_ok=True)
BG, INK, MUTED = 'F5F4EF', '162A37', '5B6C76'
TEAL, WHITE, LINE, PALE, AMBER = '007D79', 'FFFFFF', 'D8DFDF', 'E5F1ED', '9B5F1B'
prs = Presentation()
prs.slide_width, prs.slide_height = Inches(13.333333), Inches(7.5)
prs.core_properties.title = 'DevCollab | Team15 | 1 December 2026'
prs.core_properties.subject = 'Five-minute presentation; bilingual presenter cues'
prs.core_properties.author = 'Team15 — prepared with coding-agent assistance; owner review pending'
prs.core_properties.keywords = 'DevCollab, Team15, collaboration, Kanban, local prototype'


def rgb(color):
    return RGBColor.from_string(color)


def box(s, x, y, w, h, fill=WHITE, border=None, radius=False):
    shape = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE,
                               Inches(x), Inches(y), Inches(w), Inches(h))
    shape.fill.solid()
    shape.fill.fore_color.rgb = rgb(fill)
    if border:
        shape.line.color.rgb = rgb(border)
        shape.line.width = Pt(.75)
    else:
        shape.line.fill.background()
    shape._element.spPr.append(OxmlElement('a:effectLst'))
    if radius:
        shape.adjustments[0] = .08
    return shape


def txt(s, text, x, y, w, h, size=20, color=INK, bold=False, link=None):
    shape = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    frame = shape.text_frame
    frame.clear()
    frame.word_wrap = True
    frame.margin_left = frame.margin_right = 0
    frame.margin_top = frame.margin_bottom = 0
    for i, line in enumerate(text.split('\n')):
        p = frame.paragraphs[0] if i == 0 else frame.add_paragraph()
        p.text = line
        p.font.name, p.font.size = 'Segoe UI', Pt(size)
        p.font.bold, p.font.color.rgb = bold, rgb(color)
        p.space_after, p.line_spacing = Pt(8), 1.08
    if link:
        # A shape action preserves contrast; a run link gets Office theme blue.
        shape.click_action.hyperlink.address = link
    return shape


def tag(s, text, x, y, w, fill=PALE, color=TEAL):
    box(s, x, y, w, .35, fill, radius=True)
    txt(s, text, x+.12, y+.05, w-.24, .25, 10.5, color, True)


def arrow(s, x, y, w=.5):
    a = s.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, Inches(x), Inches(y), Inches(w), Inches(.19))
    a.fill.solid()
    a.fill.fore_color.rgb = rgb(TEAL)
    a.line.fill.background()
    a._element.spPr.append(OxmlElement('a:effectLst'))


def picture(s, name, x, y, w, h, crop=None):
    source = EVIDENCE / name
    if crop:
        target = VALID / ('pre-' + name)
        with Image.open(source) as im:
            im.crop(crop).save(target)
        source = target
    with Image.open(source) as im:
        iw, ih = im.size
    scale = min(w / iw, h / ih)
    pw, ph = iw * scale, ih * scale
    box(s, x-.06, y-.06, w+.12, h+.12, WHITE, LINE, True)
    s.shapes.add_picture(str(source), Inches(x+(w-pw)/2), Inches(y+(h-ph)/2),
                        width=Inches(pw), height=Inches(ph))


def add_notes(s, cue):
    lines = [f'{cue["slide"]:02d} | {cue["titleZh"]} / {cue["title"]}',
             f'时间 / TIME: {cue["timing"]}', f'速记 / ANCHOR: {cue["anchor"]}',
             '选一种语言讲 / Speak in ONE language.', '', 'ENGLISH CUES']
    for beat in cue['beats']:
        lines.extend([f'[{beat["clock"]}] {beat["english"]}', ''])
    lines.append('中文提词')
    for beat in cue['beats']:
        lines.extend([f'[{beat["clock"]}] {beat["chinese"]}', ''])
    lines.append('操作 / STAGE DIRECTIONS — 不朗读 / NOT SPOKEN')
    for beat in cue['beats']:
        lines.append(f'[{beat["clock"]}] {beat["action"]}')
    lines.extend(['', '提醒 / REMINDERS', *cue['stageNotes']])
    frame = s.notes_slide.notes_text_frame
    frame.text = '\n'.join(lines)
    for p in frame.paragraphs:
        p.font.name, p.font.size = 'Microsoft YaHei', Pt(14)
        p.space_after = Pt(5)
        if p.text in ('ENGLISH CUES', '中文提词', '操作 / STAGE DIRECTIONS — 不朗读 / NOT SPOKEN', '提醒 / REMINDERS'):
            p.font.bold = True


def slide(section, title, index, time='', backup=False):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    s.background.fill.solid()
    s.background.fill.fore_color.rgb = rgb(BG)
    if backup:
        s._element.set('show', '0')
    box(s, .65, .38, .44, .055, TEAL)
    txt(s, section.upper(), 1.20, .30, 11.4, .25, 11, TEAL, True)
    txt(s, title, .65, .88, 12.0, .85, 31, INK, True)
    box(s, .65, 7.02, 12.02, .012, LINE)
    txt(s, 'TEAM 15  /  DEVCOLLAB  /  01 DEC 2026', .67, 7.14, 7.8, .20, 9, MUTED)
    label = f'BACKUP  {index-5:02}' if backup else f'{time}  |  {index:02} / 05'
    txt(s, label, 9.39, 7.13, 3.27, .22, 9.5, MUTED)
    if not backup:
        for i in range(5):
            box(s, 9.4+i*.65, 6.91, .52, .035, TEAL if i < index else LINE)
    add_notes(s, DATA['slides'][index-1])
    return s


# Main story: problem → architecture → workflow → NFRs → sprint overview.
s = slide('01 / Problem & objective', 'From discussion to done.', 1, '00:00–00:30')
txt(s, 'DevCollab', .66, 2.03, 10, .83, 49, TEAL, True)
txt(s, 'A shared workspace for small software teams.', .68, 3.02, 11.9, .55, 25)
for x, n, title, body in [
    (.68, '01', 'Scattered decisions', 'Notes lose the context\nbehind the next action.'),
    (4.76, '02', 'Task follow-through', 'Actions need owners,\nstatus and due dates.'),
    (8.84, '03', 'Changing access', 'Shared work needs\nclear editing permissions.')]:
    box(s, x, 4.12, 3.81, 1.96, WHITE, LINE, True)
    txt(s, n, x+.22, 4.33, .6, .35, 17, TEAL, True)
    txt(s, title, x+.22, 4.83, 3.4, .42, 21, INK, True)
    txt(s, body, x+.22, 5.35, 3.36, .64, 16, MUTED)
tag(s, 'Shared editing  →  Visible tasks  →  Controlled access', .68, 6.33, 8.04)

s = slide('02 / Architecture & team contribution', 'Two paths. One shared workspace.', 2, '00:30–01:15')
txt(s, 'SHARED STATE', .68, 1.87, 8, .25, 11, TEAL, True)
for x, w, title, body in [(.68, 3.62, 'Vue + Tiptap + Yjs', 'Document and board state'),
                          (5.04, 3.20, 'Hocuspocus', 'Synchronization over WebSocket'),
                          (9.05, 3.60, 'SQLite', 'Persisted shared state')]:
    box(s, x, 2.25, w, 1.05, WHITE, LINE, True)
    txt(s, title, x+.18, 2.44, w-.36, .38, 21, TEAL, True)
    txt(s, body, x+.18, 2.93, w-.36, .26, 13, MUTED)
arrow(s, 4.40, 2.68)
arrow(s, 8.42, 2.68)
txt(s, 'BUSINESS & ACCESS', .68, 3.65, 8, .25, 11, TEAL, True)
txt(s, 'Accounts, resources\nand membership', .68, 4.07, 3.59, .74, 20, MUTED)
for x, w, title, body in [(5.04, 3.20, 'Spring Boot', 'Authorization + REST APIs'),
                          (9.05, 3.60, 'H2 · local profile', 'Business data and roles')]:
    box(s, x, 4.01, w, 1.05, PALE, radius=True)
    txt(s, title, x+.18, 4.19, w-.36, .38, 21, INK, True)
    txt(s, body, x+.18, 4.69, w-.36, .26, 13, MUTED)
arrow(s, 4.40, 4.44)
arrow(s, 8.42, 4.44)
txt(s, 'SIX WORKSTREAMS  /  AUTHOR HISTORY RETAINED', .68, 5.45, 12, .30, 12, INK, True)
for row, values in enumerate([
    ['A · Workspace / login', 'B · Authentication / security', 'C · Editor / integration'],
    ['D · APIs / gateway', 'Git: Capybaza · CRDT / AI peer', 'F · Board / evaluation']]):
    for col, value in enumerate(values):
        txt(s, value, .68+4.08*col, 5.99+.43*row, 3.99, .32, 14, MUTED)

s = slide('03 / Live demonstration', 'Edit. Track. Control access.', 3, '01:15–03:30')
tag(s, '2 INDEPENDENT SIGNED-IN SESSIONS', .68, 1.83, 5.20)
for y, number, title, duration, body in [
    (2.52, '01', 'Edit together', '35 s', 'Shared text + remote caret'),
    (3.83, '02', 'Manage a task', '75 s', 'Create → edit → move\nRefresh → delete'),
    (5.27, '03', 'Change board access', '25 s', 'Owner changes peer to viewer')]:
    tag(s, number, .68, y+.025, .55, TEAL, WHITE)
    txt(s, title, 1.43, y, 3.52, .42, 21, INK, True)
    txt(s, duration, 1.43, y+.48, .65, .28, 13, TEAL, True)
    txt(s, body, 2.14, y+.47, 2.79, .78, 14, MUTED)
picture(s, 'board.png', 5.36, 2.44, 7.23, 3.89, (260, 515, 1180, 900))
txt(s, 'Recorded UI · 27 Nov 2026   /   Live workflow opens in the app', 5.37, 6.50, 7.21, .27, 10.5, MUTED)

s = slide('04 / Non-functional requirements', 'Fast collaboration. Controlled access.', 4, '03:30–04:30')
for x, label, title, target, design, rationale in [
    (.68, 'NFR 01 / PERFORMANCE', 'Real-time sync & convergence',
     'P95 < 500 ms\nConcurrent clients converge',
     'Yjs CRDT + Hocuspocus WebSocket',
     'Merge concurrent edits without serial locks;\nreuse Yjs instead of custom OT.'),
    (6.83, 'NFR 02 / SECURITY', 'Consistent access control',
     'Non-members denied · viewers cannot write\nRole changes invalidate existing write access',
     'Spring roles + REST / WebSocket checks',
     'One server-side membership source;\nrecheck messages and idle connections.')]:
    box(s, x, 1.96, 5.82, 4.51, WHITE, LINE, True)
    tag(s, label, x+.22, 2.17, 3.47)
    txt(s, title, x+.22, 2.73, 5.38, .45, 22, INK, True)
    txt(s, 'REQUIREMENT', x+.22, 3.39, 5.38, .23, 10.5, TEAL, True)
    txt(s, target, x+.22, 3.76, 5.38, .76, 17, INK)
    txt(s, 'DESIGN & RATIONALE', x+.22, 4.76, 5.38, .23, 10.5, TEAL, True)
    txt(s, design, x+.22, 5.12, 5.38, .36, 17, INK, True)
    txt(s, rationale, x+.22, 5.66, 5.38, .65, 15.5, MUTED)
txt(s, 'Performance target applies to measured local workloads. Revocation includes detection and in-flight boundaries.',
    .70, 6.65, 11.95, .25, 11, MUTED)

s = slide('05 / Sprint overview', 'Three sprints. One integrated workspace.', 5, '04:30–05:00')
for x, number, weeks, title, body, outcome in [
    (.68, 'SPRINT 1', 'WEEKS 2–5', 'Foundation',
     'Vue frontend scaffold\nRich-text editor\nLogin & board UI prototypes', 'MODULE PROTOTYPES'),
    (4.76, 'SPRINT 2', 'WEEKS 6–9', 'Core services',
     'Authentication & roles\nDocument & member APIs\nBoard sync & AI gateway', 'SERVICE MODULES'),
    (8.84, 'SPRINT 3', 'WEEKS 10–13', 'Integration',
     'Full-stack collaboration\nAI workflow & usability fixes\nRegression & demo materials', 'INTEGRATED LOCAL PROTOTYPE')]:
    box(s, x, 2.08, 3.81, 3.34, WHITE, LINE, True)
    tag(s, number, x+.22, 2.30, 1.36)
    txt(s, weeks, x+1.90, 2.37, 1.69, .24, 10.5, MUTED, True)
    txt(s, title, x+.22, 2.94, 3.37, .45, 25, INK, True)
    txt(s, body, x+.22, 3.65, 3.37, 1.19, 16.5, MUTED)
    box(s, x+.22, 4.97, 3.37, .012, LINE)
    txt(s, outcome, x+.22, 5.13, 3.37, .20, 10, TEAL, True)
box(s, .68, 5.78, 11.95, .82, INK, radius=True)
txt(s, 'Source · history · evidence', .93, 5.95, 5.20, .30, 18, WHITE, True, link=REPO)
txt(s, 'GitHub / Fenr1X / Team15', .94, 6.33, 7.50, .18, 10, 'BFD8D7', link=REPO)
txt(s, 'Questions  →', 9.80, 6.00, 2.55, .36, 21, WHITE, True)

for idx, title, name, detail, crop in [
    (6, 'Shared document · recorded evidence', 'document.png', 'Shared text and a named remote caret. Process checks are archived separately.', (190, 300, 1250, 755)),
    (7, 'Task board · recorded evidence', 'board.png', 'Three seed cards remain after the temporary demo card was removed.', (260, 515, 1180, 900)),
    (8, 'Board permissions · recorded evidence', 'members.png', 'The role change applies to this board resource; the document has its own membership.', (410, 218, 1030, 681))]:
    s = slide('Backup / recorded local evidence', title, idx, backup=True)
    tag(s, 'SCREENSHOT · 27 NOV 2026 · OFFLINE FALLBACK', .68, 1.83, 7.41)
    if idx == 8:
        picture(s, name, .74, 2.43, 5.49, 4.02, crop)
        picture(s, 'readonly.png', 6.69, 2.43, 5.90, 2.12, (260, 210, 1180, 450))
        txt(s, 'Existing session → read-only\nAfter refresh → still read-only\nWrite checks → denied', 6.84, 4.99, 5.64, 1.20, 20, MUTED)
    else:
        picture(s, name, .74, 2.43, 11.85, 4.02, crop)
    txt(s, detail, .75, 6.65, 11.84, .23, 11, MUTED)

s = slide('Backup / AI scope', 'AI integration checked; benefits unmeasured.', 9, backup=True)
for x, title, body, color in [
    (.68, 'Validated paths', 'Real API: summary + preview\nReal API: confirm / cancel\nReal API: source-linked task import\nStub: virtual peer direct-write', TEAL),
    (7.02, 'Open evaluation', 'Real-provider quality and benefits\nSeparate restricted AI identity\nGeneration-time revoke boundaries\nCrash durability', AMBER)]:
    box(s, x, 2.28, 5.61, 3.10, WHITE, LINE, True)
    txt(s, title, x+.24, 2.55, 5.12, .43, 23, color, True)
    txt(s, body, x+.24, 3.30, 5.12, 1.70, 18, MUTED)
txt(s, '29 Nov, earlier batch: 4 real-provider requests / 5 integration checks.\nThe AI peer reuses the owner token. REST tasks and the shared board are separate stores.', .72, 5.93, 11.88, .72, 16, MUTED)

s = slide('Backup / technical questions', 'Four questions. Traceable answers.', 10, backup=True)
for i, (q, a) in enumerate([
    ('Why Yjs?', 'Merge shared state across concurrent clients.'),
    ('Where is access enforced?', 'Spring membership + collaboration authorization and rechecks.'),
    ('How fast is revocation?', 'Per-message + ~1-second idle rechecks; timing boundaries remain.'),
    ('Does refresh prove durability?', 'The observed reload case; sync ACK is not SQLite flush.')]):
    y = 2.16+.92*i
    box(s, .68, y, 11.95, .75, WHITE, LINE, True)
    txt(s, q, .88, y+.17, 3.62, .42, 17, TEAL, True)
    txt(s, a, 4.63, y+.18, 7.75, .43, 15.5, MUTED)
txt(s, 'EVIDENCE IN THE REPOSITORY', .73, 6.16, 11.8, .27, 12, TEAL, True, link=REPO+'/tree/codex/team-integration-20261127/docs/05-evaluation/evidence')
txt(s, '29 Nov: regression + earlier real API checks   /   27 Nov: default-stack demonstration + screenshots', .73, 6.57, 11.8, .25, 11.5, MUTED)
if ARGS.slide4_only or ARGS.slide5_only or ARGS.notes_only:
    # Replace only the requested parts, including notes-only updates.
    # Retain every other ZIP part, including existing manual edits and metadata.
    generated = BytesIO()
    prs.save(generated)
    generated.seek(0)
    original = PPTX.read_bytes()
    if ARGS.notes_only:
        changed_parts = {f'ppt/notesSlides/notesSlide{ARGS.notes_only}.xml'}
    elif ARGS.slide5_only:
        changed_parts = {'ppt/slides/slide5.xml', 'ppt/slides/_rels/slide5.xml.rels',
                         'ppt/notesSlides/notesSlide5.xml'}
    else:
        changed_parts = {'ppt/slides/slide4.xml', 'ppt/slides/_rels/slide4.xml.rels',
                         'ppt/notesSlides/notesSlide3.xml', 'ppt/notesSlides/notesSlide4.xml'}
    merged = BytesIO()
    with ZipFile(BytesIO(original)) as current, ZipFile(generated) as fresh, ZipFile(merged, 'w') as target:
        if not changed_parts.issubset(current.namelist()) or not changed_parts.issubset(fresh.namelist()):
            raise ValueError('The selected slide or notes parts are missing; the deck was not changed.')
        for entry in current.infolist():
            target.writestr(entry, fresh.read(entry.filename) if entry.filename in changed_parts
                            else current.read(entry.filename))
    PPTX.write_bytes(merged.getvalue())
else:
    prs.save(PPTX)

body = ['# 12月1日展示：中英双语演讲者提词', '',
        '更新：2026-12-01。第4页为两项非功能需求及其设计理由，第5页为三个Sprint的工作介绍。前5页主展示共300秒，后5页隐藏备用。中英口播任选一种，不逐句重复翻译；方括号时间和操作说明不朗读。', '',
        '**展示安排：2026-12-01（周二）09:30–12:20，AC5-515；5分钟展示与演示＋2分钟问答＋1分钟换场。** 本组时段仍需查邮件附件，语言及全员发言要求未明确。', '',
        '[含有声演示视频PPTX](presentation-2026-12-01-with-video.pptx) · [原版PPTX（已内嵌全部提词）](presentation-2026-12-01.pptx) · [主屏PDF](presentation-2026-12-01.pdf) · [离线大字提词页](presenter-cues-2026-12-01.html) · [详细演示流程](demo-runbook-2026-12-01.md)', '',
        '## 怎样打开演讲者模式', '',
        '1. 用桌面版PowerPoint打开PPTX，在“幻灯片放映”勾选“使用演讲者视图”。投影使用扩展桌面；投影显示幻灯片，电脑显示备注和下一页。上台前核对屏幕方向。',
        '2. 按F5从头开始，或Shift+F5从当前页开始。放映中可右键选择“显示演讲者视图”；单屏可在放映中尝试Alt+F5，具体取决于PowerPoint版本。',
        '3. 如备注被折叠，在编辑视图点底部“备注”；演讲者视图中可调备注字号和滚动。PDF只导出主屏，不含演讲者提词。',
        '4. 演示应用时可把大字提词页留在讲者屏幕或第二台设备，选择中文/English/双语；它不会控制PPT，也不会访问项目账号或API。只在大字提词页有焦点时，方向键切页；空格暂停/继续计时。',
        '5. PPT第6–10页隐藏，正常放映只走1–5页；需要备用时，在PPT放映中输入6/7/8/9/10再回车。解释后输入4或5回车，继续主流程或问答。PDF仍保留全部10页。', '',
        '## 五分钟速记', '',
        '| 页 | 累计时间 | 关键词 |', '| --- | --- | --- |',
        '| 1 | 00:00–00:30 | 问题：分散 → 一个工作区 |',
        '| 2 | 00:30–01:15 | 两条路径：协作状态 / 业务权限 |',
        '| 3 | 01:15–03:30 | 登录与文档/AI45秒 → 邀请协作30秒 → 文档只读15秒 → 看板45秒 |',
        '| 4 | 03:30–04:30 | 同步P95 <500ms与收敛；REST/WS统一权限及持续复验 |',
        '| 5 | 04:30–05:00 | Sprint 1 基础原型 → Sprint 2 服务模块 → Sprint 3 集成、验证与演示材料；Questions |', '',
        '应用演示超过10秒仍未恢复，使用第6–7页离线截图并说明日期；备用解释替代原演示时间，不延长五分钟。AI在文档环节介绍功能及已生成的backlog，详细技术问答见第9页。第8页为旧看板权限证据，与本次文档只读演示的资源不同。', '']
for cue in DATA['slides']:
    body.extend([f'## 第{cue["slide"]}页：{cue["titleZh"]} / {cue["title"]}', '',
                 f'**时间：{cue["timing"]}**', '', f'速记：{cue["anchor"]}', '', '### English cues', ''])
    for beat in cue['beats']:
        body.extend([f'**[{beat["clock"]}]** {beat["english"]}', ''])
    body.extend(['### 中文提词', ''])
    for beat in cue['beats']:
        body.extend([f'**[{beat["clock"]}]** {beat["chinese"]}', ''])
    body.extend(['### 操作提示（不朗读）', ''])
    for beat in cue['beats']:
        body.append(f'- **{beat["clock"]}** {beat["action"]}')
    body.extend(['', '提醒：', ''])
    body.extend('- '+item for item in cue['stageNotes'])
    body.append('')
body.extend(['## 证据与版本', '',
             '- 第5页于12/1改为Sprint工作介绍，依据[Sprint 1](../04-process/sprint-plans/sprint1.md)、[Sprint 2](../04-process/sprint-plans/sprint2.md)、[Sprint 3](../04-process/sprint-plans/sprint3.md)及[团队工作记录](../04-process/team-work-log.md)；区分模块开发与后续集成，不把阶段介绍作为全项验收证明。',
             '- 第4页已于11/30替换为[非功能需求及架构理由](../02-requirements/nfr-architecture.md)，性能目标为P95 <500ms及状态收敛，安全目标为REST/WS统一授权。下列测试与CI均为历史证据，不是本次改稿的新测试结果。',
             '- [11/29本地回归与源文件哈希](../05-evaluation/evidence/2026-11-29-submission/README.md)：基于693f2b4之后的工作树，产品改动已随9851e7b发布。后端63、前端19、peer3、启动器5、看板35、编辑器/API/模型桩32、权限20及并发检查通过；类别交叉，不合计为独立样本。',
             '- [11/29较早真实API证据](../05-evaluation/evidence/2026-11-29-codex-api/README.md)：4次真实请求完成5项集成检查，后续流式限时/取消修复仅用桩回归。质量和节时未评估。',
             '- [11/27默认栈13项检查](../05-evaluation/evidence/2026-11-27-presentation/demo-check.json)：备用截图保留11/27实际日期。',
             f'- [公开GitHub]({REPO})与[已记录的CI]({CI})：73910f7的launcher、frontend、integration三项通过；不是对后续PPT变更的CI结果。',
             '- [成员贡献台账](../04-process/contributions.md)：Capybaza实名映射未确认，不直接归给E。',
             '- 本轮只优化展示材料；未新增真实模型调用、人工评审批准或真人计时彩排。', '',
             '仅更新第5页并保留视频及其他手工编辑：运行 `python scripts/build-presentation.py --slide5-only`，含视频版再运行 `python scripts/build-presentation.py --slide5-only --target docs/06-deliverables/presentation-2026-12-01-with-video.pptx`。完整重建则编辑[presentation-cues-2026-12-01.json](presentation-cues-2026-12-01.json)和生成脚本，运行 `python scripts/build-presentation.py`；完整重建不会保留手工修改或嵌入视频。之后运行 `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/export-presentation.ps1` 导出PDF。请把要保留的提词同步回JSON源。', ''])
(OUT/'presentation-2026-12-01.md').write_text('\n'.join(body), encoding='utf-8')

# Self-contained cues: no network, account data, or automatic slide advance.
sections = []
for cue in DATA['slides']:
    beats = ''.join(
        '<article class="beat"><div class="clock">'+escape(b['clock'])+'</div>'
        '<div class="speech zh" lang="zh-CN">'+escape(b['chinese'])+'</div>'
        '<div class="speech en" lang="en">'+escape(b['english'])+'</div>'
        '<div class="action">操作 · '+escape(b['action'])+'</div></article>' for b in cue['beats'])
    reminders = ''.join('<li>'+escape(x)+'</li>' for x in cue['stageNotes'])
    sections.append(f'<section data-slide="{cue["slide"]}" hidden>'
                    f'<p class="eyebrow">{escape(cue["timing"])}</p>'
                    f'<h1>{cue["slide"]:02d} · {escape(cue["titleZh"])}</h1>'
                    f'<p class="anchor">{escape(cue["anchor"])}</p>{beats}'
                    f'<details><summary>更多提醒 / Reminders</summary><ul>{reminders}</ul></details></section>')
options = ''.join(f'<option value="{n["slide"]-1}">{n["slide"]:02d} · {escape(n["titleZh"])}</option>' for n in DATA['slides'])
html = '''<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>DevCollab · 中英双语提词</title>
<style>
:root{color-scheme:dark;font-family:"Segoe UI","Microsoft YaHei",sans-serif;background:#10232e;color:#edf5f4}
*{box-sizing:border-box}body{margin:0}header{position:sticky;top:0;background:#10232ef5;border-bottom:1px solid #49606a;padding:14px max(20px,calc((100vw - 1120px)/2));z-index:2}
.toolbar{display:flex;gap:10px;align-items:center;flex-wrap:wrap}button,select{font:inherit;color:inherit;background:#203d49;border:1px solid #72909a;border-radius:6px;padding:9px 12px;cursor:pointer}button:focus-visible,select:focus-visible{outline:3px solid #8cdbcb}button:disabled{opacity:.4;cursor:default}
label{display:flex;gap:6px;align-items:center}#timer{font-size:25px;font-variant-numeric:tabular-nums;min-width:72px;color:#8cdbcb}#timer.overtime{color:#ffc27e}.help{font-size:14px;color:#b9cbd0;margin:12px 0 0;line-height:1.6}
main{max-width:1120px;margin:35px auto 80px;padding:0 22px}.eyebrow{color:#8cdbcb;font-size:17px}h1{font-size:clamp(28px,4vw,42px);margin:10px 0}.anchor{color:#c4d6d8;font-size:20px;margin-bottom:28px}.beat{padding:23px 0;border-top:1px solid #3b535e;display:grid;grid-template-columns:150px 1fr 1fr;gap:18px}.clock{font-size:16px;color:#8cdbcb;font-weight:700}.speech{font-size:clamp(23px,2.3vw,30px);line-height:1.6}.action{grid-column:2/-1;color:#c5d5d9;font-size:16px;line-height:1.7;border-left:3px solid #6ea79e;padding-left:13px}.speech:before{display:block;font-size:12px;color:#9fb8bd;margin-bottom:8px}.zh:before{content:"中文"}.en:before{content:"ENGLISH"}
body[data-lang="zh"] .en,body[data-lang="en"] .zh{display:none}body[data-lang="zh"] .beat,body[data-lang="en"] .beat{grid-template-columns:150px 1fr}details{margin-top:26px;color:#bed2d6;line-height:1.8}summary{cursor:pointer}footer{display:flex;justify-content:space-between;gap:16px;margin-top:32px}a{color:#8cdbcb}
@media(max-width:760px){.beat,body[data-lang] .beat{display:block}.clock,.speech,.action{margin-bottom:16px}.speech{font-size:24px}header{padding:12px 16px}main{padding:0 16px}.help{font-size:12px}}
@media print{header,footer{display:none}section[hidden]{display:block!important}body{background:white;color:black}main{max-width:none;margin:0}section{page-break-before:always}.beat{break-inside:avoid}.speech{font-size:14pt}.clock,.anchor,.eyebrow,.action{color:#234}.action{font-size:10pt}details{display:none}}
</style>
<body data-lang="zh"><header><div class="toolbar">
<label>页 <select id="page" aria-label="选择提词页">__OPTIONS__</select></label>
<label>语言 <select id="language" aria-label="提词语言"><option value="zh">中文</option><option value="en">English</option><option value="both">双语 / Both</option></select></label>
<output id="timer" aria-label="累计计时" role="timer">00:00</output><button id="toggle">开始计时</button><button id="reset">归零</button>
</div><p class="help">个人提词屏 · 不投影此页。中英任选一种讲；操作提示不朗读。← / → 切提词页，空格暂停/继续计时。计时不会自动切页，也不会控制PPT。</p></header>
<main>__SECTIONS__<footer><button id="previous">← 上一页</button><a href="presentation-2026-12-01.md">完整双语稿与演讲者视图说明</a><button id="next">下一页 →</button></footer></main>
<script>
const pages = [...document.querySelectorAll('section[data-slide]')];
const pageSelect = document.getElementById('page');
const timer = document.getElementById('timer');
const toggle = document.getElementById('toggle');
let index = 0, elapsed = 0, started = null;
function show(n) {
  index = Math.max(0, Math.min(pages.length-1, n));
  pages.forEach((p, i) => {p.hidden = i !== index;});
  pageSelect.value = String(index);
  document.getElementById('previous').disabled = index === 0;
  document.getElementById('next').disabled = index === pages.length-1;
  window.scrollTo(0, 0);
}
function paintTimer() {
  const seconds = Math.floor((elapsed + (started === null ? 0 : performance.now()-started))/1000);
  timer.textContent = String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
  timer.classList.toggle('overtime', seconds >= 300);
}
function toggleClock() {
  if (started === null) {started = performance.now(); toggle.textContent = '暂停 / Pause';}
  else {elapsed += performance.now()-started; started = null; toggle.textContent = '继续 / Resume';}
  paintTimer();
}
pageSelect.addEventListener('change', () => show(Number(pageSelect.value)));
document.getElementById('language').addEventListener('change', e => {document.body.dataset.lang = e.target.value;});
document.getElementById('previous').addEventListener('click', () => show(index-1));
document.getElementById('next').addEventListener('click', () => show(index+1));
toggle.addEventListener('click', toggleClock);
document.getElementById('reset').addEventListener('click', () => {elapsed=0; started=null; toggle.textContent='开始计时'; paintTimer();});
document.addEventListener('keydown', e => {
  if (e.target.closest('button,select,input,textarea,summary,a') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'ArrowRight') {e.preventDefault(); show(index+1);}
  if (e.code === 'ArrowLeft') {e.preventDefault(); show(index-1);}
  if (e.code === 'Space') {e.preventDefault(); toggleClock();}
});
setInterval(paintTimer, 250);
show(0);
</script></body></html>
'''.replace('__OPTIONS__', options).replace('__SECTIONS__', ''.join(sections))
(OUT/'presenter-cues-2026-12-01.html').write_text(html, encoding='utf-8')
structure = {
    'slides': len(prs.slides), 'mainSlides': 5, 'backupSlides': 5,
    'mainDurationsSeconds': DATA['mainDurationsSeconds'], 'totalMainSeconds': 300,
    'notesSlides': len(DATA['slides']), 'backupSlidesHidden': True,
    'cueSource': CUE_SOURCE.relative_to(ROOT).as_posix(),
    'cueFormats': ['PowerPoint speaker notes', 'Markdown', 'standalone HTML'],
    'screenshots': 'Actual local stack captured 2026-11-27',
    'nfrOnScreen': ['P95 <500 ms and convergence', 'Consistent REST/WebSocket access control'],
    'editable': 'Native PowerPoint text, diagrams and cards; application screenshots are raster.',
    'humanRehearsal': 'not performed',
}
(VALID/'presentation-2026-12-01-structure.json').write_text(json.dumps(structure, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
print(PPTX)
print('10 slides; 5 main / 5 hidden backup; 300 seconds; bilingual notes + Markdown + HTML.')
