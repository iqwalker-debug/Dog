// Summer trail: things beside the line that lead the eye from one to the next. All made in code: worn timber, cut stone, cloth and a cat.
import * as THREE from 'three';
import { matte } from '../textures.js';
import { seeded } from '../world.js';
import { storedNoise } from './anime.js';
import { farTrain } from './train.js';

export const SITES = { washing: 24, handcar: 46, bridge: 62, hut: 77, viewpoint: 139 }; // metres along the line
const WOOD = 0, ROCK = 1, SMOOTH = 2, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);

/** Pieces of one place, joined to one mesh. x = metres to the hill, z = metres down the line, y = height over the line there. */
export function kit(r) {
  const P = [], N = [], C = [], G = [], c = new THREE.Color();
  const add = (geo, col, kind, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { // every piece a little lighter or darker than the next; the grain runs along its longest side
    const g = geo.index ? geo.toNonIndexed() : geo, soft = kind === SMOOTH && g.attributes.normal.clone(); g.computeBoundingBox(); const b = g.boundingBox.getSize(new THREE.Vector3()), a = [0, 1, 2].sort((i, j) => b.getComponent(j) - b.getComponent(i)), p0 = g.attributes.position.clone(), n0 = (g.computeVertexNormals(), g.attributes.normal.clone()), at = r() * 40, tone = 0.86 + 0.26 * r();
    if (soft) g.setAttribute('normal', soft); g.applyMatrix4(M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), one));
    for (let i = 0; i < p0.count; i++) { const q = [p0.getX(i), p0.getY(i), p0.getZ(i)]; for (const [out, at3] of [[P, g.attributes.position], [N, g.attributes.normal]]) out.push(at3.getX(i), at3.getY(i), at3.getZ(i)); c.set(typeof col === 'function' ? col(...q) : col); C.push(c.r * tone, c.g * tone, c.b * tone); const flat = [0, 1, 2].reduce((k, j) => (Math.abs(n0.getComponent(i, j)) > Math.abs(n0.getComponent(i, k)) ? j : k), 0), [u, v] = a.filter((k) => k !== flat); G.push(q[u] + at, q[v] + at, kind); }
  };
  const box = (w, h, d, x, y, z, col, kind = WOOD, rx = 0, ry = 0, rz = 0) => add(new THREE.BoxGeometry(w, h, d), col, kind, x, y, z, rx, ry, rz);
  const pole = (r0, h, x, y, z, col, kind = WOOD, rx = 0, rz = 0) => add(new THREE.CylinderGeometry(r0 * 0.9, r0, h, 8), col, kind, x, y + h / 2, z, rx, 0, rz);
  const flowers = (x, y, z, w, d, n) => { // leaves and round heads in a box
    for (let i = 0; i < n; i++) { const a = x + (r() - 0.5) * w, b = z + (r() - 0.5) * d, h = 0.05 + 0.14 * r(); add(new THREE.IcosahedronGeometry(0.05 + 0.03 * r(), 0), ['#4f8a2c', '#6fa838', '#3f7a30'][(r() * 3) | 0], SMOOTH, a, y + h * 0.5, b); if (i % 3) add(new THREE.CylinderGeometry(0.052, 0.018, 0.03, 7), ['#ffffff', '#ffd23c', '#e8412c', '#7f8cff', '#ff8fc0'][(r() * 5) | 0], SMOOTH, a + 0.03, y + h + 0.05, b, 0.5 * (r() - 0.5), 0, 0.7 * (r() - 0.5)); } };
  const planter = (w, x, y, z, turn = 0) => { box(w, 0.2, 0.24, x, y, z, '#8d5a34', WOOD, 0, turn); if (turn) flowers(x, y + 0.1, z, 0.18, w * 0.9, w * 26); else flowers(x, y + 0.1, z, w * 0.9, 0.18, w * 26); };
  return { add, box, pole, flowers, planter, done(mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aGrain', new THREE.Float32BufferAttribute(G, 3)); return new THREE.Mesh(g, mat); } };
}

export const worn = (more = {}) => { // timber with grain and flaking paint, stone with stains and moss on top
  const m = matte({ vertexColors: true, side: THREE.DoubleSide, ...more });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aGrain; varying vec3 vG; varying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = aGrain; vUp = normal.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG; varying float vUp; float tn(vec2 p){ return 0.; }').replace('#include <color_fragment>', `#include <color_fragment>
      if (vG.z < 0.5) { float g = tn(vec2(vG.x*3., vG.y*70.)), w = tn(vec2(vG.x*1.6, vG.y*9.) + 7.); diffuseColor.rgb *= 0.62 + 0.55*g + 0.22*w; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36,0.27,0.20)*(0.55 + 0.7*g), smoothstep(0.62, 0.70, w*0.6 + g*0.4)); }
      else if (vG.z < 1.5) { float a = tn(vG.xy*3.1), b = tn(vG.xy*11.), k = tn(vG.xy*34.); diffuseColor.rgb *= mix(vec3(0.72,0.76,0.92), vec3(1.12,1.04,0.90), smoothstep(0.3, 0.7, a))*(0.66 + 0.34*b + 0.26*k); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16,0.22,0.07)*(0.6 + k), 0.75*smoothstep(0.50, 0.80, a*0.45 + b*0.25 + 0.30*max(vUp, 0.))); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*vec3(0.34, 0.30, 0.26);'); // light from the sunlit ground
    storedNoise(sh, 'tn'); };
  return m;
};

/** onPath(s, lateral, out) and groundH(x, z) come from the trail; halt = { s, y }. lamp = the lantern of the lighthouse, land(x, z) and sea = the cape and the water for the train, play(cue) = a sound. Returns { found, tick(t, dt, now) }. */
export function trackside(scene, { onPath, groundH, halt, lamp, land, sea, play }) {
  const r = seeded(97), mat = worn(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const site = (s, build) => { // stands level on the line at s
    const p = onPath(s, 0, a).clone(), q = onPath(s + 0.5, 0, b), turn = Math.atan2(q.x - p.x, q.z - p.z), K = kit(r), sn = Math.sin(turn), cs = Math.cos(turn);
    const world = (x, z) => [p.x + x * cs + z * sn, p.z - x * sn + z * cs], g = (x, z) => groundH(...world(x, z)) - p.y; build(K, g);
    const m = K.done(mat); m.position.copy(p); m.rotation.y = turn; m.castShadow = m.receiveShadow = true; m.name = 'trackside'; scene.add(m); return { m, g, p, turn };
  };

  // sheets and shirts between two poles, on the bank above the line
  const wash = site(SITES.washing, (K, g) => { for (const z of [-2.6, 2.6]) { const y = g(3.5, z); K.pole(0.05, 2.5, 3.5, y - 0.3, z, '#a8794c'); K.box(0.7, 0.06, 0.06, 3.5, y + 2.1, z, '#a8794c'); } const y = g(3.1, -1.4); K.add(new THREE.CylinderGeometry(0.27, 0.2, 0.24, 12), '#c99a5a', WOOD, 3.1, y + 0.13, -1.4); K.add(new THREE.SphereGeometry(0.2, 8, 5), '#ffffff', SMOOTH, 3.1, y + 0.22, -1.4); });
  { const y0 = wash.g(3.5, -2.6) + 2.12, y1 = wash.g(3.5, 2.6) + 2.12, P = [], C = [], H = [], I = [], c = new THREE.Color(), top = (z) => y0 + (y1 - y0) * (z + 2.6) / 5.2 - 0.16 * (1 - (z / 2.6) ** 2); let z = -2.35;
    const grid = (w, h, x, col, shape) => { const n = 7, m = 6, o = P.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n, v = j / m, k = shape ? shape(u, v) : [u, v]; P.push(x, top(z + w * u) - h * k[1], z + w * k[0]); H.push(k[1] * h, z + w * k[0]); c.set(col(u, v)); C.push(c.r, c.g, c.b); if (i && j) { const q = o + i * (m + 1) + j; I.push(q - m - 2, q - 1, q, q - m - 2, q, q - m - 1); } } z += w + 0.09; };
    const plain = (h) => () => h, shirt = (u, v) => [v < 0.34 ? u : 0.22 + 0.56 * u, v]; // sleeves above, body below
    grid(1.15, 1.3, 3.42, plain('#ffffff')); grid(0.62, 0.72, 3.42, plain('#5a9fd8'), shirt); grid(0.95, 1.1, 3.42, (u, v) => ((v * 6 | 0) % 2 ? '#fff6e4' : '#e8705a')); grid(0.6, 0.7, 3.42, plain('#ffd45a'), shirt); grid(0.85, 1.25, 3.42, plain('#f4f8ff')); 
    { const o = P.length / 3; for (let i = 0; i <= 12; i++) { const q = -2.6 + 5.2 * i / 12; for (const d of [0.012, -0.012]) { P.push(3.42, top(q) + d, q); H.push(0, 0); C.push(0.85, 0.82, 0.74); } if (i) I.push(o + i * 2 - 2, o + i * 2 - 1, o + i * 2, o + i * 2 - 1, o + i * 2 + 1, o + i * 2); } } // the line
    const g = new THREE.BufferGeometry().setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aHang', new THREE.Float32BufferAttribute(H, 2)); g.computeVertexNormals();
    const cloth = matte({ vertexColors: true, side: THREE.DoubleSide }), clock = { value: 0 }, blow = wash.blow = { value: 0 }; cloth.onBeforeCompile = (sh) => { sh.uniforms.uT = clock; sh.uniforms.uGust = blow; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aHang; uniform float uT, uGust; varying float vFold;').replace('#include <begin_vertex>', `#include <begin_vertex>
        float gust = 0.55 + 0.45*sin(uT*0.7 + aHang.y*0.3) + 0.9*uGust, f = sin(aHang.y*8. - uT*2.6 + aHang.x*2.)*(1. + 0.8*uGust) + 0.9*uGust*sin(aHang.y*5. - uT*11. + aHang.x*4.); vFold = f*min(aHang.x*1.6, 1.); transformed.x -= aHang.x*(0.30*gust + 0.09*f); transformed.y += aHang.x*0.10*gust;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFold;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(0.62,0.70,0.92), vec3(1.), smoothstep(-0.9, 0.5, vFold));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*0.42;'); }; // the sun comes through
    const m = new THREE.Mesh(g, cloth); m.position.copy(wash.p); m.rotation.y = wash.turn; m.castShadow = true; m.name = 'washing'; m.onBeforeRender = () => { clock.value = wash.t ?? 0; }; scene.add(m); }

  // an old handcar beside the rails, in the wood, with a heap of sleepers
  let cartY = 0; const cart = site(SITES.handcar, (K, g) => { const x = 2.75, y = cartY = g(x, 0) + 0.32, wheel = (z, side) => { K.add(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 16), '#8a4a2c', WOOD, x + side * 0.55, y, z, 0, 0, Math.PI / 2); K.add(new THREE.CylinderGeometry(0.08, 0.08, 0.10, 8), '#5a3524', WOOD, x + side * 0.55, y, z, 0, 0, Math.PI / 2); };
    for (const z of [-0.55, 0.55]) for (const s of [-1, 1]) wheel(z, s); for (let i = 0; i < 7; i++) K.box(0.98, 0.05, 0.23, x, y + 0.25, -0.75 + i * 0.25, ['#c99a62', '#b98652', '#d3a970'][i % 3]); for (const s of [-1, 1]) K.box(0.08, 0.12, 1.8, x + s * 0.36, y + 0.17, 0, '#b5432c');
    for (const s of [-1, 1]) K.box(0.07, 0.95, 0.07, x + s * 0.16, y + 0.72, s * 0.0, '#b5432c', WOOD, 0.25 * s); K.box(0.06, 1.25, 0.06, x - 0.42, y + 0.85, -0.78, '#8d6440'); K.box(0.34, 0.05, 0.05, x - 0.56, y + 1.46, -0.78, '#8d6440'); K.planter(0.7, x, y + 0.38, -0.55);
    for (let i = 0; i < 6; i++) { const j = i < 3 ? 0 : i < 5 ? 1 : 2, k = i < 3 ? i - 1 : i < 5 ? i - 3.5 : 0; K.box(0.24, 0.16, 1.7, x + 0.1 + k * 0.29, g(x + 0.1, 2.4) + 0.12 + j * 0.17, 2.5 + 0.06 * j, ['#7d5a40', '#8f6a4c', '#6d4c38'][i % 3], WOOD, 0, 0.05 * (i % 3 - 1)); } });

  // a stone bridge that carries a field path over the line: the way goes through its arch
  const span = site(SITES.bridge, (K, g) => { const R = 2.75, foot = 1.75, W = 2.3, col = ['#cbbba0', '#b9aa93', '#d8c7a6', '#a89c8b'], pick = () => col[(r() * 4) | 0], top = foot + R + 0.75, inside = (x, y) => y < foot ? Math.abs(x) < R : Math.hypot(x, y - foot) < R + 0.42;
    for (let i = 0; i < 17; i++) { const q = (i + 0.5) / 17 * Math.PI; K.box(0.46 + 0.05 * r(), 0.50, W + 0.12, Math.cos(q) * (R + 0.22), foot + Math.sin(q) * (R + 0.22), 0, i === 8 ? '#e2d3b2' : pick(), ROCK, 0, 0, q); } // the ring of the arch
    const core = new THREE.Shape(); core.moveTo(-5.2, foot - 0.4); core.lineTo(-5.2, top); core.lineTo(6.4, top); core.lineTo(6.4, foot - 0.4); core.lineTo(R + 0.3, foot - 0.4); core.lineTo(R + 0.3, foot); core.absarc(0, foot, R + 0.3, 0, Math.PI, false); core.lineTo(-R - 0.3, foot - 0.4); K.add(new THREE.ExtrudeGeometry(core, { depth: W - 0.3, bevelEnabled: false, curveSegments: 10 }), '#a89c8b', ROCK, 0, 0, 0.15 - W / 2);
    for (const side of [-1, 1]) { const end = side > 0 ? 6.6 : 5.4; // the hill comes to meet it on one side; on the other it ends in a pier above the slope
      for (let y = -4.2, j = 0; y < top; y += 0.36, j++) { const low = y < foot; if (low) K.box(0.34, 0.34, W - 0.5, side * (R + 0.18), y + 0.18, 0, pick(), ROCK);
        for (let x = R + (j % 2 ? 0 : 0.3) - 2.4 - 0.66 * 2; x < end; x += 0.66) { const x0 = Math.max(x, low ? R : 0), w = Math.min(x + 0.64, end) - x0, cx = x0 + w / 2; if (w < 0.08 || (!low && inside(cx, y + 0.1)) || y + 0.4 < Math.min(g(side * cx, -W / 2), g(side * cx, W / 2)) - 0.2) continue; for (const z of [-1, 1]) K.box(w, 0.34, 0.34, side * cx, y + 0.18, z * (W / 2 - 0.17 + 0.03 * r()), pick(), ROCK); if (x + 0.66 >= end) K.box(0.34, 0.34, W - 0.6, side * (end - 0.17), y + 0.18, 0, pick(), ROCK); } }
      for (const z of [-1, 1]) for (let x = 0; x < end - 0.3; x += 0.92) K.box(0.9, 0.5, 0.26, side * (x + 0.45), top + 0.24 + 0.02 * r(), z * (W / 2 - 0.10), pick(), ROCK), K.box(0.94, 0.11, 0.38, side * (x + 0.45), top + 0.54, z * (W / 2 - 0.10), '#e0d2b4', ROCK);
      K.box(0.3, 0.5, W - 0.3, side * (end - 0.1), top + 0.24, 0, pick(), ROCK);
      for (const z of [-1, 1]) for (let i = 0; i < 9; i++) { // ivy hangs over the wall, thickest at the ends
        const x = end + 0.05 - (end - 1.2) * r() ** 1.8, long = 0.6 + (x > R + 0.8 ? 2.6 : 0.5) * r(); for (let k = 0; k < long * 42; k++) { const f = r(), s = 0.07 + 0.06 * r(), leaf = new THREE.CircleGeometry(s, 5); K.add(leaf, ['#3f7d2c', '#57963a', '#2f6428', '#79b148'][(r() * 4) | 0], SMOOTH, side * (x + (r() - 0.5) * 0.75 * (1 - 0.6 * f)), top + 0.62 - f * long, z * (W / 2 + 0.05 + 0.1 * r()), (r() - 0.6) * 0.9, (z < 0 ? Math.PI : 0) + (r() - 0.5) * 0.9, r() * 3); } } }
    K.box(12, 0.1, W - 0.4, 0.6, top + 0.02, 0, '#a98d64', ROCK); });

  // the signal hut in the cutting, a low wall before it, and the cat that owns it
  const roof = {}; const hut = site(SITES.hut, (K, g) => { const x = 4.35, y = Math.max(g(x - 0.9, 0.9), g(x - 0.9, -0.9)) + 0.12, W = 1.9, D = 2.3, H = 2.15, top = Object.assign(roof, { x, y: y + H }), teal = ['#4f9aa0', '#5aa6a8', '#478d96'];
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) K.box(0.42, 0.24, 0.2, x - W / 2 - 0.04, y - 0.14 - j * 0.25, -D / 2 + 0.24 + i * 0.45, ['#b9aa93', '#cbbba0', '#a89c8b'][(i + j * 2) % 3], ROCK, 0, Math.PI / 2); K.box(W, 1.2, D, x, y - 0.62, 0, '#a89c8b', ROCK);
    for (let j = 0; j < 12; j++) { const h = y + 0.09 + j * H / 12; for (const z of [-1, 1]) K.box(W, 0.19, 0.05, x, h, z * D / 2, teal[j % 3], WOOD, 0.05 * z); if (j < 4 || j > 9) K.box(0.05, 0.19, D, x - W / 2, h, 0, teal[(j + 1) % 3], WOOD, 0, 0, 0.05); else { K.box(0.05, 0.19, 0.38, x - W / 2, h, -D / 2 + 0.19, teal[j % 3]); K.box(0.05, 0.19, 0.38, x - W / 2, h, D / 2 - 0.19, teal[j % 3]); } K.box(0.05, 0.19, D, x + W / 2, h, 0, teal[2]); }
    const wx = x - W / 2 + 0.06, wy = y + 1.27; K.box(0.02, 1.1, 1.6, wx + 0.05, wy, 0, (px, py) => (py > 0 ? '#b7dcef' : '#4c7f9c'), SMOOTH); for (const z of [-0.79, -0.27, 0.27, 0.79]) K.box(0.09, 1.1, 0.06, wx - 0.05, wy, z, '#f6efdd'); for (const h of [-0.55, 0, 0.55]) K.box(0.09, 0.06, 1.64, wx - 0.05, wy + h, 0, '#f6efdd'); for (const z of [-0.62, 0.62]) K.box(0.02, 1.0, 0.24, wx + 0.02, wy, z, '#f2c04c', SMOOTH);
    K.planter(1.5, x - W / 2 - 0.16, y + 0.60, 0, Math.PI / 2); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) K.box(0.30, 0.045, D + 0.6, x + s * (0.12 + i * 0.25), y + H + 0.62 - i * 0.135, 0, ['#c4512f', '#b34527', '#d0603a'][(i + (s > 0)) % 3], WOOD, 0, 0, -s * 0.5); for (const z of [-1, 1]) for (let j = 0; j < 4; j++) K.box((W + 0.1) * (1 - j * 0.25), 0.15, 0.05, x, y + H + 0.07 + j * 0.145, z * D / 2, teal[j % 3]);
    K.pole(0.07, 0.9, x + 0.5, y + H + 0.3, 0.6, '#6f6a66', SMOOTH); K.add(new THREE.ConeGeometry(0.14, 0.12, 10), '#5b5653', SMOOTH, x + 0.5, y + H + 1.28, 0.6); K.box(0.8, 1.75, 0.06, x + 0.2, y + 0.95, -D / 2 - 0.05, '#c98a45'); K.box(0.05, 0.09, 0.03, x - 0.1, y + 0.95, -D / 2 - 0.10, '#e8d48a', SMOOTH);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const z = -5.2 + i * 0.48 + (j % 2) * 0.22, h = g(2.35, z), tilt = Math.atan2(g(2.35, z - 0.3) - g(2.35, z + 0.3), 0.6); K.box(0.47, 0.24, 0.30, 2.35, h + 0.06 + j * 0.23, z, ['#cbbba0', '#b9aa93', '#d8c7a6', '#a89c8b'][(r() * 4) | 0], ROCK, 0, Math.PI / 2 + 0.04 * (r() - 0.5), tilt); } });
  const cat = (() => { // sits on the wall and watches the pack go by; its tail hangs and swings
    const K = kit(r), coat = (x, y, z) => (z > 0.055 && y < 0.02 ? '#ffffff' : Math.sin(y * 60 + z * 25) > 0.35 ? '#c9702a' : '#ee9a42'), ball = (rx, ry, rz, x, y, z, col = coat) => K.add(new THREE.SphereGeometry(1, 14, 10).scale(rx, ry, rz), col, SMOOTH, x, y, z);
    ball(0.115, 0.165, 0.13, 0, 0.16, -0.02); ball(0.085, 0.13, 0.08, 0, 0.23, 0.045); for (const s of [-1, 1]) { ball(0.032, 0.11, 0.035, s * 0.045, 0.10, 0.10, () => '#ee9a42'); ball(0.034, 0.024, 0.05, s * 0.045, 0.015, 0.125, () => '#ffffff'); ball(0.055, 0.075, 0.10, s * 0.085, 0.07, 0.0); }
    const body = K.done(mat), H = kit(r), hb = (rx, ry, rz, x, y, z, col) => H.add(new THREE.SphereGeometry(1, 14, 10).scale(rx, ry, rz), col, SMOOTH, x, y, z); hb(0.092, 0.080, 0.080, 0, 0, 0, (x, y, z) => (Math.abs(x) < 0.018 && z > 0 || Math.sin(x * 90) > 0.5 && y > 0.03 ? '#c9702a' : y < -0.02 && z > 0 ? '#ffffff' : '#ee9a42')); hb(0.040, 0.028, 0.026, 0, -0.026, 0.070, () => '#ffffff'); hb(0.010, 0.007, 0.007, 0, -0.012, 0.096, () => '#e8788a');
    for (const s of [-1, 1]) { H.add(new THREE.ConeGeometry(0.036, 0.075, 4), '#ee9a42', SMOOTH, s * 0.055, 0.082, 0.0, 0, 0, -s * 0.25); H.add(new THREE.ConeGeometry(0.022, 0.05, 4), '#f6b0a8', SMOOTH, s * 0.054, 0.076, 0.014, 0, 0, -s * 0.25); hb(0.017, 0.021, 0.010, s * 0.036, 0.010, 0.071, () => '#8fbf3a'); hb(0.007, 0.017, 0.006, s * 0.036, 0.010, 0.079, () => '#1c1a18'); }
    const head = H.done(mat), T = kit(r); for (let i = 0; i < 9; i++) T.add(new THREE.SphereGeometry(0.030 - 0.001 * i, 8, 6), i % 2 ? '#c9702a' : '#ee9a42', SMOOTH, 0.012 * Math.sin(i * 0.8), -0.045 * i, -0.02 * Math.sin(i * 0.35)); const tail = T.done(mat);
    const g = new THREE.Group(); head.position.set(0, 0.40, 0.06); tail.position.set(0.05, 0.05, -0.15); g.add(body, head, tail); body.castShadow = head.castShadow = true; hut.m.add(g); const z = -3.1; g.position.set(2.35, hut.g(2.35, z) + 0.64, z); g.rotation.y = -1.9; g.scale.setScalar(1.15); return { g, head, tail };
  })();

  // boxes of flowers along the front of the halt
  site(halt.s, (K) => { for (const z of [-1.7, 1.75]) K.planter(1.1, 1.92, halt.y + 0.12, z, Math.PI / 2); });

  // a lookout on posts over the slope: boards, a rail, a telescope that follows the sun's path
  let deckY = 0; const deck = site(SITES.viewpoint, (K, g) => { const x0 = -1.75, x1 = -4.6, y = deckY = Math.max(g(x0, -1.5), g(x0, 1.5)) - 0.05 - 0.2, L = 3.8; for (let i = 0; i < 15; i++) K.box(x0 - x1, 0.06, 0.24, (x0 + x1) / 2, y, -L / 2 + 0.13 + i * 0.255, ['#c79a68', '#b58957', '#d2a878'][i % 3]); for (const z of [-L / 2, L / 2]) K.box(x0 - x1, 0.16, 0.1, (x0 + x1) / 2, y - 0.1, z, '#8f6844'); K.box(0.1, 0.16, L, x1, y - 0.1, 0, '#8f6844');
    for (const z of [-L / 2, 0, L / 2]) { const f = g(x1, z); K.box(0.13, y + 1.05 - f + 0.4, 0.13, x1, (y + 1.05 + f - 0.4) / 2, z, '#f2ead8'); } for (const h of [0.45, 0.98]) K.box(0.07, 0.09, L + 0.2, x1, y + h, 0, '#f2ead8'); for (const z of [-L / 2, L / 2]) { for (const h of [0.45, 0.98]) K.box(x0 - x1 - 0.3, 0.09, 0.07, (x0 + x1) / 2 - 0.15, y + h, z, '#f2ead8'); K.box(0.12, 1.15, 0.12, x0 - 0.3, y + 0.5, z, '#f2ead8'); }
    K.pole(0.05, 1.0, x1 + 0.55, y, 0.9, '#3f7f94', SMOOTH); K.add(new THREE.CylinderGeometry(0.16, 0.22, 0.08, 12), '#3f7f94', SMOOTH, x1 + 0.55, y + 0.05, 0.9);
    K.box(0.42, 0.05, 1.5, x1 + 1.25, y + 0.46, -0.75, '#d2a878'); K.box(0.06, 0.32, 1.5, x1 + 1.5, y + 0.74, -0.75, '#c79a68', WOOD, 0, 0, -0.15); for (const z of [-1.35, -0.15]) K.box(0.38, 0.42, 0.07, x1 + 1.25, y + 0.23, z, '#8f6844'); K.planter(1.0, x1 + 0.22, y + 0.15, -0.8, Math.PI / 2); K.planter(0.8, x0 - 0.75, y + 0.15, L / 2 - 0.2); });

  // ---- what answers the pack ----
  const live = (build, parent, x, y, z) => { const K = kit(r); build(K); const m = K.done(mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  const beam = live((K) => { K.box(0.06, 0.07, 1.7, 0, 0, 0, '#b5432c'); for (const z of [-0.82, 0.82]) K.add(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 8), '#d8b47a', WOOD, 0, 0, z, 0, 0, Math.PI / 2); }, cart.m, 2.75, cartY + 1.2, 0);
  const bell = live((K) => { K.add(new THREE.CylinderGeometry(0.06, 0.15, 0.2, 14), '#f0c040', SMOOTH, 0, -0.14, 0); K.add(new THREE.CylinderGeometry(0.15, 0.175, 0.05, 14), '#d9a52c', SMOOTH, 0, -0.26, 0); K.add(new THREE.SphereGeometry(0.035, 8, 6), '#7a5a20', SMOOTH, 0, -0.3, 0); }, cart.m, 2.75 - 0.7, cartY + 1.44, -0.78);
  const glass = live((K) => { K.add(new THREE.CylinderGeometry(0.055, 0.075, 0.5, 12), '#4d95ac', SMOOTH, 0, 0, 0, Math.PI / 2); K.add(new THREE.CylinderGeometry(0.088, 0.088, 0.06, 12), '#e9c860', SMOOTH, 0, 0, 0.25, Math.PI / 2); }, deck.m, -4.05, deckY + 1.1, 0.9); glass.rotation.y = -1.2;
  const rest = glass.quaternion.clone(); glass.lookAt(lamp); const aim = glass.quaternion.clone(); glass.quaternion.copy(rest);
  const flash = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fffbe0'); q.addColorStop(0.2, '#ffe9a0cc'); q.addColorStop(1, '#ffd86000'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.position.copy(lamp).add(V.set(0, 0, 3)); s.visible = false; scene.add(s); return s; })();
  // doves on the wall of the bridge: [x, start]
  const D = [[-2.2, 0], [-1.5, 0.25], [0.4, 0.1], [1.1, 0.4], [2.9, 0.2], [3.4, 0.5]], feather = (build) => { const K = kit(r); build(K); return K.done(mat).geometry; };
  const doves = new THREE.InstancedMesh(feather((K) => { K.add(new THREE.SphereGeometry(1, 10, 8).scale(0.085, 0.085, 0.16), '#f4f6fa', SMOOTH); K.add(new THREE.SphereGeometry(0.055, 8, 6), '#dfe6f2', SMOOTH, 0, 0.09, 0.13); K.add(new THREE.ConeGeometry(0.014, 0.05, 5), '#e8935a', SMOOTH, 0, 0.085, 0.2, Math.PI / 2); K.box(0.09, 0.015, 0.16, 0, 0.0, -0.21, '#c9d3e4', SMOOTH); }), mat, D.length);
  const wings = new THREE.InstancedMesh(feather((K) => { const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.09, 0.34, 0, -0.02, 0, 0, -0.10, 0.34, 0, -0.02, 0.22, 0, -0.13, 0, 0, -0.10], 3)); w.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); K.add(w, '#ffffff', SMOOTH); }), mat, D.length * 2);
  for (const m of [doves, wings]) { m.frustumCulled = false; m.castShadow = true; span.m.add(m); }
  const A = new THREE.Matrix4(), B = new THREE.Matrix4(); let flown = -1;
  const fly = (t) => D.forEach(([x, late], i) => { const a = flown < 0 ? 0 : Math.max(0, t - flown - late), up = a > 0, s = a > 7 ? 0 : 1, dir = up ? 0.5 + 0.35 * Math.sin(i * 2.1) : 2.6 + 0.9 * Math.sin(i * 1.7) + 0.5 * Math.sin(t * 0.5 + i * 2); // they look about, then go up and out to sea
    A.compose(V.set(x - a * (2.2 + 0.4 * (i % 3)), 5.95 + 1.9 * a + 0.1 * Math.sin(a * 9), -1.05 + a * 3.4), Q.setFromEuler(E.set(up ? -0.3 : 0.15 * Math.max(0, Math.sin(t * 1.3 + i * 3)), up ? -dir : dir, 0, 'YXZ')), one.setScalar(1.25 * s)); doves.setMatrixAt(i, A);
    for (const e of [0, 1]) { const beat = up ? 0.9 * Math.sin(a * 26 + i) : -1.25; B.makeRotationFromEuler(E.set(0, 0, e ? beat : -beat)).premultiply(new THREE.Matrix4().makeScale(e ? 1 : -1, 1, 1)).setPosition(e ? 0.05 : -0.05, up ? 0.05 : 0.065, 0.03); wings.setMatrixAt(i * 2 + e, B.premultiply(A)); } }); one.setScalar(1);
  // the cat on the run: long body, tail up, legs in two pairs
  const fur = (x, y, z) => (Math.sin(z * 60) > 0.35 ? '#c9702a' : '#ee9a42'), runner = new THREE.Group(), trunk = live((K) => { const b = (rx, ry, rz, x, y, z, c = fur) => K.add(new THREE.SphereGeometry(1, 12, 9).scale(rx, ry, rz), c, SMOOTH, x, y, z); b(0.085, 0.085, 0.22, 0, 0.26, 0); b(0.07, 0.065, 0.075, 0, 0.35, 0.25, () => '#ee9a42'); for (const s of [-1, 1]) K.add(new THREE.ConeGeometry(0.03, 0.06, 4), '#ee9a42', SMOOTH, s * 0.04, 0.42, 0.24); for (let i = 0; i < 8; i++) b(0.026, 0.026, 0.026, 0, 0.30 + i * 0.038, -0.20 - 0.03 * Math.sin(i * 0.5), () => (i % 2 ? '#c9702a' : '#ee9a42')); }, runner, 0, 0, 0);
  const legs = [-1, 1].map((z) => live((K) => { for (const s of [-1, 1]) K.add(new THREE.CylinderGeometry(0.024, 0.018, 0.22, 6), '#ee9a42', SMOOTH, s * 0.05, -0.11, 0); }, runner, 0, 0.22, z * 0.14)); void trunk; runner.visible = false; runner.scale.setScalar(1.15); hut.m.add(runner);
  const home = cat.g.position.clone(), lair = new THREE.Vector3(roof.x, roof.y + 0.68, 0.35), road = [home, new THREE.Vector3(2.35, hut.g(2.35, -1.5) + 0.64, -1.5), new THREE.Vector3(roof.x - 1.2, roof.y + 0.1, -0.3), lair], when = [0, 0.45, 1.0, 1.4]; // along the wall, one leap to the eaves, up to the ridge
  const train = farTrain(scene, { land, sea });

  const found = new Set(), find = (id, cue) => { found.add(id); play(cue); }, at = new THREE.Vector3(), hear = (p, dogs, d) => dogs.reduce((m, q) => Math.min(m, q.distanceTo(p)), 99) < d; let turn = 0, gust = 0, ring = -9, passed = false, called = -9, ran = -1, sat = false, still = 0, seen = -99;
  return { found, train, get state() { return { gust, ring, flown, ran, seen, cat: cat.g.position.toArray(), bell: bell.rotation.x, flash: flash.visible }; }, tick(t, dt, now) { // now = { s, speed, dogs, callAt, sat }
    const { dogs, s } = now, call = now.callAt > called; called = Math.max(called, now.callAt);
    wash.t = t; const by = hear(wash.p, dogs, 4.5); if (by && gust < 0.02) find('washing', 'rustle'); gust += ((by ? 1 : 0) - gust) * (1 - Math.exp(-dt * (by ? 4 : 0.8))); wash.blow.value = gust;
    const nigh = hear(cart.p, dogs, 3.4); if ((nigh && !passed) || (call && hear(cart.p, dogs, 9))) { ring = t; find('bell', 'bell'); } passed = nigh || (passed && hear(cart.p, dogs, 12)); const a = t - ring, swing = Math.exp(-a * 0.9); bell.rotation.x = 0.9 * swing * Math.sin(a * 11); beam.rotation.x = 0.22 * Math.cos(a * 4.5) * (a < 6 ? Math.max(swing, 0.05) : 0) + (a < 6 ? 0 : 0.22);
    if (flown < 0 && hear(span.p, dogs, 10)) { flown = t; find('doves', 'flap'); } else if (flown > 0 && t - flown > 9 && Math.abs(s - SITES.bridge) > 35) flown = -1; doves.visible = wings.visible = flown < 0 || t - flown < 8; if (doves.visible && Math.abs(s - SITES.bridge) < 60) { fly(t); doves.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true; }

    cat.tail.rotation.z = 0.35 * Math.sin(t * 1.7) * (0.4 + 0.6 * Math.max(0, Math.sin(t * 0.4))); cat.tail.rotation.x = 0.12 * Math.sin(t * 1.1);
    let near = null, best = 9; for (const d of dogs) { const l = d.distanceTo(cat.g.getWorldPosition(at)); if (l < best) { best = l; near = d; } } // the head follows the nearest dog
    if (ran < 0 && (best < 3.1 || (call && best < 8))) { ran = t; find('cat', 'meow'); } else if (ran > 0 && Math.abs(s - SITES.hut) > 32) { ran = -1; cat.g.position.copy(home); }
    const k = t - ran, running = ran > 0 && k < when[3]; runner.visible = running; cat.g.visible = !running;
    if (running) { const i = when.findIndex((w) => w > k) - 1, u = (k - when[i]) / (when[i + 1] - when[i]), p = road[i], q = road[i + 1]; runner.position.lerpVectors(p, q, u); runner.position.y += i === 1 ? 0.7 * Math.sin(Math.PI * u) : 0.05 * Math.abs(Math.sin(k * 18)); runner.rotation.set(i === 1 ? -0.9 * Math.cos(Math.PI * u) : 0, Math.atan2(q.x - p.x, q.z - p.z), 0, 'YXZ'); legs[0].rotation.x = 1.0 * Math.sin(k * 24); legs[1].rotation.x = -legs[0].rotation.x; }
    else if (ran > 0) cat.g.position.copy(lair);
    let want = 0.5 * Math.sin(t * 0.3); if (near) { cat.g.worldToLocal(at.copy(near)); want = THREE.MathUtils.clamp(Math.atan2(at.x, at.z), -1.3, 1.3); } turn += (want - turn) * (1 - Math.exp(-dt * 4)); cat.head.rotation.set(near ? 0.25 : 0, turn, 0); cat.head.position.y = 0.40 - 0.05 * THREE.MathUtils.smoothstep(4 - best, 0, 2);

    if (now.sat && !sat) { find('signal', 'toot'); train.go(); } sat = now.sat; train.tick(t, dt); // the signal clears: the line over the bay is free
    still = Math.abs(now.speed) < 0.3 && Math.abs(s + 2 - SITES.viewpoint) < 6 ? still + dt : 0; if (still > 0.7 && t - seen > 12) { seen = t; find('lighthouse', 'horn'); } // stand at the lookout: the glass turns to the lighthouse, and it answers
    const e = t - seen, on = e < 9; glass.quaternion.slerp(on ? aim : rest, 1 - Math.exp(-dt * 3)); flash.visible = on && e > 0.6; if (flash.visible) flash.scale.setScalar(4 + 22 * Math.max(0, Math.sin(e * 3.2)) ** 6); } };
}
