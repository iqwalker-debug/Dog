// A phone has no keys: one round button per action, at the right edge. It sends the key the level already listens for.
// The picture comes first: only the first two actions show; "More" opens the others with Speed, 4K and sound.
import { phone } from './guide.js';

/** How far a drag steers, -1..1: a thumb that rests or trembles (under 10 px) does nothing. */
export const steer = (px, full) => Math.sign(px) * Math.min(1, Math.max(0, Math.abs(px) - 10) / (full - 10));
/** A long drag up runs, on every level. */
export const farUp = (drag) => !!drag && drag.dy < -110;

// actions: [label, key code, hold?]; hold = a switch that keeps the key down. A list of codes takes the next one on each tap.
export function touchButtons(actions) {
  if (!phone) return;
  const send = (type, code) => dispatchEvent(new KeyboardEvent(type, { code }));
  const box = Object.assign(document.createElement('div'), { id: 'touch-actions', style: 'position:fixed;right:14px;bottom:120px;max-height:calc(100vh - 170px);display:flex;flex-flow:column wrap-reverse;gap:8px;pointer-events:none' }); // low screen: a second column to the left
  const tidy = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '#speed,#speed-out,#res4k,#sound,.more{display:none!important}' }));
  const more = () => { tidy.disabled = !tidy.disabled; document.body.classList.toggle('more', tidy.disabled); }; // Pounce and Bark make room (combat.js)
  for (const [i, [label, code, hold]] of [...actions, ['More', more]].entries()) {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label, style: 'width:64px;height:46px;padding:0;border:0;border-radius:23px;background:#0b2e3a8c;box-shadow:inset 0 0 0 1.5px #fffa;text-shadow:0 0 4px #0b2e3a,0 0 2px #0b2e3a;color:#fff;font:600 13px system-ui;pointer-events:auto;touch-action:none;-webkit-user-select:none;user-select:none' });
    if (i > 1 && code !== more) b.className = 'more';
    let n = 0, on = false;
    const act = () => {
      if (code === more) { more(); b.textContent = tidy.disabled ? 'Less' : 'More'; b.setAttribute('aria-expanded', tidy.disabled); return; }
      if (hold) { on = !on; send(on ? 'keydown' : 'keyup', code); b.style.background = on ? '#fffc' : '#0b2e3a8c'; b.style.color = on ? '#0b2e3a' : '#fff'; b.setAttribute('aria-pressed', on); return; }
      const c = Array.isArray(code) ? code[n++ % code.length] : code;
      send('keydown', c); send('keyup', c);
    };
    if (hold) b.setAttribute('aria-pressed', false);
    if (code === more) b.setAttribute('aria-expanded', false);
    b.addEventListener('pointerdown', act); // not click: a second finger gives no click while the first one steers
    b.addEventListener('click', (e) => { if (!e.detail) act(); }); // a screen reader or a keyboard
    for (const e of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) b.addEventListener(e, (ev) => ev.stopPropagation()); // the other thumb keeps steering
    box.appendChild(b);
  }
  document.body.appendChild(box);
}
export const BREED_KEYS = [2, 3, 4, 5, 6, 7, 8, 9, 0, 11, 12, 1].map((d) => 'Digit' + d); // 11 and 12 have no key on a keyboard
