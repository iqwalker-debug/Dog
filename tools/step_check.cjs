// Do the legs hold together on rock steps? Real levels, the player's dog, real keys, a clock that ticks 1/60 or 1/20 s; nothing is drawn.
// npm run dev, then: node tools/step_check.cjs http://localhost:5173 [levels] [breeds] [spots]   (needs playwright; exit 1 = a limit is broken)
const { chromium } = require('playwright'), KEYS = 'golden doodle husky lab frenchie redGolden bernedoodle creamGolden whiteDoodle collie aussie bernese'.split(' ');
const [,, base, levels = 'bluff,creek,river,swimhole,trail', breeds = KEYS.join(), spots = '6'] = process.argv;
// target: how high the paw is sent, paw: how high the drawn paw gets (0 = a whole leg under the hip, 1 = as high as the hip); long: longest leg bone against the model;
// flip: turn of a leg bone in 1/60 s (rad); tilt: lean of the trunk (rad); slip: way of a planted paw over the ground in a frame (m), while it is within 3 cm of it; a paw that hangs over an edge is in the air. On the trail the four dogs of the pack walk the line, twice
const LIMIT = { target: 0.8, paw: 0.75, long: 1.25, flip: 2.4, tilt: 0.65, slip: 0.05 }; // on flat meadow at a gallop: 0.72, 0.57, 1.04, 0.83, 0.17
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
  for (const level of levels.split(',')) {
    const p = await b.newPage({ viewport: { width: 160, height: 90 } }); p.on('pageerror', (e) => { bad++; console.log('ERR', e.message); });
    await p.addInitScript(() => { let q = [], now = 0, id = 0; window.requestAnimationFrame = (f) => (q.push(f), ++id); performance.now = () => now; window.__tick = (dt) => { now += dt * 1000; const r = q; q = []; r.forEach((f) => f(now)); }; let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; });
    await p.goto(`${base}/?level=${level}${process.env.Q || ''}`); await p.waitForFunction(() => window.__game, null, { timeout: 300000, polling: 200 }); await p.waitForLoadState('networkidle'); await p.evaluate(() => { for (let i = 0; i < 9; i++) __tick(1 / 60); });
    const found = await p.evaluate(([n, level]) => {
      const g = Object.defineProperties(__game, Object.getOwnPropertyDescriptors(window.__more ?? {})), H = g.groundH; g.R.render = () => {}; if (g.water) g.water.render = null; if (g.buddies) g.buddies.length = 0; g.combat?.reset(g.combat.camps.map((c) => c.i)); /* no bandits: a knocked-out dog wakes up elsewhere, which reads as a slip of 24 m */ if (level === 'trail') n = 0;
      let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, out = []; // places where the ground rises a hind leg's half within a dog's length
      for (let i = 0; i < 200000 && out.length < n; i++) {
        const x = rnd() * 60 - 30, z = rnd() * 60 - 30, a = rnd() * 6.283, sn = Math.sin(a), cs = Math.cos(a), up = H(x + sn * 0.3, z + cs * 0.3) - H(x - sn * 0.3, z - cs * 0.3);
        if (up < 0.28 || up > 0.62 || out.some((o) => Math.hypot(o.x - x, o.z - z) < 1.5)) continue;
        const flat = (k) => Math.abs(H(x + sn * k, z + cs * k) - H(x + sn * (k + Math.sign(k) * 0.5), z + cs * (k + Math.sign(k) * 0.5))) < 0.3; if (!(flat(-0.6) && flat(-1.2) && flat(0.6))) continue;
        const D = g.dog.group.position, goes = [0, Math.PI, Math.PI / 2].every((t) => { const h = a + t, k = -1.6, X = x + Math.sin(h) * k, Z = z + Math.cos(h) * k; D.set(X, H(X, Z) + 0.6, Z); g.setHeading(h); g.keys.KeyW = true; for (let j = 0; j < 20; j++) __tick(1 / 60); g.keys.KeyW = false; return Math.hypot(D.x - X, D.z - Z) > 0.3 && g.dog.mode !== 'swim'; });
        if (goes) out.push({ x, z, a }); // a dog can get there from all three sides
      }
      if (level === 'bluff') out.unshift({ x: -5, z: 0, a: Math.PI / 2, far: 9 }); // the run on which a reviewer saw the golden tear
      const NAMES = ['target', 'paw', 'long', 'flip', 'tilt', 'slip'], blank = () => ({ ...Object.fromEntries(NAMES.map((k) => [k, 0])), at: {}, swam: false });
      const watch = (d, r) => { // measures one dog, a frame at a time
        const m = d.group.getObjectByName('dog'), bones = m.skeleton.bones, N = (n) => bones.find((q) => q.name === n), P = d.group.position, v = P.clone(), was = [0, 0, 0, 0].map(() => [0, 0]), last = [null, null, null, null]; let i = 0;
        const legs = [0, 1, 2, 3].map((i) => (i < 2 ? ['fu', 'fl', 'fm', 'fp'] : ['hu', 'hl', 'hm', 'hp']).map((n) => N(n + i))), rest = m.__rest ??= legs.map((l) => { const q = l.map((o) => { const M = m.skeleton.boneInverses[bones.indexOf(o)].clone().invert().elements; return [M[13], M[14]]; }); return [0, 1, 2].map((k) => Math.hypot(q[k][0] - q[k + 1][0], q[k][1] - q[k + 1][1])); });
        return (dt) => {
          d.group.updateMatrixWorld(true); const rig = legs[0][0].parent, where = `${P.x.toFixed(2)},${P.z.toFixed(2)}${d.shaking ? ' shaking' : ''}`, max = (k, q, e) => { if (q > r[k]) { r[k] = q; r.at[k] = e; } };
          max('tilt', Math.abs(rig.rotation.x), where);
          legs.forEach((l, k) => { const [A, B, C, D] = l, len = rest[k][0] + rest[k][1] + rest[k][2], G = d.gait.legs[k];
            rig.worldToLocal(v.copy(G.foot)); if (d.gait.weight > 0.5) max('target', 1 - (G.hip.position.y - v.y) / len, `leg${k} ${where}`); max('paw', 1 - (A.position.y - D.position.y) / len, `leg${k} ${where}`);
            [[A, B], [B, C], [C, D]].forEach(([p, q], j) => max('long', p.position.distanceTo(q.position) / rest[k][j], `leg${k}.${j} ${where}`));
            [A, B].forEach((q, j) => { const w = q.rotation.x - was[k][j]; if (i) max('flip', Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) / (dt * 60), `leg${k}.${j} ${where}`); was[k][j] = q.rotation.x; });
            const st = d.gait.state[k]; D.localToWorld(v.set(0, -0.045, 0)); const down = !st.swing && v.y - G.foot.y < 0.03; if (down && last[k]) max('slip', Math.hypot(v.x - last[k].x, v.z - last[k].z), `leg${k} ${where}`); last[k] = down ? v.clone() : null; });
          i++;
        };
      };
      if (level === 'trail') { window.__line = (run, dt) => { const K = (c, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c })), rs = g.pack.map(blank); g.go(20); g.pack.forEach((o) => o.dog.gait.reset()); K('KeyW', 1); if (run) K('ShiftLeft', 1); for (let k = 0; k < 40; k++) __tick(1 / 60); const eyes = g.pack.map((o, k) => watch(o.dog, rs[k])); for (let t = 0; t < 40; t += dt) { __tick(dt); if (t > 20 && t - dt <= 20) g.pack.forEach((o) => o.dog.shake()); eyes.forEach((f) => f(dt)); } K('KeyW', 0); K('ShiftLeft', 0); return rs; }; return []; }
      window.__walk = (o, way, run, dt) => {
        const g = __game, d = g.dog, P = d.group.position, a = o.a + { up: 0, down: Math.PI, side: Math.PI / 2 }[way], back = way === 'side' ? 1.6 : o.far || 2.4;
        for (const k in g.keys) g.keys[k] = false; P.x = o.x - Math.sin(a) * back; P.z = o.z - Math.cos(a) * back; g.setHeading(a); P.y = H(P.x, P.z) + 0.6; d.gait.reset(); for (let i = 0; i < 40; i++) __tick(1 / 60);
        g.keys.KeyW = true; g.keys.ShiftLeft = run; const r = blank(), eye = watch(d, r);
        for (let t = 0; t < (back + 2.2) / (run ? 6 : 2.8) + 0.4; t += dt) { __tick(dt); if (d.mode === 'swim') { r.swam = true; break; } eye(dt); }
        return r;
      };
      window.__spots = out; return out.map((o) => `${o.x.toFixed(1)},${o.z.toFixed(1)}`);
    }, [+spots, level]);
    console.log(level, 'spots', found.join(' '));
    const say = (who, res) => { const broken = Object.keys(LIMIT).filter((k) => res.all[k]?.v > LIMIT[k]); if (broken.length) bad++;
      console.log(broken.length ? 'FAIL' : 'ok  ', level, who, `${res.runs} runs`, Object.entries(res.all).map(([k, o]) => `${k} ${o.v}${broken.includes(k) || process.env.AT ? ` [${o.at}]` : ''}`).join('  ')); };
    if (level === 'trail') {
      await p.waitForFunction(() => { __tick(1 / 60); return __game.pack.every((o) => o.dog.group.getObjectByName('dog')); }, null, { timeout: 200000, polling: 100 });
      const all = await p.evaluate(() => { const sum = __game.pack.map(() => ({})); for (const run of [false, true]) for (const dt of [1 / 60, 1 / 20]) __line(run, dt).forEach((r, i) => { for (const k in r.at) if (r[k] > (sum[i][k]?.v ?? -1)) sum[i][k] = { v: +r[k].toFixed(2), at: `${run ? 'brisk' : 'walk'} ${Math.round(1 / dt)}fps ${r.at[k]}` }; }); return __game.pack.map((o, i) => [o.breed, sum[i]]); });
      all.forEach(([who, a]) => say(who, { runs: 4, all: a })); await p.close(); continue;
    }
    for (const breed of breeds.split(',')) {
      await p.evaluate((n) => { for (const type of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(type, { code: 'Digit' + n })); }, KEYS.indexOf(breed) + 1);
      await p.waitForFunction(() => { __tick(1 / 60); return __game.dog.group.getObjectByName('dog'); }, null, { timeout: 200000, polling: 100 });
      const res = await p.evaluate(() => { const all = {}; let runs = 0; for (const o of __spots) for (const way of o.far ? ['up'] : ['up', 'down', 'side']) for (const run of [false, true]) for (const dt of [1 / 60, 1 / 20]) { const r = __walk(o, way, run, dt); if (r.swam) continue; runs++; for (const k of ['target', 'paw', 'long', 'flip', 'tilt', 'slip']) if (r[k] > (all[k]?.v ?? -1)) all[k] = { v: +r[k].toFixed(2), at: `${way}${run ? ' run' : ''} ${Math.round(1 / dt)}fps ${r.at[k]}` }; } return { runs, all }; });
      say(breed, res);
    }
    await p.close();
  }
  await b.close(); console.log(bad ? `${bad} FAILED` : 'all legs hold together'); process.exit(bad ? 1 : 0);
})();
