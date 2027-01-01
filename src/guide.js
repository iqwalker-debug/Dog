// What the player should do and how it went: goals (paws), first-time hints, the menu that also pauses, and the card at the end.
// One panel for every level, so a phone reaches each level, restart and setting without a key.
export const LEVELS = { swimhole: 'Swimming Hole', trail: 'Railway Trail', bluff: 'Limestone Bluff', creek: 'Hill-Country Creek', river: 'Golden River' };
const ORDER = Object.keys(LEVELS), GOALS = { trail: 4, bluff: 8, creek: 8, river: 8 }; // paws of a level that was never opened, 3 where nothing is named; an opened one writes down its own number
/** Open a level. */
export const goLevel = (id) => { location.search = '?level=' + id; };
export const phone = matchMedia('(hover: none) and (pointer: coarse)').matches || new URLSearchParams(location.search).has('touch');

const read = (key, none) => { try { return JSON.parse(localStorage.getItem(key)) ?? none; } catch { return none; } };
const write = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage blocked: it lasts until the page closes */ } };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const paws = (n, of) => '🐾'.repeat(n) + '<s>🐾</s>'.repeat(Math.max(0, of - n));

const CSS = `#menu-btn{position:fixed;left:14px;bottom:12px;height:44px;padding:0 16px;border:0;border-radius:22px;background:#0b2e3a99;color:#fff;font:600 14px system-ui;cursor:pointer}
#hint{position:fixed;left:50%;top:max(84px,13vh);transform:translateX(-50%);max-width:min(78vw,430px);padding:10px 18px;border-radius:18px;background:#0b2e3acc;color:#fff;font:600 16px/1.35 system-ui;text-align:center;text-wrap:balance;pointer-events:none;transition:opacity .25s}
#hint:empty{opacity:0} #goal-hud{position:fixed;top:10px;right:10px;padding:5px 12px;border-radius:15px;background:#0b2e3a80;font:600 15px system-ui;color:#fff;white-space:pre;text-align:right;pointer-events:none} #goal-hud:empty{display:none} #help{display:none!important}
#panel{position:fixed;inset:0;display:grid;place-items:center;padding:14px;background:#06203066;z-index:5;overflow:auto;touch-action:auto} #panel[hidden]{display:none}
#panel>div{width:min(100%,400px);box-sizing:border-box;padding:20px;border-radius:24px;background:#fffaf0;color:#17323c;font:500 15px/1.4 system-ui;box-shadow:0 12px 40px #0006}
#panel h2{margin:0 0 2px;font:800 24px/1.2 system-ui;text-wrap:balance} #panel h2:focus{outline:none} #panel p{margin:0 0 12px} #panel s{opacity:.2;text-decoration:none}
#panel ul{list-style:none;margin:0 0 14px;padding:0} #panel li{display:flex;gap:10px;align-items:baseline;padding:7px 0;border-top:1px solid #17323c22} #panel li span:nth-child(2){flex:1} #panel li b{font-variant-numeric:tabular-nums}
#panel button{min-height:46px;padding:8px 16px;border:0;border-radius:23px;background:#17323c17;color:#17323c;font:700 15px system-ui;cursor:pointer} #panel button[hidden]{display:none} #panel button.main{width:100%;background:#0d6e8a;color:#fff}
#panel button:focus-visible,#menu-btn:focus-visible{outline:3px solid #ffb700;outline-offset:2px}
#panel .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px} #panel .row button{flex:1 1 auto} #panel .levels{display:grid;grid-template-columns:1fr 1fr} #panel .levels button{display:flex;flex-direction:column;align-items:center;font-size:14px} #panel .levels small{letter-spacing:1px} #panel button[aria-current]{box-shadow:inset 0 0 0 2px #0d6e8a}
@media (max-width:480px){#panel>div{padding:14px 16px} #panel p{margin:0 0 4px} #panel ul{margin:0 0 8px} #panel li{padding:3px 0;font-size:14px;line-height:1.35} #panel .levels{grid-template-columns:1fr 1fr 1fr;gap:6px} #panel .levels button{padding:4px 2px;font-size:12px;line-height:1.2;border-radius:14px} #panel .levels small{font-size:9px;letter-spacing:0}}
#panel details{margin-top:12px} #panel summary{cursor:pointer;min-height:32px}`;

/**
 * goals: [{ icon, text, done() -> bool, count?() -> '3/12' }]; the first one ends the level. Each goal is one paw.
 * hints: [{ id, text, done() -> bool, when?() -> bool }], shown one at a time in this order; one that was once done never comes back.
 * busy() -> what the dog is doing now, if the player must wait for it; shown in place of the hint.
 * hud() -> the line at the top right, for a level that has none of its own. extra: buttons for the menu (elements). Every frame call update(dt); while `open` is true the level must stand still.
 */
export function createGuide({ id, goals, hints = [], extra = [], busy = () => '', hud = null }) {
  document.head.append(el('style', { textContent: CSS }));
  const paused = el('div', { id: 'panel', hidden: true }), hintEl = el('div', { id: 'hint' }), btn = el('button', { id: 'menu-btn', type: 'button', textContent: '☰ Menu', title: 'Menu and pause (P)' });
  hintEl.setAttribute('role', 'status'); paused.setAttribute('role', 'dialog'); paused.setAttribute('aria-modal', 'true');
  const line = el('div', { id: 'goal-hud' }); document.body.append(hintEl, line, btn, paused);
  const keyList = document.getElementById('help')?.textContent || '', learned = new Set(read('dog-learned', []));
  let best = read('dog-paws', {}), ended = false, endT = -1, open = false, shown = null, okT = 0, had = null, wait = ''; const seen = {};
  const learn = (h) => { learned.add(h.id); write('dog-learned', [...learned]); return true; };
  const known = read('dog-goals', {}), of = (k) => known[k] || GOALS[k] || 3;
  const got = () => goals.filter((g) => g.done()).length;
  const keep = () => { if (known[id] !== goals.length) { known[id] = goals.length; write('dog-goals', known); }
    const n = got(); if (n > (best[id] || 0)) { best = { ...read('dog-paws', {}), [id]: n }; write('dog-paws', best); } };

  let won = false;
  function show(win) {
    won = win;
    const n = got(), next = ORDER[(ORDER.indexOf(id) + 1) % ORDER.length], button = (text, fn, cls = '') => { const b = el('button', { type: 'button', textContent: text, className: cls }); b.onclick = fn; return b; };
    keep();
    const list = el('ul'); for (const g of goals) { const li = el('li'); li.append(el('span', { textContent: g.done() ? '✅' : g.icon }), el('span', { textContent: g.text }), el('b', { textContent: g.count ? g.count() : '' })); list.append(li); }
    const levels = el('div', { className: 'row levels' });
    for (const k of ORDER) { const b = button('', () => goLevel(k)); b.append(LEVELS[k], el('small', { innerHTML: paws(Math.min(of(k), best[k] || 0), of(k)) })); if (k === id) b.setAttribute('aria-current', 'true'); levels.append(b); }
    const title = el('h2', { id: 'panel-title', textContent: win ? 'Good dog!' : LEVELS[id] || 'Paused' }), nextBtn = button(`Next: ${LEVELS[next]}`, () => goLevel(next), win ? 'main' : ''), stay = button(win ? 'Keep exploring' : 'Continue', close, win ? '' : 'main');
    const box = el('div', {}, title, el('p', { innerHTML: `${paws(n, goals.length)} ${win ? (n < goals.length ? 'Every goal is one more paw.' : 'Every paw is yours.') : ''}` }), list, ...(win ? [nextBtn, el('div', { className: 'row' }, stay, ...extra)] : [stay, el('div', { className: 'row' }, ...extra), levels]));
    if (!win && !phone && keyList) box.append(el('details', {}, el('summary', { textContent: 'All keys' }), keyList));
    paused.replaceChildren(box); paused.setAttribute('aria-labelledby', 'panel-title'); paused.hidden = false; open = true; for (const e of document.body.children) if (e !== paused) e.inert = true; // Tab stays in the panel
    if (win) title.tabIndex = -1; (win ? title : stay).focus({ preventScroll: true }); // not the Next button: the Space that ends the level would press it
  }
  function close() { open = false; paused.hidden = true; for (const e of document.body.children) e.inert = false; btn.blur(); }
  btn.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') show(false); }); // a second finger gives no click while the first one steers
  btn.addEventListener('click', () => { if (!open) show(false); });
  // the level under the panel must not hear keys or drags; a key that goes up is let through, so nothing stays held
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyP' || e.code === 'Escape') { if (e.repeat) return; open ? close() : show(false); } else if (!open) return;
    if (open) e.stopImmediatePropagation();
  }, true);
  // a key or a drag that ends outside the page gives no event here: end it now, or the dog runs on by itself
  const held = new Set(); addEventListener('keydown', (e) => { if (e.isTrusted) held.add(e.code); }, true);
  addEventListener('blur', () => { for (const code of held) dispatchEvent(new KeyboardEvent('keyup', { code })); held.clear(); dispatchEvent(new Event('pointercancel')); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && !open && !ended) show(false); });

  return {
    get open() { return open; }, close, redraw() { if (open) show(won); }, // a switch in the panel changed the goals
    get state() { return { paws: got(), ended, hint: shown && shown.id, best: { ...best } }; }, // read by tests
    /** The level starts again: it can be won again. */
    again() { ended = false; endT = -1; had = null; close(); },
    update(dt) {
      if (hud) line.textContent = hud();
      if (!ended && goals[0].done()) { ended = true; endT = 1.4; } // first the sparkle and the sound, then the card
      if (endT > 0 && (endT -= dt) <= 0) show(true);
      keep();
      const now = goals.map((g) => g.done()), fresh = had && had.length === now.length && now.findIndex((d, i) => i > 0 && d && !had[i]); had = now;
      if (fresh > 0) { shown = null; okT = 2; hintEl.textContent = `🐾 ${goals[fresh].text}`; } // a new paw is named at once
      const w = okT > 0 ? '' : busy(); if (w !== wait) { wait = w; shown = null; if (okT <= 0) hintEl.textContent = w; } if (w) return;
      if (okT > 0) { if ((okT -= dt) <= 0) hintEl.textContent = ''; return; }
      if (shown && shown.done()) { learn(shown); shown = null; hintEl.textContent = '✓'; okT = 0.7; return; }
      const can = ended ? [] : hints.filter((h) => !learned.has(h.id) && (!h.when || h.when()) && !(h.done() && learn(h)));
      if (shown) seen[shown.id] = (seen[shown.id] || 0) + dt;
      const next = can.find((h) => !(seen[h.id] > 10)) || can[0] || null; // one that nobody answers gives way to the next after 10 s
      if (next !== shown) { shown = next; hintEl.textContent = next ? next.text : ''; }
    },
  };
}
