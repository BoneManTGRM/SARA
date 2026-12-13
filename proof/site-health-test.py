"""Exercise the same release checker with in-memory responses only."""
from pathlib import Path
from runpy import run_path

probe = run_path(str(Path(__file__).with_name('site-health.py')))
root, offline = probe['ORIGIN'], probe['OFFLINE']
candidate = b'expected replay'
page = f"""<title>Silver Screen</title><a href="/sara">SARA</a>
<a href="{offline}">Offline</a>
<link rel="modulepreload" href="/assets/private-studio-launcher-ab.js">
<img src="https://other.invalid/path.png">
<img src="/api/anything"><a href="https://other.invalid/">Untrusted</a>""".encode()
baseline = {
    root + '/': (200, 'text/html', page),
    root + '/sara': (200, 'text/html', candidate),
    root + '/assets/private-studio-launcher-ab.js': (200, 'text/javascript', b'const loaded = true'),
    offline + '/': (401, 'text/plain', b''),
}


def failures(overrides):
    responses = {**baseline, **overrides}
    calls = []

    def get(url):
        assert url in baseline and url not in calls, 'Unexpected URL or repeat request'
        calls.append(url)
        return responses[url]

    failed = {name for name, ok, _ in probe['checks'](candidate, get) if not ok}
    assert set(calls) == set(baseline)
    return failed


assert not failures({})
assert failures({root + '/sara': (404, 'text/plain', b'')}) == {
    'SARA route', 'SARA release matches checked asset'}
assert failures({root + '/sara': (200, 'text/html', page)}) == {'SARA release matches checked asset'}
assert failures({root + '/': (200, 'text/html', page.replace(b'/sara"', b'/old"'))}) == {
    'SARA homepage link'}
assert failures({offline + '/': (200, 'text/html', page)}) == {'Offline access boundary'}
assert failures({root + '/assets/private-studio-launcher-ab.js': (200, 'text/html', page)}) == {
    'Referenced public assets'}
print('PASS simulated release, missing and stale route, lost link, access boundary, wrong asset type')
