// node proofs/design-dictionary/review.cjs BASE_URL case   One case per mistake that the code review found (31 Dec 2026). Picture off, desktop size with keys.
const { chromium } = require('playwright');
const cases = {
  async 'a win stays won, but is not saved as a finished level'(p, go, say) {
    await go('creek'); await p.evaluate(async () => { const G = window.__game; for (const t of G.treats) { G.dog.group.position.copy(t.position); while (t.visible) await new Promise((r) => setTimeout(r, 20)); } });
    await p.waitForFunction(() => window.__game.guide.open); await p.keyboard.press('Escape');
    await p.evaluate(async () => { const G = window.__game, s = G.marks.spots[0]; G.dog.group.position.set(s.x + 0.8, 0, s.z); while (G.marks.state.saved < 0) await new Promise((r) => setTimeout(r, 50)); });
    await go('creek'); await p.waitForTimeout(2500); say(await p.evaluate(() => !window.__game.guide.open && window.__game.treats.every((t) => t.visible)));
  },
  async 'Space at the end does not press Next'(p, go, say) {
    await go('swimhole'); await p.keyboard.down('Space'); await p.evaluate(async () => { const G = window.__game; for (const t of G.treats) { G.dog.group.position.copy(t.position); while (t.visible) await new Promise((r) => setTimeout(r, 20)); } });
    await p.waitForFunction(() => window.__game.guide.open); await p.keyboard.up('Space'); await p.keyboard.press('Space'); await p.waitForTimeout(500); say(p.url().includes('swimhole') && await p.evaluate(() => window.__game.guide.open));
  },
  async 'a dog that climbs out and shakes by itself earns the paw'(p, go, say) {
    await go('swimhole'); await p.evaluate(async () => { const G = window.__game; let w; for (let x = -10; x < 10 && !w; x++) for (let z = -10; z < 10 && !w; z++) if (G.walkable(x, z) && G.groundHeight(x, z) < -0.6) w = [x, z]; G.go(w[0], w[1], 0); while (G.dog.wet < 0.9) await new Promise((r) => setTimeout(r, 50)); let d; for (let x = -30; x < 30 && !d; x++) for (let z = -30; z < 30 && !d; z++) if (G.walkable(x, z) && G.groundHeight(x, z) > 0.2) d = [x, z]; G.go(d[0], d[1], 0); });
    await p.waitForTimeout(1500); await p.keyboard.press('Escape'); say(/✅Climb out/.test(await p.locator('#panel').textContent()));
  },
  async 'a key let go in another window does not keep the dog running'(p, go, say) {
    await go('creek'); await p.keyboard.down('KeyW'); await p.waitForTimeout(400); await p.evaluate(() => dispatchEvent(new Event('blur'))); say(await p.evaluate(() => !window.__game.keys.KeyW)); await p.keyboard.up('KeyW');
  },
  async 'the hint for the signal comes before the one for walking faster'(p, go, say) {
    await go('trail'); await p.evaluate(() => localStorage.setItem('dog-learned', '["line","recall"]')); await go('trail');
    await p.evaluate(async () => { const G = window.__game; G.walk(true); await new Promise((r) => setTimeout(r, 22000)); G.walk(false); G.go(G.signal.s - 3); }); // more than 25 m, so the other hint waits too
    await p.waitForTimeout(600); say(/signal/.test(await p.locator('#hint').textContent()), await p.locator('#hint').textContent());
  },
  async 'a ball that a buddy brought back does not count'(p, go, say) {
    await go('creek'); const n = await p.evaluate(async () => { const G = window.__game; G.throwBall(); const home = G.dog.group.position.clone(), end = performance.now() + 25000; while (G.ballState !== 'atFeet' && performance.now() < end) await new Promise((r) => setTimeout(r, 10)); if (G.ballState !== 'atFeet') return 'no buddy brought it: ' + G.ballState; G.dog.group.position.copy(G.ball.position); while (G.ballState === 'atFeet') await new Promise((r) => setTimeout(r, 20)); return 'ok'; });
    await p.keyboard.press('Escape'); say(n === 'ok' && /0\/3/.test(await p.locator('#panel').textContent()), n);
  },
  async 'Start over works with two presses of Enter, and Tab stays in the panel'(p, go, say) {
    await go('creek'); await p.evaluate(() => { const G = window.__game; G.dog.group.position.copy(G.treats[0].position); }); await p.waitForFunction(() => !window.__game.treats[0].visible);
    await p.keyboard.press('Escape'); let inside = true; for (let i = 0; i < 16; i++) { await p.keyboard.press('Tab'); inside &&= await p.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest('#panel')); }
    await p.getByRole('button', { name: /Start over/ }).focus(); await p.keyboard.press('Enter'); await p.keyboard.press('Enter'); await p.waitForTimeout(300); say(inside && await p.evaluate(() => window.__game.treats[0].visible && !window.__game.guide.open), `Tab inside: ${inside}`);
  },
  async 'a hint nobody answers gives way to the one for this place'(p, go, say) {
    await go('creek'); await p.evaluate(() => localStorage.setItem('dog-learned', '["walk"]')); await go('creek');
    const read = () => p.locator('#hint').textContent(); await p.evaluate(() => { const G = window.__game, s = G.marks.spots[0]; G.dog.group.position.set(s.x + 4, 0, s.z); }); await p.waitForTimeout(500); const a = await read(); await p.waitForTimeout(11000); const b = await read(); say(/Find all/.test(a) && /hydrant/.test(b), `${a} | ${b}`);
  },
  // from the first-time player test
  async 'the Sniff arrow turns with the dog'(p, go, say) {
    await go('creek'); const read = (h) => p.evaluate(async (h) => { const G = window.__game; G.setHeading(h); await new Promise((r) => setTimeout(r, 150)); return document.body.innerText.match(/(\S+) Treat \d+ m away/)?.[1]; }, h);
    await p.keyboard.press('KeyQ'); const a = await read(0), b = await read(Math.PI); say(a && b && a !== b, `${a} then ${b}`);
  },
  async 'marking says stay still, and the last mark names the new paw'(p, go, say) {
    await go('creek'); const seen = await p.evaluate(async () => { const G = window.__game, seen = new Set(); for (const s of G.marks.spots) { G.dog.group.position.set(s.x + 0.8, 0, s.z); const n = G.marks.state.used.length; while (G.marks.state.used.length === n) { await new Promise((r) => setTimeout(r, 30)); seen.add(document.getElementById('hint').textContent); } } await new Promise((r) => setTimeout(r, 200)); seen.add(document.getElementById('hint').textContent); return [...seen]; });
    say(seen.some((x) => /Stay still/.test(x)) && seen.some((x) => /🐾 Mark every/.test(x)), seen.join(' | '));
  },
};
(async () => {
  const [, , base, pick] = process.argv; let bad = 0;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const queue = Object.entries(cases).filter(([n]) => !pick || n.includes(pick));
  await Promise.all([0, 1, 2].map(async () => { for (let c; (c = queue.shift());) {
    const x = await b.newContext({ viewport: { width: 900, height: 700 } }), p = await x.newPage(); let done = false; const say = (ok, more = '') => { done = true; if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${c[0]}  ${more}`); };
    p.setDefaultTimeout(30000);
    const go = async (l) => { await p.goto(`${base}/?level=${l}`); await p.waitForFunction(() => window.__game && window.__game.guide, null, { timeout: 60000 }); await p.evaluate(() => { const G = window.__game; G.R.render = () => {}; if (G.water?.render) G.water.render = () => {}; }); };
    await c[1](p, go, say).catch((e) => { if (!done) say(false, e.message.split('\n')[0]); }); await x.close();
  } }));
  await b.close(); process.exit(bad ? 1 : 0);
})();
