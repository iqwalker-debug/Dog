"""Owner map check: the built /map/ page (from reference/genesis-pilot) under its strict CSP.
Serves /tmp/genesis-deployment (run genesis/vercel/build.mjs first). Fictional sample only."""
import functools, os, shutil, sys
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def check(page, width):
    errs, csp = [], []
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.on('console', lambda m: csp.append(m.text) if 'Content Security Policy' in m.text or 'Refused' in m.text else None)
    media = []
    page.on('request', lambda r: media.append(r.url) if r.resource_type == 'media' or r.url.endswith('.mp3') else None)
    page.goto(base + '/map/')
    page.wait_for_selector('[data-hub="bookings"]')
    assert page.locator('[data-hub]').count() == 7
    assert 'Fix' in page.get_attribute('[data-hub="bookings"]', 'aria-label')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'sideways scroll'
    page.click('[data-hub="bookings"]')
    page.click('[data-cmd="fix"]')
    page.click('#qLever')
    page.wait_for_selector('[data-q="undo"]')
    page.click('[data-q="undo"]')
    page.wait_for_function("document.body.innerText.includes('undone')")
    assert not errs, errs
    assert not csp, csp
    # Sound is cut: no Listen buttons anywhere, the tour still runs to its end, no audio is fetched.
    assert page.locator('#quickDialog[open]').count() == 1
    assert page.locator('button.listen').count() == 0, 'Listen button left'
    assert not media, media
    page.goto(base + '/map/')
    page.wait_for_selector('[data-hub="bookings"]')
    page.fill('#findMap', 'Tour')
    page.click('#findResults [data-pick]:has-text("Tour")')
    steps = 0
    while page.locator('#mapTour:not([hidden]) [data-tour="next"]').count():
        assert page.locator('button.listen').count() == 0
        steps += 1
        page.click('#mapTour [data-tour="next"]')
    assert steps == 5, steps
    page.click('#globeToggle')
    page.wait_for_selector('#planetView[open]')
    assert page.locator('button.listen').count() == 0
    page.goto(base + '/map/')
    page.wait_for_selector('[data-hub="bookings"]')
    page.fill('#findMap', 'Recall')
    page.click('#findResults [data-pick]:has-text("Recall")')
    page.wait_for_selector('#endMemory')
    page.goto(base + '/map/')
    page.wait_for_selector('[data-hub="bookings"]')
    page.fill('#findMap', 'journey')
    page.click('#findResults [data-pick]:has-text("Journey")')
    page.wait_for_selector('#hBack')
    assert page.locator('button.listen').count() == 0
    assert not errs, errs
    assert not media, media
    assert not errs, errs
    print(f'PASS {width} owner map: 7 areas, strict CSP, no page errors, no sideways scroll, quick fix applied and undone, 5-step tour, globe, recall, journey, no sound')

server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory='/tmp/genesis-deployment'))
Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}'
try:
    with sync_playwright() as w:
        b = w.chromium.launch(executable_path=os.getenv('GENESIS_CHROME') or shutil.which('google-chrome') or shutil.which('chromium') or None, args=['--no-sandbox', '--disable-gpu'])
        for width in (320, 390, 1280):
            p = b.new_page(viewport={'width': width, 'height': 840}); p.set_default_timeout(9000)
            check(p, width); p.close()
        b.close()
finally:
    server.shutdown()
