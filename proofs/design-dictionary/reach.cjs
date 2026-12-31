// node proofs/design-dictionary/reach.cjs BASE_URL level   Flood fill from the start with the dog's own walking rules: can every treat (and checkpoint) be reached? The end card needs them all.
const { chromium } = require('playwright');
(async () => {
  const [, , base, level] = process.argv, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 400, height: 300 } }); await p.goto(`${base}/?level=${level}`); await p.waitForFunction(() => window.__game && window.__game.guide, null, { timeout: 60000 });
  const r = await p.evaluate(() => {
    const G = window.__game; G.R.render = () => {}; const H = G.groundH || G.groundHeight, ok = G.inBounds || G.walkable, D = 0.2, q0 = G.dog.group.position, key = (i, j) => i + ',' + j, seen = new Set(['0,0']), todo = [[0, 0]], at = (i, j) => [q0.x + i * D, q0.z + j * D];
    while (todo.length) { const [i, j] = todo.pop(), [x, z] = at(i, j), h = H(x, z); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(i + a, j + c); if (seen.has(k)) continue; const [u, w] = at(i + a, j + c); if (!ok(u, w)) continue; const up = H(u + a * 0.4, w + c * 0.4) - H(u, w); if (H(u, w) - h > (G.groundH ? D * 1.2 : 0.6) || (G.groundH && up > 0.66 && up > H(x + a * 0.4, z + c * 0.4) - h)) continue; seen.add(k); todo.push([i + a, j + c]); } }
    const near = (t, reach) => { const n = Math.ceil(reach / D), I = Math.round((t.x - q0.x) / D), J = Math.round((t.z - q0.z) / D); for (let a = -n; a <= n; a++) for (let c = -n; c <= n; c++) if (seen.has(key(I + a, J + c)) && Math.hypot(...[at(I + a, J + c)].map(([x, z]) => [x - t.x, z - t.z])[0]) < reach) return true; return false; };
    return { cells: seen.size, treats: G.treats.map((t, i) => [i, +t.position.x.toFixed(1), +t.position.z.toFixed(1), near(t.position, 0.8)]), marks: G.marks ? G.marks.spots.map((s, i) => [i, near(s, 1.5)]) : [] };
  });
  const no = [...r.treats.filter((t) => !t[3]).map((t) => `treat ${t.slice(0, 3)}`), ...r.marks.filter((m) => !m[1]).map((m) => 'checkpoint ' + m[0])];
  console.log(`${no.length ? 'FAIL' : 'PASS'}  ${level}: ${r.treats.length} treats and ${r.marks.length} checkpoints can be reached  ${r.cells} cells  ${no.join(' | ')}`); await b.close(); process.exit(no.length ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
