// node proofs/levels/cost.cjs URL level "x,z,heading;..."   Draw calls and thousands of triangles per frame on iPhone 15 size, bandits off
const { chromium, devices } = require('playwright'); const [,, BASE, l, views] = process.argv;
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const c = await b.newContext(devices['iPhone 15']), p = await c.newPage(); await p.addInitScript(() => localStorage.setItem('dog-bandits', 'off'));
 await p.goto(BASE.includes('%') ? BASE.replace('%', l) : `${BASE}/?level=${l}&scale=0.3`); await p.waitForFunction(() => window.__game?.combat, null, { timeout: 90000 });
 const out = []; for (const v of ['start', ...views.split(';')]) { if (v !== 'start') await p.evaluate(([x, z, a]) => { const G = window.__game; G.dog.group.position.set(x, G.groundH(x, z), z); G.setHeading(a); }, v.split(',').map(Number)); await p.waitForTimeout(3500);
  out.push(`${v} ${await p.evaluate(async () => { const n = window.__game.R.renderer.info; n.autoReset = false; n.reset(); for (let i = 0; i < 8; i++) await new Promise((r) => requestAnimationFrame(r)); const o = [Math.round(n.render.calls / 8), Math.round(n.render.triangles / 8000)]; n.autoReset = true; return o.join('/'); })}`); }
 console.log(l, out.join(' | ')); await b.close(); })();
