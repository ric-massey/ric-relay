"""Download current checklist candidates, without modifying game audio.

Python 3 standard library only. Freesound's advertised public HQ MP3s are used;
originals require an authenticated download. BigSoundBank supplies public player
MP3s; Commons/OGA supply original files. No sign-in or browser gate is bypassed.
Ric authorized downloading on 2026-12-01. Retired checklist references are excluded.
"""

import concurrent.futures
import datetime
import hashlib
import html
import json
import re
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CHECKLIST = ROOT.parent / 'docs' / 'SOUND-CHECKLIST.md'
MANIFEST = ROOT / 'manifest.json'
FILES = ROOT / 'files'
HEADERS = {'User-Agent': 'CatacombsSourceDownload/1.0 (licensed audio research)',
           'Accept-Encoding': 'identity'}
LOCK = threading.Lock()
OGA_FILES = {
    'S170': 'Footsteps.wav', 'S171': 'zipper-1.wav', 'S172': 'MoreSounds.zip',
    'S173': 'Juhani Junkala - Post Apocalyptic Wastelands [Loop Ready].ogg',
    'S174': 'Scary Ambient Wind.mp3', 'S175': 'dark_cavern_ambient_001.ogg',
    'S176': 'dark_cavern_ambient_002.ogg', 'S177': 'Kim Lightyear - Braindead_0.mp3',
    'S178': 'caverns_0.ogg', 'S179': 'Dark Loop.mp3',
    'S180': 'amb_waterdrip_4.flac', 'S181': 'chalk_drawing_01.mp3', 'S182': 'chalk_drawing_02.mp3',
    'S183': 'messyeaters_0.mp3', 'S184': 'pageflips.zip', 'S185': 'inventory_sound_effects.zip',
    'S186': "Spelunker's Anthem (Cave Theme)_0.mp3",
}


def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')


def request(url):
    return urllib.request.Request(url, headers=HEADERS)


def fetch_page(url):
    for attempt in range(4):
        try:
            with urllib.request.urlopen(request(url), timeout=45) as response:
                return response.read().decode('utf-8')
        except (OSError, TimeoutError):
            if attempt == 3:
                raise
            time.sleep(2 ** (attempt + 1))


def slug(value):
    value = re.sub(r'[^A-Za-z0-9._-]+', '-', value).strip('-._')
    return value[:70] or 'recording'


def checksum(path):
    digest = hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(block)
    return digest.hexdigest()


def sources():
    text = CHECKLIST.read_text(encoding='utf-8')
    cues = {}
    section = ''
    for line in text.splitlines():
        if line.startswith('##'):
            section = line.lstrip('# ')
        if re.match(r'^- \[[ x]\] ', line):
            item = line.split(' \u2014 ')[0][6:]
            for sid in set(re.findall(r'\[(S\d{3})\]\(', line)):
                cues.setdefault(sid, []).append({'section': section, 'item': item})
    result = []
    for line in text.splitlines():
        if not re.match(r'^\| S\d{3} \|', line):
            continue
        parts = line.split(' | ')
        sid = parts[0][2:]
        title, url = re.match(r'^\[(.*)\]\((https://[^)]+)\)$', parts[1]).groups()
        license_name, license_url = re.match(r'^\[(.*)\]\((https://[^)]+)\)$', parts[3]).groups()
        result.append({'id': sid, 'title': title, 'source_url': url,
                       'creator': parts[2], 'license': license_name,
                       'license_url': license_url, 'checklist_items': cues.get(sid, []),
                       'active': sid in cues})
    for row in result:
        notice = {'S174': 'https://soundcloud.com/alexandr-zhelanov', 'S177': 'Kim Lightyear', 'S184': '"Page Flips" by Wandering Door Games is licensed under CC-BY-SA4.0 https://wanderingdoorgames.obviousgain.ca/'}.get(row['id'])
        if notice:
            row['attribution_notice'] = notice
    assert len({row['id'] for row in result}) == len(result)
    return result


def download_choices(row, page):
    url = row['source_url']
    checked = {'checked_at': now(), 'page_sha256': hashlib.sha256(page.encode()).hexdigest()}
    if 'bigsoundbank.com/' in url:
        assert 'CC0 (public domain)' in re.sub('<[^>]+>', '', html.unescape(page)), 'CC0 missing from BigSoundBank page'
        direct = re.search(r'<source\b[^>]*src=[\'\"]([^\'\"]+\.mp3[^\'\"]*)[\'\"]', page)
        assert direct, 'No advertised public MP3 player source'
        checked['original_download'] = 'Public player MP3 saved. The WAV browser-download flow was not completed.'
        return [{'url': urllib.parse.urljoin(url, html.unescape(direct.group(1))),
                 'kind': 'public-mp3', 'extension': '.mp3'}], checked
    if row['license'] in {'CC0', 'CC-BY 3.0', 'CC-BY-SA 3.0', 'CC-BY-SA 4.0', 'CC-BY 4.0', 'CC-BY-NC 4.0'}:
        expected = {'CC0': 'creativecommons.org/publicdomain/zero/1.0',
                    'CC-BY 3.0': 'creativecommons.org/licenses/by/3.0',
                    'CC-BY-SA 3.0': 'creativecommons.org/licenses/by-sa/3.0',
                    'CC-BY-SA 4.0': 'creativecommons.org/licenses/by-sa/4.0',
                    'CC-BY 4.0': 'creativecommons.org/licenses/by/4.0',
                    'CC-BY-NC 4.0': 'creativecommons.org/licenses/by-nc/4.0'}[row['license']]
        assert expected in page, row['license'] + ' missing from current source page'
    else:
        assert row['id'] == 'S144' and 'This applies worldwide' in page, 'Public-domain dedication not confirmed'
    if 'freesound.org/people/' in url:
        advertised = list(dict.fromkeys(html.unescape(u) for u in
            re.findall(r'https://cdn\.freesound\.org/previews/[^\s\"\'<>]+', page)))
        advertised.sort(key=lambda u: (not u.endswith('-hq.mp3'), not u.endswith('.ogg')))
        assert advertised, 'No advertised public audio URL'
        duration = re.search(r'data-duration="([0-9.]+)"', page)
        checked['source_duration_seconds'] = float(duration.group(1)) if duration else None
        checked['original_download'] = 'Requires a Freesound login; no authenticated original downloaded.'
        return [{'url': u, 'kind': 'public-hq-mp3' if u.endswith('-hq.mp3') else 'public-preview',
                 'extension': '.mp3' if u.endswith('.mp3') else '.ogg',
                 'range_download': (checked['source_duration_seconds'] or 0) > 300}
                for u in advertised], checked
    links = [(html.unescape(u), re.sub('<[^>]+>', '', t).strip()) for u, t in
             re.findall(r'<a\b[^>]*href="([^"]+)"[^>]*>(.*?)</a>', page, re.S)]
    if 'commons.wikimedia.org/' in url:
        direct = [u for u, t in links if t == 'Original file' and u.startswith('https://upload.wikimedia.org/')]
        assert direct, 'No Commons original file link'
        return [{'url': direct[0], 'kind': 'original', 'extension': '.ogg'}], checked
    if 'opengameart.org/' in url:
        direct = [urllib.parse.urljoin(url, u) for u, _ in links
                  if re.search(r'/sites/default/files/[^/]+\.(zip|wav|ogg|mp3|flac)$', u, re.I)]
        if row['id'] in OGA_FILES:
            direct = [u for u in direct if Path(urllib.parse.unquote(urllib.parse.urlparse(u).path)).name == OGA_FILES[row['id']]]
        elif any(u.endswith('.zip') for u in direct):
            direct = [u for u in direct if u.endswith('.zip')]
        assert len(set(direct)) == 1, 'Expected one original OpenGameArt audio file/archive'
        extension = Path(urllib.parse.urlparse(direct[0]).path).suffix.lower()
        return [{'url': direct[0], 'kind': 'original-pack' if extension == '.zip' else 'original', 'extension': extension}], checked
    raise ValueError('No download handler for source')


def save_file(row, choice):
    name = row['id'] + '__' + slug(row['title']) + '__' + choice['kind'] + choice['extension']
    target = FILES / name
    assert target.resolve().is_relative_to(FILES.resolve())
    partial = target.with_suffix(target.suffix + '.part')
    for attempt in range(2):
        try:
            count = 0
            ranged = bool(choice.get('range_download'))
            initial = request(choice['url'])
            if ranged:
                initial.add_header('Range', 'bytes=0-262143')
            with urllib.request.urlopen(initial, timeout=20) as response, partial.open('wb') as stream:
                content_type = response.headers.get('Content-Type', '').split(';')[0]
                assert 'text/' not in content_type and 'html' not in content_type, 'Server returned a page, not audio'
                expected = response.headers.get('Content-Length')
                resolved_url = response.url
                range_header = response.headers.get('Content-Range', '')
                ranged = ranged and response.status == 206
                if ranged:
                    match = re.fullmatch(r'bytes 0-(\d+)/(\d+)', range_header)
                    assert match, 'Unexpected byte-range response'
                    expected = int(match.group(2))
                    assert expected <= 1024 * 1024 * 1024, 'File exceeds 1 GiB'
                for block in iter(lambda: response.read(256 * 1024), b''):
                    count += len(block)
                    assert count <= 1024 * 1024 * 1024, 'File exceeds 1 GiB'
                    stream.write(block)
                if ranged:
                    assert count == int(match.group(1)) + 1, 'Incomplete first byte range'

                    def segment_bytes(span):
                        start, end = span
                        segment = request(choice['url'])
                        segment.add_header('Range', f'bytes={start}-{end}')
                        with urllib.request.urlopen(segment, timeout=20) as part:
                            assert part.status == 206, 'Server stopped honoring byte ranges'
                            assert part.headers.get('Content-Range') == f'bytes {start}-{end}/{expected}', 'Wrong byte range'
                            received = part.read()
                            assert len(received) == end - start + 1, 'Incomplete byte range'
                            return received

                    # Small standard HTTP ranges avoid the CDN stalling on long recordings.
                    # Three pieces at a time bound memory and keep their byte order exact.
                    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pieces:
                        while count < expected:
                            spans = [(start, min(start + 262144, expected) - 1)
                                     for start in range(count, min(count + 3 * 262144, expected), 262144)]
                            for received in pieces.map(segment_bytes, spans):
                                stream.write(received)
                                count += len(received)
            assert count > 100, 'Empty/truncated download'
            if expected is not None:
                assert count == int(expected), 'Incomplete HTTP transfer'
            with partial.open('rb') as stream:
                head = stream.read(16)
            if choice['extension'] == '.mp3':
                assert head.startswith(b'ID3') or (head[0] == 255 and head[1] & 224 == 224), 'Not MP3 data'
            elif choice['extension'] == '.ogg':
                assert head.startswith(b'OggS'), 'Not Ogg data'
            elif choice['extension'] == '.wav':
                assert head.startswith(b'RIFF') and head[8:12] == b'WAVE', 'Not WAV data'
            elif choice['extension'] == '.zip':
                assert zipfile.is_zipfile(partial), 'Not a ZIP archive'
                with zipfile.ZipFile(partial) as archive:
                    assert archive.testzip() is None, 'Archive CRC check failed'
            partial.replace(target)
            result = {'path': 'files/' + name, 'download_url': choice['url'],
                      'resolved_url': resolved_url, 'kind': choice['kind'],
                      'bytes': count, 'sha256': checksum(target), 'content_type': content_type,
                      'downloaded_at': now(), 'transport': 'HTTP byte ranges' if ranged else 'single request'}
            if choice['extension'] == '.zip':
                with zipfile.ZipFile(target) as archive:
                    result['archive_audio_files'] = [n for n in archive.namelist()
                        if Path(n).suffix.lower() in {'.wav', '.mp3', '.ogg', '.aif', '.aiff', '.flac'}]
            return result
        except (OSError, TimeoutError):
            if attempt == 1:
                raise
            time.sleep(3 * (attempt + 1))


def restore_file(old):
    file = old.get('file', {})
    path = (ROOT / file.get('path', '')).resolve()
    return (path.is_relative_to(FILES.resolve()) and path.is_file()
            and path.stat().st_size == file.get('bytes') and checksum(path) == file.get('sha256'))


def process(row):
    if not row['active']:
        return dict(row, status='retired-not-downloaded')
    try:
        page = fetch_page(row['source_url'])
        choices, checked = download_choices(row, page)
        errors = []
        for choice in choices:
            try:
                return dict(row, status='downloaded', license_check=checked, file=save_file(row, choice))
            except Exception as error:
                errors.append(str(error))
        raise ValueError('; '.join(errors))
    except Exception as error:
        return dict(row, status='failed', error=str(error))


def save(data):
    data['updated_at'] = now()
    data['summary'] = {'catalog_sources': len(data['sources']),
                       'active_sources': sum(r['active'] for r in data['sources']),
                       'downloaded_sources': sum(r.get('status') == 'downloaded' for r in data['sources']),
                       'failed_sources': sum(r.get('status') == 'failed' for r in data['sources']),
                       'bytes': sum(r.get('file', {}).get('bytes', 0) for r in data['sources'])}
    temporary = MANIFEST.with_suffix('.json.tmp')
    temporary.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    temporary.replace(MANIFEST)


def write_index(data):
    """Keep clickable local files beside provenance and the format distinction."""
    def label(value):
        return value.replace('|', '/').replace('[', '\\[').replace(']', '\\]')

    downloaded = [r for r in data['sources'] if r.get('status') == 'downloaded']
    kinds = {}
    for row in downloaded:
        kind = row['file']['kind']
        kinds[kind] = kinds.get(kind, 0) + 1
    size = sum(r['file']['bytes'] for r in downloaded) / (1024 * 1024)
    pack_clips = sum(len(r['file'].get('archive_audio_files', [])) for r in downloaded)
    clips = json.loads((ROOT.parent / 'sounds/edits.json').read_text(encoding='utf-8'))['clips']
    lines = [
        '# Catacombs downloaded sound candidates', '',
        'Ric authorized these downloads on 2026-12-01: "Download all of them please".',
        'Ric selected footsteps, zipper, floor/title music, water, chalk, pages and inventory sounds on 2026-12-02.',
        'This folder holds unchanged audition/source material. Selected edits ship in',
        '[../sounds/](../sounds/CREDITS.md), following Ric\'s implementation authorization.', '',
        f"Downloaded **{len(downloaded)} of {data['summary']['active_sources']} current sources/packs**",
        f"({size:.1f} MiB). The {len(data['sources']) - data['summary']['active_sources']} retired checklist references are excluded.", '',
        f"Versions: {kinds.get('public-hq-mp3', 0)} Freesound HQ MP3 previews, "
        f"{kinds.get('public-mp3', 0)} BigSoundBank player MP3s, "
        f"{kinds.get('original', 0)} original recordings, and "
        f"{kinds.get('original-pack', 0)} audio ZIPs containing {pack_clips} clips.", '',
        '**Format matters:** Freesound files marked `public-hq-mp3` are the public',
        'high-quality MP3 previews, not the original uploaded WAV/AIFF/FLAC files.',
        'Freesound requires sign-in for originals. These are compressed audition copies;',
        'originals should be obtained before final editing where quality matters.',
        'BigSoundBank files marked `public-mp3` are its public player copies, also compressed.',
        'The normal browser WAV-download flow was not completed. Commons files marked',
        '`original`, the OpenGameArt original WAVs and its `original-pack` ZIPs are',
        'the source downloads. The ZIPs retain the complete voice and household-effect packs.',
        '[Freesound download/format FAQ](https://freesound.org/help/faq/#how-do-i-download-a-sound).', '',
        'The links below open the local files. Clicking an ID opens its original source page.',
        'The [manifest](manifest.json) records each source, creator, license, checklist uses,',
        'download URL, byte count, SHA-256, and the latest source-page license check.',
        'Current sources include CC0, performer-dedicated public domain, CC-BY 3.0',
        'and CC-BY-SA 3.0/4.0 works. S190 Stop is CC-BY-NC 4.0: noncommercial use with attribution.',
        'The table records each source\'s license. Shipped edits,',
        'music conversions and attribution notices are in the game\'s sound credits.',
        '[CC0 terms](https://creativecommons.org/publicdomain/zero/1.0/);',
        '[S144 dedication](https://commons.wikimedia.org/wiki/File:Dies.irae.ogg#Licensing).', '',
        '`files/` is local and gitignored. The manifest, index and downloader are tracked.',
        f"{len({c['source'] for c in clips})} sources supply {len(clips)} trimmed game clips. Other candidates remain unassigned.",
        'Final casting/listening approval, exit music and unimplemented interactions remain open.', '',
        'To resume missing downloads or verify/reuse files already present, run from the repo root:', '',
        '```powershell', 'python projects/catacombs/sound-sources/download.py', '```', '',
        'The downloader reads active assignments in [SOUND-CHECKLIST.md](../docs/SOUND-CHECKLIST.md),',
        'checks the listed license on each fetched source page, and saves the advertised',
        'public download. Existing files are reused only when size and SHA-256 match.',
        'It uses Python 3 and the standard library, with three concurrent transfers.', '',
        '| Source | Local file | Download version | Creator | License |',
        '| --- | --- | --- | --- | --- |',
    ]
    for row in data['sources']:
        if not row['active']:
            continue
        file = row.get('file', {})
        local = ('[' + label(row['title']) + '](' + file['path'] + ')') if file else '**Not downloaded**'
        lines.append('| [' + row['id'] + '](' + row['source_url'] + ') | ' + local + ' | '
                     + file.get('kind', row.get('error', 'pending')).replace('|', '/') + ' | '
                     + label(row['creator']) + ' | [' + row['license'] + '](' + row['license_url'] + ') |')
    (ROOT / 'README.md').write_text('\n'.join(lines) + '\n', encoding='utf-8')


def main():
    FILES.mkdir(parents=True, exist_ok=True)
    previous = json.loads(MANIFEST.read_text(encoding='utf-8')) if MANIFEST.exists() else {}
    old = {r['id']: r for r in previous.get('sources', [])}
    data = {'created_at': previous.get('created_at', now()),
            'authorization': 'Ric: Download all of them please (2026-12-01), then selected footsteps, zipper, cloth/chest candidates, floor/title music, water, chalk, pages and inventory sounds in the 2026-12-02 listening review. Selected edits are integrated under his separate implementation authorization.',
            'policy': 'Current assignments only. Public Freesound HQ MP3s and BigSoundBank player MP3s; Commons/OGA originals. Retired references excluded.',
            'sources': sources()}
    queue = []
    for index, row in enumerate(data['sources']):
        prior = old.get(row['id'], {})
        if row['active'] and prior.get('source_url') == row['source_url'] and restore_file(prior):
            data['sources'][index] = dict(row, status='downloaded', file=prior['file'],
                                         license_check=prior.get('license_check', {}))
        elif row['active']:
            queue.append((index, row))
        else:
            row['status'] = 'retired-not-downloaded'
    save(data)
    print('Downloading', len(queue), 'remaining sources; manifest saved after each result.', flush=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        futures = {pool.submit(process, row): index for index, row in queue}
        for future in concurrent.futures.as_completed(futures):
            row = future.result()
            with LOCK:
                data['sources'][futures[future]] = row
                save(data)
            print(row['id'], row['status'], row.get('error', row.get('file', {}).get('kind', '')), flush=True)
    write_index(data)
    print(json.dumps(data['summary']), flush=True)
    return 1 if data['summary']['failed_sources'] else 0


if __name__ == '__main__':
    raise SystemExit(main())
