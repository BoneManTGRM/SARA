"""Read-only public release probe. No credentials, redirects or writes."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
import re
import sys
from urllib.error import HTTPError
from urllib.request import build_opener, HTTPRedirectHandler

ORIGIN = 'https://saraseed.app'
OFFLINE = 'https://silver-screen-offline.sappy-macaw-2309.chatgpt.site'
# Only request the known public static asset families on the existing origin.
STATIC = re.compile(r'/(?:assets/[a-zA-Z0-9_.-]+\.(?:css|js)|silver-screen-camera\.webp|silver-screen\.png)')
MIME = {'js': {'application/javascript', 'text/javascript'}, 'css': {'text/css'},
        'png': {'image/png'}, 'webp': {'image/webp'}}


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def get(url):
    try:
        with build_opener(NoRedirect).open(url, timeout=8) as response:
            data = response.read(5_000_001)
            if len(data) > 5_000_000:
                return 0, 'oversized', b''
            return response.status, response.headers.get_content_type(), data
    except HTTPError as error:
        error.close()
        return error.code, '', b''
    except OSError:
        return 0, 'unreachable', b''


class Homepage(HTMLParser):
    def __init__(self):
        super().__init__()
        self.assets, self.links = set(), set()

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == 'a':
            self.links.add(values.get('href') or '')
        if tag in ('img', 'link', 'script'):
            path = (values.get('src') or values.get('href') or '').removeprefix(ORIGIN)
            if STATIC.fullmatch(path):
                self.assets.add(path)


def checks(expected, fetch=get):
    code, mime, data = fetch(ORIGIN + '/')
    home = Homepage()
    home.feed(data.decode('utf-8', errors='replace'))
    yield 'Silver Screen homepage', code == 200 and mime == 'text/html' and b'<title>Silver Screen</title>' in data, code
    linked = any(url in home.links for url in [OFFLINE, OFFLINE + '/'])
    yield 'Offline link retained', linked, ''
    yield 'SARA homepage link', bool(home.links & {'/sara', ORIGIN + '/sara'}), ''
    # Never forward a session or follow a link supplied by the document.
    code, _, _ = fetch(OFFLINE + '/')
    yield 'Offline access boundary', code in (401, 403), code
    assets = sorted(home.assets)
    if not assets or len(assets) > 20:
        yield 'Public asset inventory', False, len(assets)
    else:
        def asset_ok(path):
            code, mime, data = fetch(ORIGIN + path)
            return code == 200 and bool(data) and mime in MIME[path.rsplit('.', 1)[-1]]
        with ThreadPoolExecutor(max_workers=3) as pool:
            count = sum(pool.map(asset_ok, assets))
        yield 'Referenced public assets', count == len(assets), f'{count}/{len(assets)}'
        yield 'Private Studio launcher retained', any(
            name.startswith('/assets/private-studio-launcher-') and name.endswith('.js') for name in assets), ''
    code, mime, body = fetch(ORIGIN + '/sara')
    served = code == 200 and mime == 'text/html' and bool(body)
    yield 'SARA route', served, code
    yield 'SARA release matches checked asset', served and sha256(body).digest() == sha256(expected).digest(), ''


if __name__ == '__main__':
    if sys.argv[1:] != ['--live']:
        raise SystemExit('Run scripts/studio.sh live to check the public URLs.')
    asset = Path('.cache/site-replay/sara.html')
    if not asset.is_file():
        raise SystemExit('Run scripts/studio.sh check first.')
    expected = asset.read_bytes()
    print('Candidate', sha256(expected).hexdigest())
    passed = True
    for label, ok, detail in checks(expected):
        print('PASS' if ok else 'FAIL', label, detail)
        passed &= ok
    raise SystemExit(0 if passed else 1)
