"""Exercise the isolated GET-only local studio in Chromium. No live URL input."""
import hashlib
import json
import pathlib
import re
from playwright.sync_api import expect, sync_playwright

session = json.loads(pathlib.Path('.cache/studio/session.json').read_text())
assert re.fullmatch(r"http://127[.]0[.]0[.]1:[0-9]{1,5}", session["url"])
assert re.fullmatch(r"[.]cache/agent-studio-[a-zA-Z0-9_-]{6}", session["root"])
token = pathlib.Path(session['root'], 'access').read_text()
root = pathlib.Path('.cache/biosphere')
root.mkdir(mode=0o700, exist_ok=True)
errors = []
endpoint = '/api/second-brain/change-review'
base = session['url']


def setup(browser, w, h, reduced=False):
    page = browser.new_page(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=w < 500,
                            reduced_motion='reduce' if reduced else 'no-preference')
    page.set_default_timeout(5000)
    page.on('pageerror', lambda e: errors.append(e))
    page.goto(base)
    return page


def auth(p):
    p.locator('#st-login').click()
    p.locator('#token').fill(token)
    p.locator('#token').press('Enter')


def expect_mode(p, mode):
    expect(p.locator('#st-mode')).to_have_text(mode)


def no_review(p):
    assert 'dcfb6ac' not in p.content()
    expect(p.locator('#st-report details, #st-events .st-event, #st-gates .st-gate, #st-review .st-manual')).to_have_count(0)
    expect(p.locator('#st-inspector')).to_be_hidden()
    expect(p.locator('#st-inspector .st-evidence-file, #st-search, #st-chapters span')).to_have_count(0)
    expect(p.locator('#st-stats')).to_be_hidden()


def capture(p, name):
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), name
    p.evaluate('window.scrollTo(0,0)')
    p.mouse.move(0, 0)
    p.screenshot(path=str(root / (name + '.png')), full_page=True)


def digest(value):
    body = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':'))
    return hashlib.sha256(body.encode()).hexdigest()


def receipt(p, data):
    # Verify the received projection independently, then compare to rendered facts.
    assert data['snapshotDigest'] == digest({k: v for k, v in data.items() if k != 'snapshotDigest'})
    assert data['digest'] == digest({
        'input': {'objective': 'change-review', 'base': data['base'], 'head': data['head']},
        **{k: data[k] for k in ['inputVersion', 'files', 'manualReview', 'disposition']},
    })
    assert data['head'] == 'dcfb6ac3df4bc02ffeaf8c1ef566c619e1e0d630'
    assert len(data['files']) == len(set(t for f in data['files'] for t in f['tests'])) == 9
    assert len(data['handoffs']) == 6 and not data['metrics']['reused']
    assert data['metrics']['externalActions'] == 0
    stats = p.locator('#st-stats')
    expect(stats).to_be_visible()
    expect(stats.locator('.st-metric b')).to_have_text(['9', '9', '4/4', str(data['metrics']['elapsedMs']) + ' ms'])
    expect(p.locator('#st-stamp')).to_contain_text(data['recordedAt'][:10])
    events = p.locator('#st-events button.st-event')
    expect(events).to_have_count(6)
    names = {'orchestrator': 'Sage', 'research': 'Nova', 'architect': 'Atlas',
             'engineer': 'Pico', 'verifier': 'Iris', 'reliability': 'Bolt'}
    for event, handoff in zip(events.all(), data['handoffs']):
        expect(event).to_contain_text(names[handoff['agent']])
    assert [check['status'] for check in data['checks']] == ['PASS'] * 4
    expect(p.locator('#st-gates .st-gate b')).to_have_text(['PASS'] * 4)
    assert len(data['manualReview']) == 2
    expect(p.locator('#st-review button.st-manual')).to_have_count(2)


def layout(p, view):
    for mode in ['network', 'deck']:
        expect(p.locator('#st-' + mode)).to_have_attribute('aria-pressed', str(mode == view).lower())
    expect(p.locator('#st-stage')).to_have_attribute('data-view', view)
    sign = p.locator('#st-sara')
    if view == 'network':
        expect(sign).to_be_visible()
        expect(sign).to_have_accessible_name(re.compile(r'\bSARA\b'))
        expect(p.locator('#st-map')).to_have_attribute('aria-label', re.compile(r'\bSARA\b'))
    else:
        expect(sign).to_be_hidden()
    surface = p.locator('#st-map' if view == 'network' else '#st-canvas')
    expect(surface).to_be_visible()
    # Fail on an unpainted canvas, even when its bounding box is correct.
    assert surface.evaluate("""canvas => {
        const ctx = canvas.getContext('2d'), colors = new Set();
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        for (let i=0; i<pixels.length; i+=4*137) {
            if (pixels[i+3]) colors.add(pixels[i]*65536 + pixels[i+1]*256 + pixels[i+2]);
        }
        return colors.size > 10;
    }""")


def visible_names(p):
    # Canvas pixels can be correct while a floating toolbar covers a label.
    expect(p.locator('#st-labels .st-tag')).to_have_count(6)
    blocked = p.evaluate("""() => {
        const overlays = [...document.querySelectorAll('.st-switch,#st-wide,#st-action,#st-sara')]
            .map(el => el.getBoundingClientRect()).filter(r => r.width && r.height);
        return [...document.querySelectorAll('#st-labels .st-tag')].filter(el => {
            const range = document.createRange();
            range.selectNodeContents(el);
            const text = range.getBoundingClientRect();
            return overlays.some(r => r.left < text.right && r.right > text.left &&
                r.top < text.bottom && r.bottom > text.top);
        }).map(el => el.textContent);
    }""")
    assert not blocked, (p.viewport_size, 'Toolbar obscures agent names', blocked)


def parallel(p):
    active = p.locator('#st-events .st-event.active')
    expect(active).to_have_count(2)
    for name in ['Nova', 'Atlas']:
        expect(active.filter(has_text=name)).to_have_count(1)


def enter_building(p, w):
    # Exercise the landmark itself, separately from the Deck toolbar button.
    sign, network = p.locator('#st-sara'), p.locator('#st-network')
    time = p.locator('#st-time').input_value()
    for keyboard in [False, True]:
        for button, target in [(sign, 'deck'), (network, 'network')]:
            if keyboard:
                button.press('Enter')
            elif w < 500:
                button.tap()
            else:
                button.click()
            layout(p, target)
            parallel(p)
            expect(p.locator('#st-time')).to_have_value(time)
            expect(p.locator('#st-play')).to_have_attribute('aria-label', 'Play replay')


def still_frame(p):
    # Hash every canvas pixel in the browser. A stopped slider alone would
    # not detect an independent clock advancing the building's animation.
    assert p.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
    expect(p.locator('#st-play')).to_have_attribute('aria-label', 'Play replay')
    surface = p.locator('#st-map')
    expect(surface).to_be_visible()
    pixels = """async el => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const image = el.getContext('2d').getImageData(0, 0, el.width, el.height);
        return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', image.data)));
    }"""
    frame = surface.evaluate(pixels)
    p.wait_for_timeout(350)
    assert surface.evaluate(pixels) == frame, 'Reduced-motion network continued to animate while paused'


def inspecting(p, name):
    region = p.locator('#st-inspector')
    expect(region).to_be_visible()
    expect(region).to_contain_text(name)
    expect(p.locator('#st-events')).to_be_hidden()
    expect(p.locator('#st-play')).to_have_attribute('aria-label', 'Play replay')
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
    return region


def dismiss(p, keyboard=False):
    position = p.locator('#st-time').input_value()
    if keyboard:
        p.keyboard.press('Escape')
    else:
        p.locator('#st-close').click()
    expect(p.locator('#st-inspector')).to_be_hidden()
    expect(p.locator('#st-events')).to_be_visible()
    expect(p.locator('#st-play')).to_have_attribute('aria-label', 'Play replay')
    expect(p.locator('#st-time')).to_have_value(position)


def check_details(p, item):
    expect(p.locator('#st-report')).to_be_visible()
    details = p.locator('#st-report details:visible').filter(
        has=p.locator('summary').filter(has_text=item['path']))
    expect(details).to_have_count(1)
    expect(details).to_have_attribute('open', '')
    expect(p.locator('#st-report details[open]')).to_have_count(1)
    expect(details.locator('summary')).to_be_focused()
    expect(details).to_contain_text(item['area'])
    assert details.locator('.st-r-body code').all_text_contents() == item['tests']


def evidence(p, data, w):
    # Start with the selected researcher and switch directly to the other
    # parallel branch using the keyboard. Select a real path from the receipt.
    nova = inspecting(p, 'Nova')
    item = next(f for f in data['files'] if f['path'] == 'src/kernel.ts')
    expect(nova.locator('.st-evidence-file code')).to_have_text([f['path'] for f in data['files']])
    atlas = p.locator('.st-person').filter(has_text='Atlas')
    atlas.press('Enter')
    parallel(p)
    panel = inspecting(p, 'Atlas')
    # A test may be linked to multiple files. Keep those associations separate.
    pairs = [(test, f['path']) for f in data['files'] for test in f['tests']]
    expect(panel.locator('.st-evidence-file code')).to_have_text([test for test, _ in pairs])
    expect(panel.locator('.st-evidence-file small')).to_have_text(['For ' + path for _, path in pairs])
    capture(p, f'inspector{w}')
    dismiss(p, keyboard=True)
    expect(atlas).to_be_focused()
    p.locator('.st-person').filter(has_text='Nova').click()
    link = inspecting(p, 'Nova').locator('.st-evidence-file').filter(has_text=item['path'])
    if w < 500:
        link.tap()
    else:
        link.press('Enter')
    check_details(p, item)
    p.locator('#st-home').click()
    expect(p.locator('#st-stage')).to_be_visible()
    atlas.click()
    test_link = inspecting(p, 'Atlas').locator('.st-evidence-file').filter(has_text='tests/policy.test.ts')
    if w < 500:
        test_link.tap()
    else:
        test_link.click()
    check_details(p, item)
    p.locator('#st-home').click()
    expect(p.locator('#st-stage')).to_be_visible()


def filters(p, data):
    query = p.locator('#st-search')
    toggle = p.locator('#st-manual-only')
    reset = p.locator('#st-reset')
    rows = p.locator('#st-report details:visible summary')
    result = p.locator('#st-results')
    expect(toggle).to_have_attribute('aria-pressed', 'false')
    for term in ['src/kernel.ts', 'tests/policy.test.ts', 'Request validation', '  SRC/KERNEL.TS ']:
        query.fill(term)
        expected = [f['path'] for f in data['files'] if any(
            term.strip().lower() in value.lower() for value in [f['path'], f['area'], *f['tests']])]
        assert len(expected) == 1
        expect(rows).to_have_count(1)
        expect(rows).to_contain_text(expected[0])
        expect(result).to_have_text('1 of 9 files')
        if term.startswith('tests/'):
            expect(rows).to_contain_text(term)
    query.fill('no-such-file-here')
    expect(rows).to_have_count(0)
    expect(result).to_have_text('0 of 9 files')
    expect(p.locator('.st-r-empty')).to_be_visible()
    reset.press('Enter')
    expect(query).to_be_focused()
    expect(query).to_have_value('')
    expect(rows).to_have_count(9)
    expect(p.locator('.st-r-empty')).to_be_hidden()
    toggle.click()
    expect(toggle).to_have_attribute('aria-pressed', 'true')
    expect(rows).to_have_count(2)
    for i, path in enumerate(data['manualReview']):
        expect(rows.nth(i)).to_contain_text(path)
    toggle.click()
    expect(rows).to_have_count(9)
    toggle.click()
    # Leave a deliberately empty filter while navigating to an exact file.
    query.fill('src/kernel.ts')
    expect(rows).to_have_count(0)
    p.locator('#st-home').click()


def review_links(p, data):
    p.locator('#st-open').click()
    filters(p, data)
    for i, path in enumerate(data['manualReview']):
        p.locator('#st-review button.st-manual').nth(i).click()
        check_details(p, next(f for f in data['files'] if f['path'] == path))
        expect(p.locator('#st-search')).to_have_value('')
        expect(p.locator('#st-manual-only')).to_have_attribute('aria-pressed', 'false')
        expect(p.locator('#st-report details:visible')).to_have_count(9)
        p.locator('#st-home').click()
        expect(p.locator('#st-stage')).to_be_visible()


def historical_variant(browser, width, height, repairs):
    """Synthetic successful run with report reuse (0) or recovered checkpoints (1, 2)."""
    p = setup(browser, width, height, True)
    seen = []

    def substitute(route):
        seen.append(route.request.method)
        data = route.fetch().json()
        assert data.pop('snapshotDigest') == digest(data)
        steps = data['handoffs']
        assert len(steps) == 6 and steps[-2]['artifact'] == 'report.json'
        if repairs:
            # Reverse the normal completion order. Presentation must retain concurrency.
            steps[1:3] = sorted(steps[1:3], key=lambda step: step['agent'])
            steps[1:1] = [{'agent': 'reliability', 'artifact': 'checkpoint', 'status': 'FAIL'}] * repairs
            data['metrics'].update(reused=False, firstPass=False, repairs=repairs)
        else:
            data['handoffs'] = [steps[0], steps[-2], steps[-2], steps[-1]]
            data['metrics'].update(reused=True, collected=0, firstPass=True, repairs=0)
        data['snapshotDigest'] = digest(data)
        route.fulfill(json=data)

    p.route('**' + endpoint, substitute)
    auth(p)
    expect_mode(p, 'Replay')
    expect(p.locator('#st-gates .st-gate b')).to_have_text(['PASS'] * 4)
    expect(p.locator('#st-review .st-manual')).to_have_count(2)
    events = p.locator('#st-events .st-event')
    active = p.locator('#st-events .st-event.active')
    expect(events).to_have_count(6 + repairs if repairs else 4)
    if repairs:
        expect(events.filter(has_text='Bolt')).to_have_count(repairs)
        for j in range(repairs):
            events.nth(j + 1).click()
            expect(active).to_have_count(1)
            expect(active).to_contain_text(f'{j + 1} of {repairs}')
            expect(p.locator('#st-action')).to_contain_text('Bolt')
            expect(inspecting(p, 'Bolt')).not_to_contain_text('Standby')
            dismiss(p)
        events.nth(repairs + 1).click()
        expect(events.nth(repairs + 1)).to_contain_text('Atlas')
        expect(p.locator('.st-person.standby')).to_have_count(0)
        dismiss(p)
    else:
        expect(events.filter(has_text='Parallel')).to_have_count(0)
        expect(p.locator('.st-person.standby')).to_have_count(4)
        for role in ['Nova', 'Atlas', 'Pico', 'Bolt']:
            p.locator('.st-person').filter(has_text=role).click()
            expect(active).to_have_count(0)
            expect(p.locator('#st-action')).to_contain_text('Standby')
            expect(inspecting(p, role)).to_contain_text(re.compile('standby', re.I))
        dismiss(p)
        for i, phrase in [(1, 'saved brief'), (2, '4 report check')]:
            events.nth(i).click()
            expect(active).to_have_count(1)
            expect(active).to_contain_text(phrase)
            inspecting(p, 'Iris')
            dismiss(p)
    for mode in ['deck', 'network']:
        p.locator('#st-' + mode).click()
        layout(p, mode)
        visible_names(p)
        if repairs:
            parallel(p)
        else:
            expect(active).to_contain_text('Iris')
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
    still_frame(p)
    events.last.click()
    expect(active).to_have_count(1)
    expect(active).to_contain_text('Delivered for owner review')
    inspecting(p, 'Sage')
    assert seen == ['GET']
    p.close()
    print('PASS', width, 'recovered checkpoints', repairs, 'reused', not repairs, 'one GET')


with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/chromium')
    for w, h in [(1440, 960), (1024, 860), (390, 844), (320, 680)]:
        p = setup(b, w, h)
        expect_mode(p, 'Locked')
        no_review(p)
        assert p.request.get(base + endpoint).status == 401
        reads = []
        p.on('request', lambda r: reads.append(r.method) if r.url.endswith(endpoint) else None)
        capture(p, f'locked{w}')
        with p.expect_response(base + endpoint) as response:
            auth(p)
        expect_mode(p, 'Replay')
        data = response.value.json()
        receipt(p, data)
        layout(p, 'network')
        expect(p.locator('#st-play')).to_have_attribute('aria-label', 'Pause')
        # Hit Nova's sprite in scene space, away from the label and crew list.
        box = p.locator('#st-map').bounding_box()
        x = box['x'] + box['width'] * .129
        y = box['y'] + box['height'] * (453 - 65) / 820
        if w < 500:
            p.touchscreen.tap(x, y)
        else:
            p.mouse.click(x, y)
        parallel(p)
        evidence(p, data, w)
        p.locator('.st-person').filter(has_text='Nova').click()
        parallel(p)
        dismiss(p)
        enter_building(p, w)
        t = p.locator('#st-time').input_value()
        for mode in ['deck', 'network']:
            p.locator('#st-' + mode).click()
            layout(p, mode)
            parallel(p)
            expect(p.locator('#st-play')).to_have_attribute('aria-label', 'Play replay')
            expect(p.locator('#st-time')).to_have_value(t)
            capture(p, f'{mode}{w}')
            visible_names(p)
        # Each phase has its own stop. Parallel work shares one stop.
        expect(p.locator('#st-chapters span')).to_have_count(5)
        expect(p.locator('#st-chapters .current i')).to_have_count(2)
        p.locator('#st-action').click()
        inspecting(p, 'Nova')
        expect(p.locator('#st-time')).to_have_value(t)
        dismiss(p)
        p.locator('#st-next').click()
        expect(p.locator('#st-events .st-event.active')).to_contain_text('Pico')
        p.locator('#st-prev').click()
        parallel(p)
        expect(p.locator('#st-play')).to_have_attribute('aria-label', 'Play replay')
        p.locator('#st-events .st-event').first.click()
        inspecting(p, 'Sage')
        p.locator('#st-time').evaluate("e=>{e.value=88;e.dispatchEvent(new Event('input'));e.blur()}")
        expect(p.locator('#st-time')).to_have_value('88')
        expect(p.locator('#st-inspector')).to_be_hidden()
        p.locator('.st-person').filter(has_text='Nova').click()
        inspecting(p, 'Nova')
        before = p.locator('#st-time').input_value()
        p.locator('#st-play').click()
        expect(p.locator('#st-inspector')).to_be_hidden()
        p.wait_for_function("t => document.querySelector('#st-time').value !== t", arg=before)
        capture(p, f'preview{w}')
        p.locator('#st-play').click()
        t = p.locator('#st-time').input_value()
        p.wait_for_timeout(220)
        assert t == p.locator('#st-time').input_value()
        for i, name in enumerate(['Sage', 'Nova', 'Atlas', 'Pico', 'Iris', 'Bolt']):
            person = p.locator('.st-person').nth(i)
            person.click(click_count=2)
            expect(person).to_have_attribute('aria-pressed', 'true')
            panel = inspecting(p, name)
            if name == 'Iris':
                for gate in p.locator('#st-gates .st-gate span').all_text_contents():
                    expect(panel).to_contain_text(gate)
            if name == 'Bolt':
                expect(panel).to_contain_text(re.compile('standby', re.I))
        expect(p.locator('#st-action')).to_contain_text('Standby')
        expect(p.locator('#st-events .st-event.active')).to_have_count(0)
        dismiss(p)
        p.locator('#st-events .st-event').last.click()
        expect(p.locator('#st-events .st-event.active')).to_contain_text('Sage')
        panel = inspecting(p, 'Sage')
        expect(panel).to_contain_text('Delivered for owner review')
        panel.get_by_role('button', name=re.compile('Next handoff')).click()
        expect(inspecting(p, 'Sage')).to_contain_text('Pinned both revisions')
        panel.get_by_role('button', name=re.compile('Previous handoff')).click()
        expect(inspecting(p, 'Sage')).to_contain_text('Delivered for owner review')
        dismiss(p, keyboard=True)
        expect(p.locator('#st-events .st-event').last).to_be_focused()
        p.locator('#st-wide').click()
        expect(p.locator('#st-stage')).to_have_class('st-stage wide')
        p.keyboard.press('Escape')
        expect(p.locator('#st-stage')).not_to_have_class('st-stage wide')
        p.locator('#st-speed').click()
        expect(p.locator('#st-speed')).to_have_text('1.5×')
        p.locator('#st-loop').click()
        expect(p.locator('#st-loop')).to_have_attribute('aria-pressed', 'false')
        p.locator('#st-next').click()
        expect(p.locator('#st-time')).to_have_value('360')
        expect(p.locator('#st-now')).to_have_text('0:36')
        review_links(p, data)
        p.locator('#st-open').click()
        expect(p.locator('#st-report')).to_be_visible()
        expect(p.locator('#st-report')).to_contain_text(data['digest'])
        expect(p.locator('#st-report details')).to_have_count(9)
        if not p.locator('#st-report details').nth(2).evaluate('el => el.open'):
            p.locator('#st-report details summary').nth(2).click()
        capture(p, f'report{w}')
        p.locator('#st-work').click()
        expect(p.locator('#brain-title')).to_be_visible()
        p.locator('#st-home').click()
        p.locator('.st-person').filter(has_text='Nova').click()
        expect(inspecting(p, 'Nova')).to_contain_text('src/kernel.ts')
        assert reads == ['GET'], reads
        with p.expect_navigation():
            p.locator('#st-login').click()
        expect_mode(p, 'Locked')
        no_review(p)
        p.close()
        print(w, 'PASS signed out, receipt, SARA sign and Deck round trip, parallel handoffs, 6 inspectors, repeated taps, 1 GET, search, links, workspace, logout')

    for fault in ['offline', 'report', 'metric', 'handoff']:
        p = setup(b, 390, 844, True)

        def fail(route):
            if fault == 'offline':
                return route.fulfill(status=503, body='{}')
            data = route.fetch().json()
            if fault == 'report':
                data['files'][0]['path'] = 'fake.ts'
            elif fault == 'metric':
                data['metrics']['elapsedMs'] += 1
            else:
                data['handoffs'][1]['agent'] = 'reliability'
            route.fulfill(json=data)

        p.route('**' + endpoint, fail, times=1)
        auth(p)
        expect_mode(p, 'Offline')
        no_review(p)
        assert 'fake.ts' not in p.content()
        p.locator('#st-open').click()
        expect_mode(p, 'Replay')
        expect(p.locator('#st-play')).to_have_attribute('aria-label', 'Play replay')
        expect(p.locator('#st-time')).to_have_value('0')
        p.close()
        print(fault, 'PASS closed on failure, GET retry, reduced motion')

    # The real disconnect reloads the document. Keep this one alive to test
    # the epoch guard against a response arriving after the owner state clears.
    p = setup(b, 390, 844, True)
    held = []
    p.route('**' + endpoint, lambda route: held.append(route), times=1)
    auth(p)
    expect_mode(p, 'Loading')
    assert len(held) == 1
    pending = held[0].fetch()
    assert pending.status == 200
    p.evaluate("document.body.dataset.owner = 'locked'")
    expect_mode(p, 'Locked')
    with p.expect_response(base + endpoint):
        held[0].fulfill(response=pending)
    p.wait_for_timeout(200)
    expect_mode(p, 'Locked')
    no_review(p)
    p.close()
    print('PASS late authenticated response after owner state cleared')
    for width, height in [(390, 844), (1440, 960)]:
        for repairs in (0, 1, 2):
            historical_variant(b, width, height, repairs)
    b.close()
    assert not errors, errors
