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
    print(f'PASS {width} owner map: 7 areas, strict CSP, no page errors, no sideways scroll, quick fix applied and undone')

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
