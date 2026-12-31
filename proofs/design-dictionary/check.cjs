// node proofs/design-dictionary/check.cjs BASE_URL level   Goals, hints, sniff, menu and end card, played with real keys and taps on a phone-size page. The picture is switched off, so the game runs at full speed.
const { chromium } = require('playwright');
(async () => {
  const [, , base, level] = process.argv; let bad = 0;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true }), errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const say = (name, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${level}: ${name}  ${more}`); };
  const open = async () => { await p.goto(`${base}/?level=${level}`); await p.waitForFunction(() => window.__game && window.__game.guide, null, { timeout: 60000 }); await p.evaluate(() => { const G = window.__game; G.R.render = () => {}; if (G.water?.render) G.water.render = () => {}; }); };
  const until = (f, a) => p.waitForFunction(f, a, { timeout: 30000 }).then(() => true, () => false);
  const hint = () => p.locator('#hint').textContent(), pos = () => p.evaluate(() => { const G = window.__game, q = (G.dog || G.pack[0].dog).group.position; return [q.x, q.z, G.s || 0]; });
  await open();
  say('the first hint says how to move', await until(() => /Drag up/.test(document.getElementById('hint').textContent)), await hint());
  await p.mouse.move(200, 600); await p.mouse.down(); await p.mouse.move(200, 500);
  say('walking answers it with a tick', await until(() => document.getElementById('hint').textContent === '✓')); await p.mouse.up();
  // menu
  await p.locator('#menu-btn').tap(); const a = await pos(); await p.keyboard.down('KeyW'); await p.waitForTimeout(600); const c = await pos(); await p.keyboard.up('KeyW');
  say('the menu holds the level still', JSON.stringify(a) === JSON.stringify(c));
  say('it shows every goal and five levels', await p.locator('#panel li').count() >= 2 && await p.locator('#panel .levels button').count() === 5, `${await p.locator('#panel li').count()} goals`);
  const fits = await p.evaluate(() => { const r = document.querySelector('#panel>div').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; });
  say('it fits the phone', fits);
  await p.locator('#panel .main').tap(); await p.waitForTimeout(50); say('Continue goes on', await p.evaluate(() => !window.__game.guide.open));
  if (level !== 'trail') {
    // sniff: follow the shown direction to the treat
    await until(() => /Sniff/.test(document.getElementById('hint').textContent)); say('the next hint names the goal and the sniff', /Find all \d+ treats/.test(await hint()), await hint());
    await p.getByRole('button', { name: 'Sniff', exact: true }).tap(); await p.waitForTimeout(1500);
    const s = await p.evaluate(() => { const G = window.__game, q = G.dog.group.position, near = G.treats.filter((t) => t.visible).map((t) => [Math.atan2(t.position.x - q.x, t.position.z - q.z), Math.hypot(t.position.x - q.x, t.position.z - q.z)]).sort((x, y) => x[1] - y[1])[0]; const P = G.scene.getObjectByName('scent').geometry.attributes.position; const n = G.scent.shown; let e = 0; for (let i = 0; i < n; i++) if (P.getY(i) > -900) e = i; return { n, d: near[1], off: Math.abs(Math.sin(near[0] - Math.atan2(P.getX(e) - q.x, P.getZ(e) - q.z))) }; });
    say('paw prints lead to the nearest treat', s.n > 0 && s.off < 0.35, `${s.n} prints, treat ${s.d.toFixed(1)} m away`);
    // take every treat, wait for the card
    const total = await p.evaluate(() => window.__game.treats.length);
    for (let i = 0; i < total; i++) { await p.evaluate((i) => { const G = window.__game, t = G.treats[i].position; if (G.treats[i].visible) G.dog.group.position.set(t.x, t.y, t.z); }, i); if (!await until((i) => !window.__game.treats[i].visible, i)) { say('treat ' + i + ' can be taken', false); break; } }
  } else await p.evaluate(() => { const G = window.__game; G.go(G.PATH_LEN - 13); G.walk(true); });
  say('the main goal opens the end card', await until(() => window.__game.guide.open && /Good dog/.test(document.getElementById('panel').textContent)), (await p.locator('#panel .main').textContent().catch(() => '')));
  if (process.argv[4]) await p.screenshot({ path: process.argv[4] });
  const best = await p.evaluate(() => JSON.parse(localStorage.getItem('dog-paws'))); say('the paws are saved', best[level] >= 1, JSON.stringify(best));
  await p.locator('#panel .main').tap(); await p.waitForURL((u) => !u.search.includes('=' + level), { timeout: 15000 }).catch(() => {});
  say('Next opens another level by tap', !p.url().includes('=' + level), p.url().split('?')[1]);
  await open(); await p.waitForTimeout(300); const again = await hint(); say('a learned hint does not come back', !/Drag up/.test(again), again || '(none)');
  say('no page errors', !errors.length, errors.join(' | ')); await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
