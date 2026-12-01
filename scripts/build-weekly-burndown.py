"""Build a labelled retrospective weekly estimate from the original 66-point scope.

The per-story arrays below are editorial estimates, NOT recovered observations,
formal acceptance or a conversion from commit counts. Sources support the work
and chronology, not the exact numerical deductions. Retain 1 process point open.
"""
from pathlib import Path
from datetime import date
import csv
import hashlib
import json

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.dates as mdates

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/04-process/burndown'
ARCHIVE = ROOT / 'docs/04-process/archive/member-weekly-2026-12-01'
DATES = ['2026-09-08', '2026-09-14', '2026-09-21', '2026-09-28', '2026-10-05',
         '2026-10-12', '2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09',
         '2026-11-16', '2026-11-23', '2026-11-24', '2026-12-01']
# Each vector contains the estimated implementation/integration work remaining
# at the 14 checkpoints. Fractions of a story may progress; no story is accepted.
ESTIMATES = {
    'US-101': [1,1,1,1,1,1,1,1,0,0,0,0,0,0],
    'US-102': [1,1,1,1,1,1,1,1,0,0,0,0,0,0],
    'US-201': [2,2,2,1,1,1,1,1,1,0,0,0,0,0],
    'US-202': [3,3,2,2,1,1,1,1,1,1,1,1,1,0],
    'US-203': [2,2,2,1,1,1,1,1,1,1,1,1,1,0],
    'US-204': [2,2,2,1,1,1,1,1,1,1,1,1,1,0],
    'US-205': [1,1,1,1,1,1,1,1,1,0,0,0,0,0],
    'US-301': [3,3,3,2,2,2,2,2,2,0,0,0,0,0],
    'US-302': [2,2,2,1,1,1,1,1,1,0,0,0,0,0],
    'US-303': [3,3,2,2,2,2,2,2,2,0,0,0,0,0],
    'US-304': [5,5,5,4,4,3,3,2,2,2,1,1,1,0],
    'US-305': [5,5,5,4,4,3,2,2,2,2,1,1,1,0],
    'US-306': [2,2,2,2,2,2,2,2,2,2,1,1,1,0],
    'US-307': [2,2,2,2,2,1,1,1,1,1,1,1,1,0],
    'US-401': [5,5,5,5,5,4,3,2,2,2,2,1,1,0],
    'US-402': [3,3,3,3,3,3,3,2,2,2,2,1,1,0],
    'US-403': [8,8,8,8,8,8,7,7,5,4,3,2,2,0],
    'US-404': [5,5,5,5,5,5,4,3,3,3,2,1,1,0],
    'US-501': [5,5,5,5,4,4,4,4,4,3,3,2,1,0],
    'US-502': [3,3,3,3,3,3,3,3,3,2,2,2,2,0],
    'US-503': [3,2,2,2,2,2,2,2,2,2,2,2,2,1],
}
SUMMARIES = [
    '原21条/66点起点；尚未取得同期剩余点观测。',
    'A/D/E需求与边界梳理，C工程/文档骨架，F测试计划；只估计流程准备，未记功能验收。',
    'E协同服务骨架、D表结构、F看板早期开发；保留认证/联调工作。',
    'C前端迁移018a5f7、E CRDT模型与测试、D资源/权限接口；独立模块尚未完整集成。',
    'A账号资源界面cbc4f81、F看板UI/测试00cb80d与2be8f18、D自述S1链路；真实权限联调仍留待后续。',
    'D非流式网关代码、E持久化相关工作、F拖拽；真实模型调用未验证。',
    'A阶段材料与外壳设计、D提示模板、E与F对接看板；C同期记录属核查/准备。',
    'A标签状态、D SSE代码、E任务候选解析导入；入口和真实Key仍有缺口。',
    'B认证提交70b84d5（10/29作者/10/30提交）、D网关18e731f/6daf57f、F移动1979050；C跨周记录没有本周独立代码依据。',
    'A外壳9e24835、C集成ee42fa5与卡片3c572d2、E虚拟协作者入口推进；基础模块至此获得真实集成路径。',
    'D Todo REST/SSE订阅、E端到端代码待Key、A反馈/退避与F交互验证；C无新增独立活动依据，不重复扣其11/9成果。',
    'C 11/21—22撤权/编辑器/AI预览与任务导入、B安全/接口ae8e2f2与72dc74b、D通知回调、E独立peer42eed22；各分支尚需合并。',
    '11/24 D 759c02b的43纯单元测试与接口文档、F测试材料；S3边界仍保留合并/真实模型/交付工作。',
    '11/27 C整合B/D/E/F并回归；11/29真实API；11/30—12/1删除/会话/Markdown修复、67项后端等全回归、报告/PPT/仓库交付。流程US-503保留1点待真人审阅和贡献确认。',
]
C_FILES = {
    1: ['2026-09-08_09-14.md'], 2: ['2026-09-15_09-21.md'], 3: ['2026-09-22_09-28.md'],
    5: ['2026-10-08_10-18.md'], 6: ['2026-10-08_10-18.md'],
    7: ['2026-10-19_10-29.md'], 8: ['2026-10-19_10-29.md', '2026-10-30_11-09.md'],
    9: ['2026-10-30_11-09.md'], 10: ['2026-11-10_11-16.md'],
    11: ['2026-11-10_11-21.md', '2026-11-17_11-23.md', '2026-11-22.md', '2026-11-23.md'],
    13: ['2026-11-24_11-29.md', '2026-11-27.md', '2026-11-29.md'],
}


def csv_write(name, rows):
    with (OUT / name).open('w', encoding='utf-8-sig', newline='') as stream:
        writer = csv.DictWriter(stream, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


def main():
    with (OUT / 'selected-66-point-backlog.csv').open(encoding='utf-8-sig', newline='') as stream:
        backlog = list(csv.DictReader(stream))
    manifest = json.loads((ARCHIVE / 'manifest.json').read_text(encoding='utf-8'))
    assert {r['id'] for r in backlog} == set(ESTIMATES) and len(backlog) == 21
    assert len(DATES) == len(SUMMARIES) == 14
    for r in backlog:
        values = ESTIMATES[r['id']]
        assert len(values) == 14 and values[0] == int(r['points'])
        assert all(0 <= v <= int(r['points']) for v in values)
        assert all(a >= b for a, b in zip(values, values[1:]))
    totals = [sum(v[i] for v in ESTIMATES.values()) for i in range(14)]
    assert totals[0] == 66 and totals[-1] == 1
    x = [date.fromisoformat(d) for d in DATES]
    anchors = [(x[0], 66), (x[4], 51), (x[8], 24), (x[12], 0), (x[13], 0)]
    def ideal(d):
        for (a, av), (b, bv) in zip(anchors, anchors[1:]):
            if a <= d <= b:
                return round(av + (bv-av) * ((d-a).days / (b-a).days), 2)
        raise ValueError(d)
    def refs(i):
        paths = ['docs/04-process/burndown/selected-66-point-backlog.csv']
        week = i if i <= 11 else 12
        if 1 <= i <= 12:
            paths += [(ARCHIVE / r['path']).relative_to(ROOT).as_posix() for r in manifest['records']
                      if r['week'] == week and r['member'] in ('A', 'D', 'E')
                      and r['status'] != 'plan_not_executed'
                      and (i != 12 or r['member'] == 'D')]
            paths.append('docs/04-process/archive/member-f-2026-11-30/team-weeks-01-12.md')
        paths += ['docs/04-process/weekly-records/' + p for p in C_FILES.get(i, [])]
        if i in (8, 9, 11, 12):
            paths.append('docs/04-process/burndown/git-history.csv')
        if i == 13:
            paths += ['docs/06-deliverables/team-integration-2026-11-27.md',
                      'docs/05-evaluation/evidence/2026-12-01-submission/README.md',
                      'docs/06-deliverables/delivery-2026-12-01.md']
        for path in paths:
            assert (ROOT / path).is_file(), path
        return paths
    weekly, ledger = [], []
    for i, d in enumerate(DATES):
        phase = 'Baseline' if i == 0 else 'Sprint 1' if i <= 4 else 'Sprint 2' if i <= 8 else 'Sprint 3' if i <= 12 else 'Closeout'
        weekly.append(dict(checkpoint=d, phase=phase,
                           planned_remaining_points=ideal(x[i]), estimated_remaining_points=totals[i],
                           estimated_progress_points=0 if i == 0 else totals[i-1]-totals[i],
                           actual_remaining_points='', formal_accepted_points='',
                           kind='retrospective_weekly_estimate_not_measurement',
                           work_summary=SUMMARIES[i], source_paths=';'.join(refs(i))))
        for r in backlog:
            ledger.append(dict(checkpoint=d, story_id=r['id'], original_points=r['points'], original_owner=r['owner'],
                               scope_sprint=r['sprint'], estimated_remaining_points=ESTIMATES[r['id']][i],
                               estimated_progress_points=0 if i == 0 else ESTIMATES[r['id']][i-1]-ESTIMATES[r['id']][i],
                               formal_accepted_points='', kind='editorial_estimate_not_formal_acceptance'))
    csv_write('weekly-burndown-estimates.csv', weekly)
    csv_write('weekly-story-estimates.csv', ledger)
    plt.rcParams.update({'font.family': 'DejaVu Sans', 'font.size': 11,
                         'axes.spines.top': False, 'axes.spines.right': False,
                         'savefig.facecolor': 'white'})
    fig, ax = plt.subplots(figsize=(13, 6.8))
    colors = ['#eaf2fb', '#eaf6f0', '#fff1dc', '#f0edf8']
    limits = [0, 4, 8, 12, 13]
    for n, (left, right) in enumerate(zip(limits, limits[1:])):
        ax.axvspan(x[left], x[right], color=colors[n], zorder=0)
        ax.text(x[left] + (x[right]-x[left])/2, .98, ['Sprint 1', 'Sprint 2', 'Sprint 3', 'Closeout'][n],
                transform=ax.get_xaxis_transform(), ha='center', va='top', fontsize=10, color='#4c5869')
    ax.plot(x, [ideal(d) for d in x], '--', color='#8b95a3', linewidth=2,
            label='Retrospective planning reference (15 / 27 / 24)')
    ax.plot(x, totals, color='#087f8c', marker='o', linewidth=2.5,
            label='Weekly remaining-work estimate from records')
    for i, (d, value) in enumerate(zip(x, totals)):
        offset = (-7, 8) if i == 11 else (3, 8) if i == 12 else (0, 8)
        ax.annotate(str(value), (d, value), xytext=offset, textcoords='offset points',
                    ha='center', fontsize=9, color='#075b65')
    for i in (4, 8, 12):
        ax.axvline(x[i], color='#a5acb6', linestyle=':', linewidth=1)
    ax.set(ylim=(-3, 69), ylabel='Remaining points (original scope: 66)', xlabel='Checkpoint date, 2026')
    ticks = [d for i, d in enumerate(x) if i != 11]
    ax.set_xticks(ticks)
    ax.xaxis.set_major_formatter(mdates.DateFormatter('%m-%d'))
    ax.grid(axis='y', alpha=.2)
    ax.legend(loc='lower left', framealpha=.95, fontsize=10)
    fig.suptitle('Team 15 | Whole-project weekly burndown reconstruction', fontsize=17, fontweight='bold', y=.97)
    fig.text(.5, .915, 'Prepared 2026-12-01 from member logs, Git milestones and regression/delivery records', ha='center', color='#566171')
    fig.text(.06, .025, 'RETROSPECTIVE ESTIMATES, NOT MEASURED ACTUALS OR STORY ACCEPTANCE.\n'
             'Approximate sprint boundaries supplied by the team. Closeout: Nov 25-Dec 1. '
             '1 process point remains for human review/contribution confirmation.', fontsize=9, color='#4c5869')
    fig.subplots_adjust(top=.85, bottom=.19, left=.07, right=.98)
    for suffix in ('png', 'pdf', 'svg'):
        fig.savefig(OUT / f'weekly-burndown.{suffix}', dpi=180)
    plt.close(fig)
    fig, axes = plt.subplots(2, 2, figsize=(13, 8))
    for n, ax in enumerate(axes.flat):
        a, b = limits[n:n+2]
        if n < 3:
            ids = [r['id'] for r in backlog if int(r['sprint']) == n+1]
            values = [sum(ESTIMATES[s][i] for s in ids) for i in range(a, b+1)]
            scope = sum(int(r['points']) for r in backlog if int(r['sprint']) == n+1)
            ax.set_title(f'Sprint {n+1} scope ({scope} points); carryover at boundary: {values[-1]}', fontsize=11)
        else:
            values = totals[a:b+1]
            ax.set_title('Closeout: whole-project carryover, Nov 25-Dec 1', fontsize=11)
        ax.plot(x[a:b+1], values, 'o-', color='#087f8c', linewidth=2)
        ax.plot([x[a], x[b]], [values[0], 0], '--', color='#8b95a3', label='Reference to zero')
        for d, value in zip(x[a:b+1], values):
            ax.annotate(str(value), (d, value), xytext=(0, 7), textcoords='offset points', ha='center', fontsize=9)
        ax.set(ylim=(-.8, max(values)+3), ylabel='Estimated points remaining')
        ax.set_xticks([d for i, d in enumerate(x) if a <= i <= b and i != 11])
        ax.xaxis.set_major_formatter(mdates.DateFormatter('%m-%d'))
        ax.tick_params(axis='x', labelsize=8)
        ax.grid(axis='y', alpha=.2)
    fig.suptitle('Team 15 | Sprint scope and closeout detail', fontsize=17, fontweight='bold')
    fig.text(.5, .025, 'Retrospective estimates; story groups are 15 / 27 / 24. Carryover stays in its original scope and is counted once.\n'
             'Work on later scopes can begin early. Unexecuted plans and repeated weekly versions do not count as completed work.', ha='center', fontsize=10)
    fig.tight_layout(rect=(0, .09, 1, .94))
    for suffix in ('png', 'pdf', 'svg'):
        fig.savefig(OUT / f'weekly-sprint-burndown.{suffix}', dpi=180)
    plt.close(fig)
    report = dict(preparedOn='2026-12-01', kind='retrospective_estimate', measuredActual=False,
                  baselinePoints=66, stories=21, originalOwnersUnchanged=True,
                  estimateDefinition='Remaining implementation, integration and delivery work, including partial-story estimates; no formal acceptance claimed.',
                  numericalBasis='Editorial point allocation informed by work records. Exact values were not found in the records.',
                  calendarBasis='Team recollection: S1 near National Day (10/05 used), S2 early November (11/02 used), S3 11/24, closeout through 12/01; not an official teaching-week mapping.',
                  checkpoints=DATES, estimatedRemaining=totals,
                  finalOpenWork=dict(story='US-503', estimatedPoints=1, reason='Human owner review and member contribution confirmation pending; not platform upload.'),
                  actualObservationRows=0, scopeAdditions=0, scopeRemovals=0,
                  archivedSources=dict(archives=9, entries=69, uniqueFiles=63),
                  membersIncluded=['A', 'B', 'C', 'D', 'E', 'F'],
                  limitations=['Self-reported work is distinct from integrated validation.',
                               'Weekly estimates are not exact historical observations or personal contribution percentages.',
                               'B calendar ambiguity, its unexecuted plans and unidentified 22-point scope are excluded from numerical observations.',
                               'No invented meetings, attendance, hours or acceptance decisions.'])
    (OUT / 'weekly-burndown-method.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    lines = ['# 六人周记录 → 按周燃尽图（12/1回溯整理）', '',
             '**包含C肖人元此前的14份记录、A/B/D/E本次群内ZIP，以及F已归档汇总和Git/测试证据。沿用21故事/66点/原负责人，不按人员分别加点。**', '',
             '![全项目按周燃尽图](weekly-burndown.png)', '',
             '[PNG](weekly-burndown.png) / [PDF](weekly-burndown.pdf) / [SVG](weekly-burndown.svg) / [周数据](weekly-burndown-estimates.csv) / [逐故事分解](weekly-story-estimates.csv) / [方法JSON](weekly-burndown-method.json)', '',
             '## 如何理解这张图', '',
             '实线为依据记录估计的剩余实现、联调与交付工作，虚线为本次回溯计划参考。**记录没有给出这些精确点值，具体扣点是本次估计，不能称同期实测或正式验收。** 允许一个故事部分推进；0表示该项在本次估计中无剩余实现工作，不表示组员或老师已批准。原accepted_points及同期观测表继续留空。', '',
             '按用户回忆，采用10/5（国庆前后）为S1边界、11/2（11月初）为S2边界、11/24为S3结束；11/25—12/1单列收尾。这不是课程周的官方日历。常规节点约每七天一次，11/24额外标出阶段结束；11/23→24的1点只来自D的单元测试/文档，不重复计算整周。', '',
             '早期独立模块推进后仍留联调点；11/27合并和11/29真实API不倒记到11/24前。最终保留US-503的1点，代表owner真实审阅及成员贡献确认待做。未增加新故事，跨期工作不重新计点；不能据此推算工时或个人贡献比例。', '',
             '## 周检查点', '',
             '| 截至日期 | 阶段 | 本期估计推进 | 估计剩余 | 工作依据摘要 |', '| --- | --- | ---: | ---: | --- |']
    for r in weekly:
        lines.append(f"| {r['checkpoint']} | {r['phase']} | {r['estimated_progress_points']} | {r['estimated_remaining_points']} | {r['work_summary']} |")
    lines += ['', '## 三个Sprint与收尾', '', '![各阶段与跨期剩余](weekly-sprint-burndown.png)', '',
              '[分期PNG](weekly-sprint-burndown.png) / [PDF](weekly-sprint-burndown.pdf) / [SVG](weekly-sprint-burndown.svg)。15/27/24为原故事本次主交付归组；到边界仍有剩余的工作保留在原故事组，最终收尾只扣一次。', '',
              '## 来源、去重和排除规则', '',
              '- [9个原ZIP、63份不同文件及SHA](../archive/member-weekly-2026-12-01/README.md)：69条中6条字节完全重复；其余同周不同稿保留为版本，不是多次工作。',
              '- [C的14份记录](../weekly-records/README.md)：按周重排稿、跨周汇总、单日补充有覆盖。11/9、11/21—23、11/27和11/29成果各扣一次；缺依据周保留空白状态，不编每日活动。',
              '- [F原汇总](../archive/member-f-2026-11-30/team-weeks-01-12.md)：W1—8本人确认；W9—12阶段归纳，结合真实提交/测试使用。',
              '- B后期明确“计划（未执行）”的事项不计完成；周号无日期且多个版本有挪动，不直接映射自然周。其“约22点”没有可对应的66点范围和原图，不作为观测值；已提交工作以Git日期纳入。',
              '- 成员原文中“已完成”“验收通过”等按自述保留；D 43纯单元测试不等于全栈通过，E本地代码完成不等于远端已合入，A当时报告未完成不代表12/1仍未完成。',
              '- 原文内部Sprint4及冲突故事ID按语义回映原66点表，不另造第四个课程Sprint。每个检查点的精确来源路径见周CSV，每条故事的估计变化见分解CSV。', '',
              '复现：在项目根目录运行 `python scripts/build-weekly-burndown.py`。需要matplotlib；脚本不调用模型或修改产品代码。原始[66点/计划说明](README.md)、[原件核算](story-point-recovery-2026-12-01.json)、[原计划图](selected-66-point-plan.png)继续保留；历史105点不用于本图。']
    (OUT / 'weekly-burndown-notes.md').write_text('\n'.join(lines)+'\n', encoding='utf-8')
    print(json.dumps(dict(status='PASS', estimatedRemaining=totals, measuredActual=False, finalOpenPoints=1)))


if __name__ == '__main__':
    main()
