// The land round the Golden River (summer look): how far a dog can go, the trail behind the trees, the stream, and seven places to find.
// river.js asks it for heights, limits and spots. What stands there is made of boards and stones with painted corners (one draw call) and of the walls, rocks and boats of river.glb.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { plantMeadow, drifts } from '../../flora.js';
import { PART_VERT, SIGHT_VERT, parts, sightUniforms } from '../../sight.js';
import { BRUSH_GLSL, brush, wind } from '../../scenery.js';
import { seeded } from '../../world.js';

const sm = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const WARM = new THREE.Color(2.15, 1.65, 1.1), WOOD = new THREE.Color(1.45, 1.35, 1.2); // brings the baked pictures of river.glb up to the summer light

export const BOUNDS = { x0: -35.6, x1: 38, z0: -80.6, z1: 52.8 };
const FIELD = { x: -27, z: -4.5 }, OAK = { x: -28, z: 33.5 }, STONE = { x: -22 }, HUT = { x: -12.9, z: -62.2 }, GARDEN = { x0: -34, x1: -21.6, z0: -80.6, z1: -67.4, gate: -27.5, side: -74 }, PAVILION = { x: 33, z: 26 }, FIRE = { x: 30.6, z: 45.4 };
const ORCHARD = [[-22.8, -46.5], [-27, -47.5], [-23.4, -51.5], [-26.8, -53], [-23, -57], [-33, -48], [-33.2, -54]];

/** Paths: [half width, points]. The first is the long trail behind the trees, then its links to the bank, the garden, and the way round the head of the river to the far bank. */
const ring = (x, z, r) => Array.from({ length: 13 }, (_, i) => [x + Math.cos(i / 12 * 6.2832) * r, z + Math.sin(i / 12 * 6.2832) * r]);
const WAYS = [
  [0.85, [[-15, 34.5], [-18.5, 37.6], [-22.4, 34.6], [-24, 28], [-26, 20], [-27, 12], [-27, 3], [-27, -4], [-27, -12], [-28.8, -20], [-30.2, -27], [-30.2, -35], [-30.2, -41], [-30, -47], [-30, -55], [-28.5, -62], [-27.5, -67.4], [-27.5, -71.4]]],
  [0.7, [[-17.6, 14.2], [-22, 14.4], [-27, 13]]], [0.7, [[-19.6, -15], [-24, -15.6], [-27.8, -15]]], [0.7, [[-22.3, -39], [-26, -38.6], [-30.2, -39]]], [0.7, [[-20.6, -59.5], [-18.6, -59.5], [-16.6, -59.4]]],
  [0.75, ring(-27.8, -74, 2.7)], [0.75, [[-18.8, -74], [-21.6, -74], [-25.1, -74]]],
  [0.85, [[-15, 34.5], [-14.6, 40], [-12.2, 46], [-6, 50.4], [5, 51.6], [16, 51.2], [24.5, 49], [29, 44], [31.5, 38], [32.6, 30.4]]],
];
const LINES = WAYS.map(([w, p]) => { const c = new THREE.CatmullRomCurve3(p.map(([x, z]) => V3(x, 0, z)), false, 'centripetal'); return { w, at: c.getSpacedPoints(Math.ceil(c.getLength() / 0.8)) }; });

const streamZ = (x) => -31 + 1.1 * Math.sin((x + 20) * 0.35);
/** Decks a dog walks on: x, z = middle, u = half width, v = half length, y0 = height at the ends, up = how much the middle rises. */
const DECKS = [{ x: STONE.x, z: streamZ(STONE.x), u: 1.12, v: 3.9, y0: 1.1, up: 0.95 }, { x: -30.2, z: streamZ(-30.2), u: 0.85, v: 3.3, y0: 1.36, up: 0.12 }];

export function riverPlaces(bankL, bankR) {
  const edge = (z) => -34.7 + 0.6 * Math.sin(z * 0.17), trunks = []; // trunks: [x, z, radius], filled when the trees are planted
  /** Height of the left bank d metres inland: up from the beach, then a wide green shelf, then the hill behind the garden wall. */
  const shelf = (d, x, z) => (d < 6 ? 0.5 + d * 0.12 : 1.22 + 0.2 * (1 - Math.exp((6 - d) / 5)) + 0.1 * Math.sin(x * 0.37 + 1) * Math.sin(z * 0.29) * sm(d, 6, 10)) + 0.18 * Math.max(0, d - 25);
  const brook = (x, z) => (x > -37 && Math.abs(z + 31) < 6 ? (1 - sm(Math.abs(z - streamZ(x)), 0.6, 3.1)) * sm(x, -37, -35.6) : 0); // 1 in the middle of the stream
  const soft = (z) => sm(z, 38.5, 42); // the far bank: a wall, and from here on a beach
  const onDeck = (x, z) => { for (const q of DECKS) { const u = Math.abs(x - q.x), v = Math.abs(z - q.z) / q.v; if (u < q.u && v < 1) return q.y0 + q.up * (1 - v * v); } // the two bridges
    return x > -17.4 && x < -10.9 && z > -60.4 && z < -58.5 ? 0.62 : -9; }; // the landing of the fishing hut
  const inWall = (x, z) => { const g = GARDEN; if (x < g.x0 || x > g.x1 + 0.45 || z > g.z1 + 0.45) return false; return (z > g.z1 - 0.45 && Math.abs(x - g.gate) > 0.95) || (x > g.x1 - 0.45 && Math.abs(z - g.side) > 0.95); };
  const near = (x, z, a, b, r) => (x - a) ** 2 + (z - b) ** 2 < r * r;
  const bars = [[27, 41.6, 1.25], [FIELD.x + 1.9, FIELD.z + 6.9, 0.4], [-27.8, -74, 1.15], [FIRE.x, FIRE.z, 0.7], [FIRE.x + 3, FIRE.z + 1.7, 1], [OAK.x, OAK.z, 1.05], [HUT.x - 3.1, HUT.z - 1.2, 0.9], [HUT.x + 1.25, HUT.z + 2.2, 0.35], [-32.8, -74.5, 0.45], [-32.8, -73.5, 0.45], ...LAMPS.map(([x, z]) => [x, z, 0.25]), [-24.8, -49.4, 0.55], ...ORCHARD.map(([x, z]) => [x, z, 0.45]), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [PAVILION.x + a * 1.75, PAVILION.z + b * 1.75, 0.3])];
  /** What stops a dog on the land: the garden wall, trunks, posts, the hut, the bridge walls. */
  const shut = (x, z) => {
    if (x < 0 && x < edge(z)) return true;
    if (x < bankL(z) + 1) { if (inWall(x, z)) return true; const q = DECKS[0], u = Math.abs(x - q.x); if (u > q.u - 0.12 && u < q.u + 0.5 && Math.abs(z - q.z) < q.v - 0.7) return true; }
    if (Math.abs(x - HUT.x) < 2 && Math.abs(z - HUT.z) < 1.95) return true;
    return bars.some(([a, b, r]) => near(x, z, a, b, r)) || FLAGS.some(([a, b]) => near(x, z, a, b, 0.35)) || trunks.some(([a, b, r]) => near(x, z, a, b, r));
  };
  /** The far bank: open from the beach at the head of the river up to the wall at z 19. */
  const farShut = (x, z) => x > bankR(z) - 2.4 && !(z > 40) && !(z > 19.6 && x > bankR(z) + 0.7);

  const onWay = (x, z, more = 0) => LINES.some(({ w, at }) => at.some((p) => near(x, z, p.x, p.z, w + 0.25 + more)));
  /** No tall plants of the old meadow here: paths, stream, field rows, garden, camp fire. */
  const bare = (x, z) => brook(x, z) > 0.02 || onWay(x, z) || (Math.abs(x - FIELD.x) < 7 && Math.abs(z - FIELD.z) < 6.8) || (x < GARDEN.x1 + 0.6 && z < GARDEN.z1 + 0.6);

  // ---- what is bolted together here: boxes, tubes and cones with a color each
  function build(scene, { ground, bed }) {
    const r = seeded(211), c = new THREE.Color(), E = new THREE.Euler(), M = new THREE.Matrix4(), tint = (col, k = 0.16) => c.set(col).multiplyScalar(1 + (r() - 0.5) * 2 * k).clone();
    let list = [];
    const put = (g, col, x, y, z, rx = 0, ry = 0, rz = 0, k) => { g.applyMatrix4(M.makeRotationFromEuler(E.set(rx, ry, rz, 'YXZ')).setPosition(x, y, z)); g.deleteAttribute('uv'); const t = tint(col, k), n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [t.r, t.g, t.b][i % 3]), 3)); list.push(g); return g; };
    const box = (w, h, d, col, x, y, z, rx, ry, rz, k) => put(new THREE.BoxGeometry(w, h, d), col, x, y, z, rx, ry, rz, k);
    const stone = (w, h, d, col, x, y, z, rx, ry, rz) => { const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, off = {}; for (let i = 0; i < p.count; i++) { const q = off[[p.getX(i) > 0, p.getY(i) > 0, p.getZ(i) > 0]] ??= [r(), r(), r()].map((v) => 1 - v * 0.16); p.setXYZ(i, p.getX(i) * q[0], p.getY(i) * q[1], p.getZ(i) * q[2]); } g.computeVertexNormals(); return put(g, col, x, y, z, rx, ry, rz, 0.13); }; // hewn: no two corners alike
    const tube = (a, b, h, n, col, x, y, z, rx, ry, rz, k) => put(new THREE.CylinderGeometry(a, b, h, n), col, x, y, z, rx, ry, rz, k);
    const ball = (s, col, x, y, z, k) => put(new THREE.SphereGeometry(s, 7, 5), col, x, y, z, 0, 0, 0, k);
    const beam = (a, b, t, col) => { const d = b.clone().sub(a), l = d.length(); return tube(t, t, l, 5, col, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, Math.acos(d.y / l), Math.atan2(d.x, d.z), 0); };
    const made = [], done = (sets, live) => { const g = mergeGeometries(list); list = []; made.push({ g: parts(g, sets), live }); }, room = (x, z, a, b, y0 = 0, y1 = 9) => new THREE.Box3(V3(x - a, y0, z - b), V3(x + a, y1, z + b)); // sets: what folds away as one when it stands between lens and dog;
    const PLANK = ['#b98a58', '#a87a4c', '#c79a68', '#9a7048'], LIME = ['#e9d9ba', '#d9c5a2', '#f2e6cc', '#c9b694', '#dccdb4'], of = (a) => a[(r() * a.length) | 0], G = ground;

    { // the stone bridge on the bank path: an arch of wedge stones, a hump of paving, a low wall on both sides
      const { x, z, u, v, y0, up } = DECKS[0], top = (q) => y0 + up * (1 - (q / v) ** 2);
      for (const s of [-1, 1]) {
        for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; stone(0.50, 0.46, 0.50, of(LIME), x + s * (u + 0.2), -0.12 + 1.45 * Math.sin(a), z + 1.9 * Math.cos(a), Math.PI / 2 - a, 0, 0); }
        for (let q = -v + 0.2; q < v; q += 0.52) { const t = top(q), a = Math.abs(q) < 2.05 ? 0.28 + 1.45 * Math.sqrt(Math.max(0, 1 - (q / 2.05) ** 2)) : 0.0; for (let y = t - 0.2; y > a; y -= 0.36) stone(0.40, 0.38, 0.54, of(LIME), x + s * (u + 0.2), y, z + q + (((y * 9) | 0) % 2) * 0.12, 0, 0, 0); stone(0.44, 0.30, 0.55, of(LIME), x + s * (u + 0.2), t + 0.13, z + q, Math.atan(2 * up * q / v / v), 0, 0); stone(0.56, 0.14, 0.60, '#f4ead2', x + s * (u + 0.2), t + 0.34, z + q, Math.atan(2 * up * q / v / v), 0, 0); }
        for (const e of [-1, 1]) { stone(0.62, 1.25, 0.62, of(LIME), x + s * (u + 0.25), top(v) + 0.25, z + e * v, 0, 0, 0); stone(0.74, 0.16, 0.74, '#f4ead2', x + s * (u + 0.25), top(v) + 0.93, z + e * v); ball(0.24, '#e9d9ba', x + s * (u + 0.25), top(v) + 1.2, z + e * v); }
      }
      for (let q = -v - 0.2; q < v + 0.3; q += 0.46) for (let i = -2; i <= 2; i++) stone(0.52, 0.24, 0.50, of(['#cdb996', '#bba684', '#d9c8a8', '#a99677']), x + i * 0.46, top(Math.min(Math.abs(q), v)) - 0.12, z + q + (i % 2) * 0.12, Math.atan(2 * up * q / v / v), 0, 0);
      done(); }
    { // boards over the stream on the trail, with a rope rail
      const { x, z, u, v, y0, up } = DECKS[1], top = (q) => y0 + up * (1 - (q / v) ** 2);
      for (let q = -v; q <= v; q += 0.31) box(u * 2 + r() * 0.16, 0.08, 0.28, of(PLANK), x, top(q) - 0.05, z + q, 0, (r() - 0.5) * 0.05, 0);
      for (const s of [-1, 1]) { box(0.14, 0.16, v * 2, '#7d5a3a', x + s * 0.7, y0 - 0.12, z); for (const q of [-v, 0, v]) tube(0.07, 0.08, 1.2, 6, '#8d6844', x + s * (u + 0.05), top(q) + 0.35, z + q); for (const q of [-1, 1]) for (let k = 0; k < 4; k++) { const f = (n) => V3(x + s * (u + 0.05), top(0) + 0.8 - 0.5 * (n / 4) * (1 - n / 4), z + q * v * n / 4); beam(f(k), f(k + 1), 0.022, '#e6d3a4'); } }
      done(); }
    { // the fishing hut on stilts
      const { x, z } = HUT, f = 0.62;
      for (const a of [-1.7, 1.7]) for (const b of [-1.7, 1.7, 3.5]) tube(0.10, 0.12, 3.2, 6, '#6f5138', x + a, f - 1.6, z + b);
      for (let q = -1.8; q < 3.7; q += 0.33) box(q < 1.9 ? 3.8 : 3.8, 0.09, 0.30, of(PLANK), x, f - 0.05, z + q); // floor
      for (let q = -17.3; q < x - 1.9; q += 0.32) box(0.29, 0.09, 1.9, of(PLANK), q, f - 0.05, -59.45);
      for (const s of [-1, 1]) for (let q = -1.5; q < 1.6; q += 0.30) { const blue = of(['#3f9fb4', '#4fb2c4', '#3b8fa6', '#66bccb']); box(0.08, 2.1, 0.29, blue, x + s * 1.55, f + 1.05, z + q); if (s < 0 || Math.abs(q) > 0.5) box(0.29, 2.1 + 0.62 * (1 - Math.abs(q) / 1.6), 0.08, blue, x + q, f + 1.05 + 0.31 * (1 - Math.abs(q) / 1.6), z + s * 1.55); }
      box(0.86, 1.75, 0.07, '#f3ead6', x, f + 0.88, z + 1.5); box(0.07, 0.6, 0.7, '#fff3cf', x - 1.6, f + 1.2, z); box(0.09, 0.7, 0.06, '#f3ead6', x - 1.62, f + 1.2, z); for (const s of [-1, 1]) { box(0.09, 0.62, 0.32, '#e2574a', x - 1.62, f + 1.2, z + s * 0.54); box(0.12, 2.2, 0.12, '#f3ead6', x + s * 1.58, f + 1.08, z + 1.58); }
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) for (let k = 0; k < 6; k++) box(0.47, 0.06, 0.66, of(['#e2574a', '#d14a40', '#ee6a52', '#c9463e']), x + s * (0.2 + i * 0.40), f + 2.92 - i * 0.215, z - 1.62 + k * 0.65, 0, 0, -s * 0.5, 0.1); // shingles
      stone(0.4, 1.2, 0.4, '#d9c5a2', x + 0.9, f + 2.9, z - 0.8);
      tube(0.26, 0.24, 0.6, 9, '#a8743f', x + 1.25, f + 0.3, z + 2.2); tube(0.275, 0.275, 0.05, 9, '#5d6670', x + 1.25, f + 0.42, z + 2.2); // barrel
      for (const s of [0, 1]) { beam(V3(x - 1.2 - s * 0.35, f, z + 1.68), V3(x + 0.4 - s * 0.9, f + 3.3, z + 2.5), 0.025, '#d8b06a'); } // rods
      for (const q of [0, 1.7]) tube(0.05, 0.06, 1.9, 5, '#8d6844', x - 4.0 + q, f + 0.75, z - 1.2); beam(V3(x - 4.05, f + 1.6, z - 1.2), V3(x - 2.25, f + 1.6, z - 1.2), 0.03, '#8d6844'); for (let i = 0; i < 5; i++) { put(new THREE.SphereGeometry(0.13, 6, 4).scale(0.5, 1.5, 0.35), of(['#9fc4d6', '#7fb0cc', '#c5dbe0']), x - 3.85 + i * 0.35, f + 1.36, z - 1.2); } // fish on a line
      done(); }
    { // the sunflower field's keeper
      const x = FIELD.x + 1.9, z = FIELD.z + 6.9, y = G(x, z); tube(0.06, 0.08, 2.4, 6, '#7d5a3a', x, y + 1.1, z); tube(0.045, 0.045, 1.9, 6, '#8d6844', x, y + 1.62, z, 0, 0, Math.PI / 2);
      tube(0.20, 0.34, 0.85, 8, '#e2574a', x, y + 1.33, z); for (const s of [-1, 1]) { tube(0.09, 0.13, 0.62, 7, '#e2574a', x + s * 0.42, y + 1.62, z, 0, 0, s * Math.PI / 2); for (let i = 0; i < 4; i++) box(0.03, 0.03, 0.22, '#f0cf6a', x + s * 0.88, y + 1.62 + (i - 1.5) * 0.045, z + (i - 1.5) * 0.05, i, s * 1.5, 0); }
      box(0.24, 0.24, 0.02, '#ffd23f', x + 0.08, y + 1.2, z + 0.29, -0.15); box(0.14, 0.07, 0.72, '#3f7fc4', x, y + 1.74, z, 0, 0.4); ball(0.21, '#f3dca2', x, y + 2.0, z); for (const s of [-1, 1]) ball(0.03, '#3a2a20', x + s * 0.08, y + 2.04, z + 0.19); tube(0.46, 0.48, 0.05, 12, '#dcae4c', x, y + 2.14, z); tube(0.15, 0.25, 0.30, 9, '#e6bd5e', x, y + 2.3, z); tube(0.26, 0.26, 0.06, 9, '#e2574a', x, y + 2.19, z);
      done(); }
    { // orchard: apples in the crowns and on the grass, a ladder, two full crates
      for (const [x, z] of ORCHARD) for (let i = 0; i < 13; i++) { const a = r() * 6.28, low = i > 10, q = low ? 0.7 + r() * 1.3 : 0.7 + r() * 0.75; const X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; put(new THREE.SphereGeometry(0.065, 6, 4), of(['#e23a2e', '#d42c2c', '#f0573a', '#f2b53a']), X, low ? G(X, Z) + 0.06 : G(x, z) + 1.95 + r() * 1.1, Z); }
      const x = -24.8, z = -49.4, y = G(x, z); for (const [a, b] of [[0, -0.35], [0.1, 0.4]]) { for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) { box(0.72, 0.12, 0.03, of(PLANK), x + a, y + 0.1 + k * 0.15, z + b + s * 0.26); box(0.03, 0.12, 0.52, of(PLANK), x + a + s * 0.36, y + 0.1 + k * 0.15, z + b); } } for (let i = 0; i < 12; i++) put(new THREE.SphereGeometry(0.095, 6, 4), of(['#e23a2e', '#d42c2c', '#f0573a']), x + a - 0.27 + (i % 4) * 0.18, y + 0.46 + r() * 0.05, z + b - 0.17 + ((i / 4) | 0) * 0.17); }
      const [X, Z] = ORCHARD[1], Y = G(X, Z); for (const s of [-1, 1]) beam(V3(X + 1.0, Y, Z + 0.9 + s * 0.26), V3(X + 0.25, Y + 2.7, Z + 0.25 + s * 0.15), 0.035, '#c79a68'); for (let k = 1; k < 8; k++) { const t = k / 8.4; box(0.05, 0.05, 0.6 - 0.2 * t, '#b98a58', X + 1 - 0.75 * t, Y + 2.7 * t, Z + 0.9 - 0.65 * t); }
      done(); }
    { // the walled garden: two gate arches with roses, a well under a little roof, edged beds, a bench; the closed door to the town at the end of the path
      const g = GARDEN, arch = (x, z, turn, w, col) => { const cs = Math.cos(turn), sn = Math.sin(turn), P = (u, y, v = 0) => [x + u * cs + v * sn, y, z - u * sn + v * cs], y = G(x, z);
        for (const s of [-1, 1]) { for (let k = 0; k < 6; k++) stone(0.58, 0.42, 0.58, of(LIME), ...P(s * (w + 0.3), y + 0.05 + k * 0.40), 0, turn, 0); stone(0.74, 0.14, 0.74, '#f4ead2', ...P(s * (w + 0.3), y + 2.34), 0, turn, 0); }
        for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; stone(0.40, 0.46, 0.52, of(LIME), ...P(Math.cos(a) * (w + 0.26), y + 2.45 + Math.sin(a) * (w * 0.72 + 0.2)), 0, turn, a); }
        for (let i = 0; i < 280; i++) { const a = r() * Math.PI, out = 0.18 + r() * 0.26, side = i % 3 ? 0 : 1, p = side ? P((r() < 0.5 ? -1 : 1) * (w + 0.3 + (r() - 0.5) * 0.7), y + 1 + r() * 1.5, (r() < 0.5 ? -1 : 1) * 0.34) : P(Math.cos(a) * (w + 0.26 + out), y + 2.45 + Math.sin(a) * (w * 0.72 + 0.2 + out), (r() - 0.5) * 0.6); if (i % 8) put(new THREE.PlaneGeometry(0.12 + r() * 0.10, 0.10 + r() * 0.07).rotateZ(0.785), of(['#4f9a35', '#3f7f2f', '#76b03f', '#2f6a2c']), ...p, r() * 6, r() * 6, 0); else ball(0.07 + r() * 0.06, of(col), ...p); } };
      arch(g.gate, g.z1, 0, 0.95, ['#ff6f9a', '#ff9dbb', '#ffd0dc', '#f2477c']); arch(g.x1, g.side, Math.PI / 2, 0.95, ['#fff3e2', '#ffd98a', '#ffb35c']);
      arch(-18, -81.2, 0, 0.95, ['#ff9dbb', '#fff3e2']); { const y = G(-18, -81); for (let i = 0; i < 6; i++) box(0.31, 2.5 + 0.55 * Math.sin((i + 0.5) / 6 * Math.PI), 0.10, of(['#3f8f8a', '#4a9c94', '#377f7c']), -18.8 + i * 0.32, y + 1.2 + 0.27 * Math.sin((i + 0.5) / 6 * Math.PI), -81.15); for (const h of [0.6, 1.9]) box(1.85, 0.12, 0.05, '#3b3f4a', -18, y + h, -81.08); ball(0.07, '#e8c25a', -17.4, y + 1.2, -81.03); }
      const x = -27.8, z = -74, y = G(x, z); for (let i = 0; i < 12; i++) for (let k = 0; k < 3; k++) { const a = (i + (k % 2) * 0.5) / 12 * 6.2832; stone(0.24, 0.27, 0.50, of(LIME), x + Math.cos(a) * 0.85, y + 0.12 + k * 0.26, z + Math.sin(a) * 0.85, 0, -a, 0); } tube(0.8, 0.8, 0.04, 14, '#2f9fb4', x, y + 0.62, z);
      for (const s of [-1, 1]) box(0.13, 2.2, 0.13, '#8d6844', x + s * 0.92, y + 1.1, z); tube(0.07, 0.07, 1.8, 7, '#a87a4c', x, y + 1.75, z, 0, 0, Math.PI / 2); beam(V3(x, y + 1.7, z), V3(x, y + 1.15, z), 0.02, '#e6d3a4'); tube(0.17, 0.13, 0.28, 8, '#5d8fb0', x, y + 1.02, z);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) box(0.62, 0.05, 0.36, of(['#e2574a', '#d14a40', '#ee6a52']), x - 0.9 + k * 0.6, y + 2.72 - i * 0.18, z + s * (0.13 + i * 0.30), s * 0.55, 0, 0, 0.1);
      for (const a of [-1, 1]) for (const b of [-1, 1]) { const X = x + a * 4.15, Z = z + b * 4.4, one = (dx, dz, turn) => stone(0.50, 0.26, 0.24, of(LIME), X + dx, G(X + dx, Z + dz) + 0.06, Z + dz, 0, turn, 0); for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) { one(i * 0.49, s * 1.15, 0); one(s * 1.2, i * 0.46, 1.57); } } // four edged beds
      const bx = -33, bz = -74; for (const s of [-1, 1]) for (const t of [0, 0.42]) box(0.09, t ? 0.48 : 0.95, 0.09, '#8d6844', bx + t, y + (t ? 0.22 : 0.45), bz + s * 0.75); for (let i = 0; i < 3; i++) { box(0.14, 0.05, 1.75, of(PLANK), bx + 0.05 + i * 0.17, y + 0.48, bz); box(0.05, 0.12, 1.75, of(PLANK), bx - 0.03, y + 0.62 + i * 0.16, bz); }
      done([room(g.gate, g.z1, 1.9, 0.75), room(g.x1, g.side, 0.75, 1.9), room(-18, -81.2, 1.9, 0.75), room(x, z, 1.4, 1, y + 0.9)]); }
    { // the far shore: camp fire with logs, a striped parasol, a paddle; and floats on a rope where the river leaves the level
      const { x, z } = FIRE, y = G(x, z); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832; stone(0.30, 0.24, 0.26, of(LIME), x + Math.cos(a) * 0.55, y + 0.08, z + Math.sin(a) * 0.55, 0, a, 0); } for (let i = 0; i < 4; i++) tube(0.055, 0.07, 0.8, 6, '#6f5138', x, y + 0.26, z, 0.95, i * 1.57, 0); for (let i = 0; i < 5; i++) put(new THREE.ConeGeometry(0.13 - i * 0.012, 0.5 + r() * 0.3, 5), ['#ff8a2a', '#ffb52e', '#ffd84a'][i % 3], x + (r() - 0.5) * 0.3, y + 0.42, z + (r() - 0.5) * 0.3, 0, 0, 0, 0);
      const px = x + 3, pz = z + 1.7, py = G(px, pz); tube(0.04, 0.05, 2.7, 6, '#f3ead6', px, py + 1.3, pz, 0.12); for (let i = 0; i < 10; i++) put(new THREE.ConeGeometry(1.5, 0.62, 1, 1, true, i / 10 * 6.2832, 0.6283), i % 2 ? '#fff6e4' : '#ff6a55', px, py + 2.55, pz + 0.16, 0.12, 0, 0, 0.03); box(0.9, 0.04, 1.7, '#5bb5d6', px - 0.2, py + 0.03, pz - 0.2, 0, 0.3); box(0.9, 0.045, 0.28, '#fff6e4', px - 0.02, py + 0.032, pz + 0.38, 0, 0.3);
      done(); }
    { const z = -81.2; for (let x = bankL(z) + 0.8, i = 0; x < bankR(z) - 0.6; x += 1.3, i++) { put(new THREE.SphereGeometry(0.19, 7, 5), i % 2 ? '#fff6e4' : '#ff5a48', x, 0.05, z, 0, 0, 0, 0.03); } beam(V3(bankL(z), 0.05, z), V3(bankR(z), 0.05, z), 0.03, '#e6d3a4'); done(); }
    { // the pavilion on the far bank: a landmark from everywhere on the water
      const { x, z } = PAVILION, y = 1.6; for (const a of [-1, 1]) for (const b of [-1, 1]) { tube(0.10, 0.12, 2.9, 8, '#fff6e4', x + a * 1.75, y + 1.4, z + b * 1.75); stone(0.42, 0.3, 0.42, '#d9c5a2', x + a * 1.75, y + 0.1, z + b * 1.75); } for (const s of [-1, 1]) { box(3.9, 0.18, 0.16, '#f3ead6', x, y + 2.85, z + s * 1.75); box(0.16, 0.18, 3.9, '#f3ead6', x + s * 1.75, y + 2.85, z); }
      for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) { const a = [2.75, 1.95, 1.1][k], b = [1.85, 1.0, 0.12][k]; put(new THREE.CylinderGeometry(b, a, 0.72, 1, 1, true, i / 8 * 6.2832 + 0.39, 0.7854), of(['#3f7fd0', '#4a8bdc', '#356fbe']), x, y + 3.2 + k * 0.66, z, 0, 0, 0, 0.08); } tube(0.05, 0.05, 0.9, 6, '#e8c25a', x, y + 5.2, z); ball(0.14, '#e8c25a', x, y + 5.65, z);
      for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) if (Math.hypot(i - 3.5, k * 2 - 3) < 4.4) stone(0.5, 0.12, 0.98, of(['#cdb996', '#d9c8a8', '#bba684']), x - 1.75 + i * 0.5, y - 0.02, z - 1.5 + k * 1.0);
      done([room(x, z, 3, 3, y + 3.1)]); }
    { // flag poles that lead round the head of the river
      FLAGS.forEach(([x, z], k) => { const y = G(x, z); tube(0.04, 0.06, 3.4, 6, '#f3ead6', x, y + 1.6, z); ball(0.08, '#e8c25a', x, y + 3.35, z); for (let i = 0; i < 4; i++) box(0.30, 0.52 - i * 0.09, 0.02, [['#ff6a55', '#ffd23f', '#4a8bdc'][k % 3], '#fff6e4'][i % 2], x + 0.18 + i * 0.29, y + 2.95 - i * 0.04, z + 0.05 * Math.sin(i * 1.4), 0, 0.12 * Math.cos(i * 1.4), 0, 0.03); }); done(); }
    { // lantern posts where a camp can be seen whole and nobody wakes yet
      for (const [x, z] of LAMPS) { const y = G(x, z); box(0.11, 1.9, 0.11, '#8d6844', x, y + 0.9, z); box(0.55, 0.08, 0.08, '#8d6844', x + 0.2, y + 1.8, z); box(0.20, 0.28, 0.20, '#ffe08a', x + 0.4, y + 1.52, z, 0, 0, 0, 0); box(0.27, 0.06, 0.27, '#3b3f4a', x + 0.4, y + 1.70, z); box(0.27, 0.05, 0.27, '#3b3f4a', x + 0.4, y + 1.36, z); box(0.62, 0.2, 0.05, '#e2574a', x + 0.05, y + 1.1, z + 0.08, 0, 0.1, 0.05); }
      done(); }
    { // the tyre on its rope, hung from a bough: it swings, and more when a dog runs into it. Its own zero is where the rope is tied
      tube(0.022, 0.022, 3.6, 5, '#e6d3a4', 0, -1.8, 0); put(new THREE.TorusGeometry(0.40, 0.14, 7, 14), '#3c4250', 0, -3.95, 0, 0, 0.6); tube(0.17, 0.17, 0.12, 6, '#e6d3a4', 0, -3.52, 0, 0, 0, 1.57); done([], { x: OAK.x + 2.6, y: G(OAK.x, OAK.z) + 4.75, z: OAK.z + 1.6, a: 0.16, v: 0 }); }
    const rock = new THREE.TextureLoader().load(import.meta.env.BASE_URL + 'bake/rock.webp'); rock.wrapS = rock.wrapT = THREE.RepeatWrapping;
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, userData: { parts: true } });
    mat.onBeforeCompile = (sh) => { sh.uniforms.uRock = { value: rock };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; ${PART_VERT}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nmat4 at_ = modelMatrix*batchingMatrix; transformed = fold(transformed, at_); vW = (at_*vec4(transformed, 1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uRock; varying float vBig; varying vec3 vW;').replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 k = texture2D(uRock, vec2(vW.x + vW.z, vW.y)*0.55).rgb, j = texture2D(uRock, vec2(vW.x - vW.z, vW.y*0.7 + vW.x*0.5)*1.9).rgb; diffuseColor.rgb *= 0.62 + 0.42*k.r + 0.34*j.r; }')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*vec3(0.10, 0.12, 0.17);'); }; // worn, brushed colors; sky light in the shade
    const all = new THREE.BatchedMesh(made.length, made.reduce((n, q) => n + q.g.attributes.position.count, 0), made.reduce((n, q) => n + q.g.index.count, 0), mat), swing = [];
    for (const { g, live } of made) { const i = all.addInstance(all.addGeometry(g)); all.setMatrixAt(i, live ? M.makeTranslation(live.x, live.y, live.z) : M.identity()); if (live) swing.push([i, live]); }
    all.sortObjects = false; all.castShadow = all.receiveShadow = true; all.name = 'places'; scene.add(all);

    { // the paths: ribbons of the same ground, sandy in the middle, green at the rim
      const P = [], Gr = [], I = [], N = [], cols = [-1.55, -1, -0.45, 0.45, 1, 1.55], lift = [-0.05, 0.02, 0.035, 0.035, 0.02, -0.05];
      LINES.forEach(({ w, at }, k) => { const o = P.length / 3; at.forEach((p, i) => { const a = at[Math.max(i - 1, 0)], b = at[Math.min(i + 1, at.length - 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = (b.z - a.z) / l, nz = -(b.x - a.x) / l;
        cols.forEach((u, j) => { const e = w * u * (1 + 0.16 * Math.sin(i * 1.3 + j * 2 + k)), x = p.x + nx * e, z = p.z + nz * e; P.push(x, ground(x, z) + lift[j], z); N.push(0, 1, 0); Gr.push(j === 0 || j === 5 || ((i === 0 || i === at.length - 1) && k !== 5) ? 1 : j === 1 || j === 4 ? 0.55 : 0); if (i && j) { const q = o + i * 6 + j; I.push(q - 7, q - 1, q - 6, q - 1, q, q - 6); } }); }); });
      const g = new THREE.BufferGeometry().setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('green', new THREE.Float32BufferAttribute(Gr, 1)); const m = new THREE.Mesh(g, bed); m.name = 'ground'; m.receiveShadow = true; m.renderOrder = 1; m.layers.set(1); scene.add(m); }

    sunflowers(scene, G);
    plant(scene, G);
    return (t, dt) => { for (const [i, q] of swing) { // the tyre
      q.v += (-9.8 / 3.9 * Math.sin(q.a) - q.v * 0.12 + 0.05 * Math.sin(t * 1.6)) * dt; for (const d of brush.value) if (Math.abs(d.x - q.x) < 0.8 && Math.abs(d.y - q.z - Math.sin(-q.a) * 3.9) < 0.6 && Math.hypot(d.z - d.x, d.w - d.y) > 0.05) q.v -= Math.sign(d.y - d.w || 1) * 5 * dt;
      q.v = THREE.MathUtils.clamp(q.v, -2, 2); q.a = THREE.MathUtils.clamp(q.a + q.v * dt, -0.8, 0.8); all.setMatrixAt(i, M.makeRotationX(q.a).setPosition(q.x, q.y, q.z)); } };
  }

  /** Six rows of sunflowers, taller than the dogs, all facing the sun. One draw call; they bend for a dog and stoop where they would hide it. */
  function sunflowers(scene, ground) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const q = cv.getContext('2d'), r = seeded(17), leaf = (x, y, a, l, w, col) => { q.save(); q.translate(x, y); q.rotate(a); q.fillStyle = col; q.beginPath(); q.moveTo(0, 0); q.quadraticCurveTo(l * 0.45, -w, l, 0); q.quadraticCurveTo(l * 0.45, w, 0, 0); q.fill(); q.restore(); };
    for (const [n, far, col] of [[17, 62, ['#f59a12', '#f2a81c', '#ea8a0c']], [15, 55, ['#ffc92a', '#ffd84a', '#ffbf1f']]]) for (let i = 0; i < n; i++) leaf(64, 64, i / n * 6.2832 + r() * 0.2, far * (0.88 + r() * 0.12), 9, col[(r() * 3) | 0]);
    for (const [R, col] of [[26, '#5a2f12'], [22, '#7a431a'], [13, '#4a260f']]) { q.fillStyle = col; q.beginPath(); q.arc(64, 64, R, 0, 6.2832); q.fill(); } for (let i = 0; i < 120; i++) { const R = Math.sqrt(i / 120) * 24, a = i * 2.4; q.fillStyle = i % 3 ? '#a8662a' : '#e0a040'; q.fillRect(64 + Math.cos(a) * R, 64 + Math.sin(a) * R, 1.8, 1.8); }
    leaf(132, 64, 0, 120, 58, '#4f8f2c'); leaf(132, 64, 0, 120, 48, '#6fae38'); q.strokeStyle = '#a9cf62'; q.lineWidth = 2.5; q.beginPath(); q.moveTo(132, 64); q.lineTo(246, 64); for (let i = 1; i < 6; i++) for (const s of [-1, 1]) { q.moveTo(132 + i * 17, 64); q.lineTo(148 + i * 17, 64 + s * (24 - Math.abs(i - 3) * 5)); } q.stroke();
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const P = [], U = [], N = [], I = [], quad = (pts, uv, n) => { const o = P.length / 3; pts.forEach((p, i) => { P.push(...p); U.push(...uv[i]); N.push(...n); }); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    const S = 0.34, y = 1.42, sq = [[0, 0], [0.5, 0], [0.5, 1], [0, 1]]; quad([[-S, y - S * 0.9, 0.02], [S, y - S * 0.9, 0.02], [S, y + S * 0.78, 0.12 - 0.34 * S], [-S, y + S * 0.78, 0.12 - 0.34 * S]], sq, [0, 0.45, 0.9]); // the head looks up a little
    for (const a of [0, 1.57]) quad([[-0.02 * Math.cos(a), 0, -0.02 * Math.sin(a)], [0.02 * Math.cos(a), 0, 0.02 * Math.sin(a)], [0.014 * Math.cos(a), y, 0.014 * Math.sin(a)], [-0.014 * Math.cos(a), y, -0.014 * Math.sin(a)]], [[0.72, 0.42], [0.74, 0.42], [0.74, 0.44], [0.72, 0.44]], [0, 0.7, 0.7]);
    for (const [h, a, l] of [[0.35, 0.4, 0.42], [0.55, 2.6, 0.40], [0.78, 4.6, 0.36], [0.98, 1.3, 0.30], [0.2, 5.4, 0.34]]) { const c = Math.cos(a), s = Math.sin(a), w = l * 0.42; quad([[-s * w, h, c * w], [s * w, h, -c * w], [c * l + s * w, h + 0.06, s * l - c * w], [c * l - s * w, h + 0.06, s * l + c * w]], [[0.515, 1], [0.515, 0], [0.985, 0], [0.985, 1]], [0, 1, 0]); }
    const g = new THREE.BufferGeometry().setIndex(I); for (const [k, a, n] of [['position', P, 3], ['uv', U, 2], ['normal', N, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    const mat = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, alphaTest: 0.5 }); mat.userData.sees = true;
    mat.onBeforeCompile = (sh) => { sightUniforms(sh); sh.uniforms.uBrush = brush; sh.uniforms.uWindT = wind;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nuniform float uWindT; ${SIGHT_VERT} ${BRUSH_GLSL}`).replace('#include <begin_vertex>', `vec3 transformed = position, ip = (modelMatrix*instanceMatrix*vec4(0., 0., 0., 1.)).xyz; float s_ = length(instanceMatrix[1].xyz), h_ = position.y/1.42;
        transformed *= smoothstep(1.0, 2.0, distance(ip + vec3(0., clamp(cameraPosition.y - ip.y, 0., 1.7), 0.), cameraPosition)); transformed.y *= stoop(ip, 1.75*s_);
        vec3 b = brushed(ip.xz, 1.5*s_)*h_*h_; b.xy = b.xy*1.3 + 0.05*h_*h_*vec2(sin(uWindT*1.6 + ip.x*0.7 + ip.z*0.5), cos(uWindT*1.3 + ip.z*0.8)); transformed += vec3(b.x, -b.z*h_, b.y)*mat3(instanceMatrix)/s_;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*vec3(0.24, 0.24, 0.26);'); };
    const at = []; for (const dx of [-5.9, -4.4, -2.9, 2.6, 4.1, 5.6]) for (let dz = -6; dz < 6; dz += 0.52) if (Math.abs(dz) > 0.6 || Math.abs(dx) > 5) at.push([FIELD.x + dx + (r() - 0.5) * 0.3, FIELD.z + dz + (r() - 0.5) * 0.2]);
    const im = new THREE.InstancedMesh(g, mat, at.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = V3(0, 1, 0);
    at.forEach(([x, z], i) => { im.setMatrixAt(i, M.compose(V3(x, ground(x, z) - 0.03, z), Q.setFromAxisAngle(up, 0.25 + (r() - 0.5) * 0.9), V3(1, 1, 1).multiplyScalar(0.88 + r() * 0.34))); im.setColorAt(i, new THREE.Color().setScalar(0.82 + r() * 0.3)); });
    im.computeBoundingSphere(); im.castShadow = im.receiveShadow = true; im.name = 'sunflowers'; im.layers.set(1); scene.add(im);
  }

  /** Flowers for the new ground: the strip behind the old meadow, the banks of the stream, the garden beds; then the far bank. */
  function plant(scene, ground) {
    const green = new THREE.Color('#5fa03a'), tone = () => green, g = GARDEN, bedOf = (x, z) => { const a = Math.abs(x + 27.8), b = Math.abs(z + 74); return Math.abs(a - 4.15) < 1.4 && Math.abs(b - 4.4) < 1.4; }, r2 = seeded(311);
    const beds = [[-1, -1, 2, 0.7], [1, -1, 1, 0.2], [-1, 1, 3, 0.5], [1, 1, 2, 0.5]].flatMap(([a, b, cell, hue]) => Array.from({ length: 34 }, (_, i) => ({ kind: i < 5 ? ['cosmos', 'daisy', 'cosmos', 'hibiscus', 'daisy'][i] : 'clump', x: -27.8 + a * 4.15 + (r2() - 0.5) * 2.0, z: -74 + b * 4.4 + (r2() - 0.5) * 1.9, s: (i < 5 ? 0.9 : 0.42) + r2() * 0.35, cell, hue })));
    plantMeadow(scene, { long: 18, z0: -81, z1: 45, ground, tone, floor: 0.12, rootShade: true, full: 9, own: true, wild: true, middle: true, r: seeded(301), extra: beds, counts: { clump: 460, cosmos: 0, hibiscus: 0, daisy: 0 }, where: (kind, z, r) => {
      const x = Math.min(bankL(z) - 0.6, lerp(edge(z) + 0.1, bankL(z) - (z < -68 ? 0.4 : Math.abs(z + 31) < 4 ? 4 : 15), r())), t = r(), q = drifts(x, z, r); if (z > 44.5 || onWay(x, z, 0.05)) return null;
      if (x < g.x1 + 0.4 && z < g.z1 + 0.4) return bedOf(x, z) ? null : kind === 'clump' && t < 0.5 && !(Math.abs(x + 33) < 0.9 && Math.abs(z + 74) < 1.3) ? { x, z, s: 0.24 + t * 0.3, cell: 6 } : null;
      if (Math.abs(x - FIELD.x) < 6.7 && Math.abs(z - FIELD.z) < 6.6) return kind === 'clump' && t < 0.6 ? { x, z, s: 0.24 + t * 0.35, cell: t < 0.12 ? 3 : 6, hue: 0.9 } : null;
      return kind === 'clump' ? { x, z, s: q.s * (x < edge(z) + 1.2 ? 1.35 : 1), cell: q.cell, hue: q.hue } : null; } }); // real blooms only in the beds: every kind is a draw call
    plantMeadow(scene, { long: 16, z0: 18, z1: 49, ground, tone, floor: 0.75, rootShade: true, full: 9, own: true, wild: true, middle: true, r: seeded(307), counts: { clump: 410, cosmos: 0 }, where: (kind, z, r) => {
      const x = lerp(bankR(z) + 0.5, BOUNDS.x1 + 0.6, r()), t = r(), q = drifts(x, z, r); if (z < 18.8 || onWay(x, z, 0.05) || near(x, z, PAVILION.x, PAVILION.z, 2.5) || near(x, z, FIRE.x, FIRE.z, 1.6) || near(x, z, FIRE.x + 3, FIRE.z + 1.6, 1.4)) return null; return kind === 'clump' ? { x, z, ...q } : null; } });
  }

  /** Walls, rocks and boats of river.glb: called inside river.js's own placeProps, so they cost no draw call. */
  function props(add, ground, dry) { // dry: the ground without the stream, for the feet of the walls
    const r = seeded(223), g = GARDEN; let n = 0;
    const wall = (ax, az, bx, bz, h = 1) => { const l = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.round(l / 8)); for (let i = 0; i < k; i++) { const x = lerp(ax, bx, i / k), z = lerp(az, bz, i / k), y = Math.min(dry(x, z), dry(lerp(ax, bx, (i + 1) / k), lerp(az, bz, (i + 1) / k))); add(n++ % 2 ? 'wall1' : 'wall0', x, y - 0.05, z, { turn: Math.atan2(az - bz, bx - ax), s: [l / k / 7.98, h, 1.3], c: WARM, big: true }); } }; // its ivy hangs on the left side of the line a-b
    for (let z = 54; z > -81; z -= 7.5) { const b = Math.max(z - 7.5, -81.4); if (z - 7.5 < -31 && z > -31) { wall(edge(z) - 0.75, z, edge(-29) - 0.75, -29.4); wall(edge(-33) - 0.75, -32.9, edge(b) - 0.75, b); } else wall(edge(z) - 0.75, z, edge(b) - 0.75, b); }
    wall(-35.8, -81.4, -19.4, -81.4, 1.15); wall(-16.7, -81.4, bankL(-81) + 0.4, -81.4, 1.15); // the end of the path
    wall(g.x0, g.z1, g.gate - 1.4, g.z1, 0.75); wall(g.gate + 1.4, g.z1, g.x1, g.z1, 0.75); wall(g.x1, g.side + 1.4, g.x1, g.z1, 0.75); wall(g.x1, g.z0, g.x1, g.side - 1.4, 0.75); // ivy outside
    wall(BOUNDS.x1 + 0.7, 18.6, BOUNDS.x1 + 0.7, 54); wall(bankR(18.6) + 0.2, 18.7, BOUNDS.x1 + 0.7, 18.7);
    wall(BOUNDS.x1 + 0.7, 53.9, -36, 53.9, 0.62); // before the hedge at the head of the river
    const rocks = (list) => { for (const [x, z, s] of list) add('rock' + (n++ % 5), x, ground(x, z) - 0.05, z, { turn: r() * 6.28, tilt: (r() - 0.5) * 0.2, s: [s * 1.2, s, s * 1.1], c: WOOD, big: true }); };
    rocks([[-35.2, -29.2, 1], [-35.4, -32.9, 1.1], [-34.6, -28.7, 0.5]]); // where the stream comes out from under the wall
    for (let i = 0; i < 34; i++) { const x = -34.6 + i * 0.54, s = 0.14 + r() * 0.26, side = i % 2 ? 1 : -1, z = streamZ(x) + side * (1.0 + r() * 0.9); if (DECKS.every((q) => Math.abs(x - q.x) > q.u + 0.7)) rocks([[x, z, s]]); }
    add('boat', 27, ground(27, 41.6) + 0.12, 41.6, { turn: 0.6, tilt: 0.1, c: WOOD, big: true }); // pulled up on the far beach
  }

  return {
    BOUNDS, OAK, ORCHARD, trunks, shelf, brook, soft, onDeck, shut, farShut, bare, onWay, build, props,
    /** The trees that belong to a place, for river.js's nearTrees: the oak of the swing and the orchard. */
    trees: (ground) => [{ p: V3(OAK.x, ground(OAK.x, OAK.z) - 0.1, OAK.z), h: 14, turn: 0.4, kind: 0 }, ...ORCHARD.map(([x, z], i) => ({ p: V3(x, ground(x, z) - 0.08, z), h: 5, turn: i * 1.3, kind: 1 }))],
    /** A friend finds the gates of the garden when the player is on the other side of its wall. */
    way(p, to) { const g = GARDEN, inside = (q) => q.x < g.x1 && q.z < g.z1; if (inside(p) === inside(to) || p.x > 0 || to.x > 0) return; const from = inside(p) ? to : p, north = from.z > g.z1 - 1 && from.x < g.x1 + 1, s = inside(p) ? 1.2 : -1.2; if (north) { const lined = Math.abs(p.x - g.gate) < 0.6; to.set(g.gate, to.y, g.z1 + (lined ? s : -s)); } else { const lined = Math.abs(p.z - g.side) < 0.6; to.set(g.x1 + (lined ? s : -s), to.y, g.side); } },
    treats: [[-30.6, 36.6], [-31.6, 9], [STONE.x, DECKS[0].z], [-25.2, -55.4], [-11.6, -59.4], [-32, -78.4], [35.4, 47.2], [33, 26]].map(([x, z]) => ({ x, z })),
    places: [['Swing Oak', -25.5, 35, 5], ['Sunflower Field', -27, -4, 6.5], ['Old Stone Bridge', STONE.x, DECKS[0].z, 4], ['Apple Orchard', -27, -51, 6], ['Fishing Hut', -14.5, -59.4, 4.5], ['Rose Garden', -27.8, -71.5, 5], ['Far Shore Camp', 30, 44, 6], ['Blue Pavilion', 33, 26, 5]].map(([name, x, z, r]) => ({ name, x, z, r })),
    things: {
      digs: [[-19.6, 42], [-31.8, 5.6], [-33, -24.6], [-32.8, -43.4], [-24.6, -63.6], [35.6, 34]].map(([x, z]) => ({ x, z })),
      piles: [[-19.8, 25.6], [-31.8, 27], [-22, 18], [-32.2, 16], [-24, -22], [-33, -37], [-25, -44], [-32, -60], [9.4, 52], [35.4, 21.6]].map(([x, z]) => ({ x, z })),
      race: { gates: [[-26, 20], [-27, 12], [-28, 3], [-28, -5], [-27.6, -13], [-29.2, -21.5], [-30.2, -27.4], [-30.8, -36.5], [-30, -48]].map(([x, z]) => ({ x, z })), time: 30 },
      flock: { home: { x: 24.4, z: 44.4 }, at: [[33.6, 41.4], [35.6, 44], [29, 50.6], [21, 51.4], [14.6, 51.9]].map(([x, z]) => ({ x, z })) },
      birds: [[-21, 45.5], [-17, -72], [-13.5, 37], [-27.5, 6.5], [-30, -76.5], [-28, 39], [-21, -60], [32.5, 50], [-18, -8.5], [-28.5, -24.5], [-31.5, -51], [-15.5, 13.5], [-13.5, 29]].map(([x, z]) => ({ x, z })),
      rabbits: [[-28, -8.5], [34, 36], [-14.5, 49.5], [-30.5, 48.5]].map(([x, z]) => ({ x, z })),
    },
  };
}
/** Safe spots: from here a camp can be seen whole, and it does not wake (it wakes at 9 m, see combat.js). */
export const LAMPS = [[-19.2, 15.6], [-18.4, -7.2], [-20.2, -52.6]];
const FLAGS = [[-13.4, 44.6], [0.6, 52.6], [12.2, 52.6], [22, 51.6]];
