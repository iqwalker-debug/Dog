// Man-made things beside the summer trail and on the bluff, made in Blender (tools/blender/roadside.py): crossing sign, sleepers, swing.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { matte } from './textures.js';
import { brush } from './scenery.js';
import { placeProps } from './props.js';
import { selfLit } from './levels/anime.js';

let file;
const load = () => (file ??= new GLTFLoader().loadAsync(import.meta.env.BASE_URL + 'models/roadside.glb').then(({ scene }) => { const m = {}; scene.traverse((o) => { if (o.isMesh) m[o.name] = o.geometry; }); return m; }));
const paint = matte({ vertexColors: true }); // flat faces come from the file's normals: the flatShading switch gives NaN on far slivers, which the glow spreads into a white box
const WORN = new THREE.Color(1.9, 1.75, 1.5); // brings the baked pictures up to the summer light
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), C = new THREE.Color();

/** Set copies of one thing: spots = [{ p, turn, tilt, s, tone }], `chunk` to a draw call. For 'sign' only its lamps are set (the post is in halt.glb); it returns lamps(t, walker), which blink within 9 m of it. */
export function roadside(scene, name, spots, chunk = spots.length) {
  const lamps = [];
  const set = (geo, list, mat, cast = true) => {
    const im = new THREE.InstancedMesh(geo, mat, list.length); im.name = name; im.castShadow = cast; im.receiveShadow = true;
    list.forEach(({ p, turn = 0, tilt = 0, s = 1, tone = 1 }, i) => { im.setMatrixAt(i, M.compose(p, Q.setFromEuler(E.set(tilt, turn, 0)), V.set(s, 1, 1))); im.setColorAt(i, C.setScalar(tone)); });
    im.computeBoundingSphere(); scene.add(im); return im;
  };
  load().then((m) => {
    if (name !== 'sign') for (let i = 0; i < spots.length; i += chunk) set(m[name], spots.slice(i, i + chunk), paint, name !== 'sleeper');
    if (name === 'sign') for (const k of ['lampA', 'lampB']) lamps.push(set(m[k], spots, new THREE.MeshBasicMaterial({ color: '#7a1410' }), false).material);
  }, (e) => console.warn('roadside.glb', e));
  return (t, who) => { const near = spots.some(({ p }) => p.distanceTo(who) < 9); lamps.forEach((l, i) => l.color.set(near && (t * 1.6 + i * 0.5) % 1 < 0.5 ? '#ff5a3c' : '#7a1410')); };
}

/** A playground swing at p. Its seats ride the wind, and a dog that runs into one sets it going. Returns the per-frame tick. */
export function swing(scene, p, turn = 0) {
  const g = new THREE.Group(), seats = []; g.position.copy(p); g.rotation.y = turn; scene.add(g);
  const M2 = new THREE.Matrix4(), hung = [-0.8, 0.8];
  placeProps(scene, (add) => {
    add('swing', p.x, p.y, p.z, { turn, big: true, c: WORN });
    for (const x of hung) { const o = new THREE.Object3D(); o.position.set(x, 2.55, 0); g.add(o); g.updateMatrixWorld(true); add('seat', 0, 0, 0, { big: true, c: WORN, live: (set) => { seats.push({ o, a: 0.12, v: 0, set }); set(o.matrixWorld); } }); }
  }, 'halt', true);
  return (t, dt) => {
    seats.forEach((q, i) => {
      q.v += (-9.8 / 1.98 * Math.sin(q.a) - q.v * 0.22 + 0.10 * Math.sin(t * 2.2 + i * 1.7)) * dt;
      for (const d of brush.value) { // the dogs' places; a dog's back stands about as high as the seat
        g.worldToLocal(V.set(d.x, p.y, d.y)); const z = Math.sin(-q.a) * 1.98, dz = z - V.z;
        if (Math.abs(V.x - q.o.position.x) < 0.55 && Math.abs(dz) < 0.45) q.v -= Math.sign(dz || 1) * (0.45 - Math.abs(dz)) * 22 * dt;
      }
      q.v = THREE.MathUtils.clamp(q.v, -2.6, 2.6); q.a = THREE.MathUtils.clamp(q.a + q.v * dt, -1, 1); q.o.rotation.x = q.a; q.o.updateMatrix(); q.set(M2.multiplyMatrices(g.matrixWorld, q.o.matrix));
    });
  };
}

/** The bed of an old railway: one picture, W x L metres, that repeats along the line: packed stones, sand and weeds, ragged turf at both edges. */
export const bed = { W: 3.8, L: 7.6, material(rnd) {
  const { W, L } = this, w = 640, h = 1280, px = w / W, H = new Float32Array(w * h), C3 = new Float32Array(w * h * 3), A = new Uint8Array(w * h).fill(255), S = THREE.MathUtils.smoothstep;
  const cols = (...a) => a.map((c) => new THREE.Color(c).toArray()), pick = (a) => a[(rnd() * a.length) | 0];
  const cell = (i, j, n) => { const v = Math.sin(i * 127.1 + ((j % n) + n) % n * 311.7 + n) * 43758.5453; return v - Math.floor(v); };
  const noise = (x, y, n) => { const i = Math.floor(x), j = Math.floor(y), a = S(x - i, 0, 1), b = S(y - j, 0, 1), m = (p, q, k) => p + (q - p) * k; return m(m(cell(i, j, n), cell(i + 1, j, n), a), m(cell(i, j + 1, n), cell(i + 1, j + 1, n), a), b); }; // repeats after n cells along the line
  const [sand, dark, light] = cols('#8f7a60', '#4a3d33', '#b9a688'), stone = cols('#f2ead8', '#e2d4b8', '#cdbb9d', '#a99a86', '#857a6e', '#e8d3b0', '#c9a988'), blade = cols('#5b8f34', '#6fa53a', '#8dbb48', '#4a7f30', '#9fc552'), petal = cols('#ffffff', '#f7d23a', '#6f86f0', '#f08ab8');
  const weeds = new Float32Array(w * h); // where grass has taken the line back
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = (i / w - 0.5) * W, y = j / h, k = j * w + i, n1 = noise(i / w * 6, y * 12, 12), n2 = noise(i / w * 24, y * 48, 48), n3 = noise(i / w * 150, y * 300, 300), t = n1 * 0.5 + n2 * 0.3 + n3 * 0.2;
    weeds[k] = S(n1 * 0.65 + n2 * 0.35 + 0.30 * S(Math.abs(x), 0.75, 1.25), 0.70, 0.80); H[k] = n2 * 0.01 + n3 * 0.004;
    for (let c = 0; c < 3; c++) C3[k * 3 + c] = t < 0.5 ? dark[c] + (sand[c] - dark[c]) * t * 2 : sand[c] + (light[c] - sand[c]) * (t - 0.5) * 1.6;
    if (Math.abs(x) > 1.02 + n1 * 0.4 + n2 * 0.22) A[k] = 0;
  }
  for (let q = 0; q < 9000; q++) { // stones, small ones first
    const x = (rnd() - 0.5) * 2.7, R = (0.014 + (q / 9000) ** 3 * 0.036 + rnd() ** 3 * 0.016) * px, X = (x / W + 0.5) * w, Y = rnd() * h; if (rnd() < weeds[(Y | 0) * w + (X | 0)] * 0.85 || rnd() < S(Math.abs(x), 1, 1.35)) continue;
    const c = pick(stone), e = 0.68 + rnd() * 0.32, a = rnd() * 3.14, cs = Math.cos(a), sn = Math.sin(a), n = Math.ceil(R * 1.5), sq = 0.12 * rnd(), v0 = 0.72 + rnd() * 0.32;
    for (let b = -n; b <= n; b++) for (let d = -n; d <= n; d++) {
      const u = (d * cs + b * sn) / R, v = (b * cs - d * sn) / R / e, r = u * u + v * v + sq * Math.sin(Math.atan2(v, u) * 3 + q), i = Math.round(X + d); if (r > 1.7 || i < 0 || i >= w) continue;
      const k = ((Math.round(Y + b) % h + h) % h) * w + i;
      if (r < 1) { H[k] = 0.012 + Math.sqrt(1 - Math.max(r, 0)) * R / px * 0.75; for (let m = 0; m < 3; m++) C3[k * 3 + m] = c[m] * v0 * (1.12 - 0.42 * r * r - 0.16 * v); } else for (let m = 0; m < 3; m++) C3[k * 3 + m] *= 0.50; // the dark gap round each stone
    }
  }
  for (let q = 0; q < 9000; q++) { // blades: thick where the weeds are, and creeping in from both sides
    const edge = q % 5 === 0, side = rnd() < 0.5 ? -1 : 1, x = edge ? side * (1.42 - rnd() ** 2 * 0.5) : (rnd() - 0.5) * 2.7, X = (x / W + 0.5) * w, Y = rnd() * h; if (!edge && rnd() > weeds[(Y | 0) * w + (X | 0)]) continue;
    const len = (0.05 + rnd() * (edge ? 0.12 : 0.10)) * px, a = edge ? (side > 0 ? Math.PI : 0) + (rnd() - 0.5) * 2.2 : rnd() * 6.28, c = pick(blade), v0 = 0.62 + rnd() * 0.36;
    for (let t = 0; t < len; t += 0.7) { const f = t / len, half = (1 - f) * 1.1; for (let b = -half; b <= half; b++) { const i = Math.round(X + Math.cos(a) * t - Math.sin(a) * b), j = (Math.round(Y + Math.sin(a) * t + Math.cos(a) * b) % h + h) % h; if (i < 0 || i >= w) continue; const k = j * w + i; A[k] = 255; H[k] = 0.03 + f * 0.02; for (let m = 0; m < 3; m++) C3[k * 3 + m] = c[m] * v0 * (0.5 + 0.8 * f); } }
  }
  for (let q = 0; q < 420; q++) { // small flowers seen from above
    const X = ((rnd() - 0.5) * 2.6 / W + 0.5) * w, Y = rnd() * h, R = 2.2 + rnd() * 2.6, c = pick(petal); if (weeds[(Y | 0) * w + (X | 0)] < 0.4) continue;
    for (let b = -6; b <= 6; b++) for (let d = -6; d <= 6; d++) { const r = Math.hypot(d, b) / R; if (r > 0.75 + 0.35 * Math.cos(Math.atan2(b, d) * 5 + q)) continue; const k = ((Math.round(Y + b) % h + h) % h) * w + Math.round(X + d); H[k] = 0.05; for (let m = 0; m < 3; m++) C3[k * 3 + m] = r < 0.3 ? [0.9, 0.6, 0.05][m] : c[m]; }
  }
  const color = new Uint8Array(w * h * 4), relief = new Uint8Array(w * h * 4), one = new THREE.Color(), up = new THREE.Vector3();
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, dx = H[j * w + Math.min(i + 1, w - 1)] - H[j * w + Math.max(i - 1, 0)], dy = H[((j + 1) % h) * w + i] - H[((j + h - 1) % h) * w + i];
    one.fromArray(C3, k * 3).convertLinearToSRGB(); up.set(-dx * px / 2, -dy * px / 2, 1).normalize();
    const lit = 1 + 0.75 * THREE.MathUtils.clamp(up.y, -0.6, 0.55); // the sun stands ahead: far edges lit, near edges in shade
    color.set([one.r * 255 * lit, one.g * 255 * lit, one.b * 255 * lit, A[k]].map((v) => Math.min(255, v)), k * 4); relief.set([up.x * 127 + 128, up.y * 127 + 128, up.z * 127 + 128, 255], k * 4);
  }
  const tex = (data, space) => { const t = new THREE.DataTexture(data, w, h); t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.colorSpace = space; t.needsUpdate = true; return t; };
  const mat = selfLit(matte({ map: tex(color, THREE.SRGBColorSpace), normalMap: tex(relief, THREE.NoColorSpace), alphaTest: 0.5 })); mat.emissive.setRGB(0.32, 0.27, 0.20); return mat; // stays warm in the blue shade: light bounced off the sunlit bed
} };
