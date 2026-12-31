// node tools/lens_check.cjs URL [levels]: the player's dog runs zigzag for 60 s; how fast the lens turns and how often it changes sides (needs playwright; nothing is drawn)
// yaw: turn of the lens in rad/s (95 % of the time below, and most); jerk: most change of that in 1/60 s; round: how fast it goes round the dog (rad/s, 95 %); sides: times a minute it goes from one side of the dog to the other, seen along the way the dog goes on the whole (its heading over one left and right); dog: turn of the dog
const { chromium } = require('playwright'), [,, base, levels = 'creek,bluff'] = process.argv;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const level of levels.split(',')) for (const beat of [0.4, 0.8, 1.6]) for (const size of [[1280, 720], [390, 844]]) {
    const p = await b.newPage({ viewport: { width: size[0], height: size[1] } }); p.on('pageerror', (e) => console.log('ERR', e.message));
    await p.addInitScript(() => { let q = [], now = 0, id = 0; window.requestAnimationFrame = (f) => (q.push(f), ++id); performance.now = () => now; window.__tick = (dt) => { now += dt * 1000; const r = q; q = []; r.forEach((f) => f(now)); }; let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; });
    await p.goto(`${base}/?level=${level}&capture`); await p.waitForFunction(() => window.__game, null, { timeout: 300000, polling: 200 }); await p.waitForLoadState('networkidle');
    console.log(level, `${size[0]} x ${size[1]}`, `turn every ${beat} s`, JSON.stringify(await p.evaluate((beat) => {
      const g = __game, K = (c, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c })), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), P = g.dog.group.position, C = g.camera, dt = 1 / 60; g.R.render = () => {}; if (g.water) g.water.render = null;
      K('KeyW', 1); for (let i = 0; i < 240; i++) __tick(dt);
      let yaw0 = null, rate0 = 0, sw0 = 0, side = 0, sides = 0, jerk = 0, off = 0, near = 9; const rates = [], dog = [], round = [], B = [], H = []; let h0 = 0;
      for (let i = 0; i < 3600; i++) {
        if (i % Math.round(beat * 60) === 0) { const left = (i / Math.round(beat * 60)) % 2 === 0; K('KeyA', left); K('KeyD', !left); }
        const x = P.x, z = P.z; __tick(dt); if (Math.hypot(P.x - x, P.z - z) > 1) { yaw0 = null; continue; }
        const e = C.matrixWorld.elements; C.updateMatrixWorld(); const yaw = Math.atan2(-e[8], -e[10]), h = g.dog.group.rotation.y, sw = wrap(Math.atan2(P.x - C.position.x, P.z - C.position.z) - h);
        if (yaw0 !== null) { const r = wrap(yaw - yaw0) / dt; rates.push(Math.abs(r)); jerk = Math.max(jerk, Math.abs(r - rate0)); rate0 = r; round.push(Math.abs(wrap(sw + h - sw0 - h0)) / dt); dog.push(Math.abs(wrap(h - h0)) / dt); }
        yaw0 = yaw; sw0 = sw; h0 = h; off = Math.max(off, Math.abs(sw)); near = Math.min(near, Math.hypot(P.x - C.position.x, P.z - C.position.z)); H.push(H.length ? H.at(-1) + wrap(h - H.at(-1)) : h); B.push(sw + H.at(-1));
      }
      const w = Math.round(beat * 60); for (let i = w; i < H.length - w; i++) { let m = 0; for (let k = -w; k < w; k++) m += H[i + k]; const o = B[i] - m / (2 * w), s = Math.abs(o) > 0.12 ? Math.sign(o) : 0; if (s && s !== side) { if (side) sides++; side = s; } }
      const q = (a, k) => +a.sort((x, y) => x - y)[Math.floor((a.length - 1) * k)].toFixed(2);
      return { yaw95: q(rates, 0.95), yawMost: q(rates, 1), jerk: +jerk.toFixed(2), dog95: q(dog, 0.95), round95: q(round, 0.95), sides, farthest: +off.toFixed(2), nearest: +near.toFixed(1) };
    }, beat))); await p.close();
  }
  await b.close();
})();
