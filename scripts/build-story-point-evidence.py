"""Recheck archived estimates and draw explicitly labelled planning references.

This script never infers accepted points or daily observations from Git.
"""
from pathlib import Path
import csv
import hashlib
import json
import re

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / 'docs/02-requirements/archive'
OUT = ROOT / 'docs/04-process/burndown'


def table_rows(text):
    for line in text.splitlines():
        if line.startswith('|'):
            yield [x.strip() for x in line.strip('|').split('|')]


def write_csv(name, rows, fields):
    with (OUT / name).open('w', encoding='utf-8', newline='') as stream:
        writer = csv.DictWriter(stream, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)


def main():
    first = ARCHIVE / 'original-requirements-scrum-plan.md'
    second = ARCHIVE / 'original-four-sprint-backlog.md'
    requirements = first.read_text(encoding='utf-8')
    backlog = second.read_text(encoding='utf-8')
    v1 = [dict(id=c[0], description=c[1], points=int(c[3]), owner=c[4])
          for c in table_rows(requirements)
          if re.fullmatch(r'US-\d+', c[0]) and len(c) == 5]
    assert len(v1) == 21 and sum(r['points'] for r in v1) == 66
    v2 = [dict(sprint=1, id=m[1], description=m[2], points=int(m[3]), status='original S1 plan')
          for m in re.finditer(r'^### (US-\d+) (.+?)\((\d+) 点', backlog, re.M)]
    v2 += [dict(sprint=1, id=c[0], description=c[1], points=int(c[3]), status='original S1 plan')
           for c in table_rows(backlog)
           if re.fullmatch(r'TECH-\d+', c[0]) and len(c) == 5]
    appendix = backlog.split('## 附:', 1)[1]
    for part in re.split(r'\*\*Sprint ', appendix)[1:]:
        sprint = int(part[0])
        detail = next(line for line in part.splitlines() if line.startswith('US-'))
        for item in detail.split('|'):
            m = re.fullmatch(r'\s*(?:(US-\d+) )?(.+?)\((\d+)\)\s*', item)
            if not m:
                raise ValueError('Unparsed original estimate: ' + item)
            v2.append(dict(sprint=sprint, id=m[1] or '', description=m[2], points=int(m[3]),
                           status='provisional; original text requires Sprint Planning'))
    totals = [sum(r['points'] for r in v2 if r['sprint'] == s) for s in range(1, 5)]
    assert totals == [27, 26, 26, 26] and sum(totals) == 105
    assert len([r for r in v2 if r['sprint'] == 1]) == 9
    write_csv('original-requirements-66-points.csv', v1, ['id', 'description', 'points', 'owner'])
    # User confirmed the original 66-point scope and allocation on 1 December.
    # The three-course-sprint grouping below is a retrospective presentation map,
    # not a recovered dated planning decision or story-acceptance record.
    groups = {
        1: {'US-101', 'US-102', 'US-201', 'US-202', 'US-203', 'US-204', 'US-205', 'US-301'},
        2: {'US-302', 'US-303', 'US-304', 'US-305', 'US-306', 'US-307', 'US-401', 'US-402'},
        3: {'US-403', 'US-404', 'US-501', 'US-502', 'US-503'},
    }
    assert set.union(*groups.values()) == {r['id'] for r in v1}
    assert sum(map(len, groups.values())) == len(v1)
    selected = [dict(sprint=s, **r, grouping='retrospective mapping, 2026-12-01',
                     accepted_points='') for s, ids in groups.items() for r in v1 if r['id'] in ids]
    selected_totals = [sum(r['points'] for r in selected if r['sprint'] == s) for s in groups]
    assert selected_totals == [15, 27, 24] and sum(selected_totals) == 66
    write_csv('selected-66-point-backlog.csv', selected,
              ['sprint', 'id', 'description', 'points', 'owner', 'grouping', 'accepted_points'])
    selected_remaining = [66, 51, 24, 0]
    write_csv('selected-66-point-plan.csv',
              [dict(relative_boundary=i, planned_remaining_points=p, actual_remaining_points='',
                    basis='user-confirmed 66-point scope; retrospective three-sprint grouping')
               for i, p in enumerate(selected_remaining)],
              ['relative_boundary', 'planned_remaining_points', 'actual_remaining_points', 'basis'])
    fig, axes = plt.subplots(2, 2, figsize=(11, 7.5), layout='constrained')
    ax = axes.flat[0]
    ax.plot(range(4), selected_remaining, '--o', color='#187b81', lw=2.3)
    for x, y in enumerate(selected_remaining):
        ax.annotate(str(y), (x, y), xytext=(5, 7), textcoords='offset points', weight='bold')
    ax.set(xticks=range(4), xticklabels=['Start', 'S1 end', 'S2 end', 'S3 end'],
           ylim=(-3, 77), ylabel='Planned remaining points', title='Project scope: 66 points')
    for s, total in enumerate(selected_totals, 1):
        ax = axes.flat[s]
        ax.plot(range(5), [total * (1 - i / 4) for i in range(5)], '--o', color='#187b81')
        ax.set(xticks=range(5), xlabel='Relative week boundary (not calendar dates)',
               ylabel='Planned remaining points', ylim=(-1, total * 1.25),
               title=f'Sprint {s}: {total} points (retrospective grouping)')
    for ax in axes.flat:
        ax.grid(axis='y', alpha=.2)
        ax.text(.97, .93, 'PLAN ONLY\nActual observations unavailable', transform=ax.transAxes,
                ha='right', va='top', fontsize=8.5, color='#9d3b32')
    fig.suptitle('Selected original backlog: 21 stories, 66 points\n'
                 'Scope and owners confirmed by user on 1 December 2026; grouping reconstructed', fontsize=12)
    for suffix in ('png', 'pdf', 'svg'):
        fig.savefig(OUT / ('selected-66-point-plan.' + suffix), dpi=180, bbox_inches='tight')
    plt.close(fig)
    write_csv('original-four-sprint-105-points.csv', v2, ['sprint', 'id', 'description', 'points', 'status'])
    remaining = [105]
    for points in totals:
        remaining.append(remaining[-1] - points)
    write_csv('original-four-sprint-plan.csv',
              [dict(relative_boundary=i, planned_remaining_points=p,
                    actual_remaining_points='', basis='historical plan; S2-S4 provisional')
               for i, p in enumerate(remaining)],
              ['relative_boundary', 'planned_remaining_points', 'actual_remaining_points', 'basis'])
    fig, ax = plt.subplots(figsize=(10.5, 5.3), layout='constrained')
    ax.plot(range(5), remaining, '--o', color='#187b81', lw=2.3,
            label='Planned remaining scope at sprint boundaries')
    for x, y in enumerate(remaining):
        ax.annotate(str(y), (x, y), xytext=(5, 9), textcoords='offset points', weight='bold')
    ax.set(xticks=range(5), xticklabels=['Start', 'S1 end', 'S2 end', 'S3 end', 'S4 end'],
           ylim=(-5, 120), ylabel='Planned points (includes technical/test/buffer items)',
           title='Recovered original four-sprint plan: 27 + 26 + 26 + 26 = 105')
    ax.grid(axis='y', alpha=.2)
    ax.legend(loc='upper right')
    fig.text(.09, -.06, 'PLAN ONLY. S2-S4 were provisional. No actual observations are available.\n'
             'Relative boundaries are not calendar dates or the later three course sprints.', fontsize=10)
    for suffix in ('png', 'pdf', 'svg'):
        fig.savefig(OUT / ('original-four-sprint-plan.' + suffix), dpi=180, bbox_inches='tight')
    plt.close(fig)
    manifest = dict(recoveredOn='2026-12-01', originalRequirementsPoints=66,
                    originalFourSprintPoints=totals, originalFourSprintTotal=105,
                    selectedBaseline=66, selectedOn='2026-12-01',
                    selectionBasis='user confirmed original 66-point scope and original allocation',
                    selectedThreeSprintPoints=selected_totals,
                    groupingBasis='retrospective grouping on 2026-12-01; no dated original three-sprint planning record found',
                    actualObservationRows=0,
                    sources=[dict(archive=str(p.relative_to(ROOT)).replace('\\', '/'),
                                  sha256=hashlib.sha256(p.read_bytes()).hexdigest(),
                                  originalPath='C:/Users/Administrator/Desktop/Software Engineering  Project/Document/' + name)
                             for p, name in [(first, '需求分析与Scrum计划.md'), (second, 'Sprint1-Backlog.md')]])
    (OUT / 'story-point-recovery-2026-12-01.json').write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps({k: v for k, v in manifest.items() if k != 'sources'}, indent=2))


if __name__ == '__main__':
    main()
