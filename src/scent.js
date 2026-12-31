// Sniffing: the dog puts its nose down and white paw prints float up, one after the other, along the way to the nearest treat.
import * as THREE from 'three';

export const SCENT = { nose: 1.0, reach: 16, step: 0.9, first: 1.6, pace: 0.05, last: 6 }; // s nose down, m shown, m between prints, m to the first print, s between prints, s they stay

/** Which way b lies, seen from a dog at a that looks along heading. */
export const arrow = (a, b, heading) => '⬆↖⬅↙⬇↘➡↗'[((Math.round((Math.atan2(b.x - a.x, b.z - a.z) - heading) / (Math.PI / 4)) % 8) + 8) % 8];

/** ground(x, z) = height the prints float over (land or water). start(from, to) shows a trail; update(dt) every frame. */
export function createScent(scene, ground) {
  const N = Math.ceil(SCENT.reach / SCENT.step), pos = new Float32Array(N * 3).fill(-999), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  const pads = [[64, 82, 27, 22], [29, 52, 11, 15], [51, 33, 11, 16], [77, 33, 11, 16], [99, 52, 11, 15]];
  for (const [color, more] of [['#12305c', 10], ['#ffffff', 2]]) { g.fillStyle = color; for (const [x, y, a, b] of pads) { g.beginPath(); g.ellipse(x, y, a + more, b + more, 0, 0, 6.29); g.fill(); } }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.5, map, alphaTest: 0.5, fog: false })); // it writes depth, so the drawn outlines do not run through it
  pts.name = 'scent'; pts.frustumCulled = false; pts.visible = false; scene.add(pts);
  let t = -1, n = 0, goal = null; const way = [];
  return {
    get shown() { return t >= 0 ? n : 0; },
    /** The way leaves the nose straight ahead and bends to the treat, so it starts in the picture also when the treat is behind. */
    start(from, treat, heading) {
      goal = treat; const to = treat.position;
      const d = Math.hypot(to.x - from.x, to.z - from.z), k = Math.min(6, 1.5 + d * 0.5), mx = from.x + Math.sin(heading) * k, mz = from.z + Math.cos(heading) * k;
      const on = (u) => [(1 - u) ** 2 * from.x + 2 * u * (1 - u) * mx + u * u * to.x, (1 - u) ** 2 * from.z + 2 * u * (1 - u) * mz + u * u * to.z];
      way.length = 0; let last = on(0), gone = 0, next = SCENT.first;
      for (let i = 1; i <= 200 && way.length < N; i++) { // even steps along the curve, left paw, right paw
        const p = on(i / 200), dx = p[0] - last[0], dz = p[1] - last[1], l = Math.hypot(dx, dz) || 1e-6; gone += l; last = p;
        if (gone >= next || (i === 200 && !way.length)) { const w = (way.length % 2 ? 1 : -1) * 0.16 / l; way.push([p[0] - dz * w, p[1] + dx * w]); next += SCENT.step; }
      }
      n = way.length; pos.fill(-999); t = 0; pts.visible = true;
    },
    /** Where the treat lies now, seen from the dog: read it every frame, so the arrow turns with the dog. */
    say(from, heading) {
      if (t < 0 || !goal.visible) return '';
      return `${arrow(from, goal.position, heading)} Treat ${Math.round(Math.hypot(goal.position.x - from.x, goal.position.z - from.z))} m away`;
    },
    update(dt) {
      if (t < 0) return; t += dt;
      if (t > SCENT.last + n * SCENT.pace) { t = -1; pts.visible = false; return; }
      way.forEach(([x, z], i) => { const a = t - i * SCENT.pace, y = a > 0 && a < SCENT.last ? ground(x, z) + 0.95 * Math.min(1, a * 5) + Math.sin(t * 3 - i * 0.6) * 0.05 : -999; pos.set([x, y, z], i * 3); });
      geo.attributes.position.needsUpdate = true;
    },
  };
}
