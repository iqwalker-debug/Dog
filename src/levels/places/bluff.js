// The wider bluff (summer look): the outline of the walk, its hedge, the trails, and seven places with things that answer a dog's touch.
// Seen on a map with z up the page: ledge, meadow (bluff.js), then woodland with a ring of clearings behind it.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { seeded } from '../../world.js';
import { matte } from '../../textures.js';
import { barked } from '../../flora.js';
import { brush, SKY_GLSL, skyUniforms } from '../../scenery.js';
import { storedNoise } from '../anime.js';
import { nearNook } from './nooks.js';

const S = THREE.MathUtils.smoothstep, TAU = Math.PI * 2;
const curve = (pts, closed) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), closed, 'centripetal');
const NECK = [[-28.9, -20.6], [-28.9, -22.2]], LEDGE = [[-27, -24.2], [-26.4, -27.4], [-28.2, -30], [-31, -30.6], [-33.6, -29], [-34.4, -26], [-33.4, -23.6]], WEST = [[-31.9, -22.2], [-31.9, -20.6]];
// where a dog can go; the first point is the right end of the open brink, then round by the left
const OUT = [[24, -23], [-20.5, -23], [-24.5, -20.6], ...NECK, ...LEDGE, ...WEST, [-36, -20], [-41, -17], [-45, -10], [-51, -4], [-56, 3], [-57, 12], [-52, 21], [-45, 26], [-42, 34], [-37, 42], [-27, 45], [-17, 43], [-8, 45.5], [2, 48], [11, 46], [19, 47], [29, 49], [39, 46], [46, 39], [50, 31], [56, 25], [57, 16], [54.5, 8], [57, -1], [57.5, -11], [55, -20], [51, -26], [45, -28], [38, -26], [33, -23.4]];
const outline = (() => { const c = curve(OUT, true), P = []; OUT.forEach((_, i) => { const n = i ? 6 : 1; for (let j = 0; j < n; j++) P.push(c.getPoint((i + j / n) / OUT.length)); }); return P; })();
/** Thickets that stand between the clearings: [x, z, half length, half width, turn]. */
const THICKETS = [[-14, 24, 7.2, 3.1, 0.1], [15.5, 24.3, 7.4, 2.9, -0.12], [-34, 21, 3.6, 3, 0.4], [41.6, 5.5, 2.3, 6, 0], [-43.4, 1.5, 2, 5, 0.15], [35.5, 27, 3.2, 2.4, 0.5], [-12, 39.5, 2.6, 3, 0], [15.5, 40.5, 2.2, 3, 0.2], [40, -17, 3, 2.2, 0.3]];
const inThicket = (x, z, more = 0) => THICKETS.some(([a, b, u, v, q]) => { const c = Math.cos(q), s = Math.sin(q), dx = x - a, dz = z - b; return ((dx * c + dz * s) / (u + more)) ** 2 + ((dz * c - dx * s) / (v + more)) ** 2 < 1; });
const M = { x: -62, z: -36, k: 4, w: 496, h: 368 }; // the outline as a picture, 4 cells to the metre
M.map = new Uint8Array(M.w * M.h); for (let j = 0; j < M.h; j++) {
  const z = M.z + (j + 0.5) / M.k, cut = []; outline.forEach((a, i) => { const b = outline[(i + 1) % outline.length]; if (a.z > z !== b.z > z) cut.push(a.x + (b.x - a.x) * (z - a.z) / (b.z - a.z)); }); cut.sort((a, b) => a - b);
  for (let i = 0; i < M.w; i++) { const x = M.x + (i + 0.5) / M.k; M.map[j * M.w + i] = cut.filter((c) => c < x).length % 2; } }
/** True inside the outline. */
export const inside = (x, z) => { const i = Math.floor((x - M.x) * M.k), j = Math.floor((z - M.z) * M.k); return i >= 0 && j >= 0 && i < M.w && j < M.h && M.map[j * M.w + i] === 1; };
export const bounds = { x0: -58, x1: 58, z0: -31, z1: 50 };

export const POND = { x: -27.5, z: 34.5, a: 5.4, b: 3.7, y: 2.36 }, OAK = { x: -49.5, z: 11 }, RING = { x: 2, z: 37 }, VANE = { x: -30.6, z: -28.4 }, KITE = { x: 28, z: 41 }, CAMP = { x: 48, z: 21.5 }, ARCH = { x: 49, z: -4 }, OWL = 1.9; // OWL: height of the hole in the oak
const pondD = (x, z) => { const u = (x - POND.x) / POND.a, v = (z - POND.z) / POND.b; return Math.hypot(u, v) + 0.05 * Math.sin(3 * Math.atan2(v, u) + 1); }; // 1 on the shore
/** The lie of the new land over the old height h. */
export const shape = (x, z, h) => {
  if (z < 17 && z > -19 && Math.abs(x) < 40) return h;
  if (x < -40) { const w = 20 * S(z, -15, -5); h += 20 * (S(-x, 43, 66) - S(-x - w, 43, 66)) * (1 - S(-z, 16, 30)); } // the wood on the left stands on level ground now
  const pad = (px, pz, r, R, y) => { const d = Math.hypot(x - px, z - pz); if (d < R) h += (y - h) * (1 - S(d, r, R)); };
  pad(-30.4, -26.6, 4.6, 7.6, -3.2); // the ledge
  pad(RING.x, RING.z, 6.4, 10.5, 3.7); pad(POND.x, POND.z, 7, 10.5, POND.y + 0.14); // the mound of the stones, the hollow of the spring
  const d = pondD(x, z); return d < 1 ? h - 0.46 * (1 - S(d, 0.45, 1)) : h;
};

/** Trodden ways through the new land. */
const WAYS = [[[-0.7, 11.8], [-1.0, 15.6], [-0.2, 20], [0, 25], [1.6, 31.5], [2, 36]], [[0, 25.5], [-7, 31.5], [-14, 32.6], [-19.6, 31], [-24, 28.4], [-31, 28.6], [-38, 27], [-43, 20], [-46.6, 14.2], [-48, 6], [-48, -1], [-43.4, -8.4], [-39, -14], [-34, -17.6], [-30.5, -19.4], [-30.4, -25.4]],
  [[5, 38], [10, 35], [18, 35.4], [26, 37], [33, 34.5], [40, 31], [44, 25.5], [47.4, 17], [48, 8], [49, -4], [49, -12], [45, -18.4], [38, -21.4], [30, -18]], [[21, 13.4], [28, 17], [36, 18.6], [43, 22.6]], [[-24, 28.4], [-23, 20], [-24, 11]]];
const SEG = WAYS.flatMap((w) => { const p = curve(w).getPoints(w.length * 4); return p.slice(1).map((q, i) => [p[i].x, p[i].z, q.x, q.z]); });
const segD = ([a, b, c, d], x, z) => { const t = THREE.MathUtils.clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2), 0, 1); return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t); };
export const wayD = (x, z) => SEG.reduce((m, s) => (Math.abs(s[0] - x) < 4 && Math.abs(s[1] - z) < 4 ? Math.min(m, segD(s, x, z)) : m), 99);
/** Writes the ways into the ground picture of the level (its second channel). */
export const wear = (F) => { const k = F.W / F.w, wob = (x, z) => 0.22 * Math.sin(x * 1.3 + 1.7 * Math.sin(z * 0.9));
  for (const s of SEG) for (let j = Math.floor((Math.min(s[1], s[3]) - 1.5 - F.z) * k); j < (Math.max(s[1], s[3]) + 1.5 - F.z) * k; j++) for (let i = Math.floor((Math.min(s[0], s[2]) - 1.5 - F.x) * k); i < (Math.max(s[0], s[2]) + 1.5 - F.x) * k; i++) { const x = F.x + i / k, z = F.z + j / k, q = (j * F.W + i) * 2 + 1; F.map.image.data[q] = Math.max(F.map.image.data[q], 255 * (1 - S(segD(s, x, z) + wob(x, z), 0.15, 1.05))); } };

// standing stones round the mound; the way in is on the near side, the tall gate on the far one
const STONES = [-2.45, -1.75, -0.95, -0.2, 0.62, 2.52, 3.3].map((a, i) => ({ x: RING.x + 5.3 * Math.cos(a + 0.35), z: RING.z + 5.3 * Math.sin(a + 0.35), h: 1.9 + 0.75 * Math.abs(Math.sin(i * 2.3 + 1)), r: 0.62, turn: -a - 0.35 }));
const GATE = [-1.25, 1.25].map((o) => ({ x: RING.x + o, z: RING.z + 5.5, h: 3.4, r: 0.6, turn: 1.57 }));
const FEET2 = [-3.1, 3.1].map((o) => ({ x: ARCH.x + o, z: ARCH.z, r: 1.75 })), JAWS = [[-27.7, -21.5, 1.15, 2.5], [-33.1, -21.4, 1.2, 2.9]]; // the arch, and the two rocks that make the way to the ledge tight
/** Trees inside the walk: [x, z, height, kind (4 = spruce)]. */
const TREES = [[-17.5, 24.5, 9], [-9.5, 23.6, 11, 4], [11.5, 24.8, 11, 4], [19.5, 23.6, 9], [-34, 21.5, 12, 4], [41.6, 8.5, 9], [41.8, 2, 11, 4], [-43.6, 3.6, 10, 4], [35.5, 27, 10, 4], [-12, 39.8, 10, 4], [15.6, 41, 9], [40, -17, 10, 4], [7.6, 28.6, 9], [-41.5, 30, 9], [22, 30, 8], [-19, 38.6, 10, 4], [53, 13.5, 10, 4], [-52, 2, 9], [-38.4, -9.5, 9, 4], [33.5, 41.8, 10, 4]];
const POSTS = [[-1.9, 27.4], [40.9, 24.4], [-25.4, 26.4]], LOGS = [[-5.5, 28, 0.5], [36.4, 23, 1.2], [-46, -5, 0.9], [10.6, 31.6, 0.2], [52, -13, 1.9], [18.4, -7.4, 0.7]], STUMPS = [[-39.6, 23.6], [22.8, 33], [44.6, 13], [-35.4, -14.2], [-9.4, 34.4], [31, 14.6], [-13.4, -8.6]], CAIRNS = [[33, -21.4], [-51.5, -1], [52.6, 3.6], [-22.4, 17.4], [13.4, 37.6], [-23.4, -16.4]], NESTS = [[-37.4, 31.2], [30.6, 31.6], [45, -14], [29.5, -9.5]]; // signposts, fallen logs, stumps with mushrooms, piled stones, birdhouses
const TENT = { x: CAMP.x + 3.6, z: CAMP.z + 1.2, turn: -1.9 }, FIRE = { x: CAMP.x - 0.4, z: CAMP.z + 0.2 };
const SOLID = [[OAK.x, OAK.z, 2], [VANE.x, VANE.z, 0.4], [KITE.x, KITE.z, 0.35], [FIRE.x, FIRE.z, 0.8], [TENT.x, TENT.z, 1.5], [POND.x - 5.7, POND.z + 1.6, 0.8], [POND.x + 3.4, POND.z + 2, 0.75], [POND.x + 1.6, POND.z + 4.9, 0.85], [CAMP.x - 3.4, CAMP.z + 4, 0.25], [CAMP.x + 4.6, CAMP.z + 5, 0.25], [31.3, 43.9, 0.4], [45.4, -2.7, 0.5], [52.9, -5.2, 0.5], ...STONES.map((q) => [q.x, q.z, 0.72]), ...GATE.map((q) => [q.x, q.z, 0.72]), ...FEET2.map((q) => [q.x, q.z, q.r]), ...JAWS.map((q) => [q[0], q[1], q[2]]), ...TREES.map((q) => [q[0], q[1], 0.45]), ...POSTS.map((q) => [...q, 0.3]), ...STUMPS.map((q) => [...q, 0.5]), ...CAIRNS.map((q) => [...q, 0.6]), ...NESTS.map((q) => [...q, 0.3]), [-31.9, -27.2, 0.5], [-29.3, -26.2, 0.5], [-26.2, -21.1, 0.65], [-34.6, -21, 0.65]];
const shut = (x, z) => LOGS.some(([a, b, q]) => { const dx = x - a, dz = z - b, c = Math.cos(q), s = Math.sin(q); return Math.abs(dx * c - dz * s) < 1.5 && Math.abs(dx * s + dz * c) < 0.42; });
export const blocked = (x, z) => !inside(x, z) || inThicket(x, z) || SOLID.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < r * r) || shut(x, z);
/** Thick things the lens goes round. */
export const posts = [[OAK.x, OAK.z, 2.1], ...FEET2.map((q) => [q.x, q.z, q.r + 0.15]), ...JAWS.map((q) => [q[0], q[1], q[2] + 0.1]), ...STONES.map((q) => [q.x, q.z, 1.05]), ...GATE.map((q) => [q.x, q.z, 0.9]), [TENT.x, TENT.z, 1.3]];
/** Bare of tall plants: the ways, the water, and where a thing stands. */
export const bare = (x, z) => wayD(x, z) < 0.75 || pondD(x, z) < 1.02 || Math.hypot(x - FIRE.x, z - FIRE.z) < 2.2 || Math.hypot(x - OAK.x, z - OAK.z) < 2.3 || SOLID.some(([a, b, r]) => Math.hypot(x - a, z - b) < r * 0.8);

/** Rock to climb: in the middle of the ring, and beside the ways. Ledges like those of the meadow. */
export const SLABS = [{ x: RING.x, z: RING.z + 0.6, r: 1.9, h: 0.6, a: 1.3, tint: 0 }, { x: 24.6, z: 45, r: 2.4, h: 0.8, a: 2.2, tint: 2 }, { x: -35, z: 38, r: 2, h: 0.75, a: 4, tint: 1 }, { x: 42.4, z: 37.4, r: 2.2, h: 0.8, a: 0.4, tint: 0 }];

/** Where the walk ends, without the open brink and the ledge: points with their outward direction, one each metre or so. */
export const edge = (() => { const i0 = 1, P = outline, n = P.length, out = []; const onLedge = (p) => p.z < -22.4 && p.x < -26 && p.x > -35, open = (p) => p.z < -22.6 && p.x > -21 && p.x < 26;
  for (let i = i0; i < n + i0; i++) { const a = P[i % n], b = P[(i + 1) % n], L = a.distanceTo(b); for (let t = 0; t < L; t += 0.9) { const p = a.clone().lerp(b, t / L); if (onLedge(p) || open(p)) continue; let nx = (b.z - a.z) / L, nz = -(b.x - a.x) / L; if (inside(p.x + nx * 0.8, p.z + nz * 0.8)) { nx = -nx; nz = -nz; } out.push({ x: p.x, z: p.z, nx, nz }); } }
  return out; })();

/** Leaves (boughs for leafMass) and trees (for nearTrees): the hedge round the walk, the thickets, the oak's crown, the willow at the spring. */
export function greens(ground) {
  const r = seeded(97), heap = [], twigs = [], trees = [], T = ['#ffffff', '#d6dc8c', '#a8d8c0', '#dfe65a'], put = (x, y, z, s, k, tint = T[(r() * 4) | 0]) => heap.push({ p: new THREE.Vector3(x, y, z), s, k, tint });
  const bush = (x, z, h, w) => { const g = ground(x, z), tint = T[(r() * 4) | 0]; for (let j = 0, n = 2 + Math.round(h * 1.6); j < n; j++) { const u = j / (n - 1); put(x + (r() - 0.5) * w * 0.9, g + 0.35 + (h - 0.6) * u, z + (r() - 0.5) * w * 0.9, w * (0.75 - 0.2 * u + 0.25 * r()), 0.55 + 0.35 * u + 0.35 * r(), tint); } };
  edge.forEach((e, i) => { const d = 0.75 + 0.35 * r(), h = 1.5 + 0.7 * Math.sin(i * 0.31) + 0.5 * Math.sin(i * 0.83 + 1); const n = heap.length; bush(e.x + e.nx * d, e.z + e.nz * d, h, 0.95); if (nearNook(e.x, e.z, 1.9)) heap.length = n; /* the gap where a gate or a lantern stands */ if (i % 2) bush(e.x + e.nx * (2.3 + r()), e.z + e.nz * (2.3 + r()), h + 0.9, 1.35); });
  for (const [x, z, u, v, q] of THICKETS) { const n = Math.round((u + v) * 2.6); for (let i = 0; i < n; i++) for (const f of i % 2 ? [0.92] : [0.92, 0.45]) { const a = (i + 0.6 * r()) / n * TAU, c = Math.cos(q), s = Math.sin(q), dx = Math.cos(a) * u * f, dz = Math.sin(a) * v * f; bush(x + dx * c - dz * s, z + dx * s + dz * c, f > 0.5 ? 1 + r() * 0.8 : 1.9 + r(), 0.95); } }
  const oy = ground(OAK.x, OAK.z); for (let i = 0; i < 120; i++) { const a = i * 2.39996, u = (i + 0.5) / 120, y = 1 - 1.55 * u, d = Math.sqrt(Math.max(0, 1 - y * y)) * 5.6 * (0.8 + 0.3 * r()); put(OAK.x + Math.cos(a) * d, oy + 9.2 + y * 3.4, OAK.z + Math.sin(a) * d, 1.25 + 0.7 * r(), 0.5 + 0.55 * Math.max(0, y) + 0.2 * r(), r() < 0.7 ? '#ffffff' : '#d6dc8c'); }
  const wx = POND.x - 5.7, wz = POND.z + 1.6, wy = ground(wx, wz); for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 0.8 + 2.4 * Math.sqrt((i + 0.5) / 26), top = wy + 5.6 - 0.16 * d * d; for (let j = 0, n = 2 + d * 1.2; j < n; j++) (j < 1 ? heap : twigs).push({ p: new THREE.Vector3(wx + Math.cos(a) * (d + 0.1 * j), top - j * 0.85, wz + Math.sin(a) * (d + 0.1 * j)), s: 0.85 - 0.07 * j, k: 0.95 - 0.07 * j, tint: '#dfe65a' }); }
  TREES.forEach(([x, z, h, kind], i) => trees.push({ p: new THREE.Vector3(x, ground(x, z), z), h, turn: i * 1.7, k: 0.9, kind }));
  return { heap, twigs, trees };
}

/** The rocks, into the lists of the level's one rock mesh: standing stones, the arch, the jaws of the ledge, its rim, the shore, the cairns. */
export function rocks(pos, col, idx, tints, ground) {
  const r = seeded(43), v = new THREE.Vector3(), m = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P0 = new THREE.Vector3(), s0 = new THREE.Vector3();
  const shapes = [2, 2, 2, 2, 3, 3, 3, 3].map((fine) => { // a worn block, half size 1, corners broken off
    const cuts = Array.from({ length: 9 }, () => ({ n: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), d: 0.86 + r() * 0.3 })), g0 = new THREE.IcosahedronGeometry(1, fine); g0.deleteAttribute('uv'); g0.deleteAttribute('normal'); const g = mergeVertices(g0, 1e-3), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); v.multiplyScalar((Math.abs(v.x) ** 6 + Math.abs(v.y) ** 6 + Math.abs(v.z) ** 6) ** (-1 / 6)); for (const c of cuts) { const over = v.dot(c.n) - c.d; if (over > 0) v.addScaledVector(c.n, -over); } v.multiplyScalar(1 + 0.03 * Math.sin(v.x * 7 + v.y * 5) * Math.sin(v.z * 8 + v.y * 3)); P.setXYZ(i, v.x, v.y, v.z); } return g; });
  const put = (x, y, z, sx, sy, sz, turn = 0, roll = 0, k = 1.45) => { const g = shapes[((r() * 4) | 0) + (sy > 0.8 ? 4 : 0)], P = g.attributes.position, o = pos.length / 3, c = tints[(r() * tints.length) | 0]; m.compose(P0.set(x, y, z), Q.setFromEuler(E.set((r() - 0.5) * 0.08, turn, roll, 'YXZ')), s0.set(sx, sy, sz));
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const low = k * (0.86 + 0.14 * S(v.y, -1, 0)); v.applyMatrix4(m); pos.push(v.x, v.y, v.z); col.push(c.r * low, c.g * low * 0.97, c.b * low * 0.88); } for (let i = 0; i < g.index.count; i++) idx.push(o + g.index.getX(i)); };
  for (const q of [...STONES, ...GATE]) { const y = ground(q.x, q.z); put(q.x, y + q.h / 2 - 0.2, q.z, 0.34 + 0.06 * r(), q.h / 2 + 0.2, 0.62 - 0.04 * r(), q.turn, (r() - 0.5) * 0.12); }
  put(RING.x, ground(RING.x, RING.z + 5.5) + 3.62, RING.z + 5.5, 2.15, 0.34, 0.5); // the lintel
  const ay = (ground(ARCH.x - 3, ARCH.z) + ground(ARCH.x + 3, ARCH.z)) / 2; for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10, leg = Math.abs(Math.cos(a)); put(ARCH.x + 3.1 * Math.cos(a) * (1 + 0.06 * Math.sin(i * 2)), ay + 0.7 + 4.1 * Math.sin(a), ARCH.z + 0.25 * Math.sin(i * 3), 0.95 + 0.4 * leg, 0.85 + 0.35 * leg, 1.0 + 0.45 * leg, 0.3 * Math.sin(i * 5), a - Math.PI / 2); }
  put(ARCH.x - 3.6, ay + 0.2, ARCH.z + 1.3, 1, 0.8, 0.8, 0.6); put(ARCH.x + 3.9, ay + 0.2, ARCH.z - 1.2, 1.1, 0.9, 0.8, 2);
  for (const [x, z, w, h] of JAWS) { put(x, ground(x, z) + h * 0.36, z, w * 0.95, h * 0.62, w * 0.9, r() * 3); put(x + (x < -30 ? -1.5 : 1.5), ground(x, z) + 0.3, z + 0.4, 0.9, 0.95, 0.9, r() * 3); }
  curve([NECK[1], ...LEDGE, WEST[0]]).getPoints(26).forEach(({ x, z }, i) => { const dx = x + 30.4, dz = z + 26.6, d = Math.hypot(dx, dz), o = 0.5 + 0.3 * r(), s = 0.5 + 0.35 * r(); put(x + dx / d * o, ground(x, z) - 0.25, z + dz / d * o, s * 1.1, s, s, r() * 3); if (i % 2) put(x + dx / d * 1.5, ground(x, z) - 1.4, z + dz / d * 1.5, 1.2, 1.2, 1.1, r() * 3); }); // the rim of the ledge, and what holds it up
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + 0.1 * r(), s = 0.16 + 0.24 * r() ** 2; if (Math.abs(((a - 5.2 + 9.42) % TAU) - Math.PI) < 0.5) continue; put(POND.x + POND.a * 1.02 * Math.cos(a), POND.y - 0.02, POND.z + POND.b * 1.02 * Math.sin(a), s * 1.4, s, s, r() * 3); } // the shore, open where the ways come down
  for (const [i, h] of [[0, 0.35], [1, 0.75], [2, 1.05]]) put(POND.x + 1.4 + 0.2 * i, POND.y + h * 0.7, POND.z + 4.6 + 0.35 * i, 0.9 - 0.12 * i, 0.3, 0.7, 0.3 * i); // the spring comes out between these
  for (const [x, z] of CAIRNS) { let y = ground(x, z) - 0.05; for (let i = 0; i < 5; i++) { const h = 0.17 - 0.02 * i; put(x + 0.05 * (r() - 0.5), y + h, z, 0.46 - 0.075 * i, h, 0.4 - 0.065 * i, r() * 3); y += h * 1.85; } }
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; put(FIRE.x + 0.62 * Math.cos(a), ground(FIRE.x, FIRE.z) + 0.08, FIRE.z + 0.62 * Math.sin(a), 0.2, 0.16, 0.17, a, 0, 0.9); }
}

/** Flat-faced parts in one mesh, each with its own colour. */
function kit() {
  const parts = [], m = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
  const add = (g0, x, y, z, color, rx = 0, ry = 0, rz = 0) => { const g = (g0.index ? g0.toNonIndexed() : g0).applyMatrix4(m.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), one)); g.deleteAttribute('uv'); if (!g0.keep) g.computeVertexNormals(); c.set(color); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => [c.r, c.g, c.b]).flat(), 3)); parts.push(g); };
  const tri = (list, color) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(list.length * 3), 3)); add(g, 0, 0, 0, color); };
  return { add, tri, box: (w, h, d, ...a) => add(new THREE.BoxGeometry(w, h, d), ...a), rod: (r0, r1, h, ...a) => add(new THREE.CylinderGeometry(r0, r1, h, 7), ...a), ball: (r, ...a) => add(new THREE.IcosahedronGeometry(r, 1), ...a), mesh: (mat, name) => { const o = new THREE.Mesh(mergeGeometries(parts), mat); o.castShadow = o.receiveShadow = true; o.name = name; return o; } };
}
const WOOD = '#8a5f3c', PALE = '#c79a68', DARK = '#4a3424', RED = '#e2432f', CREAM = '#fff0d0', GOLD = '#ffc531', BLUE = '#2f7fd6';

/** Water of the spring: green over the shallows, the sky on it, rings round every dog that wades. */
function water(ground) {
  const g = new THREE.CircleGeometry(1.25, 40).rotateX(-Math.PI / 2).scale(POND.a, 1, POND.b).translate(POND.x, POND.y, POND.z);
  const m = new THREE.ShaderMaterial({ fog: false, uniforms: { ...skyUniforms, uDogs: brush }, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
    fragmentShader: `varying vec3 vP; uniform vec4 uDogs[4]; ${SKY_GLSL}
      float sn(vec2 p){ return 0.; }
      void main(){ vec2 q = (vP.xz - vec2(${POND.x.toFixed(2)}, ${POND.z.toFixed(2)}))/vec2(${POND.a.toFixed(2)}, ${POND.b.toFixed(2)}); float d = length(q), t = uSkyT, n = sn(vP.xz*.7 + t*.08), f = sn(vP.xz*vec2(2.6, 3.4) - t*vec2(.16, .22)); vec3 V = normalize(cameraPosition - vP);
        float rip = 0.; for (int i = 0; i < 4; i++) { float e = distance(vP.xz, uDogs[i].xy); rip += smoothstep(1.7, .2, e)*sin(e*15. - t*7.)*.5; } float spr = distance(vP.xz, vec2(${(POND.x + 1.4).toFixed(2)}, ${(POND.z + 3.3).toFixed(2)})); rip += smoothstep(2.2, .1, spr)*sin(spr*13. - t*8.)*.45;
        float deep = 1. - smoothstep(.45, 1., d + .2*(n - .5)), peb = sn(vP.xz*4.3 + .10*f); vec3 c = mix(mix(vec3(.13,.17,.07), vec3(.42,.42,.24), smoothstep(.35, .7, peb)), vec3(.015,.20,.22), deep); // stones under the shallows, green depth
        vec3 N = normalize(vec3((f - .5)*.10 + rip*.05, 1., (sn(vP.zx*vec2(3.1, 2.2) + t*.2) - .5)*.10)), Q = reflect(-V, N); float el = Q.y/max(length(Q.xz), .02), az = atan(Q.x, Q.z); // what the water mirrors: the far bank, the crowns with light in them, the sky above
        float crown = sn(vec2(az*3.2 + 3., 1.)), rag = sn(vec2(az*15., el*9.)), top = .10 + .30*crown + .14*(rag - .5); vec3 wood = mix(vec3(.015,.10,.07), vec3(.20,.46,.07), smoothstep(.40, .70, sn(vec2(az*9., el*7.) + 3.))*smoothstep(.05, .5, el)), sky = mix(vec3(.42,.74,.98), vec3(.10,.36,.84), smoothstep(.4, 2.2, el)); sky = mix(sky, vec3(.90,.95,1.), .8*smoothstep(.52, .70, sn(vec2(az*2.1, el*1.7) + 9.)));
        c = mix(c, mix(wood, sky, smoothstep(top - .05, top + .05, el)), clamp(.30 + .70*pow(1. - max(V.y, 0.), 2.2) - .35*(1. - deep)*V.y, 0., .92));
        c += vec3(.75,.85,.80)*smoothstep(.70, .80, sn(vP.xz*vec2(5.2, 7.1) - t*vec2(.3, .42)))*smoothstep(.52, .72, n)*.6 + vec3(.16,.24,.24)*rip; c = max(c, vec3(0.)); c = mix(c, vec3(.86,.95,.95), smoothstep(.10, .02, abs(d - .99 + .05*n + .01*sin(t + n*9.)))*.45); // sparks, and a pale line on the shore
        gl_FragColor = vec4(sceneSky(c), 1.); }` });
  storedNoise(m, 'sn'); const o = new THREE.Mesh(g, m); o.name = 'spring'; return o;
}

/** Builds what the hands of people left, the water and the big tree; returns the per-frame tick. */
export function build(scene, ground) {
  const mat = matte({ vertexColors: true, side: THREE.DoubleSide, emissive: '#23262e' }), G = (x, z) => ground(x, z), touch = [], add = (o) => { scene.add(o); return o; };
  const sign = (K, x, z, arms) => { const y = G(x, z); K.rod(0.06, 0.08, 2, x, y + 0.95, z, WOOD); K.ball(0.1, x, y + 1.98, z, RED); arms.forEach(([tx, tz, color], i) => { const a = Math.atan2(tx - x, tz - z), h = y + 1.7 - i * 0.34; K.box(0.05, 0.24, 0.8, x + 0.42 * Math.sin(a), h, z + 0.42 * Math.cos(a), color, 0, a); K.add(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 3).rotateZ(Math.PI / 2), x + 0.87 * Math.sin(a), h, z + 0.87 * Math.cos(a), color, 0, a); }); touch.push({ x, z, r: 1, cue: 'thud', y: y + 1.6, color: PALE }); };
  const log = (K, x, z, q) => { const y = G(x, z); K.add(new THREE.CylinderGeometry(0.26, 0.3, 2.6, 9).rotateZ(Math.PI / 2), x, y + 0.22, z, WOOD, 0, q); for (const e of [-1, 1]) K.add(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 9).rotateZ(Math.PI / 2), x + e * 1.31 * Math.cos(q), y + 0.22, z - e * 1.31 * Math.sin(q), PALE, 0, q); K.add(new THREE.CylinderGeometry(0.06, 0.09, 0.4, 6), x + 0.4 * Math.cos(q), y + 0.55, z - 0.4 * Math.sin(q), WOOD, 0.5, q); K.add(new THREE.SphereGeometry(0.3, 7, 4).scale(1.8, 0.35, 0.8), x - 0.5 * Math.cos(q), y + 0.44, z + 0.5 * Math.sin(q), '#6f9a35', 0, q); touch.push({ x, z, r: 1.7, cue: 'step', y: y + 0.5, color: '#9dbb42', n: 10 }); };
  const stump = (K, x, z) => { const y = G(x, z); K.add(new THREE.CylinderGeometry(0.32, 0.46, 0.5, 10), x, y + 0.2, z, WOOD); K.add(new THREE.CylinderGeometry(0.27, 0.27, 0.03, 10), x, y + 0.46, z, PALE); for (const [a, d, s] of [[0.4, 0.55, 1], [1.3, 0.62, 0.7], [2.6, 0.58, 1.25], [4.1, 0.6, 0.8], [5.2, 0.7, 1]]) { const u = x + d * Math.cos(a), w = z + d * Math.sin(a), h = G(u, w); K.rod(0.035 * s, 0.05 * s, 0.26 * s, u, h + 0.11 * s, w, CREAM); K.add(new THREE.SphereGeometry(0.15 * s, 9, 4, 0, TAU, 0, 1.6), u, h + 0.2 * s, w, RED); K.ball(0.03 * s, u + 0.05 * s, h + 0.335 * s, w + 0.03 * s, CREAM); } touch.push({ x, z, r: 1.15, cue: 'treat', y: y + 0.4, color: '#ffd9e2', n: 10 }); };
  const nest = (K, x, z) => { const y = G(x, z); K.rod(0.05, 0.07, 2.2, x, y + 1.05, z, WOOD); K.box(0.42, 0.42, 0.4, x, y + 2.3, z, '#58a7dc'); K.box(0.1, 0.12, 0.02, x, y + 2.32, z - 0.21, DARK); for (const e of [-1, 1]) K.box(0.36, 0.05, 0.56, x + e * 0.14, y + 2.6, z, RED, 0, 0, -e * 0.75); touch.push({ x, z, r: 1, cue: 'chitter', y: y + 2.4, color: '#ffffff', n: 8 }); };

  // the ledge: a vane over a rope rail, two seats of split log
  const K1 = kit(), ly = G(VANE.x, VANE.z); K1.rod(0.07, 0.11, 4.6, VANE.x, ly + 2.3, VANE.z, CREAM); K1.rod(0.3, 0.42, 0.3, VANE.x, ly + 0.1, VANE.z, '#b7a994'); for (const h of [1.2, 2.2, 3.2]) K1.rod(0.105, 0.11, 0.3, VANE.x, ly + h, VANE.z, RED);
  for (const [x, z, q] of [[-31.9, -27.2, 0.75], [-29.3, -26.2, 2.6]]) { const y = G(x, z); K1.box(1.5, 0.1, 0.42, x, y + 0.42, z, PALE, 0, q); for (const e of [-0.5, 0.5]) K1.rod(0.14, 0.17, 0.42, x + e * Math.cos(q), y + 0.18, z - e * Math.sin(q), WOOD); }
  const rail = curve([[-28.4, -23], ...LEDGE, [-32.4, -23]]).getPoints(11); rail.forEach(({ x, z }, i) => { const y = G(x, z); K1.rod(0.06, 0.075, 1, x, y + 0.45, z, WOOD); K1.ball(0.09, x, y + 0.98, z, CREAM); const n = rail[i + 1]; if (n) for (const h of [0.82, 0.45]) for (const e of [0, 1]) { const u = x + (n.x - x) * (e * 0.5 + 0.25), w = z + (n.z - z) * (e * 0.5 + 0.25), y2 = G(n.x, n.z), L = Math.hypot(n.x - x, n.z - z) / 2; K1.add(new THREE.BoxGeometry(0.035, 0.035, L * 1.03), u, y + (y2 - y) * (e * 0.5 + 0.25) + h - 0.05, w, '#e8d3a4', (e ? -1 : 1) * 0.1 - Math.atan2(y2 - y, 2 * L), Math.atan2(n.x - x, n.z - z)); } });
  add(K1.mesh(mat, 'ledge'));
  const KV = kit(); KV.box(0.06, 0.06, 1.7, 0, 0, 0, RED); KV.tri([[0, 0.24, 0.8], [0, -0.24, 0.8], [0, 0, 1.25]], GOLD); KV.tri([[0, 0.05, -0.5], [0, 0.42, -1.05], [0, -0.42, -1.05]], GOLD); // an arrow with a running dog on it
  KV.box(0.05, 0.2, 0.62, 0, 0.36, 0, RED); KV.box(0.05, 0.2, 0.2, 0, 0.53, 0.38, RED); for (const [z, a] of [[0.3, -0.6], [0.2, -0.2], [-0.2, 0.5], [-0.3, 0.8]]) KV.box(0.05, 0.3, 0.07, 0, 0.17, z, RED, a); KV.box(0.04, 0.06, 0.32, 0, 0.5, -0.42, RED, 0.6);
  const vane = add(KV.mesh(mat, 'vane')); vane.position.set(VANE.x, ly + 4.75, VANE.z); vane.scale.setScalar(1.7); let vaneV = 0; touch.push({ x: VANE.x, z: VANE.z, r: 1.8, cue: 'leap', y: ly + 1, color: '#ffffff', act: () => { vaneV = 9; } });

  // the old oak: a trunk as thick as a hut, with a hole where somebody lives
  const N = 18, H = [[-0.4, 3.1], [0.15, 2.45], [0.8, 1.9], [1.8, 1.55], [3.2, 1.4], [4.6, 1.42], [5.6, 1.55]], OP = [], OI = [], oy = G(OAK.x, OAK.z); H.forEach(([y, R], j) => { for (let i = 0; i <= N; i++) { const a = i / N * TAU, k = R * (1 + (0.20 - 0.022 * j) * Math.max(0, Math.sin(a * 5 + 0.4)) + 0.05 * Math.sin(a * 3 + y)); OP.push(Math.cos(a) * k, y, Math.sin(a) * k); if (j && i) { const q = j * (N + 1) + i; OI.push(q - N - 2, q - 1, q - N - 1, q - N - 1, q - 1, q); } } });
  const trunk = new THREE.BufferGeometry().setIndex(OI); trunk.setAttribute('position', new THREE.Float32BufferAttribute(OP, 3)); trunk.computeVertexNormals(); const limbs = [trunk.toNonIndexed()]; for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a) * (0.9 + 0.3 * (i % 2)), 0.9, Math.sin(a) * (0.9 + 0.3 * (i % 2))).normalize()), b = new THREE.CylinderGeometry(0.22, 0.62, 4.6, 8, 1, true).translate(0, 2.3, 0).applyQuaternion(q).translate(Math.cos(a) * 0.7, 4.7, Math.sin(a) * 0.7).toNonIndexed(); b.deleteAttribute('uv'); limbs.push(b); }
  const bark = matte({ color: '#ffffff', emissive: '#1c1a22' }); bark.onBeforeCompile = (sh) => { barked(sh); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <color_fragment>', '#include <color_fragment>\nvec3 b_ = barkAt(vec2(vO.y*0.8 + 0.3*length(vO.xz), (atan(vO.z, vO.x)/6.2832 + 0.5)*7.), barkLod(vO)); diffuseColor.rgb = mossy(b_, vO, max(vO.y, 0.), 0.45)*1.15;'); };
  const oak = add(new THREE.Mesh(mergeGeometries(limbs), bark)); oak.position.set(OAK.x, oy, OAK.z); oak.castShadow = oak.receiveShadow = true; oak.name = 'old oak';
  const K2 = kit(), face = 0.55, ox = Math.sin(face), oz = Math.cos(face); // the hole looks to the way that comes from the spring
  K2.add(new THREE.CircleGeometry(0.62, 16).scale(0.85, 1.15, 1), OAK.x + ox * 1.72, oy + OWL, OAK.z + oz * 1.72, '#1b120d', 0, face); K2.add(new THREE.TorusGeometry(0.64, 0.12, 6, 16).scale(0.85, 1.15, 1), OAK.x + ox * 1.7, oy + OWL, OAK.z + oz * 1.7, WOOD, 0, face); LOGS.slice(2, 3).forEach((q) => log(K2, ...q)); stump(K2, ...STUMPS[0]); stump(K2, ...STUMPS[3]);
  add(K2.mesh(mat, 'oak things'));
  const KO = kit(); KO.add(new THREE.SphereGeometry(0.34, 10, 8).scale(1, 1.25, 0.8), 0, 0, 0, '#a9764a'); KO.add(new THREE.SphereGeometry(0.24, 10, 6).scale(1, 1.2, 0.5), 0, -0.08, 0.18, CREAM); for (const e of [-1, 1]) { KO.add(new THREE.SphereGeometry(0.13, 10, 6), e * 0.13, 0.17, 0.22, '#ffffff'); KO.ball(0.065, e * 0.12, 0.17, 0.33, '#20140c'); KO.add(new THREE.ConeGeometry(0.08, 0.2, 5), e * 0.2, 0.43, 0.05, '#8a5a35', 0, 0, -e * 0.3); } KO.add(new THREE.ConeGeometry(0.05, 0.12, 5), 0, 0.07, 0.36, GOLD, 2.4);
  const owl = add(KO.mesh(mat, 'owl')); owl.rotation.y = face; let owlT = 0; touch.push({ x: OAK.x, z: OAK.z, r: 4.2, cue: 'chitter', y: oy + 2.4, color: '#d6dc8c', n: 16, act: () => { owlT = 4; } });

  // the spring: water, lilies, reeds, a house for ducks
  add(water(ground)); const K3 = kit(), R = seeded(31), py = POND.y; for (let i = 0; i < 15; i++) { const a = R() * TAU, d = 0.35 + 0.5 * R(), x = POND.x + POND.a * d * Math.cos(a), z = POND.z + POND.b * d * Math.sin(a), s = 0.22 + 0.2 * R(); if (z < POND.z - 1.6) continue; K3.add(new THREE.CircleGeometry(s, 11, 0.3, 5.7).rotateX(-Math.PI / 2), x, py + 0.02, z, i % 3 ? '#4f9a3c' : '#7dbb48', 0, R() * 6); if (i % 3 === 0) { for (let k = 0; k < 6; k++) K3.add(new THREE.ConeGeometry(0.05, 0.17, 4), x + 0.06 * Math.cos(k), py + 0.09, z + 0.06 * Math.sin(k), i % 2 ? '#ffd9ec' : '#ffffff', 0.7, k * 1.05); K3.ball(0.045, x, py + 0.1, z, GOLD); } }
  for (let i = 0; i < 44; i++) { const a = (i % 2 ? 0.35 : 2.2) + 1.1 * R(), d = 0.93 + 0.16 * R(), x = POND.x + POND.a * d * Math.cos(a), z = POND.z + POND.b * d * Math.sin(a), h = 0.9 + 0.8 * R(); K3.rod(0.012, 0.022, h, x, py + h / 2 - 0.1, z, '#6f9a35', (R() - 0.5) * 0.2, 0, (R() - 0.5) * 0.2); if (i % 3 === 0) K3.rod(0.045, 0.045, 0.22, x, py + h - 0.1, z, '#7a4a28'); }
  { const x = POND.x + 3.4, z = POND.z + 2.0; for (const [a, b] of [[-0.4, -0.35], [0.4, -0.35], [-0.4, 0.35], [0.4, 0.35]]) K3.rod(0.05, 0.05, 0.8, x + a, py + 0.1, z + b, WOOD); K3.box(1.2, 0.07, 1.05, x, py + 0.42, z, PALE); K3.box(0.9, 0.55, 0.75, x, py + 0.72, z, CREAM); K3.box(0.3, 0.36, 0.03, x, py + 0.64, z - 0.38, DARK); for (const e of [-1, 1]) K3.box(0.06, 0.72, 0.95, x + e * 0.27, py + 1.18, z, RED, 0, 0, e * 0.9); K3.box(0.34, 0.05, 1.1, x, py + 0.2, z - 0.95, PALE, -0.42); }
  { const x = POND.x - 5.7, z = POND.z + 1.6, y = G(x, z); K3.add(new THREE.CylinderGeometry(0.22, 0.46, 5.6, 9), x, y + 2.6, z, '#7b5a40', 0, 0, 0.05); for (let i = 0; i < 5; i++) K3.add(new THREE.CylinderGeometry(0.05, 0.14, 2.4, 6), x + 0.7 * Math.cos(i * 1.26), y + 5.1, z + 0.7 * Math.sin(i * 1.26), '#7b5a40', 0.9 * Math.sin(i * 1.26), 0, -0.9 * Math.cos(i * 1.26)); }
  sign(K3, ...POSTS[2], [[POND.x, POND.z, '#7fc4e8'], [OAK.x, OAK.z, '#a9bf4e']]); nest(K3, ...NESTS[0]); add(K3.mesh(mat, 'spring things'));

  // the ring of stones: each stone answers with a note
  [...STONES, ...GATE].forEach((q, i) => touch.push({ x: q.x, z: q.z, r: 1.35, cue: i % 3 ? 'treat' : 'win', y: G(q.x, q.z) + q.h * 0.8, color: ['#bfe9ff', '#fff3a8', '#e6c8ff'][i % 3], n: 18 }));
  const K4 = kit(); sign(K4, ...POSTS[0], [[RING.x, RING.z, CREAM], [POND.x, POND.z, '#7fc4e8']]); log(K4, ...LOGS[0]); log(K4, ...LOGS[3]); stump(K4, ...STUMPS[4]); add(K4.mesh(mat, 'ring things'));

  // the kite meadow: a kite on its post, a rug and a basket
  const K5 = kit(), ky = G(KITE.x, KITE.z); K5.rod(0.07, 0.09, 1.3, KITE.x, ky + 0.6, KITE.z, WOOD); K5.add(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 9).rotateZ(Math.PI / 2), KITE.x, ky + 1.15, KITE.z, RED); { const x = 31, z = 43.6; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const u = x + (i - 2) * 0.42, w = z + (j - 2) * 0.42; K5.box(0.42, 0.03, 0.42, u, G(u, w) + 0.06, w, (i + j) % 2 ? RED : CREAM); } K5.box(0.6, 0.32, 0.4, x + 0.3, G(x, z) + 0.24, z + 0.3, PALE, 0, 0.4); K5.add(new THREE.TorusGeometry(0.24, 0.025, 5, 12, Math.PI), x + 0.3, G(x, z) + 0.4, z + 0.3, WOOD, 0, 0.4); K5.ball(0.13, x - 0.4, G(x, z) + 0.18, z - 0.2, RED); touch.push({ x, z, r: 1.4, cue: 'munch', y: G(x, z) + 0.4, color: '#ffb3a8' }); }
  stump(K5, ...STUMPS[1]); nest(K5, ...NESTS[1]); add(K5.mesh(mat, 'kite things'));
  const KK = kit(), kl = 11; KK.box(0.014, 0.014, kl, 0, 0, kl / 2, '#ffffff'); { const c = [0, 0, kl], q = [[0, 1.5], [1.05, 0.35], [0, -1.6], [-1.05, 0.35]].map(([x, y]) => [x, y, kl + 0.25 - 0.18 * Math.abs(x)]); [[0, 1, RED], [1, 2, GOLD], [2, 3, RED], [3, 0, GOLD]].forEach(([a, b, k]) => KK.tri([c, q[a], q[b]], k)); for (let i = 0; i < 7; i++) { const y = -1.9 - i * 0.42, x = 0.16 * Math.sin(i * 1.3); KK.box(0.03, 0.44, 0.03, x, y, kl + 0.3 + i * 0.06, CREAM); KK.tri([[x, y, kl + 0.3], [x - 0.24, y + 0.13, kl + 0.32], [x - 0.24, y - 0.13, kl + 0.32], [x, y, kl + 0.3], [x + 0.24, y + 0.13, kl + 0.32], [x + 0.24, y - 0.13, kl + 0.32]], [BLUE, GOLD, RED][i % 3]); } }
  const kite = add(KK.mesh(mat, 'kite')); kite.position.set(KITE.x, ky + 1.2, KITE.z); kite.scale.setScalar(1.8); kite.castShadow = false; kite.rotation.order = 'YXZ'; let dip = 0; touch.push({ x: KITE.x, z: KITE.z, r: 1.7, cue: 'throw', y: ky + 1, color: GOLD, act: () => { dip = 1; } });

  // the camp: an orange tent, a cold fire, flags between two poles
  const K6 = kit(), cy = G(TENT.x, TENT.z), t = TENT.turn, at = (u, h, w) => [TENT.x + u * Math.cos(t) + w * Math.sin(t), cy + h, TENT.z - u * Math.sin(t) + w * Math.cos(t)], quad = (a, b, c, d, color) => K6.tri([a, b, c, a, c, d], color); // u across, w along; the door looks along +w
  for (const e of [-1, 1]) { quad(at(0, 2, -1.5), at(e * 1.35, -0.1, -1.5), at(e * 1.35, -0.1, 1.5), at(0, 2, 1.5), e > 0 ? '#ff8a2a' : '#ffa23c'); K6.tri([at(0, 2, 1.5), at(e * 1.35, -0.1, 1.5), at(e * 0.5, -0.1, 1.62)], CREAM); quad(at(0, 2.04, -1.7), at(e * 0.5, 1.3, -1.7), at(e * 0.5, 1.3, 1.75), at(0, 2.04, 1.75), RED); } K6.tri([at(0, 2, -1.5), at(-1.35, -0.1, -1.5), at(1.35, -0.1, -1.5)], '#e8761c'); K6.tri([at(0, 1.96, 1.3), at(-1.3, -0.1, 1.3), at(1.3, -0.1, 1.3)], '#5a2c14'); quad(at(-0.7, 0.1, 1.4), at(0.7, 0.1, 1.4), at(0.7, 0.05, 2.3), at(-0.7, 0.05, 2.3), BLUE); touch.push({ x: TENT.x, z: TENT.z, r: 2.6, cue: 'chitter', y: cy + 1.4, color: '#ffc98a', n: 12 });
  const fy = G(FIRE.x, FIRE.z); K6.add(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 10), FIRE.x, fy + 0.03, FIRE.z, '#3a3634'); for (let i = 0; i < 4; i++) K6.rod(0.05, 0.07, 0.75, FIRE.x + 0.12 * Math.cos(i * 1.6), fy + 0.22, FIRE.z + 0.12 * Math.sin(i * 1.6), i % 2 ? '#2a2320' : DARK, 1.05, i * 1.6 + 0.4); touch.push({ x: FIRE.x, z: FIRE.z, r: 1.5, cue: 'step', y: fy + 0.2, color: '#8d8883', n: 16 });
  { const a = [CAMP.x - 3.4, CAMP.z + 4], b = [CAMP.x + 4.6, CAMP.z + 5], h = 3; for (const [x, z] of [a, b]) { K6.rod(0.05, 0.07, h + 0.2, x, G(x, z) + h / 2, z, CREAM); K6.ball(0.12, x, G(x, z) + h + 0.15, z, GOLD); } const y0 = G(...a) + h, y1 = G(...b) + h; for (let i = 0; i < 13; i++) { const at2 = (q) => [a[0] + (b[0] - a[0]) * q, y0 + (y1 - y0) * q - 2.4 * q * (1 - q), a[1] + (b[1] - a[1]) * q], p = at2(i / 13), q = at2((i + 1) / 13), m = p.map((v, k) => (v + q[k]) / 2); m[1] -= 0.42; K6.tri([p, q, m], [RED, GOLD, BLUE, CREAM, '#58b368'][i % 5]); } }
  sign(K6, ...POSTS[1], [[CAMP.x, CAMP.z, '#ffa23c'], [KITE.x, KITE.z, GOLD]]); log(K6, ...LOGS[1]); add(K6.mesh(mat, 'camp things'));

  // round the arch, and on the way back to the meadow
  const K7 = kit(); for (const k of [4, 5]) log(K7, ...LOGS[k]); stump(K7, ...STUMPS[6]); nest(K7, ...NESTS[3]); stump(K7, ...STUMPS[2]); stump(K7, ...STUMPS[5]); nest(K7, ...NESTS[2]); add(K7.mesh(mat, 'arch things')); touch.push({ x: ARCH.x, z: ARCH.z, r: 1.6, cue: 'win', y: G(ARCH.x, ARCH.z) + 1, color: '#fff3a8', n: 26 });
  CAIRNS.forEach(([x, z]) => touch.push({ x, z, r: 1.1, cue: 'thud', y: G(x, z) + 1, color: '#cdbfa8' })); TREES.forEach(([x, z, h, kind]) => touch.push({ x, z, r: 0.95, cue: 'step', y: G(x, z) + 2, color: kind ? '#7fae5a' : '#dfe65a', n: 10 }));

  let wade = 0;
  const tick = (time, dt) => {
    vaneV += (0.35 * Math.sin(time * 0.6) - vaneV) * Math.min(1, dt * 0.7); vane.rotation.y += vaneV * dt;
    owlT = Math.max(0, owlT - dt); const up = Math.min(1, owlT * 3) * 0.5; owl.position.set(OAK.x + ox * (1.45 + 0.5 * up), oy + OWL - 0.5 + up + 0.04 * Math.sin(time * 9) * up, OAK.z + oz * (1.45 + 0.5 * up)); // it sits low in its hole and comes up to look
    dip = Math.max(0, dip - dt * 0.5); const s = dip * Math.sin(dip * 9); kite.rotation.set(-0.6 + 0.05 * Math.sin(time * 0.9) + 0.42 * s, 0.3 + 0.10 * Math.sin(time * 0.5) + 0.5 * s, 0.12 * Math.sin(time * 1.3) + 0.6 * s);
    const g = window.__game; if (!g) return; const p = g.dog.group.position, run = Math.abs(g.speed) > 0.4;
    for (const q of touch) { const near = Math.hypot(p.x - q.x, p.z - q.z) < q.r; if (near && !q.on && run) { q.on = true; tick.touched++; g.sound?.play(q.cue, 0.4); g.specks?.burst(q.x, q.y, q.z, { n: q.n || 8, color: q.color, speed: 1.1, up: 1.8, life: 0.9 }); q.act?.(); } else if (!near) q.on = false; }
    wade -= dt; if (wade < 0) for (const d of [g.dog, ...g.buddies.map((b) => b.dog)]) { const o = d.group.position; if (Math.abs(o.x - POND.x) < 6 && pondD(o.x, o.z) < 0.93 && (d === g.dog ? run : true)) { wade = 0.22; g.specks?.burst(o.x, POND.y, o.z, { n: 7, speed: 0.8, up: 1.6 }); if (d === g.dog) g.sound?.play('wade', 0.5); } }
  };
  window.__bluffTouch = touch; tick.touched = 0; return tick;
}

/** For the level's config: names, and spots for things.js. */
export const places = [{ name: 'Windy Ledge', x: -30.4, z: -26, r: 4 }, { name: 'Old Owl Oak', ...OAK, r: 6.5 }, { name: 'Duck Spring', x: POND.x, z: POND.z, r: 8 }, { name: 'Singing Stones', ...RING, r: 6 }, { name: 'Kite Meadow', ...KITE, r: 7 }, { name: 'Orange Tent Camp', ...CAMP, r: 6 }, { name: 'Rock Arch', ...ARCH, r: 4.5 }];
const at = (list) => list.map(([x, z]) => ({ x, z }));
export const things = {
  digs: at([[-53, 7], [21.4, 41], [53, -17], [-40.4, 36.6], [-9, 11.4], [30, -3]]),
  piles: at([[-2.6, 21.6], [-20.6, 20.6], [-44, 23], [-52, 16], [12, 33.6], [38, 37.6], [52.6, 28], [52, 9], [-46.8, -7.6]]),
  race: { gates: at([[11.6, 35.2], [17.2, 34.3], [25, 35.4], [32.4, 38], [39.4, 33.6], [44.6, 28], [46, 18.6], [47.6, 10.4], [49, 2]]), time: 30 },
  flock: { home: { x: POND.x + 1.4, z: POND.z - 4.6 }, at: at([[-15.4, 29.2], [-20, 41], [-38.4, 32.6], [-30.4, 25], [-6.4, 36]]) },
  birds: at([[23.5, -14.5], [11.5, 10.5], [37, -6.5], [49, -15], [-30.5, -14.5], [-1, 40], [11, -10.5], [-1.5, 8], [-13.5, 34.5], [-3.5, -19.5], [-42.5, 8.5], [24, 41], [36.5, -20.5], [48, -1], [24, 18], [-29.5, 13.5], [10.5, -20], [4, 23.5], [-7.5, 16]]),
  rabbits: at([[-14, 3], [26.5, 30], [38.5, 15], [24.5, -1.5], [-30.5, 39], [-51.5, 4], [-41, -9.5]]),
};
export const treatSpots = at([[RING.x, RING.z + 0.6], [-30.4, -28], [-46.4, 12.6], [24.6, 45], [51, 19.4], [ARCH.x, ARCH.z], [-11, -16.5], [11.5, -16.4], [20.6, 3], [-19, 5], [31, -10]]); // with the one on the rock: all twelve
/** Farther woods, card rows outside the hedge: sections of the outline as [points, metres outside]. */
export const sections = (n = 7) => { const E = edge.filter((e) => e.z > -14); return Array.from({ length: n }, (_, k) => E.slice(Math.floor(E.length * k / n), Math.floor(E.length * (k + 1) / n) + 6)); };
