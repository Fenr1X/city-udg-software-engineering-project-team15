"""Check the 30 November retrospective dossier without rerunning product tests.

Requires Python Markdown, PyMuPDF and Pillow. Writes only the dated material
check below; historical test results/manifests and product state are read only.
The historical hash baseline is private on the first run. Later copies can
recheck the expected hashes preserved in this check's historicalEvidence.files.
"""
from __future__ import annotations

import csv
import hashlib
import io
import json
import re
import subprocess
from datetime import date, datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

import markdown
import pymupdf
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PROCESS = ROOT / 'docs/04-process/burndown'
DELIVERABLES = ROOT / 'docs/06-deliverables'
OUTPUT = DELIVERABLES / 'validation/process-evidence-2026-11-30.json'
ARCHIVE = ROOT / 'docs/05-evaluation/evidence/2026-11-30-resources-session'
AS_OF = date(2026, 11, 30)


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def csv_rows(name):
    with (PROCESS / name).open(encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT, stderr=subprocess.PIPE).decode('utf-8').strip()


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        attribute = {'a': 'href', 'img': 'src'}.get(tag)
        if attribute and attribute in attrs:
            self.links.append(attrs[attribute])


def main():
    checks = []

    def check(name, passed, details):
        checks.append(dict(name=name, status='PASS' if passed else 'FAIL', details=details))

    milestones = csv_rows('milestones.csv')
    checkpoints = csv_rows('checkpoints.csv')
    history = csv_rows('git-history.csv')
    observations = csv_rows('actual-observations-template.csv')
    check('dossier_counts', [len(milestones), len(checkpoints), len(history)] == [24, 21, 52],
          dict(milestones=len(milestones), checkpoints=len(checkpoints), localCommits=len(history)))
    check('actual_points_remain_unknown', not observations and all(r['remaining_points'] == '' for r in checkpoints),
          dict(actualObservationRows=len(observations), actualPointValues=sum(bool(r['remaining_points']) for r in checkpoints),
               interpretation='Empty is unknown, not zero; no actual burndown is reconstructed.'))
    errors = []
    for row in milestones:
        start, end = date.fromisoformat(row['date_start']), date.fromisoformat(row['date_end'])
        if not start <= end <= AS_OF:
            errors.append(dict(id=row['id'], problem='Invalid date interval'))
        for ref in filter(None, row['commits'].split(';')):
            author, committer = git('show', '-s', '--format=%aI%n%cI', ref).splitlines()
            if not start <= date.fromisoformat(committer[:10]) <= end:
                errors.append(dict(id=row['id'], commit=ref, committerDate=committer))
            if row['date_basis'] == 'git_author_and_committer_dates' and not start <= date.fromisoformat(author[:10]) <= end:
                errors.append(dict(id=row['id'], commit=ref, authorDate=author))
        for path in filter(None, row['evidence_paths'].split(';')):
            if not (ROOT / path).is_file():
                errors.append(dict(id=row['id'], missingEvidence=path))
    for row in checkpoints:
        if date.fromisoformat(row['date']) > AS_OF:
            errors.append(dict(checkpointDate=row['date'], problem='Future date'))
    check('milestone_dates_and_sources', not errors, dict(errors=errors))
    expected_history = []
    for line in git('log', '--all', '--reverse', '--format=%H%x1f%aI%x1f%cI%x1f%an%x1f%s').splitlines():
        h, a, c, n, s = line.split('\x1f', 4)
        expected_history.append(dict(commit=h, author_date=a, committer_date=c, author=n, subject=s))
    check('history_matches_available_local_refs', history == expected_history,
          dict(scope='Available local refs only; no fetch', head=git('rev-parse', 'HEAD')))
    generated = read_json(PROCESS / 'process-evidence-check-2026-11-30.json')
    mismatches = [e['path'] for e in generated['files']
                  if not (ROOT/e['path']).is_file() or sha(ROOT/e['path']) != e['sha256']]
    check('figure_manifest_hashes', not mismatches,
          dict(files=len(generated['files']), mismatches=mismatches))
    plan = csv_rows('ideal-plan.csv')
    check('original_s1_ideal_reference',
          [float(r['relative_week_boundary']) for r in plan] == [0, 1, 2, 3, 4] and
          [float(r['ideal_remaining_points']) for r in plan] == [27, 20.25, 13.5, 6.75, 0],
          'Original 27-point S1 ideal plan only. S2, S3 and overall point baselines are unavailable.')

    archive = read_json(ARCHIVE / 'manifest.json')
    result_records = []
    for entry in archive['results']:
        path = ARCHIVE / entry['file']
        data = read_json(path)
        items = data.get('results', data.get('checks', []))
        count = sum(r['status'] == 'PASS' for r in items)
        actual = sha(path)
        ok = actual == entry['sha256'] and count == len(items) == entry['passCount'] and not data.get('errors', [])
        result_records.append(dict(file=entry['file'], sha256=actual, passCount=count, matchesArchive=ok))
    check('existing_result_archive', all(r['matchesArchive'] for r in result_records) and
          [r['passCount'] for r in result_records] == [9, 32, 35], result_records)
    source_mismatches = [e['path'] for e in archive['sourceSnapshotAtArchive']
                         if not (ROOT/e['path']).is_file() or sha(ROOT/e['path']) != e['sha256']]
    check('archival_source_snapshot_unchanged', not source_mismatches,
          dict(files=len(archive['sourceSnapshotAtArchive']), mismatches=source_mismatches,
               limitation='Snapshot at archival time; not proof of exact source at historical test execution.'))

    baseline_path = ROOT / '.local-run/process-evidence-2026-11-30/historical-hashes-before.json'
    if baseline_path.is_file():
        baseline = read_json(baseline_path)
        baseline_origin = 'Private before-edit hash baseline; expected hashes preserved here for rechecking.'
    else:
        previous = read_json(OUTPUT)
        baseline = {r['path']: r['expectedSha256'] for r in previous['historicalEvidence']['files']}
        baseline_origin = 'Expected hashes from the existing dated material check; no private workspace required.'
    historical = []
    for path, expected in sorted(baseline.items()):
        actual = sha(ROOT/path) if (ROOT/path).is_file() else None
        historical.append(dict(path=path, expectedSha256=expected, actualSha256=actual, unchanged=actual == expected))
    check('historical_evidence_preserved', len(historical) == 97 and all(r['unchanged'] for r in historical),
          dict(files=len(historical), changed=[r['path'] for r in historical if not r['unchanged']]))

    # Include changed and new Markdown, plus the entry points of this dossier.
    names = set(git('diff', '--name-only', 'HEAD', '--', '*.md').splitlines())
    names.update(git('ls-files', '--others', '--exclude-standard', '--', '*.md').splitlines())
    names.update(['docs/04-process/burndown/README.md', 'docs/06-deliverables/SUBMISSION-README.md'])
    broken, link_count = [], 0
    for name in sorted(names):
        path = ROOT/name
        parser = Links()
        parser.feed(markdown.markdown(path.read_text(encoding='utf-8-sig'), extensions=['tables', 'fenced_code']))
        for link in parser.links:
            url = urlsplit(link)
            if url.scheme or url.netloc or not url.path:
                continue
            link_count += 1
            target = (path.parent / unquote(url.path)).resolve()
            # The check itself is written after all validation succeeds or fails.
            if target != OUTPUT.resolve() and not target.exists():
                broken.append(dict(source=name, target=link))
    check('markdown_local_links', not broken, dict(markdownFiles=len(names), localLinks=link_count, broken=broken))

    source_path = DELIVERABLES / 'final-report.md'
    source = source_path.read_text(encoding='utf-8')
    counts = read_json(DELIVERABLES / 'word-count.json')
    body = source[source.index('## 1. Introduction'):source.index('## References')]
    prose = '\n'.join(line for line in body.splitlines() if not line.lstrip().startswith(('|', '#')))
    prose = re.sub(r'\[([^]]+)\]\([^)]+\)', r'\1', prose)
    abstract = source.split('## Abstract\n', 1)[1].split('## 1. Introduction', 1)[0].strip()
    word_count = lambda s: len(re.findall(r"[A-Za-z0-9]+(?:[’'-][A-Za-z0-9]+)*", s))
    source_sha = hashlib.sha256(source.encode('utf-8')).hexdigest()
    check('report_source_and_word_count', source_sha == counts['sha256'] and
          word_count(prose) == counts['bodyWords'] and word_count(abstract) == counts['abstractWords'] == 150,
          dict(normalizedSourceSha256=source_sha, bodyWords=word_count(prose), abstractWords=word_count(abstract),
               method=counts['method']))
    html = (DELIVERABLES / 'final-report.html').read_text(encoding='utf-8')
    tex = (DELIVERABLES / 'ieee/final-report.tex').read_text(encoding='utf-8')
    figures = ['delivery-timeline.png', 'burndown-data-status.png']
    check('figures_in_all_source_exports', all(all(f in s for f in figures) for s in [source, html, tex]) and
          tex.count('\\includegraphics[') == 2, dict(figureFiles=figures))

    pdf_path = DELIVERABLES / 'final-report.pdf'
    with pymupdf.open(pdf_path) as pdf:
        pages = [p.get_text() for p in pdf]
        team_pdf = bool(re.search(r'Group number:\s*15\.\s*Team name:\s*team15\b', pages[0]))
        check('report_team_name_confirmed',
              '**Team name:** team15\n' in source and
              '<strong>Team name:</strong> team15' in html and
              'Group number: 15. Team name: team15' in tex and team_pdf and
              all('Pending team confirmation' not in s for s in [source, html, tex, pages[0]]),
              dict(confirmedTeamName='team15', confirmedBy='User on 30 November 2026',
                   pdfFirstPageMatches=team_pdf, scope='Team name only; not member approval.'))
        text = '\n'.join(pages)
        unwrapped = re.sub(r'(?<=\w)[-\u2011]\s*\n\s*(?=\w)', '', text)
        normalized = re.sub(r'\s+', ' ', unwrapped.replace('\u2011', '-')).lower()
        required = ['traceable delivery checkpoints', 'reconstructed process evidence',
                    'remaining gaps', 'archival', '30 november']
        missing = [s for s in required if s not in normalized]
        ids = ['72610720', '72611010', '72610884', '72610534', '72610208', '72610048']
        github = 'https://github.com/Fenr1X/city-udg-software-engineering-project-team15'
        uris = [link.get('uri', '') for link in pdf[0].get_links()]
        check('pdf_identity_and_content', len(pdf) == 18 and all(s in pages[0] for s in ids) and
              github in uris and not missing and all(len(s.strip()) > 50 for s in pages),
              dict(pages=len(pdf), firstPageIdsPresent=all(s in pages[0] for s in ids),
                   githubFirstPageLinkPresent=github in uris, missingPhrases=missing,
                   emptyPages=[i+1 for i, s in enumerate(pages) if len(s.strip()) <= 50]))
        outside = []
        image_records = []
        expected_pixels = {}
        for f in figures:
            with Image.open(PROCESS/f) as img:
                expected_pixels[f] = hashlib.sha256(img.convert('RGB').tobytes()).hexdigest()
        for i, page in enumerate(pdf):
            bounds = page.rect + (-1, -1, 1, 1)
            for block in page.get_text('dict')['blocks']:
                if block['type'] == 0:
                    for line in block['lines']:
                        for span in line['spans']:
                            if span['text'].strip() and not bounds.contains(pymupdf.Rect(span['bbox'])):
                                outside.append(dict(page=i+1, bbox=span['bbox']))
            for img in page.get_images():
                extracted = pdf.extract_image(img[0])
                with Image.open(io.BytesIO(extracted['image'])) as im:
                    pixel_sha = hashlib.sha256(im.convert('RGB').tobytes()).hexdigest()
                matched = [name for name, expected in expected_pixels.items() if pixel_sha == expected]
                image_records.append(dict(page=i+1, source=matched, pixelsSha256=pixel_sha))
        check('pdf_text_inside_pages', not outside, dict(outsideTextSpans=outside))
        check('pdf_figures_match_png_pixels', len(image_records) == 2 and
              sorted(name for r in image_records for name in r['source']) == sorted(figures), image_records)
    check('pdf_copies_identical', sha(pdf_path) == sha(DELIVERABLES/'ieee/final-report.pdf'), dict(sha256=sha(pdf_path)))
    log_path = DELIVERABLES / 'ieee/final-report.log'
    if log_path.is_file():
        log = log_path.read_text(encoding='utf-8', errors='replace')
        check('local_report_compilation', 'Output written on final-report.xdv (18 pages' in log and 'Overfull' not in log,
              dict(successfulPages=18, overfull='Overfull' in log,
                   warnings='Font substitutions and underfull boxes retained; no overfull boxes.'))
    diff = subprocess.run(['git', 'diff', '--check'], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
    check('git_diff_whitespace', diff.returncode == 0, dict(exitCode=diff.returncode, output=diff.stdout.strip()))

    artifacts = [PROCESS/f for f in ['recovery-2026-11-30.md', 'milestones.csv', 'checkpoints.csv',
                 'git-history.csv', 'delivery-timeline.png', 'burndown-data-status.png',
                 'process-evidence-check-2026-11-30.json']]
    artifacts += [DELIVERABLES/f for f in ['final-report.md', 'final-report.html', 'final-report.pdf',
                  'ieee/final-report.tex', 'ieee/final-report.pdf', 'word-count.json', 'SUBMISSION-README.md']]
    artifacts += [Path(__file__).resolve(), ROOT/'scripts/build-process-evidence.py', ROOT/'scripts/build-report.py']
    result = dict(asOf=str(AS_OF), checkedAt=datetime.now(timezone.utc).isoformat(),
                  scope='Offline consistency and provenance checks for the retrospective dossier and report exports.',
                  baseCommit=git('rev-parse', 'HEAD'), workingTree=True,
                  status='PASS' if all(c['status'] == 'PASS' for c in checks) else 'FAIL', checks=checks,
                  historicalEvidence=dict(origin=baseline_origin, files=historical),
                  visualInspection=dict(performedBy='Coding agent in this task',
                                        items=['Both generated PNG figures', 'Report page 1', 'Report page 18 with both figures'],
                                        result='Readable; no observed overlap or cropping. Not a human full-manuscript review.'),
                  newProductTestRuns=0, newRealModelCalls=0, newRemoteChecks=0, pushed=False, submittedToCanvas=False,
                  limitations=['Actual sprint and overall burndown observations remain missing.',
                               'Meeting attendance, effort, acceptance, contribution shares and approval are not inferred.',
                               'Member-authored material and confirmation, author mapping, human review and upload remain pending.',
                               'The 29 November desktop candidate package is stale; no new package was produced.',
                               'Historical CI is revision-specific and is not a current working-tree result.'],
                  artifacts=[dict(path=p.relative_to(ROOT).as_posix(), sha256=sha(p)) for p in artifacts])
    OUTPUT.write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    print(json.dumps(dict(status=result['status'], checks=len(checks),
                         failures=[c for c in checks if c['status'] == 'FAIL'],
                         historicalEvidenceFiles=len(historical),
                         output=OUTPUT.relative_to(ROOT).as_posix()), ensure_ascii=True, indent=2))
    raise SystemExit(0 if result['status'] == 'PASS' else 1)


if __name__ == '__main__':
    main()
