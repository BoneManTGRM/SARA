"""SITE-1. Load only the local public replay, under an intercepted test origin."""
from base64 import b64encode
from hashlib import sha256
from pathlib import Path
import re

from playwright.sync_api import expect, sync_playwright

ROOT = Path('.cache/site-replay')
URL = 'https://sara.test/sara'
ASSET = (ROOT / 'sara.html').read_bytes()
NAMES = ['Sage', 'Nova', 'Atlas', 'Pico', 'Iris', 'Bolt']


def inspect_asset():
    # Check the whole artifact, including dormant scripts and hidden markup.
    html = ASSET.decode('utf-8')
    assert 'data:image/png;base64,' in html
    scripts = re.findall(r'<script>(.*?)</script>', html, re.S)
    assert len(scripts) == 1
    inline_hash = b64encode(sha256(scripts[0].encode()).digest()).decode()
    assert "script-src 'sha256-" + inline_hash + "'" in html and "connect-src 'none'" in html
    plain = re.sub(r'data:image/png;base64,[A-Za-z0-9+/=]+', '', html)
    prohibited = {
        'remote calls': r'/api/|\b(?:fetch|WebSocket|EventSource|XMLHttpRequest|sendBeacon)\s*\(',
        'credentials or persistent state': r'\b(?:sessionStorage|localStorage|indexedDB|authorization)\b|sara-owner-token|document\.cookie',
        'private identifiers': r'\b[0-9a-f]{40,64}\b|\b(?:5b6180a|dcfb6ac)\b|(?:taskId|inputVersion|snapshotDigest|recordedAt|elapsedMs|maxRssKiB)',
        'private paths': r'(?:src|docs|scripts|tests)/[\w./-]+\.(?:ts|md)\b|#second-brain|#report\b',
    }
    for category, pattern in prohibited.items():
        assert not re.search(pattern, plain, re.I), category
    print('Asset SHA-256', sha256(ASSET).hexdigest())


def public_ui(p):
    expect(p.locator('#st-login,#st-report,#st-reports,#st-work,#second-brain,'
                     'input[type=password],form,iframe,script[src],link[rel=stylesheet]')).to_have_count(0)
    assert p.evaluate("""() => [...document.querySelectorAll('a[href]')].every(a =>
        a.origin === location.origin && ['/', '/sara'].includes(a.pathname) &&
        !a.search && ['', '#studio'].includes(a.hash))""")
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert p.evaluate('sessionStorage.length === 0 && localStorage.length === 0')


def screenshot(p, label):
    public_ui(p)
    p.evaluate('window.scrollTo(0, 0)')
    p.mouse.move(0, 0)
    p.screenshot(path=str(ROOT / f'{label}-{p.viewport_size["width"]}.png'), full_page=True)


def parallel(p):
    active = p.locator('#st-events .st-event.active')
    expect(active).to_have_count(2)
    for name in ['Nova', 'Atlas']:
        expect(active.filter(has_text=name)).to_have_count(1)


def canvas_digest(p):
    return p.locator('#st-map').evaluate("""async c => {
        const pixels = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        if (!pixels.some(n => n)) throw Error('Blank scene');
        return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', pixels)));
    }""")


def expanded_keyboard(p):
    stage = p.locator('#st-stage')
    expand = p.locator('#st-wide')
    expand.press('Enter')
    expect(stage).to_have_class(re.compile(r'\bwide\b'))
    # The first and last controls must wrap, not focus the hidden handoffs.
    last = p.locator('#st-loop')
    first = p.locator('#st-network')
    last.focus()
    p.keyboard.press('Tab')
    expect(first).to_be_focused()
    p.keyboard.press('Shift+Tab')
    expect(last).to_be_focused()
    p.keyboard.press('Escape')
    expect(stage).not_to_have_class(re.compile(r'\bwide\b'))
    expect(expand).to_be_focused()


def local_page(browser, width, height, reduced=False, retry=False, fault=None):
    touch = width < 500
    context = browser.new_context(viewport={'width': width, 'height': height},
                                  has_touch=touch, service_workers='block',
                                  reduced_motion='reduce' if reduced else 'no-preference')
    blocked, visits, errors = [], [], []

    def deny(route):
        blocked.append('unexpected request')
        route.abort()

    def deny_socket(socket):
        blocked.append('unexpected socket')
        socket.close()

    context.route('**/*', deny)
    context.route_web_socket('**/*', deny_socket)
    p = context.new_page()
    p.set_default_timeout(5000)
    p.on('pageerror', lambda error: errors.append(error))
    headers, content = {}, ASSET
    if fault == 'image':
        content, replacements = re.subn(rb'data:image/png;base64,[A-Za-z0-9+/=]+',
                                        b'data:image/png;base64,AA==', ASSET)
        assert replacements == 1
    elif fault == 'script':
        # A host's response policy can block even a correctly hashed script.
        headers['Content-Security-Policy'] = "script-src 'none'"

    def document(route):
        req = route.request
        if req.method != 'GET' or req.resource_type != 'document' or req.frame != p.main_frame:
            return deny(route)
        visits.append(req.method)
        if retry and len(visits) == 1:
            return route.fulfill(status=503, content_type='text/plain', body='Unavailable')
        route.fulfill(status=200, content_type='text/html; charset=utf-8', headers=headers, body=content)

    # Only this interception is allowed to return content. No real host is used.
    p.route(URL, document)
    response = p.goto(URL)
    if retry:
        assert response.status == 503
        expect(p.locator('#studio')).to_have_count(0)
        p.wait_for_timeout(300)
        assert visits == ['GET']
        response = p.reload()
    assert response.status == 200
    return p, visits, blocked, errors


def exercise(browser, width, height, reduced=False, retry=False):
    p, visits, blocked, errors = local_page(browser, width, height, reduced, retry)
    context, touch = p.context, width < 500
    expect(p.locator('#st-map')).to_be_visible()
    expect(p.locator('#st-replay-fallback:visible, #st-deck-error:visible')).to_have_count(0)
    expect(p.locator('.st-person')).to_have_count(6)
    events = p.locator('#st-events .st-event')
    expect(events).to_have_count(6)
    expect(events.first).to_contain_text('Sage')
    expect(events.last).to_contain_text('Sage')
    for actor in ['Nova', 'Atlas', 'Pico', 'Iris']:
        expect(events.filter(has_text=actor)).to_have_count(1)
    expect(events.filter(has_text='Bolt')).to_have_count(0)
    expect(p.locator('#st-mode')).to_have_text('Replay')
    expect(p.get_by_role('link', name='Silver Screen')).to_have_attribute('href', '/')
    public_ui(p)

    def activate(control):
        if touch:
            control.tap()
        else:
            control.click()

    play, position = p.locator('#st-play'), p.locator('#st-time')
    if reduced:
        expect(position).to_have_value('0')
        first = canvas_digest(p)
        p.wait_for_timeout(350)
        assert first == canvas_digest(p)
        expect(position).to_have_value('0')
        activate(play)
    start = position.input_value()
    p.wait_for_function("t => document.querySelector('#st-time').value !== t", arg=start)
    activate(play)
    position.evaluate("el=>{el.value=100; el.dispatchEvent(new Event('input')); el.blur()}")
    expect(position).to_have_value('100')
    parallel(p)
    expanded_keyboard(p)
    expect(position).to_have_value('100')
    parallel(p)
    screenshot(p, 'network')
    sign = p.locator('#st-sara')
    expect(sign).to_have_accessible_name(re.compile(r'\bSARA\b'))
    for keyboard in [False, True]:
        for control, mode in [(sign, 'deck'), (p.locator('#st-network'), 'network')]:
            if keyboard:
                control.press('Enter')
            else:
                activate(control)
            expect(p.locator('#st-stage')).to_have_attribute('data-view', mode)
            expect(p.locator('#st-' + mode)).to_have_attribute('aria-pressed', 'true')
            if mode == 'deck':
                expect(sign).to_be_hidden()
                expect(p.locator('#st-canvas')).to_be_visible()
                assert p.locator('#st-stage img').evaluate('el => el.complete && el.naturalWidth > 0')
                if not keyboard:
                    screenshot(p, 'deck')
            else:
                expect(sign).to_be_visible()
            expect(position).to_have_value('100')
            parallel(p)

    inspector = p.locator('#st-inspector')
    activate(p.locator('#tour'))
    expect(inspector).to_contain_text('Sage')
    activate(p.locator('#st-close'))
    for name in NAMES:
        person = p.locator('.st-person').filter(has_text=name)
        activate(person)
        activate(person)
        expect(inspector).to_be_visible()
        expect(inspector).to_contain_text(name)
        expect(person).to_have_attribute('aria-pressed', 'true')
        if name == 'Nova':
            parallel(p)
            screenshot(p, 'inspector')
        if name == 'Bolt':
            expect(inspector).to_contain_text(re.compile('standby|idle', re.I))
            expect(p.locator('#st-events .st-event.active')).to_have_count(0)
        if name == 'Iris':
            expect(inspector.locator('.st-i-item b')).to_have_text(['PASS'] * 4)
        public_ui(p)
        before = position.input_value()
        activate(p.locator('#st-close'))
        expect(inspector).to_be_hidden()
        expect(events.first).to_be_visible()
        expect(position).to_have_value(before)
    events.last.press('Enter')
    expect(inspector).to_be_visible()
    p.keyboard.press('Escape')
    expect(inspector).to_be_hidden()
    public_ui(p)
    assert visits == ['GET'] * (2 if retry else 1)
    assert not blocked, blocked
    assert not errors, errors
    assert context.storage_state() == {'cookies': [], 'origins': []}
    context.close()
    print(width, 'PASS six agents, parallel replay, sign, repeated taps, no subrequests,',
          len(visits), 'document GETs, reduced motion', reduced, 'manual reload', retry)


def failed_resources(browser):
    for fault in ['image', 'script']:
        p, visits, blocked, errors = local_page(browser, 390, 844, reduced=True, fault=fault)
        if fault == 'image':
            assert p.locator('#st-stage img').evaluate('img => img.complete && img.naturalWidth === 0')
            notice = p.locator('#st-deck-error')
            expect(notice).to_be_visible()
            expect(notice).to_contain_text(re.compile('Deck unavailable', re.I))
            for target in ['#st-deck', '#st-sara']:
                expect(p.locator(target)).to_be_hidden()
                expect(p.locator(target)).to_be_disabled()
            expect(p.locator('#st-stage')).to_have_attribute('data-view', 'network')
            expect(p.locator('#st-map')).to_be_visible()
            canvas_digest(p)
            # Unaffected playback and inspection should remain available.
            p.locator('#st-next').tap()
            parallel(p)
            p.locator('#tour').tap()
            expect(p.locator('#st-inspector')).to_contain_text('Sage')
            p.locator('#st-close').tap()
        else:
            fallback = p.locator('#st-replay-fallback')
            expect(fallback).to_be_visible()
            assert fallback.inner_text().strip()
            expect(p.locator('#st-events .st-event, .st-person')).to_have_count(0)
            expect(p.locator('#studio button:visible, #studio input:visible')).to_have_count(0)
            expect(p.locator('.return-home')).to_be_hidden()
        public_ui(p)
        assert visits == ['GET'] and not blocked and not errors
        assert p.context.storage_state() == {'cookies': [], 'origins': []}
        p.context.close()
        print(fault, 'PASS visible fallback, no unexpected requests or storage')


if __name__ == '__main__':
    inspect_asset()
    with sync_playwright() as engine:
        chromium = engine.chromium.launch(executable_path='/usr/bin/chromium')
        try:
            exercise(chromium, 1440, 960)
            exercise(chromium, 390, 844, retry=True)
            exercise(chromium, 320, 680, reduced=True)
            failed_resources(chromium)
        finally:
            chromium.close()
