// node proofs/pee-checkpoints/check.cjs BASE_URL level   Plays the rules with real keys and touches. The picture is switched off, so the game runs at full speed.
const { chromium } = require('playwright');
(async () => {
  const [, , base, level] = process.argv; let bad = 0;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 393, height: 852 }, hasTouch: true }), errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const say = (name, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${level}: ${name}  ${more}`); };
  const open = async () => { await p.goto(`${base}/?level=${level}`); await p.waitForFunction(() => window.__game, null, { timeout: 60000 }); await p.evaluate(() => { const G = window.__game; G.time = 0; G.R.render = (dt) => (G.time += dt); if (G.water?.render) G.water.render = () => {}; }); };
  const st = () => p.evaluate(() => { const G = window.__game, q = G.dog.group.position; return { ...G.marks.state, x: q.x, z: q.z, speed: G.speed, time: G.time, got: G.treats.filter((t) => !t.visible).length }; });
  const put = (i, d = 1.2) => p.evaluate(([i, d]) => { const G = window.__game, s = G.marks.spots[i], q = G.dog.group.position; q.set(s.x, s.y + 0.6, s.z + d); G.setHeading(Math.PI); }, [i, d]);
  const until = (f, a) => p.waitForFunction(f, a, { timeout: 30000 });
  await open(); let s = await st();
  say('starts with nothing used', s.used.length === 0 && s.saved === -1);
  // moving away stops it
  await put(0); await until(() => window.__game.marks.state.peeing); await p.keyboard.down('KeyS'); await p.waitForTimeout(500); s = await st(); await p.keyboard.up('KeyS');
  say('moving away stops the pee and saves nothing', !s.peeing && s.saved === -1);
  // full stop saves
  await put(3, 20); await p.waitForTimeout(100); await put(0); await until(() => window.__game.marks.state.saved === 0); const save = await st();
  say('stopping at a checkpoint saves', save.used.join() === '0' && save.stamina === 1);
  say('the save is stored', await p.evaluate((l) => JSON.parse(localStorage.getItem('dog-save-' + l)).saved === 0, level));
  // progress after the save is undone by going back
  await p.evaluate(() => { const G = window.__game, t = G.treats[0].position; G.dog.group.position.set(t.x, t.y, t.z); }); await until(() => !window.__game.treats[0].visible); s = await st(); const far = Math.hypot(s.x - save.x, s.z - save.z);
  await p.keyboard.press('KeyR'); await p.waitForTimeout(150); let r = await st();
  say('R goes back to the checkpoint with the treats of that moment', Math.hypot(r.x - save.x, r.z - save.z) < 0.3 && r.got === save.got, `${far.toFixed(1)} m away -> ${Math.hypot(r.x - save.x, r.z - save.z).toFixed(2)} m, treats ${s.got} -> ${r.got}`);
  await open(); r = await st();
  say('reload starts at the checkpoint', r.saved === 0 && Math.hypot(r.x - save.x, r.z - save.z) < 0.5);
  // solid
  await put(1, 2.5); await p.keyboard.down('KeyW'); let min = 9; for (let i = 0; i < 25; i++) { await p.waitForTimeout(60); min = Math.min(min, await p.evaluate(() => { const G = window.__game, s = G.marks.spots[1], q = G.dog.group.position; return Math.hypot(q.x - s.x, q.z - s.z); })); } await p.keyboard.up('KeyW');
  say('the dog cannot walk through it', min > 0.74, `closest ${min.toFixed(2)} m`);
  // stamina: hold run in circles until out of breath, normal and after poop
  const run = async (poop) => {
    await p.evaluate(async (poop) => { const G = window.__game, q = G.dog.group.position; G.marks.state; const c = G.marks.piles[0]; if (poop) q.set(c.x, c.y + 0.6, c.z); }, poop);
    if (poop) await until(() => window.__game.marks.state.strongT > 0);
    await p.evaluate(() => { window.__in = setInterval(() => { const G = window.__game, s = G.marks.spots[0], q = G.dog.group.position; if (Math.hypot(q.x - s.x, q.z - s.z) > 4) q.set(s.x, s.y + 0.6, s.z + 2); }, 50); }); // stay on dry ground
    await p.waitForFunction((m) => window.__game.marks.state.stamina >= m, poop ? 0.5 : 1); const a = await st(); let top = 0;
    await p.keyboard.down('ShiftLeft'); await p.keyboard.down('KeyW'); await p.keyboard.down('KeyA');
    for (;;) { await p.waitForTimeout(40); const q = await st(); top = Math.max(top, q.speed); if (q.tired || q.time - a.time > 25) { s = q; break; } }
    await p.waitForTimeout(1500); const slow = (await st()).speed; for (const k of ['ShiftLeft', 'KeyW', 'KeyA']) await p.keyboard.up(k); await p.evaluate(() => clearInterval(window.__in));
    return { top, sec: s.time - a.time, slow };
  };
  const n = await run(false), g = await run(true);
  say('running empties the bar', n.sec > 11 && n.sec < 13.5 && n.slow < 3.6, `${n.sec.toFixed(1)} s at ${n.top.toFixed(1)} m/s, then ${n.slow.toFixed(1)} m/s`);
  say('poop: stronger, but out of breath sooner', g.top > n.top * 1.2 && g.sec < n.sec * 0.6, `${g.sec.toFixed(1)} s at ${g.top.toFixed(1)} m/s`);
  await until(() => window.__game.marks.state.strongT === 0); await until(() => window.__game.marks.state.stamina === 1); say('the strength ends and the bar refills', true);
  // touch: a long drag up runs
  await put(0, 3); await p.mouse.move(200, 600); await p.mouse.down(); await p.mouse.move(200, 540); await p.waitForTimeout(900); const walk = (await st()).speed; await p.mouse.move(200, 440); await p.waitForTimeout(900); const fast = (await st()).speed; await p.mouse.up();
  say('drag walks, a longer drag runs', walk < 3.3 && fast > 5, `${walk.toFixed(1)} -> ${fast.toFixed(1)} m/s`);
  // start over needs two taps
  await p.locator('#menu-btn').tap(); const btn = p.locator('#marks button').last(); await btn.tap(); await p.waitForTimeout(100); s = await st(); await btn.tap(); await p.waitForTimeout(150); r = await st();
  say('Start over needs two taps and clears the save', s.saved === 0 && r.saved === -1 && r.used.length === 0 && await p.evaluate((l) => !localStorage.getItem('dog-save-' + l), level));
  say('no page errors', !errors.length, errors.join(' | ')); await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
