// node tools/dog_sheet.cjs BASE_URL OUT_DIR breed,breed [angles] [distance]
// Close-ups of dogs in the summer look, on the beach of the river: OUT_DIR/BREED_ANGLE.png. Angles in degrees from the nose; f25 = the face from 25.
// aussie has no number key, so look at it with ?showroom=aussie&level=swimhole&look=summer
const { chromium } = require('playwright');
const KEYS = ['golden', 'doodle', 'husky', 'lab', 'frenchie', 'redGolden', 'bernedoodle', 'creamGolden', 'whiteDoodle', 'collie'];
(async () => {
  const [, , base, out, breeds, angles = '-35,90,180,f25', dist = '2.3'] = process.argv;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 640, height: 480 } }), errors = [];
  p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 600)));
  await p.goto(`${base}/?level=river&capture&scale=1&look=summer`); await p.waitForFunction(() => window.__game, null, { timeout: 200000 });
  await p.evaluate(() => {
    const G = window.__game, c = G.camera, aim = c.lookAt;
    document.querySelectorAll('body>*:not(canvas):not(script)').forEach((e) => (e.style.opacity = 0));
    G.buddies.forEach((x) => (x.dog.group.visible = x.dog.drops.visible = false));
    c.lookAt = (...v) => { // the game aims the camera before it draws the water mirror, so the mirror sees this view too
      if (!window.__view) return aim.apply(c, v);
      const [a, d, h, look] = window.__view, g = G.dog.group, y = g.rotation.y + (a * Math.PI) / 180;
      c.position.set(g.position.x + Math.sin(y) * d, g.position.y + h, g.position.z + Math.cos(y) * d);
      aim.call(c, g.position.x + Math.sin(g.rotation.y) * 0.12, g.position.y + look, g.position.z + Math.cos(g.rotation.y) * 0.12); c.updateMatrixWorld();
    };
  });
  for (const breed of breeds.split(',')) {
    await p.keyboard.press('Digit' + ((KEYS.indexOf(breed) + 1) % 10)); await p.waitForTimeout(1500);
    await p.evaluate(() => { const G = window.__game; G.dog.group.position.set(...window.__spot ?? [-11.4, 0.6, 20]); G.dog.setPose('stand'); G.setHeading(0.4); }); await p.waitForTimeout(2000);
    for (const a of angles.split(',')) {
      await p.evaluate((v) => (window.__view = v), a[0] === 'f' ? [+a.slice(1), 1.45, 0.55, 0.33] : [+a, +dist, 0.55, 0.02]); await p.waitForTimeout(900);
      await p.screenshot({ path: `${out}/${breed}_${a}.png`, timeout: 200000 });
    }
  }
  console.log('errors', [...new Set(errors)]); await b.close();
})();
