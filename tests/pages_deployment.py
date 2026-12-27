"""Opt-in post-deploy verification for the public R6 Pages site."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import Request, urlopen

BASE = 'https://hotsteel2901.github.io/SCP_CB_Web_DS/'
DIST = Path(__file__).resolve().parents[1] / 'dist'


def check(path):
    expected = (DIST / (path or 'index.html')).read_bytes()
    request = Request(BASE + path, headers={'Cache-Control': 'no-cache'})
    try:
        with urlopen(request, timeout=25) as response:
            if response.status != 200 or response.read(len(expected) + 1) != expected:
                return path or '/', 'content mismatch'
    except OSError as error:
        return path or '/', str(error)
    return path or '/', 'OK'


if __name__ == '__main__':
    files = sorted(p.relative_to(DIST).as_posix() for p in DIST.rglob('*') if p.is_file())
    if not files:
        raise SystemExit('Missing dist build')
    with ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(check, ['', *files]))
    for path, status in results:
        print(path, status)
    matched = sum(status == 'OK' for _, status in results)
    print(f'{matched}/{len(results)} responses match dist')
    raise SystemExit(int(matched != len(results)))
