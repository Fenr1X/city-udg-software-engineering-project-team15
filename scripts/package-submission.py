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
DEFAULT_OUT = ROOT.parent / 'DevCollab-Team15-提交候选-2026-11-29'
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
        if any(p.startswith(('hs_err_pid', 'replay_pid')) for p in path.parts):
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


def scan_payloads(name: str, data: bytes):
    yield data
    if Path(name).suffix.lower() in {'.pptx', '.docx', '.xlsx'}:
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            for member in archive.infolist():
                if not member.is_dir():
                    yield archive.read(member)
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
            'rules': list(patterns) + ['exact-active-saved-provider-token'],
            'findings': [{'file': f, 'rule': r} for f, r in sorted(findings)],
            'limitation': 'Limited patterns and exact saved-token comparison; not a complete security audit.'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, default=DEFAULT_OUT)
    parser.add_argument('--check-only', action='store_true')
    args = parser.parse_args()
    files = inventory()
    result = scan(files)
    if result['status'] != 'PASS':
        print(json.dumps(result, ensure_ascii=False, indent=2))
        raise SystemExit('Candidate blocked: inspect the named files; matching values were not printed.')
    if args.check_only:
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return
    out = args.out.resolve()
    if out == ROOT or ROOT in out.parents:
        raise SystemExit('Output must be outside the source project to avoid recursive packaging.')
    out.mkdir(parents=True, exist_ok=True)
    entries = [{'path': name, 'bytes': (ROOT/name).stat().st_size,
                'sha256': sha((ROOT/name).read_bytes())} for name in files]
    head = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()
    manifest = {'createdAt': datetime.now(timezone.utc).isoformat(),
                'baseCommit': head, 'workingTree': True,
                'status': 'Local review candidate; not a submitted or approved release',
                'archivePrefix': PREFIX,
                'hashMethod': 'SHA-256 of raw file bytes',
                'secretScan': result, 'fileCount': len(entries), 'files': entries}
    manifest_data = (json.dumps(manifest, indent=2, ensure_ascii=False)+'\n').encode()
    manifest_name = 'package-manifest.json'
    archive_path = out / 'DevCollab-Team15-source-and-docs-2026-11-29.zip'
    temporary = archive_path.with_suffix('.zip.tmp')
    try:
        with zipfile.ZipFile(temporary, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
            for entry in entries:
                data = (ROOT/entry['path']).read_bytes()
                if sha(data) != entry['sha256']:
                    raise RuntimeError('File changed during packaging: '+entry['path'])
                # Stable timestamps/permissions make file payload assembly reproducible.
                info = zipfile.ZipInfo(PREFIX+entry['path'], (2026, 11, 29, 0, 0, 0))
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
    for name in ['final-report.pdf', 'presentation-2026-12-01.pptx',
                 'presentation-2026-12-01.pdf', 'presentation-2026-12-01.md',
                 'presenter-cues-2026-12-01.html', 'demo-runbook-2026-12-01.md']:
        shutil.copy2(deliverables/name, out/name)
    (out/'先读我.txt').write_text(
        'Team 15 本地提交候选 / 2026-11-29\n'
        '截止：2026-12-01 23:59（北京时间UTC+8）；每组一人向Canvas上传一份PDF。本文件夹尚未代为提交。\n'
        '公开GitHub：https://github.com/Fenr1X/city-udg-software-engineering-project-team15\n'
        '最新集成版本在默认分支codex/team-integration-20261127；原有分支历史已保留，未合并main。\n'
        '报告首页正式队名仍待确认；现有历史不保证覆盖每周，ZIP不含.git，不能代替远程历史。\n'
        '请先打开报告和PPT核对。ZIP解压后的DevCollab-Team15为项目根目录，\n'
        'PPT十页含中英演讲者备注；前五页主展示、后五页隐藏备用，PDF保留十页。\n'
        'presentation-2026-12-01.md为双语讲稿；presenter-cues-2026-12-01.html为离线大字提词页。\n'
        '中英选一种讲；大字提词页只供讲者看，计时不会控制PPT。完整相对链接请在解压目录中使用。\n'
        '完整材料入口：docs/06-deliverables/SUBMISSION-README.md。\n'
        '需要的人工工作：六人真实反思/贡献确认、原始过程和实际燃尽、owner评审/远程检查、按所选功能计时彩排；其他通知要求时再录屏。\n'
        '源码不包含API密钥、演示账号、数据库、依赖或本机工具。接收者应按README准备环境。\n'
        'package-manifest.json提供逐文件SHA-256，ZIP的.sha256文件用于传输核验。\n'
        '任何修改之后重新运行打包脚本；不要把旧哈希用于新文件。\n', encoding='utf-8-sig')
    print(json.dumps({'status': 'PASS', 'folder': str(out), 'archive': str(archive_path),
                      'fileCount': len(entries), 'archiveBytes': archive_path.stat().st_size,
                      'sha256': sha(archive_path.read_bytes()), 'secretScan': result},
                     ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
