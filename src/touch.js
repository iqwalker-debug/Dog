// A phone has no keys: one round button per action, at the right edge above Speed, 4K and sound. It sends the key the level already listens for.
const phone = matchMedia('(hover: none) and (pointer: coarse)').matches || new URLSearchParams(location.search).has('touch');

// actions: [label, key code, hold?]; hold = a switch that keeps the key down. A list of codes takes the next one on each tap.
export function touchButtons(actions) {
  if (!phone) return;
  const send = (type, code) => dispatchEvent(new KeyboardEvent(type, { code }));
  const box = Object.assign(document.createElement('div'), { style: 'position:fixed;right:14px;bottom:120px;max-height:calc(100vh - 170px);display:flex;flex-flow:column wrap-reverse;gap:8px;pointer-events:none' }); // low screen: a second column to the left
  for (const [label, code, hold] of actions) {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label, style: 'width:64px;height:46px;padding:0;border:0;border-radius:23px;background:#0006;color:#fff;font:600 13px system-ui;pointer-events:auto;touch-action:none;-webkit-user-select:none;user-select:none' });
    let n = 0, on = false;
    const act = () => {
      if (hold) { on = !on; send(on ? 'keydown' : 'keyup', code); b.style.background = on ? '#fffc' : '#0006'; b.style.color = on ? '#0b2e3a' : '#fff'; b.setAttribute('aria-pressed', on); return; }
      const c = Array.isArray(code) ? code[n++ % code.length] : code;
      send('keydown', c); send('keyup', c);
    };
    if (hold) b.setAttribute('aria-pressed', false);
    b.addEventListener('pointerdown', act); // not click: a second finger gives no click while the first one steers
    b.addEventListener('click', (e) => { if (!e.detail) act(); }); // a screen reader or a keyboard
    for (const e of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) b.addEventListener(e, (ev) => ev.stopPropagation()); // the other thumb keeps steering
    box.appendChild(b);
  }
  document.body.appendChild(box);
}
export const BREED_KEYS = [2, 3, 4, 5, 6, 7, 8, 9, 0, 11, 12, 1].map((d) => 'Digit' + d); // 11 and 12 have no key on a keyboard
