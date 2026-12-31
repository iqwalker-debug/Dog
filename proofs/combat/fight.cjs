// Plays the fight with real keys and the game's own clock; every rule is checked on the state the game reports.
const { chromium } = require('playwright'); const [,, BASE, OUT, ...levels] = process.argv;
let bad = 0; const ok = (l, n, c, x = '') => { if (!c) bad++; console.log(`${c ? 'PASS' : 'FAIL'} ${l}: ${n} ${x}`); };
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
 await Promise.all(levels.map(async (l) => { const p = await b.newPage({ viewport: { width: 480, height: 300 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`${BASE}/?level=${l}&scale=0.3`); await p.waitForFunction(() => window.__game?.combat, null, { timeout: 120000 });
  const st = () => p.evaluate(() => window.__game.combat.state);
  const go = (x, z) => p.evaluate(([x, z]) => { const G = window.__game; G.dog.group.position.set(x, G.groundH(x, z), z); }, [x, z]);
  const until = async (f, ms = 40000, arg) => { try { await p.waitForFunction(f, arg, { timeout: ms, polling: 30 }); return true; } catch { return false; } };
  const camps = await p.evaluate(() => window.__game.combat.camps.map((c) => ({ x: c.x, z: c.z, foes: c.foes, bone: !!c.bone, dry: window.__game.groundH(c.x, c.z) })));
  ok(l, 'three camps, each with a treat', camps.length === 3 && camps.every((c) => c.bone));
  ok(l, 'starts with 5 hearts, no fight', (await st()).hearts === 5 && (await st()).camp === -1);
  await go(camps[0].x + 1.5, camps[0].z + 5); ok(l, 'camp 1 wakes near the player', await until(() => window.__game.combat.state.camp === 0));
  await p.screenshot({ path: `${OUT}/${l}-1.png` });
  ok(l, 'an untouched player gets hit', await until(() => window.__game.combat.state.hearts < 5, 60000));
  const fight = async (i, ms = 180000) => { const t0 = Date.now(); let shot = 0; while (Date.now() - t0 < ms) { const s = await st(); if (s.camp !== i) break; await p.keyboard.press('Space'); if (s.barkT === 0 || s.meter >= 6) await p.keyboard.press('KeyB'); if (shot++ === 6) await p.screenshot({ path: `${OUT}/${l}-fight${i}.png` }); await p.waitForTimeout(120); } return p.evaluate((i) => window.__game.combat.camps[i].clear, i); };
  ok(l, 'camp 1 can be cleared with the two buttons', await fight(0), JSON.stringify(await st()).slice(0, 110));
  for (const i of [1, 2]) { let won = false, tries = 0; while (!won && tries++ < 4) { await until(() => !window.__game.combat.down && !window.__game.combat.camps.some((c) => c.fled), 30000); await go(camps[i].x + 1.5, camps[i].z + (l === 'bluff' ? 3 : 5)); await until((i) => window.__game.combat.state.camp === i, 30000, i); won = await fight(i); } ok(l, `camp ${i + 1} can be cleared`, won, `tries ${tries}`); }
  const s = await st(); ok(l, 'all camps are done', (await p.evaluate(() => window.__game.combat.done)) === 3, `hits ${s.hits} counters ${s.counters}`);
  ok(l, 'treats of the camps are still in the level or eaten', await p.evaluate(() => window.__game.combat.camps.every((c) => !c.bone.visible || window.__game.inBounds(c.bone.position.x, c.bone.position.z))));
  ok(l, 'no page errors', !errs.length, errs.join(' | ').slice(0, 300)); await p.close(); }));
 await b.close(); console.log(bad ? `${bad} FAILED` : 'ALL PASS'); process.exit(bad ? 1 : 0); })();
