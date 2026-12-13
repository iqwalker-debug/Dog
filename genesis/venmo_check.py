"""Audit page: a raw Venmo statement CSV is linked to bookings and flags a Venmo-paid Day Trip.
Synthetic data only. Serves /tmp/genesis-deployment (build first)."""
import os, shutil, subprocess, tempfile, time
from playwright.sync_api import sync_playwright

head = 'Account Statement - (@synthetic-test)\n,ID,Datetime,Type,Status,Note,From,To,Amount (total),Amount (fee),Funding Source\n'
book = 'id,date,time,service,status\nT01,2026-12-12,08:00,Trip,confirmed\nT02,2026-12-19,08:00,Trip,confirmed\n'
files = dict(b=book, c=book.replace('confirmed', 'verified'), d='id,due\nT01,45\nT02,45\n', s='id,transaction,amount\n',
             v=head + ',9001,2026-12-12T07:00:00,Payment,Complete,T01 trip,Payer 01,Business,"+ $45.00",0,Venmo balance\n'
                    + ',9003,2026-12-05T09:00:00,Payment,Complete,day trip M.,Payer 02,Business,"+ $45.00",0,Venmo balance\n')
tmp = tempfile.mkdtemp()
for k, t in files.items():
    open(os.path.join(tmp, k + '.csv'), 'w').write(t)
chrome = os.environ.get('GENESIS_CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
srv = subprocess.Popen(['python3', '-m', 'http.server', '8774', '--bind', '127.0.0.1'], cwd='/tmp/genesis-deployment',
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(**({'executable_path': chrome} if chrome else {}))
        pg = b.new_page(viewport={'width': 390, 'height': 844})
        errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and errors.append(m.text))
        pg.goto('http://127.0.0.1:8774/audit.html')
        for k in files:
            pg.set_input_files('#' + k, os.path.join(tmp, k + '.csv'))
        pg.evaluate("document.getElementById('setup').open=true")
        pg.click('#run')
        pg.wait_for_selector('text=Venmo-paid Day Trips missing from bookings')
        body = pg.text_content('body')
        assert not errors, errors
        assert pg.inner_text('#error') == ''
        assert pg.locator('#cards article').count() == 2, pg.locator('#cards article').count()
        assert 'Venmo record 1 • 9001' in body and 'Payer 0' not in body
        assert pg.evaluate("document.getElementById('gate').getBoundingClientRect().height") < 400
        print('PASS audit page reads a raw Venmo statement: 1 linked, 1 Venmo-only Day Trip flagged, no payer names')
        ex = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'reconcile', 'examples')
        for width in (320, 390, 1280):
            pg = b.new_page(viewport={'width': width, 'height': 844})
            errors = []
            pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.on('console', lambda m: m.type == 'error' and errors.append(m.text))
            pg.goto('http://127.0.0.1:8774/reconcile.html')
            pg.set_input_files('#b', os.path.join(ex, 'bookings.csv'))
            pg.set_input_files('#v', os.path.join(ex, 'venmo.csv'))
            pg.set_input_files('#s', os.path.join(ex, 'stripe.csv'))
            pg.click('#run')
            pg.wait_for_selector('#report:not([hidden])')
            assert not errors, errors
            assert pg.locator('#cards article').count() == 6, pg.locator('#cards article').count()
            assert pg.inner_text('#missing') == '1' and pg.inner_text('#over') == '0'
            body = pg.text_content('body')
            assert 'Payer 01' not in body and 'example.invalid' not in body
            assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'sideways scroll'
            pg.click('#demo')
            assert pg.text_content('#origin').startswith('Synthetic sample')
            if width == 390 and os.environ.get('GENESIS_SHOT'):
                pg.evaluate('scrollTo(0,0)')
                pg.screenshot(path=os.environ['GENESIS_SHOT'])
            print(f'PASS {width} reconcile page: 6 items, 1 Venmo-only Day Trip, no payer data, no sideways scroll')
finally:
    srv.kill()
    shutil.rmtree(tmp)
