// The wider creek (summer look): a mill meadow with a pond to the south, a sea meadow to the north-east and a picnic meadow to the west,
// the named places in them, and what closes them off: hedge, fence, cliff, gate. creek.js asks here for the shape of the land and calls build().
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { THREE, seeded } from '../../world.js';
import { beds, glade, leafMass, mixedTreeline, nearTrees, plantMeadow } from '../../flora.js';
import { placeProps } from '../../props.js';

const { smoothstep, lerp, clamp } = THREE.MathUtils, V = (x, y, z) => new THREE.Vector3(x, y, z);
export const cx = (z) => 7 * Math.sin(z * 0.045) + 2 * Math.sin(z * 0.13);   // creek centerline
export const pathX = (z) => cx(z) - 11 + Math.sin(z * 0.08) * 1.5;

const POND = { x: 2, z: 80 }, BRIDGE = { x: cx(47), z: 47, half: 7, wide: 0.95 }, DAM = 59.5, MILL = { x: cx(66) + 9, z: 66 }, KNOLL = { x: 32, z: -35 }, PICNIC = { x: -33, z: 24 };
const LOG = { x: -17.5, z: 11.4, turn: Math.atan2(-16, 5), half: 2.3 }, GATE = { x: pathX(90), z: 90 };
export const places = [
  { name: 'Footbridge', x: BRIDGE.x, z: BRIDGE.z, r: 5 }, { name: 'Beaver Dam', x: cx(DAM), z: DAM, r: 6 }, { name: 'Old Mill', x: MILL.x, z: MILL.z, r: 10 }, { name: 'Duck Island', x: POND.x, z: POND.z, r: 5 },
  { name: 'Hollow Log', x: LOG.x, z: LOG.z, r: 3.5 }, { name: 'Picnic Meadow', x: PICNIC.x, z: PICNIC.z, r: 7 }, { name: 'Lookout Rock', x: KNOLL.x, z: KNOLL.z, r: 5 }];

// ---- the land ----
const seg = (x, z, [a, b], [c, d]) => { const u = c - a, v = d - b, k = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1); return Math.hypot(x - a - u * k, z - b - v * k); };
const TRAIL = [[-10, 9], [-26, 14]], NECK = [[-32, 36], [-20, 54]], PASS = [[24, 28], [23, 48]];
const lobe = (x, z) => Math.max((1 - Math.hypot((x - 2) / 33, (z - 67) / 29)) * 29, (1 - Math.hypot((x - 24) / 18, (z + 28) / 19)) * 18, (1 - Math.hypot((x - 25) / 13, (z - 12) / 20)) * 13, 3 - seg(x, z, ...PASS), 6 - seg(x, z, [25, -2], [25, -14]), (1 - Math.hypot((x + 32) / 10, (z - 24) / 17)) * 10, 1.8 - seg(x, z, ...TRAIL), 4 - seg(x, z, ...NECK));
/** Metres from (x, z) to the nearest edge of the land a dog can walk; below 0 outside. */
export const open = (x, z) => Math.min(Math.max(Math.min(15.2 - Math.abs(x - cx(z)), 46 - z), lobe(x, z)), z + 49.4);
/** How far from the middle of the creek a point counts as; south of the first bridge the creek runs out of a round pond. */
export const across = (x, z) => (z < 38 ? Math.abs(x - cx(z)) : Math.min(Math.abs(x - cx(z)) + 16 * smoothstep(z, 72, 80), Math.max(Math.hypot(x - POND.x, z - POND.z) - 6, 0)));
/** What the places do to the ground h: the pond's depth and its island, the beaver dam, the lookout's knoll, the far rim. */
export function shape(x, z, h) {
  if (z > 60) { const r = Math.hypot(x - POND.x, z - POND.z); h -= 0.5 * smoothstep(9 - r, 0, 4); h = Math.max(h, lerp(-1.2, 0.62, smoothstep(5.6 - r + 0.3 * Math.sin(x * 2 + z), 0, 3.4))); }
  if (Math.abs(z - DAM) < 5) h = Math.max(h, -0.75 + (1.2 - 0.02 * Math.abs(x - cx(DAM))) * Math.exp(-(((z - DAM - 0.03 * (x - cx(DAM)) ** 2) / 1.35) ** 2)));
  return h + 2.7 * smoothstep(9 - Math.hypot(x - KNOLL.x, z - KNOLL.z), 0, 7) - (z > 36 ? 6 * smoothstep(-open(x, z), 4, 12) + 14 * smoothstep(z, 103, 118) : 0); // behind the hedge the land falls away: no bare lawn beyond it
}
/** Where a dog stands: on the bridge, on the steps and the deck of the mill, or on the ground h. */
export function footing(x, z, h) {
  const b = (x - BRIDGE.x) / BRIDGE.half; if (Math.abs(b) < 1 && Math.abs(z - BRIDGE.z) < BRIDGE.wide) return Math.max(h, deck(b));
  const u = x - MILL.x, v = Math.abs(z - MILL.z); return u > -3.3 && u < 0.6 && v < 4.3 ? Math.max(h, 1.46) : u > -5.4 && u <= -3.3 && v < 1.15 ? Math.max(h, lerp(-0.45, 1.46, (u + 5.4) / 2.1)) : u > -6.6 && u <= -5.4 && v < 1.15 ? Math.max(h, lerp(-1, -0.45, (u + 6.6) / 1.2)) : h; // a sunken step leads up to the first one
}
const deck = (b) => 0.66 + 0.6 * (1 - b * b);
const TRUNKS = [], BOXES = []; // [x, z, radius]; [x, z, turn, half x, half z]
const inBox = (x, z, [a, b, q, u, v]) => { const c = Math.cos(q), s = Math.sin(q), i = x - a, j = z - b; return Math.abs(i * c - j * s) < u && Math.abs(i * s + j * c) < v; };
/** True where something solid stands: rails, walls, trunks, the sides of the hollow log. */
export function solid(x, z) {
  if (Math.abs(x - BRIDGE.x) < BRIDGE.half - 0.4 && Math.abs(Math.abs(z - BRIDGE.z) - 1) < 0.18) return true;
  const u = x - MILL.x, w = z - MILL.z, v = Math.abs(w); // rails, barrels, the house, the wheel (as the boathouse in pool.js)
  if ((u > -3.7 && u < -2.9 && v > 0.95 && v < 4.6) || (u > -3.7 && u < -1 && v > 3.9 && v < 4.7) || (u > -5.4 && u < -3.3 && v > 0.95 && v < 1.4) || (u > -2.8 && u < -1.3 && w < -3 && v < 4.7) || (Math.abs(u) < 0.5 && w > 0 && v > 3.1 && v < 4.1) || (u > 0.4 && u < 6.9 && v < 4.5) || (u > -5.6 && u < -3.6 && w > -4.7 && w < -1.3)) return true;
  return BOXES.some((b) => inBox(x, z, b)) || TRUNKS.some(([a, b, r]) => Math.hypot(x - a, z - b) < r);
}
for (const e of [-1, 1]) BOXES.push([LOG.x + Math.cos(LOG.turn) * e * 1.25, LOG.z - Math.sin(LOG.turn) * e * 1.25, LOG.turn, 0.68, LOG.half]);
/** The tall trees of the first view, right of the creek: they were far cards; now a dog can walk round them. */
export const grove = (base) => [[15.2, -15.6, 12, 0], [18.8, -14.4, 8, 4], [21.4, -19, 9.5, 4], [18, -20.4, 7, 4]].map(([x, z, h, kind]) => { trunk(x, z); return { p: V(x, base(x, z) - 0.1, z), h, turn: x, k: 0.95, kind }; });
export const trunk = (x, z, r = 0.6) => TRUNKS.push([x, z, r]);

// ---- the ways: a loop over the bridge and the island, a ring round the sea meadow, and the way through the log to the picnic and back ----
const WAY = [[-6.8, 8], [-26, 14], [-30, 34], [-19, 51], [-6.4, 55.5]], LOOP = [BRIDGE.x, 64, 17], RING = [20, -27, 14], F = (n) => n.toFixed(2);
/** Metres to the middle line of the nearest side way. */
export function sideway(x, z) {
  let k = Math.abs(Math.hypot(x - RING[0], z - RING[1]) - RING[2]); if (x < pathX(z)) for (let i = 0; i < WAY.length - 1; i++) k = Math.min(k, seg(x, z, WAY[i], WAY[i + 1]));
  else if (z > 40) k = Math.min(k, Math.abs(Math.cbrt((Math.abs(x - LOOP[0]) / LOOP[2]) ** 3 + (Math.abs(z - LOOP[1]) / LOOP[2]) ** 3) - 1) * LOOP[2]);
  return k;
}
/** The same for the ground shader: takes `side` (metres to the main path) and q = xz. */
export const WAYS = `{ float k = side; if (q.x > 2. && q.y < -8.) k = length(q - vec2(${RING.slice(0, 2).map(F)})) - ${F(RING[2])};
      else if (side > 0. && q.y > 40.) { vec2 u = abs(q - vec2(${F(LOOP[0])}, ${F(LOOP[1])}))/${F(LOOP[2])}; k = (pow(u.x*u.x*u.x + u.y*u.y*u.y, 0.33333) - 1.)*${F(LOOP[2])}; }
      else if (side < 0. && q.y > 4.) { ${WAY.slice(0, -1).map((a, i) => { const b = WAY[i + 1], u = b[0] - a[0], v = b[1] - a[1]; return `{ vec2 a = q - vec2(${a.map(F)}), d = vec2(${F(u)}, ${F(v)}); k = min(abs(k), length(a - d*clamp(dot(a, d)/${F(u * u + v * v)}, 0., 1.))); }`; }).join(' ')} }
      if (abs(k) < abs(side)) side = k; }`;

/** Limestone for creek.js to lay: the banks of the new water, the stepping stones to the island and over to the sea meadow, the top of the lookout. */
export function stones(slab, base) {
  const r = seeded(83), at = (x, z, w, top) => slab(x, z, w, w * (0.75 + r() * 0.2), top, r() * 3);
  for (let z = 41; z < 72; z += 2.6 + r() * 3) if (Math.abs(z - BRIDGE.z) > 2.5 && Math.abs(z - DAM) > 3) { at(cx(z) - 5 - r(), z, 0.9 + r() * 1.4, 0.24 + r() * 0.25); if (z < MILL.z - 7) at(cx(z) + 5.2 + r(), z + 1, 1.4 + r() * 1.6, 0.35 + r() * 0.4); if (r() < 0.6 && z < 57) at(cx(z) + (r() - 0.5) * 4, z + 1, 1 + r(), 0.1 + r() * 0.12); }
  for (let a = 0.3; a < 6.2; a += 0.42 + r() * 0.3) { const x = POND.x + Math.sin(a) * 11.4, z = POND.z + Math.cos(a) * 11.4; if (Math.abs(z - 80.5) > 2.5 && z > 72) at(x, z, 1 + r() * 1.5, 0.2 + r() * 0.35); }
  for (const e of [-1, 1]) for (let x = 3.6; x < 11.8; x += 1.3) slab(POND.x + e * x, 80.6 + 0.25 * Math.sin(x * 2.3), 1.62, 1.5, 0.13 + 0.03 * Math.sin(x * 5), 0.25 * Math.sin(x * 7));
  for (const [x, z, w] of [[31, -36.6, 2.6], [33.2, -36.2, 2.4], [32.2, -34.2, 2.2]]) slab(x, z, w, w * 0.85, base(x, z) + 0.08, x);
}

export const marks = [{ kind: 'cone', x: pathX(57) + 0.9, z: 57 }, { kind: 'hydrant', x: pathX(84) + 0.9, z: 84 }], poops = [{ x: 22.4, z: 58 }];
/** A place for a treat: 5 in the old valley, the rest over the new ground. */
export const treatSpot = (() => { const spots = [[21, -20], [33, -31], [37, -20], [24, -42], [-34, 14], [-30, 30], [14, 47], [24, 70], [2, 83], [-14, 66], [-24, 60]]; let i = -5; return (r) => { const s = i++ >= 0 && spots[i - 1]; if (s) return { x: s[0], z: s[1] }; const z = -45 + r() * 80; return { x: cx(z) + (r() - 0.5) * 22, z }; }; })();
export const things = {
  digs: [{ x: 27, z: -22 }, { x: 8.5, z: -32 }, { x: -11, z: -12 }, { x: 33, z: 5 }, { x: -20, z: 68 }, { x: 13, z: 88 }],
  piles: [{ x: 15, z: -12 }, { x: 36, z: -26 }, { x: 24, z: -40 }, { x: 13, z: 14 }, { x: 24, z: 2 }, { x: 31, z: 14 }, { x: 24.5, z: 24 }, { x: -21, z: 47 }, { x: 17, z: 51 }, { x: 28, z: 74 }],
  race: { gates: [[-9, 60], [-15, 54], [-23, 57], [-27, 65], [-24, 74], [-17, 79], [-13, 72], [-14, 64]].map(([x, z]) => ({ x, z })), time: 30 },
  flock: { home: { x: 15, z: 80 }, at: [{ x: 22, z: 84 }, { x: 25, z: 76 }, { x: 18, z: 88 }, { x: 28, z: 68 }, { x: 24.5, z: 54 }] },
  birds: [[-2.1, 38], [-23.6, 67], [-31.6, 33.5], [10.4, -28.5], [28.4, -14.5], [26.4, 60.5], [9.4, 1.5], [-10.1, 70.5], [2.9, -18.5], [7.4, 92], [11.9, -37], [-7.1, 92], [-13.1, -13.5], [-36.6, 25.5], [-20.1, 56], [20.9, 87], [12.4, 35.5], [-24.6, 24.5], [-7.1, 30]].map(([x, z]) => ({ x, z })),
  rabbits: [[-31.1, 15], [19.9, 36.5], [22.4, -26.5], [-8.6, 47], [-23.1, 77], [31.9, -0.5], [2.9, -33]].map(([x, z]) => ({ x, z })),
};

// ---- woodwork: round sticks and boards that wear the drawn bark ----
const Y = V(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), ONE = V(1, 1, 1);
function dress(g, along, strips, tone) { // aBark: metres along the grain, strips round it
  const U = g.attributes.uv, P = g.attributes.position, b = []; for (let i = 0; i < P.count; i++) b.push(U.getY(i) * along + tone * 9, U.getX(i) * strips + tone * 5);
  g.setAttribute('aBark', new THREE.Float32BufferAttribute(b, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.count * 3).map((_, i) => tone * [1, 0.94, 0.84][i % 3]), 3)); g.deleteAttribute('uv'); return g;
}
const stick = (a, b, r0, r1 = r0, tone = 1, n = 7) => { const l = a.distanceTo(b); return dress(new THREE.CylinderGeometry(r1, r0, l, n, 1), l, Math.max(1, Math.round(r0 * 9)), tone).applyMatrix4(M.compose(a.clone().add(b).multiplyScalar(0.5), Q.setFromUnitVectors(Y, b.clone().sub(a).normalize()), ONE)); };
const board = (p, w, t, l, turn = 0, tone = 1.5, tilt = 0) => dress(new THREE.BoxGeometry(w, t, l), Math.max(w, l), 1, tone).applyMatrix4(M.compose(p, Q.setFromEuler(new THREE.Euler(tilt, turn, 0, 'YXZ')), ONE));

function bridge(add) {
  const at = (u, y, v) => V(BRIDGE.x + u, deck(u / BRIDGE.half) + y, BRIDGE.z + v), r = seeded(5), L = BRIDGE.half;
  for (let u = -L + 0.15; u < L; u += 0.31) add(board(at(u, -0.04, (r() - 0.5) * 0.06), 0.28, 0.07, 2.2, (r() - 0.5) * 0.04, 1.35 + r() * 0.5));
  for (const e of [-1, 1]) for (let k = 0; k < 6; k++) { const a = -L + k * L / 3, b = a + L / 3; add(stick(at(a, -0.22, e * 0.8), at(b, -0.22, e * 0.8), 0.15, 0.15, 1.1)); add(stick(at(a, 0.92, e), at(b, 0.92, e), 0.065, 0.06, 1.4)); add(stick(at(a, 0.48, e), at(b, 0.48, e), 0.045, 0.04, 1.4)); }
  for (const e of [-1, 1]) for (let k = 0; k < 7; k++) { const u = -L + 0.1 + k * (L - 0.1) / 3; add(stick(at(u, k % 6 ? -1.6 : -0.7, e), at(u, k % 6 ? 1.0 : 1.35, e), k % 6 ? 0.085 : 0.13, k % 6 ? 0.08 : 0.12, 1.2)); }
  for (const e of [-1, 1]) for (let u = -4.4; u < 4.5; u += 0.42) add(stick(at(u, -deck(u / L) - 1.6, e), at(u + (r() - 0.5) * 0.3, -deck(u / L) + 0.3 + r() * 0.35, e), 0.07, 0.05, 0.9 + r() * 0.5, 5)); // stakes in the water: here a swimmer goes round by land
}
function dam(add) {
  const r = seeded(9), x0 = cx(DAM); for (let i = 0; i < 150; i++) { const x = x0 + (r() - 0.5) * 12.5, z = DAM + 0.03 * (x - x0) ** 2 + (r() - 0.5) * 2.6, a = r() * 3.14, l = 0.5 + r() * 0.9, y = shape(x, z, -0.6) + 0.02 + r() * 0.05, t = (r() - 0.5) * 0.5; add(stick(V(x - Math.cos(a) * l, y - t * 0.4, z - Math.sin(a) * l), V(x + Math.cos(a) * l, y + t * 0.5, z + Math.sin(a) * l), 0.045 + r() * 0.05, 0.03, 0.8 + r() * 0.9, 5)); }
  for (let i = 0; i < 90; i++) { const a = i * 2.4, k = Math.sqrt((i + 0.5) / 90) * 1.75, b = a + 1.2 + r() * 0.8, l = 0.45 + r() * 0.35, y = 0.45 + 1.15 * Math.sqrt(1 - (k / 1.8) ** 2), p = V(x0 - 7.6 + Math.cos(a) * k, y, DAM + 3 + Math.sin(a) * k), d = V(Math.cos(b) * l, -0.1 * k, Math.sin(b) * l); add(stick(p.clone().sub(d), p.add(d), 0.07 + r() * 0.05, 0.05, 0.7 + r() * 0.9, 5)); } // the lodge: a round heap of sticks
  BOXES.push([x0 - 7.6, DAM + 3, 0, 1.7, 1.7]);
}
function log(add, base) {
  const y = base(LOG.x, LOG.z), m = new THREE.Matrix4().makeRotationY(LOG.turn).setPosition(LOG.x, y + 0.72, LOG.z), tube = (r0, inner) => { const g = new THREE.CylinderGeometry(r0 * 0.94, r0, LOG.half * 2 + (inner ? -0.02 : 0), 22, 7, true).rotateX(Math.PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getY(i), P.getX(i)), z = P.getZ(i), k = 1 + 0.05 * Math.sin(a * 3 + z) + 0.03 * Math.sin(a * 7 + z * 2); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k, z + (Math.abs(z) > LOG.half - 0.1 ? 0.12 * Math.sin(a * 5) : 0)); } if (inner) g.index.array.reverse(); g.computeVertexNormals(); return dress(g, LOG.half * 2, 7, inner ? 0.55 : 1.15).applyMatrix4(m); };
  add(tube(1.16)); add(tube(0.98, true)); const rim = (e) => { const g = new THREE.RingGeometry(0.93, 1.17, 22).translate(0, 0, 0); if (e < 0) g.rotateY(Math.PI); return dress(g.translate(0, 0, e * (LOG.half - 0.04)), 1, 2, 2).applyMatrix4(m); }; add(rim(1)); add(rim(-1));
  const p = (u, h, v) => V(u, h, v).applyMatrix4(m); add(stick(p(0.7, 0.7, -0.8), p(1.5, 2.2, -1.3), 0.2, 0.07, 1.1)); add(stick(p(-0.8, 0.6, 0.9), p(-1.7, 1.5, 1.6), 0.15, 0.05, 1.1));
}
function gate(add, base) {
  const { x, z } = GATE, y = base(x, z); for (const e of [-1.75, 1.75]) add(stick(V(x + e, y - 0.3, z), V(x + e, y + 1.55, z), 0.14, 0.13, 1.2)); for (let k = 0; k < 5; k++) add(board(V(x, y + 0.25 + k * 0.24, z), 3.3, 0.1, 0.05, 0, 1.6 - k * 0.06)); add(stick(V(x - 1.6, y + 0.25, z - 0.05), V(x + 1.6, y + 1.2, z - 0.05), 0.05, 0.05, 1.5));
  BOXES.push([x, z + 1.4, 0, 2.6, 1.5]);
}
function signpost(add, x, z, arms, base) { const y = base(x, z); add(stick(V(x, y - 0.2, z), V(x, y + 1.9, z), 0.075, 0.07, 1.2)); arms.forEach(([a, h], i) => add(board(V(x + Math.sin(a) * 0.4, y + h, z + Math.cos(a) * 0.4), 0.05, 0.2, 0.95, a, 1.5 + i * 0.15))); trunk(x, z, 0.4); }
function wheelGeo() {
  const g = [], on = (a, r, x) => V(x, Math.cos(a) * r, Math.sin(a) * r), N = 12; for (let i = 0; i < N; i++) { const a = i / N * 6.283, b = (i + 1) / N * 6.283; for (const x of [-0.45, 0.45]) { g.push(stick(on(a, 1.6, x), on(b, 1.6, x), 0.08, 0.08, 1.3, 5)); if (i % 2) g.push(stick(on(a, 0, x), on(a, 1.6, x), 0.06, 0.06, 1.2, 5)); } g.push(board(on(a, 1.68, 0), 0.95, 0.05, 0.42, 0, 1.6, a + Math.PI / 2)); }
  g.push(stick(V(-0.7, 0, 0), V(1.5, 0, 0), 0.12, 0.12, 1)); return mergeGeometries(g);
}

/** Everything that stands on the new ground. bark: the drawn bark material; way(x, z): 1 on a path; dark(x, z): how deep in the wood. Returns the per-frame ticks. */
export function build({ scene, base, groundH, bark, way, dark, WOODS }) {
  const R = seeded(61), wood = bark(-0.45); wood.vertexColors = true;
  const place = (name, ...make) => { const g = []; make.forEach((f) => f((q) => g.push(q), base)); const m = new THREE.Mesh(mergeGeometries(g.map((q) => { q.deleteAttribute('uv'); return q; })), wood); m.castShadow = m.receiveShadow = true; m.name = name; scene.add(m); return m; };
  place('bridge', bridge, (add) => signpost(add, BRIDGE.x - 9.4, BRIDGE.z + 1.2, [[1.6, 1.7], [0.1, 1.45], [-1.5, 1.2]], base)); place('dam', dam); place('log', log); place('gate', gate);
  const wheel = new THREE.Mesh(wheelGeo(), wood); wheel.position.set(MILL.x - 4.7, 1.15, MILL.z - 3); wheel.castShadow = true; wheel.name = 'mill wheel'; scene.add(wheel);

  const warm = new THREE.Color(1.9, 1.75, 1.5), y = (x, z, d = 0) => base(x, z) + d;
  placeProps(scene, (add) => add('house', MILL.x, 0, MILL.z, { c: warm, big: true }), 'boathouse');
  let spin; const mill = { x: PICNIC.x + 3.4, z: PICNIC.z - 2.4, turn: 0.6 }; mill.y = y(mill.x, mill.z); BOXES.push([PICNIC.x, PICNIC.z, 0.5, 1.5, 1.2]); trunk(mill.x, mill.z, 0.35);
  placeProps(scene, (add) => { add('bench', PICNIC.x, y(PICNIC.x, PICNIC.z), PICNIC.z, { turn: 0.5, c: warm, big: true }); add('mill', mill.x, mill.y, mill.z, { turn: mill.turn, c: warm, big: true }); add('wheel', 0, 0, 0, { c: warm, big: true, live: (set) => { spin = set; } }); }, 'rest', true);
  placeProps(scene, (add) => { // fences: along the lip of the fall, and on the cliff over the sea
    let i = 0; const run = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 1.9), t = Math.atan2(x1 - x0, z1 - z0); for (let k = 0; k < n; k++) { const x = lerp(x0, x1, k / n), z = lerp(z0, z1, k / n); add('fence' + (i++ % 2), x, y(x, z), z, { turn: t, c: warm, big: true }); } };
    run(-22, -49.9, -11.4, -49.9); run(1.6, -49.9, 14, -49.9); run(14, -49.9, 27, -47.6); run(27, -47.6, 37, -42.4); run(37, -42.4, 42.2, -34); run(42.2, -34, 42.2, -21); run(42.2, -21, 37, -13);
  }, 'halt', true);
  const boat = { x: POND.x + 7.6, z: POND.z - 7.2, turn: 2.2 }, walls = [[13, -30, 0.35, 1], [20.4, -32.6, 1.9, 0.62]]; BOXES.push([boat.x, boat.z, boat.turn, 1.7, 0.7]);
  const rocks = [[33.6, -37.4, 2.5], [31.4, -37.9, 2], [29.3, -37.5, 1.5], [30.6, -38.8, 1.9], [32.8, -39.2, 1.7], [34.9, -38.2, 2], [36.2, -36.2, 1.4], [28.6, -33.8, 0.9], [16, -21, 1.1], [17.2, -20.2, 0.7], [-39, 18, 1.2], [-38, 19.4, 0.7], [-26, 33, 0.9], [-24, 50, 1.3], [-22.7, 50.8, 0.7], [27.5, 56.6, 1.4], [28.8, 57.6, 0.8], [18.5, 92, 1.3], [-22, 82, 1.4], [-20.8, 83.2, 0.7], [0.4, 82.4, 0.7], [3.9, 77.8, 0.8], [30, 80, 1.1], [-27.5, 60.5, 0.8]];
  for (const [x, z, s] of rocks) trunk(x, z, s * 0.85);
  for (const [x, z, q, k] of walls) BOXES.push([x + Math.cos(q) * 4 * k, z - Math.sin(q) * 4 * k, q, 4 * k + 0.1, 0.35]);
  placeProps(scene, (add) => { add('boat', boat.x, 0.02, boat.z, { turn: boat.turn, c: warm, big: true }); walls.forEach(([x, z, q, k], i) => add('wall' + i, x, y(x, z, -0.1), z, { turn: q, s: [k, 1.15 - 0.3 * i, 1.6], c: warm, big: true })); rocks.forEach(([x, z, s], i) => add('rock' + i % 5, x, y(x, z, -0.05), z, { turn: x * 9, s, c: warm, big: true })); }, 'river');

  // trees: one alone where a place wants a mark to steer by, the others along the rim
  const oak = (x, z, h, o) => { trunk(x, z, 0.55); return { p: V(x, y(x, z, -0.1), z), h, turn: x, k: 1.1, ...o }; }, rim = [];
  for (let a = 0.15; a < 6.28; a += 0.42) { const x = 2 + Math.sin(a) * (33.5 + R() * 2.5), z = 67 + Math.cos(a) * (29.5 + R() * 2.5); if (open(x, z) < -1 && Math.abs(x - pathX(z)) > 3 && !glade({ x, z })) rim.push(oak(x, z, 6.5 + R() * 3, { k: 0.8 + R() * 0.4 })); }
  nearTrees(scene, [oak(POND.x + 0.3, POND.z + 1.4, 6.5, { tint: '#ff9a28', k: 1.3 }), oak(23.5, 91, 10, { kind: 4 }), oak(26, 88.6, 8, { kind: 4 }), oak(-23, 69.5, 8), oak(17.4, 57.6, 7), ...rim.filter((o) => o.p.z > 58)], true);
  const cards = (a, b, o) => mixedTreeline(scene, a, b, { h: [6, 10], depth: 5, cols: WOODS, bark: true, open: true, lit: 1.12, r: R, hole: (p) => open(p.x, p.z) > -5, ...o });
  for (let i = 0; i < 12; i++) { const at = (k) => { const a = k / 12 * 6.283, x = 2 + Math.sin(a) * 42, z = 67 + Math.cos(a) * 38; return V(x, y(x, z, -0.4), z); }; if (i !== 5 && i !== 6) cards(at(i), at(i + 1), { n: 13, h: [7.5, 11.5] }); }
  cards(V(-48, y(-48, 4), 4), V(-48, y(-48, 46), 46), { n: 16 }); cards(V(45, y(45, -10), -10), V(45, y(45, 36), 36), { n: 16 });

  // the hedge: it grows wherever the land ends, low in the glades so that the sky stays free
  const rows = [[], [], []]; for (let x = -47; x < 47; x += 0.8) for (let z = -48.6; z < 100; z += 0.8) {
    const a = x + (R() - 0.5) * 0.7, b = z + (R() - 0.5) * 0.7, o = open(a, b); if (o > -0.55 || o < -3 || (b > 84 && Math.abs(a - pathX(b)) < 2.3)) continue;
    const cliff = a > 34 && b < -10, tall = cliff ? 0.75 : (glade({ x: a, z: b }) ? 1.15 : 2.3) * (0.8 + 0.25 * Math.sin(a * 0.5) + 0.25 * Math.sin(b * 0.63 + 1)) * smoothstep(-o, 0.2, 1.3), h = y(a, b); if (cliff && R() < 0.5) continue;
    for (let t = 0.25; t < Math.max(tall, 0.5); t += 0.55) { const up = t / Math.max(tall, 0.6); rows[b < 48 ? 0 : a < 2 ? 1 : 2].push({ p: V(a + (R() - 0.5) * 0.5, h + t, b + (R() - 0.5) * 0.5), s: 0.42 + R() * 0.26, k: 0.26 + 0.75 * up * up + 0.25 * R(), tint: ['#ffffff', '#d6dc8c', '#a8d8c0', '#ffffff'][(Math.sin(a * 0.4) + Math.sin(b * 0.37) + 2) | 0] }); }
  }
  rows.forEach((q) => leafMass(scene, q)); scene.children.slice(-9, -6).forEach((m) => { m.castShadow = false; }); // the northern hedge throws no shadow: it is always in the first view

  // the meadow: the drifts of creek.js go on, reeds at the pond
  const soil = new THREE.Color('#4f8430'), free = (x, z) => open(x, z) > -2.4 && way(x, z) < 0.15 && !solid(x, z) && groundH(x, z) - base(x, z) < 0.02 && (z > 38 || Math.abs(x - cx(z)) > 23);
  const sow = (x0, x1, z0, z1, counts, full = 7) => plantMeadow(scene, { z0, z1, ground: base, tone: () => soil, floor: 0.12, rootShade: true, full, own: true, wild: true, middle: true, r: R, counts, where: (kind, z, r) => {
    const x = x0 + r() * (x1 - x0); if (!free(x, z)) return null; const q = beds(kind, x + 160, z + 254, r, 0.92 * smoothstep(dark(x, z), 0.25, 0.6), true), wet = z > 38 && base(x, z) < 0.34; return q && { x, z, s: wet ? 0.6 + 0.7 * r() : q.s, cell: wet && kind === 'clump' ? (r() < 0.6 ? 7 : 4) : q.cell, hue: q.hue }; } });
  const turf = { clump: 760 }, blooms = { daisy: 20, cosmos: 16, sunflower: 2, leafy: 4 };
  for (const [a, b] of [[-33, -10], [-10, 14], [14, 36]]) sow(a, b, 38, 98, turf); sow(19, 43, -48, 37, { clump: 520 }); sow(-43, -20, 5, 45, turf);
  for (let x = -32; x < 35; x += 11) sow(x, x + 11, 38, 98, blooms); for (const x of [20, 31]) sow(x, x + 11, -46, 34, blooms); for (const x of [-42, -31]) sow(x, x + 11, 8, 44, blooms);

  let a = 0, v = 1; const pin = new THREE.Matrix4().makeRotationY(mill.turn).setPosition(mill.x - Math.sin(mill.turn) * 0.16, mill.y + 1.9, mill.z - Math.cos(mill.turn) * 0.16), roll = new THREE.Matrix4();
  return [(t, dt) => {
    wheel.rotation.x -= dt * 0.55; const g = window.__game; if (!g || !spin) return; // the creek turns the mill wheel; a dog that runs past the whirligig sets it going
    const p = g.dog.group.position; if (Math.hypot(p.x - mill.x, p.z - mill.z) < 2) v = Math.min(14, v + Math.abs(g.speed) * 6 * dt); v += (1.2 + 0.8 * Math.sin(t * 0.5) - v) * Math.min(1, dt * 0.5); a += v * dt; spin(roll.makeRotationZ(a).premultiply(pin));
  }];
}
