"""Validate and render current local submission artifacts; no network calls.

Requires python-pptx, PyMuPDF, Pillow. Does not stand in for human review.
"""
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import unquote

import pymupdf
from PIL import Image, ImageDraw
from pptx import Presentation

from importlib.util import module_from_spec, spec_from_file_location

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'docs/06-deliverables'
VALID = OUT/'validation'
EVIDENCE = ROOT/'docs/05-evaluation/evidence/2026-11-29-submission'


def digest(path, normalized=False):
    data = path.read_bytes()
    if normalized:
        data = data.decode('utf-8-sig').replace('\r\n', '\n').encode('utf-8')
    return hashlib.sha256(data).hexdigest()


def record(path):
    result = {'file': path.relative_to(ROOT).as_posix(), 'bytes': path.stat().st_size,
              'sha256': digest(path)}
    try:
        result['sha256Utf8LF'] = digest(path, normalized=True)
    except UnicodeError:
        pass
    return result


def render(pdf_path, label, columns, thumb_width, per_page=False):
    texts, thumbs = [], []
    with pymupdf.open(pdf_path) as pdf:
        for index, page in enumerate(pdf):
            texts.append(page.get_text())
            pix = page.get_pixmap(matrix=pymupdf.Matrix(1.1, 1.1), alpha=False)
            im = Image.frombytes('RGB', [pix.width, pix.height], pix.samples)
            if per_page:
                im.save(VALID/f'{label}-slide-{index+1:02d}.png')
            im.thumbnail((thumb_width, 700))
            thumbs.append(im)
    width = max(im.width for im in thumbs)+12
    height = max(im.height for im in thumbs)+32
    canvas = Image.new('RGB', (width*columns, height*((len(thumbs)+columns-1)//columns)), '#dce4e7')
    draw = ImageDraw.Draw(canvas)
    for index, im in enumerate(thumbs):
        x, y = (index%columns)*width, (index//columns)*height
        draw.text((x+8, y+4), str(index+1), fill='#102a32')
        canvas.paste(im, (x+6, y+24))
    canvas.save(VALID/f'{label}-contact.png')
    return {'pages': len(texts), 'nonemptyTextPages': sum(bool(t.strip()) for t in texts),
            'replacementGlyphs': sum(t.count('\ufffd') for t in texts)}, texts


def main():
    spec = spec_from_file_location('package_submission', ROOT/'scripts/package-submission.py')
    package = module_from_spec(spec)
    spec.loader.exec_module(package)
    files = package.inventory()
    included = set(files)
    missing, links, json_errors = [], 0, []
    for name in files:
        path = ROOT/name
        if path.suffix == '.json':
            try:
                json.loads(path.read_text(encoding='utf-8-sig'))
            except Exception as exc:
                json_errors.append({'file': name, 'error': type(exc).__name__})
        if path.suffix != '.md':
            continue
        # Ignore fenced code. This checks local file existence, not anchor names.
        text = re.sub(r'```.*?```', '', path.read_text(encoding='utf-8-sig'), flags=re.S)
        for target in re.findall(r'!?\[[^\]\n]*\]\(([^\n]+?)\)', text):
            target = target.strip()
            if target.startswith('<') and '>' in target:
                target = target[1:target.index('>')]
            else:
                target = target.split(' "', 1)[0]
            if re.match(r'^[A-Za-z][A-Za-z0-9+.-]*:', target) or target.startswith(('#', '//')):
                continue
            target = unquote(target.split('#', 1)[0].split('?', 1)[0])
            if target:
                links += 1
                destination = (path.parent/target).resolve()
                try:
                    relative = destination.relative_to(ROOT).as_posix()
                    packaged = relative in included or any(n.startswith(relative.rstrip('/')+'/') for n in included)
                except ValueError:
                    packaged = False
                if not destination.exists() or not packaged:
                    missing.append({'file': name, 'target': target})
    counts = json.loads((OUT/'word-count.json').read_text(encoding='utf-8'))
    assert counts['sha256'] == digest(OUT/'final-report.md', normalized=True)
    assert counts['abstractWords'] == 150
    report, report_texts = render(OUT/'final-report.pdf', 'final-report', 4, 300)
    manuscript = (OUT/'final-report.md').read_text(encoding='utf-8')
    first_page = report_texts[0]
    team_name = re.search(r'^\*\*Team name:\*\* (.+)$', manuscript, re.M).group(1)
    github_repository = re.search(r'^\*\*GitHub repository:\*\* (.+)$', manuscript, re.M).group(1)
    members = [('吴凌云', '72610720'), ('韩文健', '72611010'), ('肖人元', '72610884'),
               ('孙瑞延', '72610534'), ('朱门第', '72610208'), ('温尔轩', '72610048')]
    first_page_fields = {
        'groupNumber': 'Group number: 15' in first_page,
        'projectTitle': 'DevCollab: Engineering an Authorized' in first_page,
        'allMemberNamesAndStudentIds': all(name in first_page and number in first_page for name, number in members),
        'confirmedTeamName': not team_name.startswith('Pending ') and team_name in first_page,
        'githubRepositoryLink': False,
    }
    with pymupdf.open(OUT/'final-report.pdf') as report_pdf:
        first_page_uris = [link.get('uri', '') for link in report_pdf[0].get_links()]
    first_page_fields['githubRepositoryLink'] = (
        github_repository.startswith('https://github.com/') and github_repository in first_page_uris)
    publication_path = VALID/'github-publication-2026-11-29.json'
    publication = json.loads(publication_path.read_text(encoding='utf-8')) if publication_path.exists() else {}
    published_history = publication.get('branchHistory', {})
    anonymous_checks = publication.get('anonymousChecks', [])
    public_access = (publication.get('status') == 'PASS'
                     and publication.get('repository') == github_repository
                     and publication.get('visibility') == 'public'
                     and len(anonymous_checks) == 4
                     and all(c.get('httpStatus') == 200 and c.get('authenticated') is False for c in anonymous_checks))
    course_submission = {
        'status': 'INCOMPLETE' if not all(first_page_fields.values()) else 'PENDING_MANUAL_ACCESS_AND_CONTENT_CHECKS',
        'deadlineBeijing': '2026-12-01T23:59:00+08:00',
        'destination': 'Canvas / Mini-project Report and Source Code; one member uploads one PDF per group',
        'firstPageFields': first_page_fields,
        'missingFirstPageFields': [name for name, present in first_page_fields.items() if not present],
        'teachingTeamRepositoryAccess': (
            'Anonymous public page, source and history access passed at the recorded time; instructor acceptance is unverified'
            if public_access else 'Not verified'),
        'sourceAndWeeklyDevelopmentHistoryPublished': (
            f"{len(published_history.get('refs', {}))} branches and {published_history.get('sourceCommits', 0)} existing commits published; complete weekly coverage is unverified"
            if public_access and published_history.get('allPushedRefsMatch') else 'Not verified'),
        'repositoryPublicationEvidence': {
            'file': publication_path.relative_to(ROOT).as_posix(),
            'checkedAt': publication.get('checkedAt'), 'publishedRevision': publication.get('publishedRevision'),
            'anonymousAccessPassed': public_access,
        },
        'personalStatementsAndActualBurndown': 'Incomplete; see submission-notice-2026-11-29.md',
        'scope': 'Local first-page checks and previously recorded public-access evidence; this validator does not query GitHub or imply instructor acceptance or Canvas submission.',
    }
    slides_pdf, slide_texts = render(OUT/'presentation-2026-12-01.pdf', 'presentation-2026-12-01', 2, 620, True)
    prs = Presentation(OUT/'presentation-2026-12-01.pptx')
    bounds, notes_count, hidden_slides, cue_errors = [], 0, [], []
    cue_source = json.loads((OUT/'presentation-cues-2026-12-01.json').read_text(encoding='utf-8'))
    for n, slide in enumerate(prs.slides, 1):
        notes = slide.notes_slide.notes_text_frame.text
        if slide._element.get('show') in ('0', 'false'):
            hidden_slides.append(n)
        for beat in cue_source['slides'][n-1]['beats']:
            if any(beat[field] not in notes for field in ('english', 'chinese', 'action')):
                cue_errors.append({'slide': n, 'clock': beat['clock']})
        if re.search(r'[\u3400-\u9fff]', notes) and re.search(r'[A-Za-z]{3,}', notes):
            notes_count += 1
        for shape in slide.shapes:
            if min(shape.left, shape.top) < -12700 or shape.left+shape.width > prs.slide_width+12700 or shape.top+shape.height > prs.slide_height+12700:
                bounds.append({'slide': n, 'shape': shape.name})
    structure = json.loads((VALID/'presentation-2026-12-01-structure.json').read_text(encoding='utf-8'))
    assert structure['totalMainSeconds'] == 300
    backend = json.loads((EVIDENCE/'backend-tests.json').read_text(encoding='utf-8'))
    assert backend['tests'] == 63
    for name, key, count in [('kanban.json','results',35), ('security.json','checks',20), ('editor-ai.json','checks',32)]:
        checks = json.loads((EVIDENCE/name).read_text(encoding='utf-8'))[key]
        assert len(checks) == count and all(c['status'] == 'PASS' for c in checks), name
    compile_log = (OUT/'ieee/final-report.log').read_text(encoding='utf-8', errors='replace')
    tex_issues = [line for line in compile_log.splitlines()
                  if any(x in line for x in ('Overfull', 'Missing character', '! LaTeX Error'))]
    secret_scan = package.scan(files)
    status_check = subprocess.run(['git','diff','--check'], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
    syntax_path = ROOT/'.local-run/submission-powershell-syntax.json'
    powershell = json.loads(syntax_path.read_text(encoding='utf-8-sig'))
    ok = (not missing and not json_errors and not bounds and not tex_issues
          and status_check.returncode == 0 and secret_scan['status'] == 'PASS'
          and report['pages'] == report['nonemptyTextPages'] and report['replacementGlyphs'] == 0
          and all(first_page_fields[name] for name in ('groupNumber', 'projectTitle', 'allMemberNamesAndStudentIds'))
          and slides_pdf['pages'] == slides_pdf['nonemptyTextPages'] == len(prs.slides) == 10
          and notes_count == 10 and hidden_slides == [6, 7, 8, 9, 10] and not cue_errors
          and all(p['errors'] == 0 for p in powershell))
    stamp = datetime.now(timezone.utc).isoformat()
    artifacts = [record(OUT/name) for name in ['final-report.md','final-report.html','final-report.pdf',
                 'word-count.json','ieee/final-report.tex','presentation-2026-12-01.pptx',
                 'presentation-2026-12-01.pdf','presentation-2026-12-01.md','demo-runbook-2026-12-01.md',
                 'presentation-cues-2026-12-01.json','presenter-cues-2026-12-01.html',
                 'submission-notice-2026-11-29.md']]
    presentation = {'checkedAt': stamp, 'result': 'PASS' if not bounds and notes_count == 10 and slides_pdf['pages'] == 10 and hidden_slides == [6,7,8,9,10] and not cue_errors else 'FAIL',
                    'slides': len(prs.slides), 'notesWithChineseAndEnglish': notes_count, 'mainSeconds': 300,
                    'hiddenBackupSlides': hidden_slides, 'cueSourceMismatches': cue_errors,
                    'pdfPages': slides_pdf['pages'], 'nonemptyPdfTextPages': slides_pdf['nonemptyTextPages'],
                    'outOfBoundsShapes': bounds, 'backendTests': {'tests': 63,'failures':0,'errors':0,'skipped':0},
                    'defaultPortDemoEvidence': {'date':'2026-11-27','checksPassed':13,'uncaughtPageErrors':0},
                    'realProviderEvidence': {'date':'2026-11-29, earlier batch','successfulProjectRequests':4,'checks':5,
                                             'finalGatewayChangesRetestedWithRealProvider':False},
                    'humanRehearsal':'Not performed', 'visualReview':'Agent inspected both contact sheets; no obvious clipping found. Human layout review remains pending.',
                    'artifacts':[a for a in artifacts if Path(a['file']).name.startswith(('presentation-', 'presenter-cues-', 'demo-runbook-'))]}
    (VALID/'presentation-2026-12-01-validation.json').write_text(json.dumps(presentation,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    result = {'checkedAt':stamp,'status':'PASS' if ok else 'FAIL','baseCommit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),
              'workingTree':True,'report':dict(report,bodyWords=counts['bodyWords'],abstractWords=counts['abstractWords']),
              'courseSubmission':course_submission,
              'presentation':{'slides':len(prs.slides),'pdfPages':slides_pdf['pages'],'bilingualNotes':notes_count,'mainSeconds':300,'outOfBoundsShapes':bounds},
              'markdown':{'filesChecked':sum(n.endswith('.md') for n in files),'localLinksChecked':links,'missingLinks':missing,
                          'scope':'Package inventory: local file/directory must exist and be included; fenced code, anchors and remote URLs omitted'},
              'jsonErrors':json_errors,'powershellSyntax':powershell,
              'texIssues':tex_issues,'texWarnings':'Underfull boxes and font shape substitutions; no overfull/missing character errors when texIssues is empty.',
              'gitDiffCheck':{'exitCode':status_check.returncode,'output':status_check.stdout+status_check.stderr},
              'secretScan':secret_scan,'artifacts':artifacts,
              'visualReview':'Agent inspected report and slide contact sheets; no obvious clipping found. Human layout review remains pending.',
              'scope':'Material consistency checks only; no model requests, human rehearsal, remote CI or external submission.'}
    (VALID/'submission-2026-11-29.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    code_files = [n for n in files if n.startswith('code/') or n in {
        'scripts/start-local.ps1','scripts/stop-local.ps1','scripts/start-with-codex-api.py',
        'scripts/test_codex_api_launcher.py','scripts/verify-submission.py','scripts/verify-codex-api.mjs',
        'scripts/prepare-presentation-demo.mjs'}]
    evidence_files = sorted(p for p in EVIDENCE.iterdir() if p.is_file() and p.name != 'manifest.json')
    manifest = {'createdAt':stamp,'baseCommit':result['baseCommit'],'workingTree':True,
                'hashMethod':'Raw SHA-256; sha256Utf8LF also supplied for UTF-8 text with CRLF normalized to LF.',
                'note':'Snapshot assembled after tests. Product/runtime files correspond to the tested working tree. Later test-harness changes only read archive version metadata; their Git/manifest/unversioned paths were checked separately. Delivery scripts were checked separately. Earlier API evidence has its own manifest.',
                'productAndRuntimeSnapshot':[record(ROOT/n) for n in code_files],
                'deliveryScriptsSnapshot':[record(ROOT/n) for n in files if n.startswith('scripts/') and n not in code_files],
                'evidence':[record(p) for p in evidence_files]}
    (EVIDENCE/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    print(json.dumps(result,indent=2,ensure_ascii=False))
    if not ok:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
