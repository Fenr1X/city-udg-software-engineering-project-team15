"""Archive supplied weekly logs without editing their bytes or executing them."""
from pathlib import Path
import argparse
import hashlib
import json
import re
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/04-process/archive/member-weekly-2026-12-01'
SOURCES = [
    ('D', '孙瑞延_周工作记录 (1).zip'), ('B', '组员B_周工作记录.zip'),
    ('E', 'zhumendi-周工作记录.zip'), ('D', '孙瑞延_周工作记录.zip'),
    ('A', '吴凌云-周工作记录.zip'), ('B', '组员B工作记录.zip'),
    ('B', '组员B_十二周工作记录.zip'), ('A', 'A-吴凌云-周工作记录part2.zip'),
    ('E', 'zhumendi-周工作记录 (1).zip'),
]
NAMES = dict(A='吴凌云', B='韩文健', C='肖人元', D='孙瑞延', E='朱门第', F='温尔轩')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--downloads', type=Path, default=Path.home() / 'Downloads')
    args = parser.parse_args()
    (OUT / 'original-zips').mkdir(parents=True, exist_ok=True)
    (OUT / 'records').mkdir(exist_ok=True)
    archives, records, seen = [], [], {}
    for number, (member, name) in enumerate(SOURCES, 1):
        source = args.downloads / name
        raw = source.read_bytes()
        archive_path = f'original-zips/{number:02d}-{member}.zip'
        (OUT / archive_path).write_bytes(raw)
        items = []
        with zipfile.ZipFile(source) as archive:
            assert archive.testzip() is None
            for info in archive.infolist():
                if info.is_dir():
                    continue
                assert not info.flag_bits & 1 and info.file_size < 20_000_000
                original_name = info.filename
                if not info.flag_bits & 0x800:
                    try:
                        original_name = original_name.encode('cp437').decode('gbk')
                    except UnicodeError:
                        pass
                # Fixed output names prevent archive paths from escaping OUT.
                assert Path(original_name).suffix.lower() in {'.md', '.txt'}
                data = archive.read(info)
                digest = hashlib.sha256(data).hexdigest()
                duplicate = digest in seen
                if not duplicate:
                    text = data.decode('utf-8-sig')
                    match = re.search(r'(?:week|第\s*)(\d+)\s*(?:周)?', original_name, re.I)
                    assert match, original_name
                    record = dict(id=f'R{len(records)+1:03}', member=member, week=int(match[1]),
                                  path=f'records/{member}-w{int(match[1]):02d}-{digest[:10]}.md',
                                  sha256=digest, bytes=len(data),
                                  status='plan_not_executed' if '状态：计划（未执行）' in text else 'member_report',
                                  calendarMapping='week_number_only_ambiguous' if member == 'B' else 'dates_in_source',
                                  sources=[])
                    (OUT / record['path']).write_bytes(data)
                    seen[digest] = record
                    records.append(record)
                record = seen[digest]
                record['sources'].append(dict(archive=archive_path, entry=original_name))
                items.append(dict(entry=original_name, recordId=record['id'], sha256=digest,
                                  bytes=len(data), duplicateBytes=duplicate))
        archives.append(dict(originalName=name, member=member, path=archive_path,
                             sha256=hashlib.sha256(raw).hexdigest(), bytes=len(raw), entries=items))
    manifest = dict(organizedOn='2026-12-01', provenance='User-supplied group-chat ZIPs; original creation dates not independently verified.',
                    archiveCount=len(archives), entryCount=sum(len(a['entries']) for a in archives),
                    uniqueRecordCount=len(records), archives=archives, records=records,
                    exclusions=['Explicitly unexecuted plans are not completed work.',
                                'B has no reliable calendar mapping; do not map its internal sprint/week labels to course dates.',
                                'B self-reported about 22 points uses an unidentified scope; excluded from the selected 66-point series.',
                                'C overlapping summaries describe the same work; no repeated deductions.'])
    (OUT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    lines = ['# 成员周记原件归档（2026-12-01取得）', '',
             '本次9个ZIP共69个条目，按文件内容SHA-256去重为63份不同文件。原ZIP和解包原文均保留字节；同一周不同版本并列，不能据此重复扣点或相加工时。取得时间不等于原始写作时间，记录中的已完成/验收属于成员自述，须与提交和测试区分。', '',
             '## 原始压缩包', '', '| 编号 | 成员 | 原文件名 | 原包 | 条目数 |', '| --- | --- | --- | --- | ---: |']
    for i, a in enumerate(archives, 1):
        lines.append(f"| {i} | {a['member']} {NAMES[a['member']]} | {a['originalName']} | [ZIP]({a['path']}) | {len(a['entries'])} |")
    lines += ['', '## 原文索引', '', '| 来源ID | 成员 | 原标周次 | 状态 | 原文（同周多份为版本） |', '| --- | --- | ---: | --- | --- |']
    for r in sorted(records, key=lambda r: (r['member'], r['week'], r['id'])):
        status = '计划（未执行），不计完成' if r['status'] == 'plan_not_executed' else '成员自述，非独立验收'
        lines.append(f"| {r['id']} | {r['member']} {NAMES[r['member']]} | {r['week']} | {status} | [保留原文]({r['path']}) |")
    lines += ['', '## C、F及交付补充', '',
              '- C 肖人元：已有[14份记录及覆盖关系](../../weekly-records/README.md)。14份有周内重排和单日补充，按同一事件合并；9/29—10/7及其他缺依据日期不编活动。',
              '- F 温尔轩：保留[原汇总](../member-f-2026-11-30/team-weeks-01-12.md)，其中W1—8为本人确认，W9—12为阶段证据归纳，未新增个人独立原件。',
              '- 11/25—12/1收尾：[集成记录](../../../06-deliverables/team-integration-2026-11-27.md)、[12/1回归证据](../../../05-evaluation/evidence/2026-12-01-submission/README.md)及[交付记录](../../../06-deliverables/delivery-2026-12-01.md)。',
              '- B同周存在不同内部Sprint标签，部分版本相同内容挪动了周号，且无自然日期；仅作为模块工作参考，按真实Git日期定位可核验交付，不直接映射为课程Sprint。原自述“剩余约22点”无对应66点故事表/截图，未用于本次曲线。',
              '- D部分原记录称US-402为待办提取、US-403为权限通知；本次统一以[原66点故事表](../../burndown/selected-66-point-backlog.csv)的故事语义映射，不照抄冲突ID。',
              '- 历史记录中的Sprint4、报告模板、未录视频等状态按原时点保存，由后续记录补充，不能反向修改原文。',
              '- 原文相对链接指向原作者分支/目录，不保证在归档目录可用；当前入口链接与[SHA清单](manifest.json)负责定位。本归档不代表会议原件、签到、工时或成员最终签认。',
              '', '[按周燃尽图及口径](../../burndown/README.md)']
    (OUT / 'README.md').write_text('\n'.join(lines)+'\n', encoding='utf-8')
    print(json.dumps({k: manifest[k] for k in ('archiveCount', 'entryCount', 'uniqueRecordCount')}))


if __name__ == '__main__':
    main()
