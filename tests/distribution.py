"""Verify all shipped files, including script references in a Pages subdirectory."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin
root = Path(__file__).resolve().parents[1]
dist = root / 'dist'
expected = {Path(n) for n in ['ATTRIBUTION.md','apple-touch-icon.png','index.html','favicon.ico','favicon.svg']}
for folder in ('js','lib','assets'):
    expected.update(p.relative_to(root) for p in (root/folder).iterdir() if p.is_file())
actual = {p.relative_to(dist) for p in dist.rglob('*') if p.is_file()}
assert actual == expected, actual ^ expected
for path in expected:
    assert (root/path).read_bytes() == (dist/path).read_bytes(),path

class CheckPaths(HTMLParser):
    def handle_starttag(self,tag,attrs):
        if tag not in ('script','link','img'):
            return
        attr = dict(attrs)
        url = attr.get('src') or attr.get('href')
        if url:
            prefix='https://example.org/SCP_CB_Web_DS/'
            resolved=urljoin(prefix,url)
            assert resolved.startswith(prefix) and Path(resolved[len(prefix):]) in expected,url

CheckPaths().feed((dist/'index.html').read_text())
print('PASS',len(actual),'files match, local Pages asset URLs')
