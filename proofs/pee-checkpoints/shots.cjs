// node proofs/pee-checkpoints/shots.cjs BASE_URL level OUT_DIR [width height [states]]   State 6 = a close look from the side, with the pee landing; 7 = the strong dog close up   Pictures of each state, from the game's own camera.
const { chromium } = require('playwright');
(async () => {
  const [, , base, level, out, w = 393, h = 852, only = '12345'] = process.argv, want = (n) => only.includes(n);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: w < 1000 ? 2 : 1, hasTouch: w < 1000, isMobile: w < 1000 });
  await p.goto(`${base}/?level=${level}&capture&scale=1`); await p.waitForFunction(() => window.__game, null, { timeout: 60000 }); await p.waitForTimeout(3000);
  await p.evaluate(() => { const G = window.__game, R = G.R, W = G.water, r = R.render, w = W?.render; window.__draw = (on) => { R.render = on ? r : () => {}; if (w) W.render = on ? w : () => {}; }; }); // picture off = full speed
  const draw = (on) => p.evaluate((on) => window.__draw(on), on), until = (f) => p.waitForFunction(f, null, { timeout: 30000 });
  const put = (i, dx, dz, a = 0.35) => p.evaluate(([i, dx, dz, a]) => { const G = window.__game, s = G.marks.spots[i], q = G.dog.group.position; q.set(s.x + dx, s.y + 0.6, s.z + dz); G.setHeading(Math.PI + a); }, [i, dx, dz, a]);
  const shot = async (n) => { await draw(true); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/${level}-${n}.png`, timeout: 60000 }); await draw(false); };
  await draw(false);
  if (want(1)) { await put(0, 0.2, 5, 0); await p.keyboard.down('KeyD'); await p.waitForTimeout(80); await p.keyboard.up('KeyD'); await p.waitForTimeout(700); await shot('1-ahead'); }
  if (want(2) || want(3)) { await put(0, 0.9, 0.9); await until(() => window.__game.marks.state.peeing); await p.waitForTimeout(650); if (want(2)) await shot('2-pee');
  await until(() => window.__game.marks.state.saved === 0); await p.waitForTimeout(100); if (want(3)) await shot('3-saved'); }
  if (want(4)) { await p.evaluate(() => { const G = window.__game, c = G.marks.piles[0]; G.dog.group.position.set(c.x, c.y + 0.6, c.z); }); await until(() => window.__game.marks.state.strongT > 0); await p.waitForTimeout(1200); await shot('4-strong'); }
  if (want(5)) { await until(() => window.__game.marks.state.strongT === 0); for (const k of ['ShiftLeft', 'KeyW', 'KeyA']) await p.keyboard.down(k); // circles beside the first checkpoint
  await p.evaluate(() => { setInterval(() => { const G = window.__game, s = G.marks.spots[0], q = G.dog.group.position; if (Math.hypot(q.x - s.x, q.z - s.z) > 4) q.set(s.x, s.y + 0.6, s.z + 2); }, 30); });
  await until(() => window.__game.marks.state.tired); await p.keyboard.up('KeyA'); await p.waitForTimeout(500); await shot('5-tired'); }
  if (want(6) || want(7)) await p.evaluate(() => { const G = window.__game, c = G.camera, aim = c.lookAt; G.buddies.forEach((x) => (x.dog.group.visible = false)); document.querySelector('#help').hidden = true;
    c.lookAt = () => { const s = G.marks.spots[0], q = G.dog.group.position, a = window.__near ? G.dog.group.rotation.y + 2.3 : -0.1; const o = window.__near ? q : s; c.position.set(o.x + Math.sin(a) * 2.6, s.y + 1.05, o.z + Math.cos(a) * 2.6); aim.call(c, window.__near ? q.x : (s.x + q.x) / 2, s.y + 0.5, window.__near ? q.z : (s.z + q.z) / 2); c.updateMatrixWorld(); }; });
  if (want(6)) { await put(0, 0.95, -0.05, 0); await until(() => window.__game.marks.state.peeing); await p.waitForTimeout(700); await shot('6-side'); }
  if (want(7)) { await p.evaluate(() => { window.__near = 1; const G = window.__game, c = G.marks.piles[0]; G.dog.group.position.set(c.x, c.y + 0.6, c.z); }); await until(() => window.__game.marks.state.strongT > 0); await p.waitForTimeout(1500); await shot('7-near'); }
  await b.close();
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
