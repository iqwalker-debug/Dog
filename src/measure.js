// "Speed" button: times the picture on the player's own device, whole and with one part left out at a time
import * as THREE from 'three';

const PARTS = ['Dogs', 'Plants', 'Water', 'Sky and far view', 'Ground and props'];
const part = (o) => {
  const mat = [o.material].flat()[0];
  if (o.isSkinnedMesh || o.name === 'dog') return 0;
  if (o.isInstancedMesh || o.geometry.isInstancedBufferGeometry) return 1;
  if (/water|river/i.test(o.name) || mat.uniforms?.tMirror) return 2;
  return o.renderOrder < 0 || mat.side === THREE.BackSide || mat.fog === false ? 3 : 4;
};
const box = 'position:fixed;right:14px;bottom:64px;border:0;border-radius:22px;background:#0006;color:#fff;font:600 13px system-ui;';

/** draw() makes one picture; passes = [name, pass] that can be left out; hold(true) stops the game's own drawing; info() = the size line. */
export function addMeasure({ renderer, draw, passes, hold, info, scene, camera }) {
  const gl = renderer.getContext(), px = new Uint8Array(4), shadow = renderer.shadowMap;
  // readPixels waits for the graphics chip; at least 3 pictures, about 0.3 s
  const time = (f = draw) => { const t = performance.now(); let n = 0; do { f(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); n++; } while (n < 3 || performance.now() - t < 300); return (performance.now() - t) / n; };
  const rest = () => new Promise((r) => setTimeout(r, 30));
  async function measure() {
    const auto = shadow.autoUpdate, rows = [], groups = PARTS.map(() => []);
    hold(true); shadow.autoUpdate = true;
    try {
      scene.traverseVisible((o) => { if (o.geometry && o.material) groups[part(o)].push(o); });
      await rest(); time();
      // the picture is timed again next to each part, so a phone that warms up does not blur the result
      const wholes = [], cost = async (off, on) => { let t; off(); try { t = time(); } finally { on(); } wholes.push(time()); await rest(); return wholes.at(-1) - t; };
      for (let k = 0; k < PARTS.length; k++) {
        if (!groups[k].length) continue;
        const masks = groups[k].map((o) => o.layers.mask);
        rows.push([PARTS[k], await cost(() => groups[k].forEach((o) => { o.layers.mask = 0; }), () => groups[k].forEach((o, i) => { o.layers.mask = masks[i]; }))]);
      }
      for (const [name, pass] of passes) rows.push([name, await cost(() => { pass.enabled = false; }, () => { pass.enabled = true; })]);
      const shade = await cost(() => { shadow.autoUpdate = false; }, () => { shadow.autoUpdate = true; });
      let frame = wholes.sort((a, b) => a - b)[wholes.length >> 1]; const mirror = scene.userData.mirror;
      rows.push(['Shadows', mirror ? shade / 2 : shade]); // with a mirror, shadows and mirror take turns
      if (mirror) { const m = time(mirror) / 2; rows.push(['Water mirror', m]); frame += m - shade / 2; }
      return { frame, rows: rows.sort((a, b) => b[1] - a[1]) };
    } finally { shadow.autoUpdate = auto; hold(false); }
  }

  const btn = Object.assign(document.createElement('button'), { type: 'button', id: 'speed', textContent: 'Speed', title: 'Measure what costs time', style: box + 'height:44px;padding:0 14px;cursor:pointer' });
  const out = Object.assign(document.createElement('pre'), { id: 'speed-out', hidden: true, style: box + 'bottom:116px;margin:0;padding:12px 16px;background:#0b2e3ae6;border-radius:14px;font:600 13px/1.5 ui-monospace,monospace;user-select:text;-webkit-user-select:text' });
  out.setAttribute('role', 'status');
  btn.addEventListener('click', async () => {
    btn.blur(); if (btn.disabled) return;
    if (!out.hidden) { out.hidden = true; return; }
    btn.disabled = true; out.hidden = false; out.textContent = 'Measuring…';
    try {
      const { frame, rows } = await measure(), line = (a, ms) => a.padEnd(18) + ms.toFixed(1).padStart(6) + ' ms';
      out.textContent = [info(), line('Whole picture', frame), ...rows.map(([a, ms]) => line(a, Math.max(0, ms))), 'Goal: 16.7 ms'].join('\n');
    } catch (e) { out.textContent = 'Could not measure: ' + e.message; } finally { btn.disabled = false; }
  });
  document.body.append(btn, out);
}
