// Frame-stepped check of the leash tangle. Time only moves when step() is called, so every run is the same.
// Usage: npm run build && npx vite preview --port 4173, then: node proofs/leash-tangle/check.cjs [--fill 0]
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:4173/?level=trail&scale=0.5';
const fillArg = process.argv.indexOf('--fill') > 0 ? +process.argv[process.argv.indexOf('--fill') + 1] : null;
let bad = 0;
const ok = (name, pass, got) => { if (!pass) bad++; console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}  (${got})`); };

const errors = [];
async function open(browser, query = '') {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    let now = 0, queue = [];
    performance.now = () => now;
    window.requestAnimationFrame = (f) => queue.push(f);
    window.step = (seconds, dt = 0.05) => { for (let n = Math.round(seconds / dt); n > 0; n--) { now += dt * 1000; const q = queue; queue = []; q.forEach((f) => f(now)); } };
  });
  await page.goto(URL + query); await page.waitForFunction(() => window.__game, null, { timeout: 45000, polling: 200 }); // not rAF: it is frozen
  await page.evaluate((fill) => { __game.R.render = () => {}; if (fill !== null) __game.tune.fill = fill; }, fillArg); // logic only, no drawing
  const step = (sec, dt) => page.evaluate(([a, b]) => { step(a, b); const r = __game.round, p = __game.walker.group.position; return { ...r, x: p.x, z: p.z }; }, [sec, dt]);
  return { page, step };
}

async function meter(browser) {
  const { page, step } = await open(browser);
  const hold = (...k) => Promise.all(k.map((x) => page.keyboard.down(x))), free = (...k) => Promise.all(k.map((x) => page.keyboard.up(x)));
  const text = () => page.evaluate(() => document.querySelector('[role=status]').textContent);

  await step(1);
  let a = await step(1); ok('clock waits for the first step', a.time === 0, `time ${a.time}`);
  await hold('KeyW'); a = await step(6); ok('normal walk (1.4 m/s) never fills the meter', a.meter === 0, `meter ${a.meter}`);
  await hold('Shift'); let b = await step(3); ok('brisk walk (2.4 m/s) fills the meter', b.meter > 0.3, `meter ${b.meter.toFixed(2)}, "${await text()}"`);
  await free('Shift'); await step(1); b = await step(0.05); let c = await step(1); ok('slowing down drains it', b.meter > 0 && c.meter < b.meter, `${b.meter.toFixed(2)} to ${c.meter.toFixed(2)}, "${await text()}"`);
  await hold('Shift'); let n = 0; do { c = await step(0.05); } while (!c.tangles && ++n < 400);
  ok('a full meter tangles the leashes', c.tangles === 1 && c.stop > 0, `tangles ${c.tangles}, "${await text()}"`);
  const p0 = await step(0.5), p1 = await step(2); ok('the pack stands still with W and Shift held', Math.hypot(p1.x - p0.x, p1.z - p0.z) < 0.05 && p1.tangles === 1, `moved ${Math.hypot(p1.x - p0.x, p1.z - p0.z).toFixed(3)} m`);
  const dogV = await page.evaluate(() => Math.max(...__game.pack.map((d) => d.vel.length()))); ok('dogs stand too', dogV < 0.25, `fastest ${dogV.toFixed(2)} m/s`);
  const p2 = await step(1.5); ok('after 3 s the walk goes on', p2.stop === 0 && Math.hypot(p2.x - p1.x, p2.z - p1.z) > 0.3, `moved ${Math.hypot(p2.x - p1.x, p2.z - p1.z).toFixed(2)} m`);
}

// three ways to play a whole round, each in its own page; same result at 20 and 60 steps a second
async function rounds(browser) {
  const play = async (style, dt) => { const { page, step } = await open(browser); return { page, step, ...await page.evaluate(([style, dt]) => {
    const key = (t, code) => dispatchEvent(new KeyboardEvent(t, { code }));
    key('keydown', 'KeyR'); key('keyup', 'KeyR'); key('keydown', 'KeyW');
    let fast = false; const r = __game.round;
    for (let i = 0; i < 400 / dt && !r.over; i++) {
      const want = style === 'rush' ? true : style === 'walk' ? false : r.meter > 0.8 ? false : r.meter < 0.05 ? true : fast;
      if (want !== fast) key(want ? 'keydown' : 'keyup', 'ShiftLeft'); fast = want;
      step(dt, dt);
    }
    key('keyup', 'ShiftLeft'); key('keyup', 'KeyW');
    return { ...r, card: document.querySelector('[role=status]').parentNode.lastElementChild.innerText };
  }, [style, dt]) }; };
  const [walk, rush, smart, smart60] = await Promise.all([play('walk', 0.05), play('rush', 0.05), play('smart', 0.05), play('smart', 1 / 60)]);
  ok('the round ends and shows time and tangles', smart.over && /Trail done in \d+:\d\d with \d+ tangle/.test(smart.card), smart.card.replace(/\n+/g, ' | '));
  ok('rushing costs more time than managing the meter', rush.tangles > 0 && smart.tangles === 0 && smart.time < rush.time, `walk ${walk.time.toFixed(1)} s/${walk.tangles}, rush ${rush.time.toFixed(1)} s/${rush.tangles}, managed ${smart.time.toFixed(1)} s/${smart.tangles}`);
  ok('60 steps a second gives the same round', Math.abs(smart60.time - smart.time) < 2, `${smart60.time.toFixed(1)} s against ${smart.time.toFixed(1)} s`);
  const { page, step } = smart;
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.startsWith('Walk again')).click()); let c = await step(0.05), b;
  ok('Walk again resets the round', !c.over && c.time === 0 && c.tangles === 0 && c.meter === 0, JSON.stringify(c));
  await page.mouse.move(320, 300); await page.mouse.down(); await page.mouse.move(320, 150); c = await step(3); ok('a long drag up walks briskly', c.meter > 0.2, `meter ${c.meter.toFixed(2)}`);
  await page.mouse.move(320, 220); await step(1); b = await step(0.05); c = await step(1); await page.mouse.up(); ok('a shorter drag drains the meter', c.meter < b.meter, `${b.meter.toFixed(2)} to ${c.meter.toFixed(2)}`);
}

async function sliders(browser) {
  const { page } = await open(browser, '&tune');
  const set = await page.evaluate(() => { for (const [k, v] of [['limit', 1], ['fill', 0.5], ['drain', 0.1]]) { const i = document.querySelector(`input[name=${k}]`); i.value = v; i.dispatchEvent(new Event('input')); } return { ...__game.tune }; });
  ok('?tune sliders change the three numbers', set.limit === 1 && set.fill === 0.5 && set.drain === 0.1, JSON.stringify(set));
}

(async () => {
  const browser = await chromium.launch();
  await Promise.all([meter(browser), rounds(browser), sliders(browser)]);
  ok('no page errors', !errors.length, errors[0] || 'none');
  await browser.close();
  console.log(bad ? `\nFAIL: ${bad} check(s) failed` : '\nPASS: all checks'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
