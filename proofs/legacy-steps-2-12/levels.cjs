const { chromium } = require('playwright');
const pages = ['swimhole','trail','bluff','creek','river','station','swimstation'].map(l => [l, `?level=${l}`])
  .concat([['showroom', '?showroom'], ['showroom-golden-face', '?showroom=golden&face']]);
(async () => {
  const browser = await chromium.launch();
  const lines = [];
  for (const [name, q] of pages) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const errs = [];
    page.on('pageerror', e => errs.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errs.push('console.error: ' + m.text()); });
    await page.goto('http://localhost:4173/' + q, { waitUntil: 'load' });
    await page.waitForTimeout(6000);
    const canvas = await page.locator('canvas').count();
    await page.screenshot({ path: `${name}.jpg`, type: 'jpeg', quality: 70 });
    lines.push(`${name}\t${q}\tcanvas=${canvas}\terrors=${errs.length}${errs.length ? '\t' + errs.slice(0,3).join(' | ') : ''}`);
    await page.close();
  }
  await browser.close();
  console.log(lines.join('\n'));
})();
