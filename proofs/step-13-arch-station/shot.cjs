// usage: node shot.cjs <query> <out.jpg> [width height wait_ms]
const { chromium } = require('playwright');
(async () => {
  const [q, out, w = 1920, h = 1080, wait = 7000, key = '', hold = 0] = process.argv.slice(2);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('console.error: ' + m.text()); });
  await page.goto('http://localhost:4173/' + q, { waitUntil: 'load' });
  await page.waitForTimeout(+wait);
  if (key) { await page.keyboard.down(key); await page.waitForTimeout(+hold); await page.keyboard.up(key); await page.waitForTimeout(1500); }
  await page.screenshot({ path: out, type: 'jpeg', quality: 80 });
  console.log(`${q}\tcanvas=${await page.locator('canvas').count()}\terrors=${errs.length}${errs.length ? '\t' + errs.slice(0, 3).join(' | ') : ''}`);
  await browser.close();
})();
