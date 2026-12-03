"""Create a credential-free submission candidate from Git's file inventory.

Uses the current working tree (including untracked, nonignored deliverables),
never the Git object database alone. No network calls or credential export.
"""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import re
import shutil
import subprocess
import tomllib
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DATE = '2026-12-01'
PREFIX = 'DevCollab-Team15/'
EXCLUDED_PARTS = {'.git', '.local-run', '.local-tools', 'node_modules', 'target',
                  'dist', 'dist-ssr', '__pycache__', '.venv', 'venv', '.idea',
                  '.vscode', '.obsidian', 'coverage', 'test-results'}
EXCLUDED_SUFFIXES = {'.log', '.aux', '.out', '.xdv', '.synctex', '.class', '.pyc',
                     '.sqlite', '.db', '.pem', '.key', '.p12', '.pfx', '.mp4'}
TOP_FILES = {'README.md', 'CONTRIBUTING.md', 'CODING-AGENT-CONTRACT.md', '.gitignore', '.gitattributes',
             '.editorconfig', 'docker-compose.yml', 'docker-compose.yaml',
             'compose.yml', 'compose.yaml', 'LICENSE', 'LICENSE.md'}


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def inventory() -> list[str]:
    result = subprocess.run(['git', 'ls-files', '--cached', '--others',
                             '--exclude-standard', '-z'], cwd=ROOT,
                            check=True, stdout=subprocess.PIPE)
    files = []
    for name in sorted(set(result.stdout.decode('utf-8').split('\0')) - {''}):
        path = PurePosixPath(name)
        if path.is_absolute() or '..' in path.parts:
            raise ValueError('Unsafe Git inventory path')
        if any(p in EXCLUDED_PARTS or p.startswith('.env') for p in path.parts):
            continue
        if path.suffix.lower() in EXCLUDED_SUFFIXES:
            continue
        if any(p.startswith(('hs_err_pid', 'replay_pid', '~$')) for p in path.parts):
            continue
        if name == 'docs/06-deliverables/ieee/final-report.pdf':
            continue  # The matching PDF already exists at the parent level.
        if path.parts[0] not in {'code', 'docs', 'scripts', '.github'} and name not in TOP_FILES:
            continue
        source = ROOT / name
        if source.is_symlink():
            raise ValueError('Symlinks require explicit packaging support: ' + name)
        if source.is_file():
            files.append(name)
    return files


def saved_secrets() -> list[bytes]:
    # Exact-value comparison only. Never return values in reports or logs.
    config = Path.home() / '.codex/config.toml'
    if not config.is_file():
        return []
    parsed = tomllib.loads(config.read_text(encoding='utf-8-sig'))
    active = parsed.get('model_providers', {}).get(parsed.get('model_provider', ''), {})
    return [str(active[k]).encode() for k in ('experimental_bearer_token', 'api_key')
            if active.get(k) and len(str(active[k])) >= 16]


def scan_payloads(name: str, data: bytes, depth: int = 0):
    yield data
    if Path(name).suffix.lower() in {'.pptx', '.docx', '.xlsx', '.zip'}:
        if depth >= 4:
            raise ValueError('Nested archive scan depth exceeded: ' + name)
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            if sum(member.file_size for member in archive.infolist()) > 512_000_000:
                raise ValueError('Archive scan size limit exceeded: ' + name)
            for member in archive.infolist():
                if not member.is_dir():
                    if member.flag_bits & 1 or member.file_size > 256_000_000:
                        raise ValueError('Encrypted or oversized archive entry: ' + name)
                    yield from scan_payloads(member.filename, archive.read(member), depth + 1)
    if name.lower().endswith('.pdf'):
        try:
            import pymupdf
        except ImportError as exc:
            raise RuntimeError('Install PyMuPDF to inspect PDF text before packaging') from exc
        with pymupdf.open(stream=data, filetype='pdf') as pdf:
            yield '\n'.join(page.get_text() for page in pdf).encode()


def scan(files: list[str]) -> dict:
    secrets = saved_secrets()
    patterns = {
        'private-key-block': re.compile(rb'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----'),
        'jwt-token': re.compile(rb'eyJ[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}'),
        'api-token-pattern': re.compile(rb'\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}\b'),
    }
    findings = set()
    for name in files:
        for data in scan_payloads(name, (ROOT/name).read_bytes()):
            if any(secret in data for secret in secrets):
                findings.add((name, 'saved-active-provider-token'))
            for rule, pattern in patterns.items():
                if pattern.search(data):
                    findings.add((name, rule))
    # These patterns are deliberately limited, not an assurance against all secrets.
    return {'status': 'PASS' if not findings else 'FAIL',
            'filesChecked': len(files), 'activeSavedTokenCompared': bool(secrets),
            'officeXmlAndPdfTextInspected': True,
            'suppliedZipEntriesInspected': True,
            'rules': list(patterns) + ['exact-active-saved-provider-token'],
            'findings': [{'file': f, 'rule': r} for f, r in sorted(findings)],
            'limitation': 'Limited patterns and exact saved-token comparison; not a complete security audit.'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--date', default=DEFAULT_DATE, help='Candidate date, YYYY-MM-DD')
    parser.add_argument('--out', type=Path)
    parser.add_argument('--check-only', action='store_true')
    args = parser.parse_args()
    candidate_date = datetime.strptime(args.date, '%Y-%m-%d')
    files = inventory()
    result = scan(files)
    if result['status'] != 'PASS':
        print(json.dumps(result, ensure_ascii=False, indent=2))
        raise SystemExit('Candidate blocked: inspect the named files; matching values were not printed.')
    if args.check_only:
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return
    out = (args.out or ROOT.parent / ('DevCollab-Team15-提交候选-' + args.date)).resolve()
    if out == ROOT or ROOT in out.parents:
        raise SystemExit('Output must be outside the source project to avoid recursive packaging.')
    out.mkdir(parents=True, exist_ok=True)
    entries = [{'path': name, 'bytes': (ROOT/name).stat().st_size,
                'sha256': sha((ROOT/name).read_bytes())} for name in files]
    head = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()
    dirty = bool(subprocess.check_output(['git', 'status', '--porcelain'], cwd=ROOT))
    manifest = {'createdAt': datetime.now(timezone.utc).isoformat(),
                'candidateDate': args.date, 'baseCommit': head, 'workingTree': dirty,
                'status': 'Local review candidate; not a submitted or approved release',
                'archivePrefix': PREFIX,
                'hashMethod': 'SHA-256 of raw file bytes',
                'secretScan': result, 'fileCount': len(entries), 'files': entries}
    manifest_data = (json.dumps(manifest, indent=2, ensure_ascii=False)+'\n').encode()
    manifest_name = 'package-manifest.json'
    archive_path = out / ('DevCollab-Team15-source-and-docs-' + args.date + '.zip')
    temporary = archive_path.with_suffix('.zip.tmp')
    try:
        with zipfile.ZipFile(temporary, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
            for entry in entries:
                data = (ROOT/entry['path']).read_bytes()
                if sha(data) != entry['sha256']:
                    raise RuntimeError('File changed during packaging: '+entry['path'])
                # Stable timestamps/permissions make file payload assembly reproducible.
                info = zipfile.ZipInfo(PREFIX+entry['path'],
                                       (candidate_date.year, candidate_date.month, candidate_date.day, 0, 0, 0))
                info.compress_type = zipfile.ZIP_DEFLATED
                info.external_attr = 0o100644 << 16
                archive.writestr(info, data)
            archive.writestr(PREFIX+manifest_name, manifest_data)
        with zipfile.ZipFile(temporary) as archive:
            bad = archive.testzip()
            if bad:
                raise RuntimeError('ZIP CRC failed: '+bad)
            for entry in entries:
                if sha(archive.read(PREFIX+entry['path'])) != entry['sha256']:
                    raise RuntimeError('ZIP SHA-256 failed: '+entry['path'])
            if archive.read(PREFIX+manifest_name) != manifest_data:
                raise RuntimeError('ZIP manifest mismatch')
        temporary.replace(archive_path)
    finally:
        if temporary.exists():
            temporary.unlink()
    (out/manifest_name).write_bytes(manifest_data)
    (out/(archive_path.name+'.sha256')).write_text(sha(archive_path.read_bytes())+'  '+archive_path.name+'\n', encoding='ascii')
    deliverables = ROOT/'docs/06-deliverables'
    for name in ['final-report.pdf', 'Group_15.pptx', 'presentation-2026-12-01.pptx',
                 'presentation-2026-12-01.pdf', 'presentation-2026-12-01.md',
                 'presenter-cues-2026-12-01.html', 'demo-runbook-2026-12-01.md',
                 'demo-script-en-2026-12-01.md', 'delivery-2026-12-01.md']:
        shutil.copy2(deliverables/name, out/name)
    for name in ['weekly-burndown.png', 'weekly-burndown.pdf', 'weekly-sprint-burndown.png',
                 'weekly-burndown-estimates.csv', 'weekly-story-estimates.csv']:
        shutil.copy2(ROOT/'docs/04-process/burndown'/name, out/name)
    (out/'先读我.txt').write_text(
        'Team 15 本地提交候选 / ' + args.date + '\n'
        '截止：2026-12-01 23:59（北京时间UTC+8）；每组一人向Canvas上传一份PDF。本文件夹尚未代为提交。\n'
        '公开GitHub：https://github.com/Fenr1X/city-udg-software-engineering-project-team15\n'
        '原开发Gitee：https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15\n'
        '最新集成版本在默认分支codex/team-integration-20261127；原有分支历史已保留，未合并main。\n'
        '正式队名team15；开发提交主要记录在Gitee，GitHub镜像历史并提供最新交付，两个远端tip可能不同。\n'
        '现有历史不保证覆盖每周，ZIP不含.git，不能代替远程历史。\n'
        '请先打开报告和PPT核对。ZIP解压后的DevCollab-Team15为项目根目录，\n'
        '最终带声版请用Group_15.pptx：第三页含演示视频（点击播放），第五页介绍三个Sprint。\n'
        'presentation-2026-12-01.pptx/PDF为无视频备用版；投影电脑上请实际播放并检查声音。\n'
        'presentation-2026-12-01.md为双语讲稿；presenter-cues-2026-12-01.html为离线大字提词页。\n'
        '中英选一种讲；大字提词页只供讲者看，计时不会控制PPT。完整相对链接请在解压目录中使用。\n'
        '完整材料入口：docs/06-deliverables/SUBMISSION-README.md。\n'
        '原始21故事/66点与负责人已确认；15/27/24为回溯归组，已汇入六人记录并按周估计剩余。\n'
        'weekly-burndown.png/PDF为整项目图；分期图和CSV同时附上。估计值不是同期实测或正式验收。\n'
        'S1约10/5、S2约11/2、S3 11/24结束，11/25—12/1收尾；剩余1流程点待真人审阅与贡献确认。\n'
        '六人贡献按Git提交写齐；会议摘要为事后回顾，未冒充原件。\n'
        '实际推送SHA、匿名访问及CI检查见delivery-2026-12-01.md及项目内validation。\n'
        '需要的人工工作：真实个人反思/贡献确认、原始会议资料、owner评审、实际播放与计时、Canvas上传并保存回执。\n'
        '课程要求周站会与燃尽图，未明确要求逐日采样；当前周曲线为事后估计，缺失的同期测量不补造。\n'
        '源码不包含API密钥、演示账号、数据库、依赖或本机工具。接收者应按README准备环境。\n'
        'package-manifest.json提供逐文件SHA-256，ZIP的.sha256文件用于传输核验。\n'
        '任何修改之后重新运行打包脚本；不要把旧哈希用于新文件。\n', encoding='utf-8-sig')
    print(json.dumps({'status': 'PASS', 'folder': str(out), 'archive': str(archive_path),
                      'fileCount': len(entries), 'archiveBytes': archive_path.stat().st_size,
                      'sha256': sha(archive_path.read_bytes()), 'secretScan': result},
                     ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
