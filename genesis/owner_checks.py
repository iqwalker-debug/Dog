"""Run the existing business journeys against a private, temporary local server."""
import functools
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def main():
    root = Path(__file__).resolve().parents[1]
    handler = functools.partial(Handler, directory=str(root / 'genesis' / 'public'))
    browser = os.getenv('GENESIS_CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
    results = []
    with TemporaryDirectory() as tmp, ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        pilot = Path(tmp) / 'owner.html'
        subprocess.run(['node','genesis/vercel/owner-preview.mjs',str(pilot)], cwd=root,check=True)
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            for width, label in [(390, 'Phone layout'), (1280, 'Desktop layout')]:
                env = dict(os.environ, GENESIS_WIDTH=str(width), GENESIS_PILOT=pilot.as_uri(),
                           GENESIS_URL=f'http://127.0.0.1:{server.server_port}',
                           GENESIS_CHROME=browser or '')
                env.pop('PYTHONOPTIMIZE', None)
                try:
                    run = subprocess.run([sys.executable, 'genesis/browser_test.py'],
                                         cwd=root, env=env, timeout=180, check=False)
                    success = run.returncode == 0
                except subprocess.TimeoutExpired:
                    success = False
                results.append((label, width, 'PASS' if success else 'FAIL'))
        finally:
            server.shutdown()
            thread.join()
    report = ['## Genesis owner checks', '', '| Layout | Width | Result |',
              '|---|---|---|'] + [f'| {label} | {width} px | {status} |' for label,width,status in results]
    report.extend(['', 'Fictional records only. Chromium checked the sample decision, saved forecast, '
                   'workspace isolation, review holds and blind scoring.',
                   '', 'These checks do not approve a release. Confirm independent review and ask Ian before release.'])
    print('\n'.join(report))
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8') as out:
            print('\n'.join(report), file=out)
    return int(any(status != 'PASS' for _,_,status in results))

if __name__ == '__main__':
    sys.exit(main())
