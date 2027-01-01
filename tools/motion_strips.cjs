// npm run dev, then: node tools/motion_strips.cjs URL outDir [breed] [acts]: 8 frames each of start, stop, turn on the spot, trot to gallop: from the side in gait_lab.html, and from the player's lens in the bluff (needs playwright)
const { chromium } = require('playwright'), fs = require('fs'), [,, base, out, breed = 'redGolden', only] = process.argv; fs.mkdirSync(out, { recursive: true });
// before: seconds of [speed, turn] first; then the act: [speed asked, turn], seconds between two frames
const ACTS = { start: { before: [0, 0, 2], to: [3.2, 0], every: 0.1 }, stop: { before: [3.2, 0, 3], to: [0, 0], every: 0.12 }, spot: { before: [0, 0, 2], to: [0, 2], every: 0.16 }, gallop: { before: [3.2, 0, 3], to: [7, 0], every: 0.09 }, brake: { before: [7, 0, 3], to: [0, 0], every: 0.12 }, bend: { before: [3.2, 0, 3], to: [3.2, 2], every: 0.12 }, walk: { before: [1.2, 0, 3], to: [1.2, 0], every: 0.1 } };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), acts = Object.entries(ACTS).filter(([n]) => !only || only.split(',').includes(n));
  const save = (n, d) => fs.writeFileSync(`${out}/${n}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
  if (!process.env.LENS) { const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto(`${base}/tools/gait_lab.html?breed=${breed}`); await p.waitForFunction(() => window.loaded && window.ready(), null, { timeout: 120000 });
    for (const [n, a] of acts) for (const view of ['side', 'back']) save(`${n}-${view}`, await p.evaluate(([a, view]) => { // the speed follows the keys as in world.js
      const c = document.getElementById('c'), o = document.createElement('canvas'), dt = 1 / 60; o.width = c.width * 8; o.height = c.height; const x = o.getContext('2d'); let v = 0, w = 0; reset();
      const run = (s, [want, turn]) => { for (let i = 0; i < Math.round(s / dt); i++) { v += (want - v) * (1 - Math.exp(-dt * 4)); w += (turn - w) * (1 - Math.exp(-dt * 12)); dog.alive?.steer(turn); go(1, v, w); } };
      run(a.before[2], a.before); for (let k = 0; k < 8; k++) { run(a.every, a.to); shot(view); x.drawImage(c, k * c.width, 0); } return o.toDataURL('image/jpeg', 0.85); }, [a, view])); await p.close(); }
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(400000); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.addInitScript(() => { let q = [], now = 1000; window.requestAnimationFrame = (f) => q.push(f); performance.now = () => now; window.__tick = (dt) => { now += dt * 1000; const r = q; q = []; r.forEach((f) => f(now)); }; let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; });
  await p.goto(`${base}/?level=bluff&capture`); await p.waitForFunction(() => window.__game, null, { polling: 200 }); await p.waitForLoadState('networkidle'); await p.waitForTimeout(5000);
  for (const [n, a] of acts) save(`${n}-lens`, await p.evaluate(([a]) => {
    const g = __game, R = g.R, r = (window.__r ??= R.render), c = document.getElementById('game'), o = document.createElement('canvas'), dt = 1 / 60, K = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code })); let on = false; R.render = (...q) => { if (on) r.apply(R, q); };
    const W = 330, H = 270; o.width = W * 4; o.height = H * 2; const x = o.getContext('2d'), P = g.dog.group.position; const keys = ([v, w]) => { K('KeyW', v > 0); K('ShiftLeft', v > 4); K('KeyA', w > 0); }; g.buddies.forEach((q) => (q.dog.group.visible = false));
    keys([0, 0]); const o0 = (window.__o ??= P.clone()); P.copy(o0); g.setHeading(window.__h ??= g.dog.group.rotation.y); const run = (s) => { for (let i = 0; i < Math.round(s / dt); i++) __tick(dt); }; run(0.7); keys(a.before); run(a.before[2]); keys(a.to);
    for (let k = 0; k < 8; k++) { run(a.every); on = true; __tick(1e-4); on = false; const v = P.clone().project(g.camera), s = c.width / 1280; x.drawImage(c, ((v.x + 1) * 640 - W / 2) * s, ((1 - v.y) * 360 - H * 0.6) * s, W * s, H * s, (k % 4) * W, (k >> 2) * H, W, H); } keys([0, 0]); return o.toDataURL('image/jpeg', 0.85); }, [a]));
  await b.close();
})();
