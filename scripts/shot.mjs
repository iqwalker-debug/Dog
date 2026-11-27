// Screenshot feedback loop: renders a level in headless Chromium and saves a PNG to shots/.
//   npm run shot                          -> swimhole, 3840x2160
//   npm run shot -- station creek         -> several levels in one run
//   npm run shot -- station --wait=8 --size=1920x1080 --q="hour=17.5" [--hud]  (--hud keeps text overlays)
// Compare the output against reference/ (see CLAUDE.md for which painting matches which level).
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright'); }

const args = process.argv.slice(2);
const opt = (k, d) => (args.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d;
const levels = args.filter((a) => !a.startsWith('--'));
if (!levels.length) levels.push('swimhole');
const [w, h] = opt('size', '3840x2160').split('x').map(Number);
const wait = Number(opt('wait', '6')) * 1000;
const extra = opt('q', '');

mkdirSync('shots', { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0];

const browser = await playwright.chromium.launch({ args: ['--use-gl=angle', '--ignore-gpu-blocklist'] });
// Half-size viewport at deviceScaleFactor 2 gives the full pixel count without a giant CSS layout.
const page = await browser.newPage({ viewport: { width: Math.round(w / 2), height: Math.round(h / 2) }, deviceScaleFactor: 2 });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

for (const level of levels) {
  const url = `${base}?level=${level}&capture${extra ? '&' + extra : ''}`;
  await page.goto(url);
  await page.waitForFunction(() => window.__game, null, { timeout: 60000 }).catch(() => {});
  if (!args.includes('--hud')) await page.addStyleTag({ content: 'body > :not(canvas) { display: none !important; }' });
  await page.waitForTimeout(wait);
  const file = `shots/${level}${extra ? '-' + extra.replace(/[^\w.=-]+/g, '_') : ''}.png`;
  await page.screenshot({ path: file });
  console.log(`${file}  (${w}x${h})`);
}

if (errors.length) console.log('page errors:\n  ' + [...new Set(errors)].join('\n  '));
await browser.close();
await server.close();
process.exit(errors.length ? 1 : 0);
