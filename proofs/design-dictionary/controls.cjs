// node proofs/design-dictionary/controls.cjs BASE_URL level   A thumb that trembles goes straight, a long drag runs, a throw lands where the dog looks. Picture off, phone size.
const { chromium } = require('playwright');
(async () => {
  const [, , base, level] = process.argv; let bad = 0;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true }), errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const say = (name, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${level}: ${name}  ${more}`); };
  await p.goto(`${base}/?level=${level}`); await p.waitForFunction(() => window.__game && window.__game.guide, null, { timeout: 60000 });
  await p.evaluate(() => { const G = window.__game; G.R.render = () => {}; if (G.water?.render) G.water.render = () => {}; });
  const at = () => p.evaluate(() => { const G = window.__game, q = (G.dog || G.pack[0].dog).group; return { x: q.position.x, z: q.position.z, s: G.s || 0, yaw: q.rotation.y, t: performance.now() }; });
  const pull = async (dx, dy, ms) => { // drag, let the speed settle, then measure metres per second and the turn
    await p.mouse.move(200, 600); await p.mouse.down(); await p.mouse.move(200 + dx, 600 + dy); await p.waitForTimeout(900);
    const a = await at(); await p.waitForTimeout(ms); const c = await at(); await p.mouse.up(); await p.waitForTimeout(600);
    return { v: (level === 'trail' ? c.s - a.s : Math.hypot(c.x - a.x, c.z - a.z)) / (c.t - a.t) * 1000, turn: Math.abs(Math.atan2(Math.sin(c.yaw - a.yaw), Math.cos(c.yaw - a.yaw))) };
  };
  // the pool starts beside the water, where a dog swims: put it down at the start of the longest straight stretch of dry ground
  const dry = level === 'swimhole' && await p.evaluate(() => { const G = window.__game; let best = [0]; for (let x = -30; x <= 30; x += 2) for (let z = -30; z <= 30; z += 2) for (let h = 0; h < 6.2; h += 0.52) { let d = 0; while (d < 14 && G.walkable(x + Math.sin(h) * d, z + Math.cos(h) * d) && G.groundHeight(x + Math.sin(h) * d, z + Math.cos(h) * d) > 0.1) d += 0.5; if (d > best[0]) best = [d, x, z, h]; } return best; });
  if (dry) console.log('dry stretch', dry[0], 'm');
  const home = () => dry && p.evaluate((d) => window.__game.go(d[1], d[2], d[3]), dry);
  await home(); const near = await pull(0, -60, 700); await home(); const far = await pull(0, -140, 500); await home();
  say('a long drag up is faster than a short one', far.v > near.v * 1.25, `${near.v.toFixed(2)} and ${far.v.toFixed(2)} m/s`);
  if (level !== 'trail') {
    const shake = await pull(8, -40, 700), steer = await pull(70, -40, 700);
    say('8 px sideways does not turn the dog', shake.turn < 0.02, `${shake.turn.toFixed(3)} rad`); say('70 px sideways does', steer.turn > 0.3, `${steer.turn.toFixed(2)} rad`);
  }
  if (await p.evaluate(() => !!window.__game.throwBall)) {
    const off = await p.evaluate(async () => { const G = window.__game, out = []; for (let i = 0; i < 4; i++) { const h = i * 0.4; G.setHeading(h); const s = G.dog.group.position.clone(); G.throwBall(); const a = G.ball.position.clone(); await new Promise((r) => setTimeout(r, 250)); out.push(Math.abs(Math.sin(Math.atan2(G.ball.position.x - a.x, G.ball.position.z - a.z) - h))); while (G.ballState === 'flying') await new Promise((r) => setTimeout(r, 50)); } return Math.max(...out); });
    say('4 throws go where the dog looks', off < 0.02, `worst ${off.toFixed(3)} rad off`);
  }
  say('no page errors', !errors.length, errors.join(' | ')); await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
