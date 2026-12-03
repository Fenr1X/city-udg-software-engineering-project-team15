"""Build retrospective process figures from traceable local evidence, offline.

This does not infer story points, effort, meeting attendance or formal acceptance.
Run from any directory: python scripts/build-process-evidence.py
Historical test manifests are read only. Existing archived November 30 results
must match their hashes; this script never refreshes them from test-results.
"""
from __future__ import annotations

import csv
import hashlib
import io
import json
import subprocess
from datetime import date, datetime, timezone
from pathlib import Path

import matplotlib

matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.lines import Line2D

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/04-process/burndown'
AS_OF = date(2026, 11, 30)
COLORS = {'source': '#346b9b', 'integration': '#137b71',
          'validation': '#a16415', 'publication': '#7755a2'}


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT).decode('utf-8').strip()


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def save(fig, name):
    for suffix in ('png', 'svg', 'pdf'):
        fig.savefig(OUT / f'{name}.{suffix}', dpi=180, facecolor='white')
    plt.close(fig)


def timeline():
    # Equal row spacing is deliberate: the graph records events, not durations.
    rows = [
        ('10 Sep', 'Engineering and documentation skeleton', '74bbb17', 'source'),
        ('27–30 Sep', 'Yjs data, editor, account frontend and board demo', 'M02–M05; separate member snapshots', 'source'),
        ('29–30 Oct', 'Backend authentication and permissions', '70b84d5; author 29 Oct / committer 30 Oct', 'source'),
        ('02 Nov', 'Document/member APIs, AI gateway and shared board', 'M07–M08; member deliveries', 'source'),
        ('09 Nov', 'Workspace, full-stack startup and card CRUD', '9e24835 / ee42fa5 / 3c572d2', 'integration'),
        ('17 Nov', 'Deployment and backend security repairs', '89ffafa / 15807a4', 'source'),
        ('21–22 Nov', 'Live authorization, editor and confirmed AI preview', 'M12–M13; dated local regressions; simulated AI', 'integration'),
        ('23–26 Nov', 'API, virtual peer, tasks and browser test updates', 'M14–M17; source and revision-specific evidence', 'source'),
        ('27 Nov', 'B/D/E/F merged; API, peer ACK and port repairs', 'M19; local integration checks archived', 'integration'),
        ('29 Nov', 'Real API chain and later cancellation regression', 'M20–M21; separate test batches and revisions', 'validation'),
        ('29 Nov', 'Public GitHub, initial CI and bilingual presentation', 'M22–M23; CI on 9851e7b; no human approval', 'publication'),
        ('30 Nov', 'Resource deletion and account isolation by tab', 'M24; 9 / 32 / 35 PASS in existing local results', 'validation'),
    ]
    fig, ax = plt.subplots(figsize=(11.4, 8.1))
    fig.subplots_adjust(left=.035, right=.985, bottom=.14, top=.85)
    ax.set_xlim(0, 1)
    ax.set_ylim(-.55, len(rows)-.35)
    ax.axis('off')
    ax.plot([.155, .155], [0, len(rows)-1], color='#ccd6df', linewidth=2, zorder=0)
    for i, (when, title, detail, kind) in enumerate(rows):
        y = len(rows)-1-i
        if i % 2 == 0:
            ax.axhspan(y-.46, y+.46, color='#f4f7fa', zorder=-1)
        ax.text(.125, y, when, ha='right', va='center', fontsize=10, color='#263d4a')
        ax.scatter([.155], [y], s=65, color=COLORS[kind], edgecolors='white', zorder=2)
        ax.text(.185, y+.13, title, va='center', fontsize=10.4, weight='bold', color='#172f3d')
        ax.text(.185, y-.20, detail, va='center', fontsize=8.8, color='#536674')
    fig.text(.045, .95, 'Traceable delivery checkpoints', fontsize=21, weight='bold', color='#172f3d')
    fig.text(.045, .91, 'DevCollab · Team 15 · 10 September–30 November 2026', fontsize=12, color='#536674')
    handles = [Line2D([0], [0], marker='o', color='none', markerfacecolor=c,
                      markersize=7, label=k.title()) for k, c in COLORS.items()]
    fig.legend(handles=handles, loc='lower left', bbox_to_anchor=(.038, .065),
               ncol=4, frameon=False, fontsize=10)
    fig.text(.045, .04, 'Equal row spacing shows event order, not effort or elapsed duration. No completion percentage is inferred.', fontsize=9, color='#536674')
    fig.text(.045, .017, 'Reconstructed on 30 Nov from local Git and dated evidence; details: milestones.csv. No new remote CI check.', fontsize=8.7, color='#536674')
    save(fig, 'delivery-timeline')


def coverage():
    with (OUT/'ideal-plan.csv').open(encoding='utf-8-sig', newline='') as f:
        plan = list(csv.DictReader(f))
    x = [float(r['relative_week_boundary']) for r in plan]
    y = [float(r['ideal_remaining_points']) for r in plan]
    assert x == [0, 1, 2, 3, 4] and y == [27, 20.25, 13.5, 6.75, 0]
    fig = plt.figure(figsize=(11.4, 5.7))
    fig.subplots_adjust(left=.075, right=.97, bottom=.22, top=.76, wspace=.32)
    ax, table_ax = fig.subplots(1, 2, gridspec_kw={'width_ratios': [.9, 1.25]})
    ax.plot(x, y, 'o--', color='#346b9b', label='Original S1 ideal plan only', linewidth=2)
    ax.set(xlim=(-.1, 4.1), ylim=(-1, 29), xticks=x, yticks=[0, 6.75, 13.5, 20.25, 27],
           xlabel='Relative week boundary (not calendar dates)', ylabel='Planned remaining story points')
    ax.grid(alpha=.18)
    ax.legend(loc='upper right', fontsize=8.5, frameon=False)
    ax.text(1.2, 20, 'Actual observations\nunavailable', fontsize=11, color='#a16415',
            bbox={'facecolor':'#fff4e1', 'edgecolor':'none', 'pad':8})
    table_ax.axis('off')
    table = table_ax.table(cellText=[
        ['S1 · W2–5', '27 points\noriginal plan', 'Missing'],
        ['S2 · W6–9', 'Not established', 'Missing'],
        ['S3 · W10–13', 'Not established', 'Missing'],
        ['Whole project', 'Not established', 'Missing'],
    ], colLabels=['Scope', 'Usable point baseline', 'Actual series'],
        colWidths=[.29,.43,.28], bbox=[0,.12,1,.88], cellLoc='left', colLoc='left')
    table.auto_set_font_size(False)
    table.set_fontsize(9)
    for (row, col), cell in table.get_celld().items():
        cell.set_edgecolor('#d4dee5')
        cell.PAD = .10
        if row == 0:
            cell.set_facecolor('#e9f0f5');cell.set_text_props(weight='bold',color='#172f3d')
        elif col == 2:
            cell.set_facecolor('#fff4e1');cell.set_text_props(color='#925b16')
        else:
            cell.set_facecolor('#f8fafb')
    fig.text(.045,.94,'Burndown evidence: available plan and missing observations',fontsize=17,weight='bold',color='#172f3d')
    fig.text(.045,.88,'Status as of 30 November 2026 · Evidence coverage, not a measured burndown',fontsize=11,color='#536674')
    fig.text(.075,.12,'Blank remaining_points means unknown, not zero. No actual line or overall completion percentage is plotted.',fontsize=9.4,color='#536674')
    fig.text(.075,.075,'Source: ideal-plan.csv, checkpoints.csv and sprint plans. Commits and test counts cannot be converted to accepted points.',fontsize=8.8,color='#536674')
    fig.text(.075,.035,'Course sprint-week ranges are preserved; no unverified mapping to calendar dates is introduced.',fontsize=8.8,color='#536674')
    save(fig, 'burndown-data-status')


def main():
    plt.rcParams.update({'font.family':'DejaVu Sans','svg.fonttype':'none'})
    with (OUT/'milestones.csv').open(encoding='utf-8-sig', newline='') as f:
        milestones = list(csv.DictReader(f))
    assert len({r['id'] for r in milestones}) == len(milestones)
    referenced = set()
    for row in milestones:
        start, end = date.fromisoformat(row['date_start']), date.fromisoformat(row['date_end'])
        assert start <= end <= AS_OF, row['id']
        for ref in filter(None,row['commits'].split(';')):
            full = git('rev-parse', '--verify', ref+'^{commit}')
            author, committer = git('show','-s','--format=%aI%n%cI',full).splitlines()
            ca, cc = date.fromisoformat(author[:10]), date.fromisoformat(committer[:10])
            assert start <= cc <= end, (row['id'], ref, committer)
            if row['date_basis'] == 'git_author_and_committer_dates':
                assert start <= ca <= end
        for ref in filter(None,row['evidence_paths'].split(';')):
            assert (ROOT/ref).is_file(), (row['id'], ref)
            referenced.add(ref)
    history = []
    for line in git('log','--all','--reverse','--format=%H%x1f%aI%x1f%cI%x1f%an%x1f%s').splitlines():
        h,a,c,n,s = line.split('\x1f',4)
        history.append(dict(commit=h,author_date=a,committer_date=c,author=n,subject=s))
    buf=io.StringIO(newline='')
    writer=csv.DictWriter(buf,fieldnames=['commit','author_date','committer_date','author','subject'],lineterminator='\n')
    writer.writeheader();writer.writerows(history)
    (OUT/'git-history.csv').write_text(buf.getvalue(),encoding='utf-8')
    with (OUT/'checkpoints.csv').open(encoding='utf-8-sig',newline='') as f:
        checkpoints=list(csv.DictReader(f))
    assert all(r['remaining_points']=='' for r in checkpoints), 'Do not infer actual story points'
    archive=ROOT/'docs/05-evaluation/evidence/2026-11-30-resources-session'
    manifest=json.loads((archive/'manifest.json').read_text(encoding='utf-8'))
    checks={}
    for entry in manifest['results']:
        path=archive/entry['file']
        assert digest(path)==entry['sha256'], path
        data=json.loads(path.read_text(encoding='utf-8-sig'))
        items=data if isinstance(data,list) else data.get('results',data.get('checks',[]))
        assert len(items)==entry['passCount'] and all(r['status']=='PASS' for r in items)
        if isinstance(data,dict): assert not data.get('errors',[])
        checks[entry['file']]=len(items)
    timeline();coverage()
    paths=[str(p.relative_to(ROOT)).replace('\\','/') for p in OUT.iterdir()
           if p.suffix in {'.png','.svg','.pdf','.csv'}]
    paths+=sorted(referenced)
    result=dict(asOf=str(AS_OF),generatedAt=datetime.now(timezone.utc).isoformat(),
                reconstruction=True,baseCommit=git('rev-parse','HEAD'),
                historyScope='All currently available local Git refs; no network fetch',
                commits=len(history),milestones=len(milestones),checkpoints=len(checkpoints),
                actualRemainingPointsRecorded=0,archivedExistingChecks=checks,
                newProductTestRuns=0,newRealModelCalls=0,
                limitations=['No actual burndown reconstructed','No effort or attendance inferred',
                             'No new remote access or CI verification',
                             'November 30 source snapshot is archival-time provenance, not a historical execution manifest'],
                files=[dict(path=p,sha256=digest(ROOT/p)) for p in sorted(set(paths))])
    (OUT/'process-evidence-check-2026-11-30.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({k:v for k,v in result.items() if k!='files'},ensure_ascii=True,indent=2))


if __name__ == '__main__':
    main()
