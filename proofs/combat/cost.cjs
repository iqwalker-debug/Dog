const { chromium, devices } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
 for (const l of process.argv.slice(3)) { const c = await b.newContext(devices['iPhone 15']), p = await c.newPage(); await p.goto(`${process.argv[2]}/?level=${l}&scale=0.3`); await p.waitForFunction(() => window.__game?.combat, null, { timeout: 90000 });
  const m = () => p.evaluate(async () => { const n = window.__game.R.renderer.info; n.autoReset = false; n.reset(); const N = 8; let f = 0; for (let i = 0; i < N; i++) { await new Promise((r) => requestAnimationFrame(r)); f++; } return [Math.round(n.render.calls / f), Math.round(n.render.triangles / f / 1000)]; });
  const at = (d) => p.evaluate((d) => { const G = window.__game, q = G.combat.camps[2]; G.dog.group.position.set(q.x + 1, G.groundH(q.x + 1, q.z + d), q.z + d); }, d);
  await p.evaluate(() => window.__game.combat.toggle.click()); await at(4); await p.waitForTimeout(5000); const off = await m(); await p.evaluate(() => window.__game.combat.toggle.click()); await at(4); await p.waitForTimeout(5000); const on = await m();
  console.log(l, 'same place, bandits off [calls, k triangles]', off, 'boss fight', on, await p.evaluate(() => window.__game.combat.state.camp)); await c.close(); }
 await b.close(); })();
