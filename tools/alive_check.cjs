// npm run dev, then: node tools/alive_check.cjs URL [levels] [breed]   (needs playwright; nothing is drawn; exit 1 = a limit is broken)
// jolt: hardest jerk of a body part (muzzle, chest, pelvis, tail tip, seen from the dog) while a gait changes, against the steady gallop: 1 = no harder; the limit is 1.25
// rest: 90 s in a level with no key pressed: seconds until the player's dog sits and lies, what the buddies do (seconds), share of the time one stands between lens and player's dog, two dogs that sit or lie down within 0.1 s of each other;
// rude: frames in which a dog sat, lay, bowed or played during a fight (fought: its seconds) or with its nose down;
// up: seconds from a key to four paws on the ground again, from lying
const { chromium } = require('playwright'), [,, base, levels = 'bluff,creek', breed = 'redGolden'] = process.argv; let bad = 0;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto(`${base}/tools/gait_lab.html?breed=${breed}`); await p.waitForFunction(() => window.loaded && window.ready(), null, { timeout: 120000 }); await p.evaluate(() => { reset(); go(5, 0, 0); dog.group.updateMatrixWorld(true); });
  const jolts = await p.evaluate(() => {
    const far = (o) => { const e = o.matrixWorld.elements; return dog.group.worldToLocal(dog.group.position.clone().set(e[12], e[13], e[14])).z; }, dt = 1 / 60, bones = dog.group.getObjectByName('dog').skeleton.bones, get = (n) => dog.group.getObjectByName('dog').skeleton.getBoneByName(n), chest = get('chest'), pelvis = get('pelvis'), tip = bones.map((o) => o).sort((x, y) => far(x) - far(y))[0], parts = [null, chest, pelvis, tip]; let v = 0, w = 0, last = null, vel = null;
    const run = (s, want, turn, seen) => { for (let i = 0; i < Math.round(s / dt); i++) { v += (want - v) * (1 - Math.exp(-dt * 4)); w += (turn - w) * (1 - Math.exp(-dt * 14)); dog.alive?.steer(turn); go(1, v, w); dog.group.updateMatrixWorld(true);
      const at = parts.map((o) => { if (!o) return dog.group.worldToLocal(dog.mouthWorld()); const e = o.matrixWorld.elements; return dog.group.worldToLocal(dog.group.position.clone().set(e[12], e[13], e[14])); }), now = last && at.map((a, k) => a.clone().sub(last[k]).divideScalar(dt)); if (vel && now && seen) now.forEach((a, k) => (seen[k] = Math.max(seen[k], a.distanceTo(vel[k]) / dt))); last = at; vel = now; } };
    const steady = (want, turn) => { const m = [0, 0, 0, 0]; reset(); v = want; last = vel = null; run(3, want, turn); run(3, want, turn, m); return m; }, S = [0, 1.2, 3.2, 7].map((x) => steady(x, 0)), V = [0, 1.2, 3.2, 7], res = {};
    for (const [n, a, z] of [['start', 0, 2], ['stop', 2, 0], ['trot to gallop', 2, 3], ['gallop to trot', 3, 2], ['walk to trot', 1, 2], ['stop from gallop', 3, 0]]) { const most = [0, 0, 0, 0]; for (let k = 0; k < 8; k++) { reset(); v = V[a]; last = vel = null; run(2 + k * 0.07, V[a], 0); run(1.2, V[z], 0, most); }
      res[n] = most.map((m, k) => +(m / S[3][k]).toFixed(2)); } return { steady: S.map((m) => m.map((x) => +x.toFixed(0))), ...res }; });
  console.log(breed, 'jolt [muzzle, chest, pelvis, tail tip]', JSON.stringify(jolts)); await p.close();
  for (const level of levels.split(',')) {
    p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.setDefaultTimeout(600000); p.on('pageerror', (e) => console.log('ERR', e.message));
    await p.addInitScript(() => { let q = [], now = 1000; window.requestAnimationFrame = (f) => q.push(f); performance.now = () => now; window.__tick = (dt) => { now += dt * 1000; const r = q; q = []; r.forEach((f) => f(now)); }; let seed = 11; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; });
    await p.goto(`${base}/?level=${level}&capture`); await p.waitForFunction(() => window.__game, null, { polling: 200 }); await p.waitForLoadState('networkidle');
    const r = await p.evaluate(() => {
      const g = __game, dt = 1 / 60, K = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code })), all = [g.dog, ...g.buddies.map((q) => q.dog)], P = g.dog.group.position; g.R.render = () => {}; if (g.water) g.water.render = null;
      const run = (s, f) => { for (let i = 0; i < Math.round(s / dt); i++) { __tick(dt); f?.(i * dt); } }, acts = {}, was = all.map(() => ''), starts = []; let lane = 0, n = 0, sit = null, lie = null;
      K('KeyW', 1); run(3); K('KeyW', 0);
      run(90, (t) => { const h = g.dog.group.rotation.y, sn = Math.sin(h), cs = Math.cos(h); let shut = 0; n++; if (g.dog.pose === 'sit') sit ??= t; if (g.dog.pose === 'lie') lie ??= t;
        all.forEach((d, k) => { if (d.pose !== was[k]) { if (d.pose !== 'stand' && was[k]) starts.push([t, d.pose]); was[k] = d.pose; } });
        g.buddies.forEach((q) => { const Q = q.dog.group.position, a = (Q.x - P.x) * sn + (Q.z - P.z) * cs; if (a > -5.4 && a < 0.8 && Math.abs((Q.x - P.x) * cs - (Q.z - P.z) * sn) < 1) shut = 1; const act = (q.dog.shaking ? 'shake' : q.dog.pose !== 'stand' ? q.dog.pose : g.pals?.doing(q)) ?? 'wander'; acts[act] = (acts[act] ?? 0) + dt; }); lane += shut; });
      const up = {}; for (const key of ['KeyW', 'KeyA']) { g.dog.setPose('auto'); K(key, 0); run(30); const from = g.dog.pose; K(key, 1); let t = 0; while (t < 5 && (t === 0 || g.dog.gait.weight < 0.9)) { __tick(dt); t += dt; } up[key] = [from, +t.toFixed(2)]; K(key, 0); }
      // a fight beside a buddy that is about to bow, then 15 s with the nose down: nobody sits, lies, bows or plays
      let rude = 0; const still = (d) => !['sit', 'lie'].includes(d.pose) && (d.alive?.bowed ?? 0) < 0.1; let fight = 0, fought = 0, smelt = 0;
      if (g.combat) { if (!g.combat.on) g.combat.toggle.click(); const c = g.combat.camps[0]; P.set(c.x + 1.5, g.groundH(c.x + 1.5, c.z + 5), c.z + 5); run(20, () => { if (!g.combat.fighting || g.combat.down) { fight = 0; return; } fought += dt; if ((fight += dt) > 0.7 && (!all.every(still) || g.buddies.some((q) => g.pals?.doing(q)))) rude++; }); g.combat.toggle.click(); run(3); }
      for (let i = 0; i < 900; i++) { g.dog.sniff(true); __tick(dt); if (++smelt > 40 && !still(g.dog)) rude++; } g.dog.sniff(false);
      for (const a in acts) acts[a] = +acts[a].toFixed(1); let twins = 0; starts.sort((a, b) => a[0] - b[0]).forEach((s, i) => { if (i && s[1] === starts[i - 1][1] && s[0] - starts[i - 1][0] < 0.1) twins++; });
      return { sit: +(sit ?? NaN).toFixed(1), lie: +(lie ?? NaN).toFixed(1), buddies: acts, inTheWay: +(lane / n).toFixed(4), twins, up, fought: +fought.toFixed(1), rude }; });
    if (r.rude || r.inTheWay > 0.01 || r.twins || Object.values(r.up).some((u) => u[1] > 0.8)) bad++; console.log(level, JSON.stringify(r)); await p.close();
  }
  for (const n in jolts) if (n !== 'steady' && jolts[n].some((x) => x > 1.25)) bad++;
  await b.close(); console.log(bad ? `${bad} limits broken` : 'alive'); process.exit(bad ? 1 : 0);
})();
