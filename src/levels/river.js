// Level 8 — Shallow golden-bottom river wading with heavy sun sparkle (painting 16).
import { runLevel, THREE, seeded, upright, makeRiverbedMaterial, addDetail, TEX } from '../world.js';
import { foliageMaterial, leafTexture, brush } from '../scenery.js';
import { SUMMER } from '../cinema.js';
import { beds, plantMeadow, mixedTreeline, nearTrees, shafts } from '../flora.js';
import { chunk, placeProps, horizon, bedMaterial, bankMesh, reefMap, glints, seedGrass, roots, crags, farms, valley, floats } from '../props.js';
import { riverPlaces, BOUNDS } from './places/river.js';

const rnd = seeded(81);
const bankL = (z) => -14 + Math.sin(z * 0.04) * 3;   // rocky beach side
const bankR = (z) => 26 + Math.sin(z * 0.03 + 1) * 2 + (SUMMER ? 1.1 * Math.sin(z * 0.13) + 0.6 * Math.sin(z * 0.21 + 2) - 6 * Math.exp(-(((z - 12) / 6) ** 2)) - 4 * Math.exp(-(((z + 46) / 7) ** 2)) : 0); // retaining wall side; summer: two wooded points stand out into the river

const LAND = riverPlaces(bankL, bankR); // the ground behind the bank path, the far shore and what stands there (places/river.js)
// summer planting plan, in metres inland from the waterline: beach, a flower strip, a sandy path, then the meadow
const inland = (x, z) => bankL(z) - x, pathAt = (z) => 4.6 + Math.sin(z * 0.13) * 0.8;
const ISLET = [-8.6, 26.7]; // a planted hummock in the lower right corner of the start view
const turf = (d, z) => THREE.MathUtils.smoothstep(d, -1.0, -0.45 + Math.max(0, Math.sin(z * 0.42 + 1.5)) * 1.6) * Math.max(THREE.MathUtils.smoothstep(Math.abs(d - pathAt(z)), 0.45, 1.05), THREE.MathUtils.smoothstep(z, 33, 37)); // grass runs down to the stones, with a sandy cove every 15 m
const STACKS = [[-7.2, 5.4, 1.15], [-3.6, -6.5, 1.5], [3.5, -30, 1.7], [14, -52, 1.9]]; // green-topped rocks that stand in the water: x, z, size

// summer: glades in the woods, metres along the river: middle, half width. The rows part there one behind the other, wider toward the back, so sky and hills stand in the gap
const GLADES = [[[20, 6.5], [-5, 6], [-28, 7], [-52, 6], [-76, 7]], [[29, 6], [-1, 5], [-29, 7.5], [-61, 8], [-88, 6]]]; // left bank, far bank
const glade = (p) => GLADES[p.x < 0 ? 0 : 1].some(([z, w]) => Math.abs(p.z - z) < w + 0.35 * Math.max(0, Math.abs(p.x) - 29));
const bar = seeded(85), BAR = Array.from({ length: 9 }, (_, i) => [-4 + i * 2.2 + bar(), -45 - i * 0.9 + bar() * 2, 0.3 + bar() * 0.5]); // the stone bar downstream: x, z, size
const OPEN = [[-17.5, 3.5], [-19, -19], [-20.5, -41.5]], open_ = (x, z) => OPEN.some(([a, b]) => Math.hypot(x - a, z - b) < 5.3); // places on the left bank kept clear for the game: no rock, bush or tall plant is added there
const HOUSE = { z: -13, x: bankR(-13) + 0.4 }; // the boathouse on the far bank, between the points
// summer landmark: a dock with a moored rowing boat ahead on the left. Dogs hop onto both, so nobody gets stuck behind them.
const DOCK = { x: bankL(11) - 0.9, z: 11, on: false }, BOAT = { x: DOCK.x + 4.3, z: DOCK.z + 1.62, base: 0.02, turn: 0.12 };
// Both give under a dog: a damped spring in height (y), roll (a, about the length) and pitch (b). The boat also rides its own small waves, higher while a dog swims by.
const rocker = (o, long, wide, soft, k, c) => Object.assign(o, { long, wide, soft, k, c, y: 0, a: 0, b: 0, vy: 0, va: 0, vb: 0, stir: 0 });
rocker(BOAT, 1.6, 0.6, [0.02, 0.09, 0.03], 26, 1.7); rocker(DOCK, 5.6, 0.78, [0.004, 0, 0.007], 220, 9);
const MOORED = [[HOUSE.x - 2.4, HOUSE.z + 6.4, 0.25], [HOUSE.x - 5.4, HOUSE.z - 5.6, 1.9], [bankR(33) - 2.2, 33, 1.3]]; // boats at the landing and along the bank: x, z, turn
const local = (o, x, z) => { const c = Math.cos(o.turn || 0), n = Math.sin(o.turn || 0), dx = x - o.x, dz = z - o.z; return [dx * c - dz * n, dx * n + dz * c]; };
const give = (o, u, v) => o.y - v * o.a + u * o.b; // how far that spot of the deck has moved up
const HULL = new THREE.Vector4(BOAT.x, BOAT.z, BOAT.turn, 0.4); // tells the water where the boat is: x, z, turn, height of its rim
const Mt = new THREE.Matrix4(), Eu = new THREE.Euler(), Qt = new THREE.Quaternion(), Pt = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
function rock(o, t, dt) {
  let y = 0, a = 0, b = 0, near = 0;
  for (const q of brush.value) {
    const [u, v] = local(o, q.x, q.y), on = o === BOAT ? Math.hypot(u / o.long, v / o.wide) < 1 : u > 0 && u < o.long && Math.abs(v) < o.wide;
    if (on) { y -= o.soft[0]; a += v / o.wide * o.soft[1]; b -= u / o.long * o.soft[2] * (o === BOAT ? 1 : u / o.long); }
    near = Math.max(near, Math.min(1, Math.hypot(q.z - q.x, q.w - q.y)) * THREE.MathUtils.smoothstep(4.5 - Math.hypot(u, v), 0, 2.5)); // a dog moving within 4.5 m
  }
  if (o === BOAT) {
    o.stir += (near - o.stir) * (1 - Math.exp(-dt * (near > o.stir ? 2 : 0.5))); const w = 1 + o.stir * 2.6; // waves come fast and die slowly
    y += 0.010 * w * Math.sin(t * 1.35); a += 0.020 * w * Math.sin(t * 1.9 + 1); b += 0.006 * w * Math.sin(t * 1.15 + 2);
  }
  if (o === BOAT) HULL.w = 0.4 + o.base + o.y;
  for (const [s, to] of [['y', y], ['a', a], ['b', b]]) { o['v' + s] += ((to - o[s]) * o.k - o['v' + s] * o.c) * dt; o[s] += o['v' + s] * dt; }
  o.set(Mt.compose(Pt.set(o.x, (o.base || 0) + o.y, o.z), Qt.setFromEuler(Eu.set(o.a, o.turn || 0, o.b, 'YXZ')), ONE));
}
function deckH(x, z) {
  const out = Math.max(DOCK.x - x, x - DOCK.x - 5.6, Math.abs(z - DOCK.z) - 0.78, 0), [u, v] = local(BOAT, x, z);
  const q = Math.hypot(u / 1.6, v / 0.58);
  return Math.max(0.5 - out * 1.3 + (out ? 0 : give(DOCK, x - DOCK.x, 0)), q < 1 ? give(BOAT, u, v) + 0.16 + 0.2 * THREE.MathUtils.smoothstep(q, 0.55, 0.9) : 0.36 - (q - 1) * 0.75);
}

const porch = (x, z) => { const u = x - HOUSE.x, v = Math.abs(z - HOUSE.z); const up = Math.min(1.46, 1.30 + (u + 3.45) * 0.875); return u < -4.9 ? up - Math.max(0, v - 1.15) : u < -3.25 ? (v < 1.15 ? up : -9) : u < 0.5 && v < 4.3 ? 1.46 : -9; }; // the boathouse steps and deck; under water the foot slopes off to the sides, so a dog can swim onto it
const onPorch = (u, v) => u < -0.6 && (u > -2.7 ? v < 2.9 : v < 0.95); // up the middle of the steps, then the deck clear of rails, barrels and doors
function way(p, to) { // a friend finds the steps: to their foot, up the middle, and the same way back
  const { x, z } = HOUSE, up = to.x > x - 4.5 && Math.abs(to.z - z) < 5.2, u = p.x - x, side = Math.abs(p.z - z) > 0.8, mid = z - (side ? Math.sign(p.z - z) * 0.5 : 0); // a little past the middle: friends stop 0.6 m short
  LAND.way(p, to);
  if (up && u > -3) to.set(Math.min(to.x, x - 1.2), to.y, THREE.MathUtils.clamp(to.z, z - 2.6, z + 2.6)); // on the deck: anywhere clear
  else if (up) to.set(x - (side ? 5.6 : 2), to.y, mid);
  else if (u > -4.5 && Math.abs(p.z - z) < 4.3) to.set(x - (side && u > -2.9 ? 2.2 : 5.9), to.y, mid);
}
function groundH(x, z) { const h = SUMMER ? Math.max(bedH(x, z), porch(x, z), LAND.onDeck(x, z)) : bedH(x, z); return DOCK.on && Math.abs(z - DOCK.z) < 4 && Math.abs(x - DOCK.x - 3) < 5 ? Math.max(h, deckH(x, z)) : h; }
function bedH(x, z, dry, open) { // dry: as if the stream were not there; open: as if no rock stood in the river, for the water, so that a rock that opens before the lens shows water
  const l = bankL(z), r = bankR(z);
  // golden shelf along the beach (wide where you start), then a quick drop to the channel
  const shelf = l + 7 + Math.sin(z * 0.17) * 2 + 4 * Math.exp(-(((z - 21) / 7) ** 2));
  let h = -0.28 - THREE.MathUtils.smoothstep(x, shelf - 2, shelf + (SUMMER ? 3 : 7)) * 1.35 + Math.sin(x * 1.3 + z * 0.8) * 0.04 + Math.sin(x * 0.3 - z * 0.2) * 0.06;
  h = THREE.MathUtils.lerp(h, SUMMER ? LAND.shelf(l - x, x, z) : 0.5 + (l - x) * 0.12, THREE.MathUtils.smoothstep(l - x, -1.5, 1.5));
  h = THREE.MathUtils.lerp(h, 1.6, THREE.MathUtils.smoothstep(x - r, SUMMER ? -0.5 - 6 * LAND.soft(z) : -0.5, SUMMER ? 0.5 + 2 * LAND.soft(z) : 0.5));
  if (SUMMER && !dry && x < l + 2) { const k = LAND.brook(x, z); if (k) h = Math.min(h, THREE.MathUtils.lerp(h, -0.34, k)); }
  if (SUMMER) h += (Math.sin(z * 1.1 + 2 * Math.sin(z * 0.43)) * 0.07 + Math.sin(z * 2.9 + x) * 0.03) * Math.exp(-((x - l) ** 2) / 1.6) + 0.62 * Math.exp(-((x - ISLET[0]) ** 2 + (z - ISLET[1]) ** 2) / 1.3);
  if (SUMMER && !open) for (const [X, Z, s] of STACKS) { const q = ((x - X) ** 2 + (z - Z) ** 2) / (s * s); if (q < 6) h = Math.max(h, THREE.MathUtils.lerp(h, 0.84 * s, Math.exp(-q * q * 16))); }
  if (SUMMER && x > 44) h += 4 * THREE.MathUtils.smoothstep(x, 44, 68) * THREE.MathUtils.smoothstep(z, 2, 18); // a rise behind the far shore hides the end of the land
  if (SUMMER && z < -88 && h > 0.3) h = THREE.MathUtils.lerp(h, 0.3, THREE.MathUtils.smoothstep(-z, 88, 108)); // the banks sink away, so that the headlands beyond them stand clear
  if (SUMMER && z > 47) h = Math.max(h, THREE.MathUtils.lerp(h, 0.55 + 0.15 * Math.sin(x * 0.4), THREE.MathUtils.smoothstep(z + 1.6 * Math.sin(x * 0.31) + 0.7 * Math.sin(x * 0.9), 48.5, 51.5))); // the reach behind the start ends at a meadow
  if (SUMMER && z > 57) h += 2.7 * THREE.MathUtils.smoothstep(z + 2.2 * Math.sin(x * 0.17 + 1) + 1.1 * Math.sin(x * 0.43), 58, 71) * (0.86 + 0.24 * Math.sin(x * 0.11 + 2.2)); // and a rise under the wood, so no strip of far water shows between the trunks
  return h;
}

const block = (x, y, z, a, b, c, turn, tilt) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, turn, tilt * 0.7, 'YXZ')), new THREE.Vector3(a, b, c)); // half sizes a, b, c
let joints = []; // ledges of the rocks in the river, for plants
/** Summer: ground, horizon and the Blender props. Returns the per-frame tick. */
function summerGround(scene) {
  const R = seeded(83); // its own dice: the props arrive when their file does
  const { mat, time } = bedMaterial(), sm = THREE.MathUtils.smoothstep, steps = (a, b, d) => Array.from({ length: Math.round((b - a) / d) }, (_, i) => a + i * d);
  const near = [...steps(-6.4, -1.5, 0.55), ...steps(-1.5, 1.6, 0.35), ...steps(1.65, 6.6, 0.6), ...steps(6.6, 11.5, 0.8), 11.5, 13, 15, 18, 21, 24]; // columns, metres out from the left waterline
  bankMesh(scene, mat, [-111, ...steps(-108, -84, 6), ...steps(-84, -48, 2), ...steps(-48, -36, 1.5), ...steps(-36, -25.5, 0.5), ...steps(-25.5, 19.5, 1.5), ...steps(20, 33, 0.65), ...steps(33, 45, 2), ...steps(45, 54, 1), 54, 58, 62, 66, 70],
    (z) => { const l = bankL(z), r = bankR(z); return [-60, l - 42, l - 32, l - 25, ...steps(-23.6, -7, 1.2).map((d) => l + d), ...near.map((d) => l + d), l + 28, l + 32, ...[-6, -1, -0.5, -0.3, -0.1, 0.1, 0.3, 0.5].map((d) => r + d), 44, 56, 70]; }, bedH,
    (x, z, y) => { if (y < 0) return 0; if (x > 0) return Math.max(1 - LAND.soft(z), sm(y, 0.5, 1), sm(z, 47, 50.5)); const d = inland(x, z); return d < -1.5 ? 0.9 : turf(d, z); }, -0.9);
  horizon(scene, 5, -25);
  placeProps(scene, (add) => {
    const C = (...c) => new THREE.Color(c[(R() * c.length) | 0]), warm = new THREE.Color(1.45, 1.35, 1.2), turn = () => R() * 6.28, at = (name, x, z, dy, o) => add(name, x, bedH(x, z) + dy, z, o);
    add('dock', DOCK.x, 0, DOCK.z, { c: warm, big: true, live: (set) => (DOCK.set = set) }); add('boat', BOAT.x, BOAT.base, BOAT.z, { turn: BOAT.turn, c: warm, big: true, live: (set) => (BOAT.set = set) }); DOCK.on = true;
    const C0 = new THREE.Color(1.1, 1.0, 0.88), T = seeded(84), heap = [], GAPS = [4, 7, 8, 11, 12, 14, 15, 18, 19]; // where the wall has fallen or ends: a heap of boulders holds the bank
    for (const i of GAPS) for (let k = 0; k < 18; k++) { const z = -106 + (i + (k + T()) / 18) * 7.96, up = k % 2 === 1, s = 0.55 + T() * T() * 1.1; heap.push([bankR(z) + (up ? 0.5 : -0.5) - T() * 0.4, up ? (Math.abs(z - HOUSE.z) < 5.4 ? 0.1 : 0.85) : 0.05, z, s * 0.92, s * 0.66, s * 0.80, T() * 6.28, (T() - 0.5) * 0.4]); }
    crags(scene, heap.filter((q) => q[2] < 38.5).map((q) => block(...q)));
    for (let i = 0; i < 40; i++) { const back = i > 27, x = back ? -8 + (i - 28 + T()) * 2.7 : 0, z = back ? 49 + T() : 29 + T() * 20, s = 0.16 + T() * T() * 0.55, X = back ? x : bankL(z) + 0.7 - T() * 0.9, turn = T() * 6.28; if (LAND.onWay(X, z, 0.5 + s)) continue; at('rock' + (i % 5), X, z, 0, { turn, s: [s * 1.3, s * 0.8, s * 1.1], c: C0, big: i % 3 > 0 }); if (s > 0.3) LAND.trunks.push([X, z, s * 1.1]); } // the bank behind the start
    for (let i = 0; i < 20; i++) if (!GAPS.includes(i)) { const z = -106 + i * 7.96, a = bankR(z) - 0.3, b = bankR(z + 8) - 0.3; add(i % 2 ? 'wall1' : 'wall0', a, 0.2, z, { turn: Math.atan2(-8, b - a), s: [1.002, 1.08, 1], c: new THREE.Color(2.15, 1.65, 1.1), big: true }); }
    for (const [x, z, a] of MOORED) add('boat', x, 0.02, z, { turn: a, c: warm, big: true });
    add('dock', bankR(31) + 0.6, 0, 31, { turn: Math.PI, c: warm, big: true });
    for (let i = 0; i < 46; i++) { const z = -100 + R() * 140, s = 0.25 + R() * 0.4; add('rock' + (i % 5), bankR(z) - 0.9 - R() * 0.9, 0, z, { turn: turn(), s: [s, s * 0.8, s], c: warm, big: true }); }                    // fallen blocks under the wall
    BAR.forEach(([x, z, s], i) => { for (let j = 0; j < 4; j++) R(); add('rock' + (i % 5), x, 0.05, z, { turn: x * 9, s, c: warm, big: true }); }); // stone bar downstream
    for (let i = 0; i < 44; i++) { // groups on the waterline: one boulder with smaller ones leaning on it
      const g = i >> 2, z = [22.6, 16.2, 6][g] ?? 6 - g * 8 + R() * 4, k = i % 4, s = k ? 0.14 + R() * 0.2 : 0.42 + R() * 0.35, zz = z + (k ? (R() - 0.5) * 2.4 : 0);
      at('rock' + ((g + k) % 5), bankL(zz) + (k ? 0.5 - R() * 1.1 : 0.15), zz, s * 0.12, { turn: turn(), tilt: (R() - 0.5) * 0.3, s, c: warm, big: true }); }
    for (const [x, z, s] of STACKS) { turn(); for (let i = 0; i < 4; i++) { const a = turn(), q = s * (0.95 + R() * 0.3), k = s * (0.2 + R() * 0.25); add('rock' + (1 + i % 4), x + Math.cos(a) * q, -0.08, z + Math.sin(a) * q, { turn: turn(), s: k, c: warm, big: true }); } }
    for (let i = 0; i < 90; i++) { const z = 29 - R() ** 1.3 * 70, s = 0.18 + R() * R() * 0.5, d = -0.35 - R() * 0.7; if (Math.abs(z - DOCK.z) > 1.2) at('rock' + (i % 5), bankL(z) - d, z, -s * 0.05, { turn: turn(), tilt: (R() - 0.5) * 0.4, s: [s * 1.3, s * 0.8, s * 1.1], c: warm, big: i % 3 > 0 }); } // a worn ledge where the grass meets the water
    for (let i = 0; i < 40; i++) { const z = 28 - R() * 60, x = bankL(z) + 1.6 + R() * R() * 9, s = 0.12 + R() * 0.26; if (Math.hypot(x + 9, z - 24) > 1.6) at('rock' + (i % 5), x, z, 0, { turn: turn(), s, c: C('#ffffff', '#c9d6cf', '#b9c2c8') }); } // on the bed
    [[24.35, -0.15, 0.42], [24.8, 0.3, 0.2], [25.15, -0.3, 0.3], [25.5, 0.12, 0.4], [25.85, -0.45, 0.24], [26.2, -0.1, 0.34], [26.5, 0.35, 0.18], [24.6, -0.65, 0.22], [25.35, 0.5, 0.15], [25.95, 0.35, 0.16]].forEach(([z, d, s], i) => at('rock' + (i % 5), bankL(z) + d, z, s * 0.05, { turn: i * 2.1, tilt: 0.2, s: [s * 1.2, s * 0.8, s], c: warm, big: s > 0.25 })); // the bank at the lower left of the start view
    for (let i = 0; i < 75; i++) { const z = 30 - R() ** 1.5 * 80, s = 0.6 + R() * 0.8; const x = bankL(z) + 0.35 - R() * 0.9, o = { turn: turn(), s, c: C('#cfc4b0', '#f0dcb4', '#d0a884', '#ece4d2') }; if (z > -20) at('pebbles', x, z, 0.01, o); } // too small to see further out
    LAND.props(add, bedH, (x, z) => bedH(x, z, true));
  });
  const K = seeded(97), blocks = []; // what fell from the rocks lies round their feet
  for (const [x, z, s] of STACKS) for (let i = 0, a = K() * 6; i < 7; i++) { a += 0.5 + K() * 0.9; const q = s * (0.92 + K() * 0.42), k = s * (0.12 + K() * K() * 0.24); blocks.push(block(x + Math.cos(a) * q, k * (0.1 + K() * 0.35), z + Math.sin(a) * q, k * 1.3, k * 0.75, k, K() * 6.28, (K() - 0.5) * 0.7)); }
  joints = crags(scene, blocks, STACKS.map(([x, z, s], i) => block(x, 0, z, s * [1.12, 1.2, 1.05, 1.15][i], s * [1.2, 1.1, 0.95, 1.05][i], s * [0.95, 0.88, 1, 0.9][i], i * 2.1 + 0.6, 0)));
  valley(scene);
  const H = seeded(71), tiles = ['#c8694a', '#d9875a', '#b85a44', '#7f8ea6', '#cf7850'], homes = [], hamlet = (x, z, n, wide, s) => { for (let i = 0; i < n; i++) { const a = x + (H() - 0.5) * wide, b = z + (H() - 0.5) * wide * 0.55; homes.push([a, bedH(a, b) - 0.1, b, H() * 6.28, s * (0.8 + H() * 0.4), tiles[(H() * 5) | 0], (H() * 4) | 0]); } }; // small groups, each a different size
  hamlet(-17, 66, 3, 6, 0.33); hamlet(12, 65, 2, 4, 0.33); hamlet(33, 67, 2, 5, 0.33); hamlet(-57, 32, 2, 4, 0.33); hamlet(-57, -9, 2, 4, 0.33);
  farms(scene, homes);
  placeProps(scene, (add) => add('house', HOUSE.x, 0, HOUSE.z, { c: new THREE.Color(1.9, 1.75, 1.5), big: true }), 'boathouse');
  const places = LAND.build(scene, { ground: bedH, bed: mat });
  return (t, dt) => { time.value = t; places(t, dt); for (const o of [BOAT, DOCK]) if (o.set) rock(o, t, dt); };
}

runLevel({
  id: 'river', name: 'Golden River', seed: 82, feel: true, clearAir: true,
  sky: { cover: 0.12 }, fog: ['#a9cbd2', 60, 330], groundTint: '#a39556',
  groundH, bedH: SUMMER ? (x, z) => bedH(x, z, false, true) : null, waterY: 0, waterOpts: { w: 400, d: 400, area: { x0: -46, x1: 45, z0: -100, z1: 60 }, color: '#2f8f78', deep: '#0b5064', clear: 0.16, maxDepth: 1.7, trees: '#4f8a2e', ...(SUMMER && { reef: { ...reefMap(bankL, bankR, HULL), uRocks: { value: [(q) => q[0], (q) => q[1], (q) => (q[2] * 1.22 + 2.4) ** 2].map((f) => new THREE.Vector4(...STACKS.map(f))) } } }) }, lift: SUMMER ? 0.25 : 0,
  posts: SUMMER ? [...STACKS.map(([x, z, s]) => [x, z, s * 0.95]), [LAND.OAK.x, LAND.OAK.z, 0.9]] : undefined, // the lens does not stand in the rocks
  petals: SUMMER ? (x, z) => inland(x, z) > 0.4 && Math.abs(inland(x, z) - pathAt(z)) > 0.8 : null, // off the sandy path
  bounds: SUMMER ? BOUNDS : { x0: -26, x1: 25, z0: -70, z1: 40 },
  ...(SUMMER && { places: LAND.places, things: LAND.things }),
  low: [...MOORED.map(([x, z, q]) => [x, z, q, 2.4, 0.9, 1]), ...STACKS.map(([x, z, s]) => [x, z, 0, s * 1.3, s * 1.3, 9])], // what the lens looks past
  blocked: (x, z) => SUMMER && (LAND.shut(x, z) || (LAND.farShut(x, z) && (Math.abs(z - HOUSE.z) > 6.5 || x > 25)) || (x > bankR(31) - 5.4 && x < bankR(31) + 0.7 && Math.abs(z - 31) < 1.2) || MOORED.some(([a, b, q]) => { const c = Math.cos(q), s = Math.sin(q); return (((x - a) * c - (z - b) * s) / 2.9) ** 2 + (((x - a) * s + (z - b) * c) / 1.85) ** 2 < 1; }) || [...STACKS, ...BAR].some(([a, b, s]) => Math.hypot(x - a, z - b) < s * 1.3 + 0.35) || (x > HOUSE.x - 4.5 && Math.abs(z - HOUSE.z) < 5.2 && !onPorch(x - HOUSE.x, Math.abs(z - HOUSE.z)))), // stop before the trunks, the boulders under the far wall, the second dock, the moored boats, the rocks in the river and the boathouse
  start: { x: -9 - upright() * 1.4, z: 24, heading: Math.PI * (0.92 + 0.1 * upright()) }, // a narrow screen turns to the flower bank
  way: SUMMER ? way : null,
  player: 'lab', buddies: ['whiteDoodle', 'doodle'],
  treatSpot: (r) => { if (SUMMER && HOUSE.treat && LAND.treats.length) return LAND.treats.shift(); const z = -60 + r() * 90, x = bankL(z) - 3 + r() * 22; return SUMMER && !HOUSE.treat ? (HOUSE.treat = { x: HOUSE.x - 1.7, z: HOUSE.z + 1.4 }) : { x, z }; }, // the first one waits on the boathouse deck
  // in view one after the other on the way down the beach; the poop lies between them, a little off the straight line
  marks: [['hydrant', 17.4, -0.35], ['cone', -3, -0.1], ['hydrant', -26, -0.1], ['cone', -50, -0.1]].map(([kind, z, d]) => ({ kind, x: bankL(z) - d, z })),
  camps: [{ x: -17.5, z: 3.5, foes: ['raccoon', 'raccoon'] }, { x: -19, z: -19, foes: ['raccoon', 'skunk'] }, { x: -20.5, z: -41.5, foes: ['king', 'raccoon'] }], // bandits, on open dry ground (combat.js)
  poops: [[5, 0.1], [-14, 0.1], [-38, 0.1]].map(([z, d]) => ({ x: bankL(z) - d, z })),
  build({ scene, terrain, scatter, forest, grass: grassTufts, rnd: R }) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z), C = (...c) => new THREE.Color(c[(R() * c.length) | 0]), at = (x, z, dy = 0) => V(x, groundH(x, z) + dy, z);
    const [gold, ochre, teal] = ['#c99a3a', '#8f7434', '#3f7f66'].map((c) => new THREE.Color(c)), beach = new THREE.Color('#fff0cf'), grass = new THREE.Color('#9fb54a');
    let tick; const clock = { value: 0 };
    if (SUMMER) { tick = summerGround(scene); for (let i = 0; i < 6148; i++) R(); /* the rolls the old stones took, so the trees below stand where they were tuned */ } else {
    const bedMat = makeRiverbedMaterial(new THREE.Color('#ffffff'));
    const bedShader = bedMat.onBeforeCompile;
    bedMat.onBeforeCompile = (sh) => { // mottled cobbles under the light net
      bedShader(sh);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 cp = vWPos.xz*vec2(5.5, 6.5) + 1.6*vec2(nn(vWPos.xz*2.3), nn(vWPos.zx*2.3 + 4.)), ci = floor(cp); float c1 = 9., c2 = 9., ch = 0.; // nearest two cobble centres
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = ci + vec2(i, j); float k = fract(sin(dot(g, vec2(127.1, 311.7)))*43758.5453);
          float dd = length(g + 0.2 + 0.6*vec2(k, fract(k*57.3)) - cp); if (dd < c1) { c2 = c1; c1 = dd; ch = k; } else c2 = min(c2, dd); }
        diffuseColor.rgb *= mix(vec3(1.), mix(vec3(0.80,0.86,0.88), mix(vec3(0.62,0.70,0.72), vec3(1.30,1.18,0.95), ch*0.45 + nn(vWPos.xz*0.9)*0.35 + nn(vWPos.xz*7.)*0.35), smoothstep(0.0, 0.35, c2 - c1)), smoothstep(0.05, -0.1, vWPos.y));`);
    };
    const land = terrain({
      w: 130, d: 190, cx: 5, cz: -25, seg: 1.6, height: bedH, material: bedMat, detail: TEX.pebbles,
      color: (x, z, y) => {
        const n = Math.sin(x * 3.1) * Math.cos(z * 2.6) * 0.5 + 0.5;
        if (y < 0) return gold.clone().lerp(ochre, n * 0.6).lerp(teal, THREE.MathUtils.clamp(-y - 0.5, 0, 1) * 0.7);
        if (x < 0) return beach.clone().lerp(grass, THREE.MathUtils.smoothstep(bankL(z) - x + n * 2, 6, 11) * 0.85);
        return grass;
      },
    });
    { // behind the wall the ground is one flat, even plane from x = 29.4 on: two triangles do the work of 40,000 (they overlap one column, so no seam can open)
      const g = land.geometry, row = 209, rows = 305, all = g.index.array, keep = [];
      for (let k = 0; k < all.length; k += 6) if ((k / 6) % (row - 1) < 144) keep.push(...all.subarray(k, k + 6));
      const a = 143, b = row - 1, end = (rows - 1) * row; keep.push(a, a + end, b, a + end, b + end, b); g.setIndex(keep);
    }
    // big stones on the bed, then the pale rocky beach, the rubble under the wall and a stone bar downstream
    const rock = addDetail(new THREE.MeshStandardMaterial({ roughness: 1 }), TEX.boulder, { scale: 0.5 }), boulder = new THREE.DodecahedronGeometry(1, 1);
    const stones = (n, place) => chunk(scatter(boulder, rock, n, () => { const { p, r, c } = place(); return { p, s: V(r * (1 + R() * 0.5), r * (0.5 + R() * 0.3), r), c }; }, { cast: true }));
    stones(260, () => { const z = -80 + R() * 130, x = bankL(z) + 2 + R() * 16; return { p: at(x, z), r: 0.08 + R() * R() * 0.3, c: C('#a98a45', '#8c7a48', '#b99a55', '#77724e') }; });
    stones(620, () => { const z = -100 + R() * 150, x = bankL(z) + 0.6 - R() * R() * 9, r = 0.12 + R() ** 3 * 0.55; return { p: at(x, z, r * 0.1), r, c: C('#efe5cd', '#ddd0b2', '#cbbfa6', '#e8d8b4') }; });
    stones(420, () => { const z = -100 + R() * 150, x = bankR(z) - 0.2 - R() * 1.6, r = 0.2 + R() * 0.4; return { p: V(x, 0.05 + R() * 0.15, z), r, c: C('#d9cfb8', '#c3baa4', '#b0a88f') }; });
    stones(46, () => { const k = R(), x = -6 + k * 22; return { p: V(x, 0, -44 - k * 9 + R() * 2.4), r: 0.18 + R() * 0.4, c: C('#e6dcc4', '#cfc4a8') }; });
    // low stone wall on the far bank
    scatter(new THREE.BoxGeometry(0.8, 1.7, 2.7), rock, 62, (i) => { const z = -102 + i * 2.5; return { p: V(bankR(z) + 0.6, 1.25, z), rot: new THREE.Euler(0, 0, 0), c: C('#ded8c8', '#cfc8b6', '#e6dfcd') }; }, { cast: true });
    for (const [x, h, w] of [[-14, 25, 6], [3, 30, 7], [11, 22, 5]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshStandardMaterial({ color: '#5f86a8', roughness: 1 })); b.position.set(x, h / 2, -185); scene.add(b); }
    tick = (t) => (bedMat.userData.uniforms.uTime.value = t);
    }
    const far = SUMMER ? 9 : 0; // the back rows stand behind the garden wall
    // golden cottonwoods lean over the beach: the shared oaks with yellow leaves
    const yellow = foliageMaterial({ map: leafTexture(), sway: 0.04 }); yellow.color.setRGB(1.7, 1.02, 0.09);
    const tall = []; // summer: the trees you can walk under
    for (let i = 0; i < 15; i++) { const z = 24 - i * 7.5 + R() * 3, x = bankL(z) - 10 - R() * 3; if (SUMMER) tall.push({ p: at(x, z, -0.1), h: 9.5 + R() * 3, turn: (R() - 0.5) * 1.6 }); else forest.tree(at(x, z), 8 + R() * 3).children[1].material = yellow; }
    const line = SUMMER ? (a, b, o) => { let cut = 0; mixedTreeline(scene, a, b, { ...o, r: R, hole: o.bush ? null : (p) => glade(p) && !!++cut }); while (cut--) R(), R(); } : forest.treeline; // a tree that is left out still takes its two rolls, so nothing planted later moves
    // green behind them, and a dense green wall of trees along the far bank with a few tall oaks in it
    line(V(-34 - far, SUMMER ? 3.4 : 1.5, 62), V(-36 - far, SUMMER ? 2.6 : 1.5, -105), { n: 46, h: SUMMER ? [4.5, 8] : [6, 11], depth: 7, cols: ['#a9bf4e', '#c9c24a', '#7fa63e', '#8fb04a'] });
    const greens = ['#6f9150', '#4c7a56', '#8aa252', '#44705a', '#a8b257'];
    if (SUMMER) { // the far wood is uneven: tall stands, a dip behind the boathouse, trees out on the points
      for (const [x, a, b, n, lo, hi, depth, far] of [[43.5, 48, 19, 13, 6, 10, 5], [31, 24, 0, 14, 4.5, 8, 5], [36, 0, -27, 14, 4, 7, 4], [33, -27, -60, 18, 5, 9, 6], [33, -60, -106, 21, 5, 10, 5], [48, 48, 6, 13, 8, 12, 6, 1], [41, 6, -28, 9, 7, 11, 6, 1], [40, -28, -106, 25, 6, 9, 7, 1]]) line(V(x, 1.2, a), V(x, 1.2, b), { n, h: [lo, hi], depth, lit: far ? 1.1 : 1 });
      for (const [x, z, h, kind] of [[23.5, 13, 10, 4], [25.5, 16.5, 7.5, 4], [26, -45, 10, 4], [29.5, -21, 11, 0]]) tall.push({ p: V(x, 1.4, z), h, kind, turn: h });
    } else {
    line(V(33, 1.2, 48), V(33, 1.2, -106), { n: 80, h: [7, 13], depth: 5, cols: greens });
    line(V(39, 1.2, 48), V(39, 1.2, -106), { n: 50, h: [12, 17], depth: 6, cols: greens });
    }
    for (let i = 0; i < 9; i++) { const z = 30 - i * 13 + R() * 6; if (SUMMER && Math.abs(z - HOUSE.z) < 6.5) R(), R(); else if (SUMMER) tall.push({ p: V(bankR(z) + 3.5, 1.4, z), h: 10 + R() * 4, turn: (R() - 0.5) * 1.6 }); else forest.tree(V(bankR(z) + 3.5, 1.5, z), 8 + R() * 4); }
    if (SUMMER) { const open = [...tall.filter(({ p }) => !glade(p) && !LAND.onWay(p.x, p.z, 0.5)), ...LAND.trees(bedH)]; LAND.trunks.push(...open.map(({ p, h }) => [p.x, p.z, 0.3 + h * 0.03])); nearTrees(scene, open, true);
      shafts(scene, GLADES.flatMap((side, k) => side.flatMap(([z, w]) => { const x = k ? bankR(z) + 5 : bankL(z) - 19; return [[x, 6.6, z + w * 1.1, 1.1], [x + 2, 6, z + w * 1.5, 0.7]]; }))); // light falls into the glades
       line(V(41, 1.5, 55), V(41, 1.5, 36), { n: 12, h: [2, 5], depth: 2.4, bush: true }); line(V(41, 1.5, 36), V(41, 1.5, 17), { n: 9, h: [3, 6.5], depth: 2.4, bush: true }); // behind the wall of the far shore
       [[14, -6, 9, 1.8, 3.4], [-19, -30, 6, 3, 6], [-30, -70, 14, 2, 4.5], [-70, -106, 10, 3, 6]].forEach(([a, b, n, lo, hi]) => line(V(bankR(a) + 2.6, 1.5, a), V(bankR(b) + 2.6, 1.5, b), { n, h: [lo, hi], depth: 2.4, bush: true })); line(V(-38.4, 2, 62), V(-38.6, 1.8, -105), { n: 54, h: [3, 6], depth: 3, bush: true });
      line(V(-44, 2.4, 63), V(48, 2.2, 62), { n: 22, h: [1.6, 3.4], depth: 4, bush: true }); // hedges and orchard bushes on the fields
      line(V(-40, -0.5, 58), V(45, -0.5, 57), { n: 24, h: [4, 7], depth: 2, bush: true });
      mixedTreeline(scene, V(-38, -0.2, 55.5), V(45, -0.2, 54.5), { n: 60, h: [3.5, 5.5], depth: 0.5, bush: true, r: seeded(31) });
      const copse = seeded(64), row = (a, b, z, n, lo, hi) => { const v = (x) => V(x, bedH(x, z) - 0.12, z); mixedTreeline(scene, v(a), v(b), { n, h: [lo, hi], depth: 0.9, bush: true, r: copse }); };
      for (const [a, b, z, n, lo, hi] of [[-46, -36, 63, 5, 1, 2], [-34, -22, 67.5, 9, 1, 2.4], [-23, -15, 69.5, 9, 1.6, 3.6], [-13, -4, 63.5, 8, 0.8, 1.8], [-8, 2, 68.5, 10, 1, 2.2], [4, 9, 64, 5, 0.9, 1.9], [8, 18, 69, 11, 1.4, 3.4], [16, 27, 65.5, 9, 0.9, 2], [30, 46, 69, 12, 1.4, 3]]) row(a, b, z, n, lo, hi); } // hedgerows and copses between the near fields
    // the river bends away behind trees at both ends; the skyline just clears them
    if (SUMMER) { for (let i = 0; i < 264; i++) R(); /* the rolls of the closed wood that stood here */ const w = seeded(65); mixedTreeline(scene, V(-46, 4, 70), V(-24, 4, 70), { n: 13, h: [8, 13], depth: 3, r: w }); mixedTreeline(scene, V(22, 3.6, 69), V(47, 4, 69), { n: 15, h: [8, 13], depth: 3, r: w }); mixedTreeline(scene, V(-22, 3.4, 70), V(-15, 3.4, 70), { n: 3, h: [5, 8], depth: 1, r: w }); } // it opens on the valley
    else line(V(-40, 0, 64), V(45, 0, 62), { n: 44, h: [8, 13], depth: 8, cols: greens });
    if (!SUMMER) line(V(-40, 0, -106), V(45, 0, -120), { n: 56, h: [8, 14], depth: 10, cols: ['#8fae4c', '#a9ba50', '#6d9a4a', '#5c8c4c'] }); // summer: open water, headlands and a bridge (horizon in props.js)
    if (SUMMER) {
      const cam = (deep, right, kind, s, turn) => ({ kind, s, turn, x: -10.15 + 0.249 * deep + 0.969 * right, z: 28.45 - 0.969 * deep + 0.249 * right }); // metres from the start camera
      const sand = new THREE.Color('#f1ddb2'), meadow = new THREE.Color('#5fa03a'), sm = THREE.MathUtils.smoothstep;
      const bankTone = (x, z) => { const d = inland(x, z); return sand.clone().lerp(meadow, d < -1.5 ? 0.9 : turf(d, z)); }; // the same border as summerGround
      plantMeadow(scene, {
        z0: -68, z1: 57, ground: (x, z) => bedH(x, z, true), tone: bankTone, rootShade: true, full: 10, own: true, wild: true, r: R, counts: { clump: 390, daisy: 44, cosmos: 44, hibiscus: 2, sunflower: 9, leafy: 12 },
        where: (kind, z, r) => {
          const strip = r() < 0.4, d = strip ? r() * 4.1 - (z > 30 ? 0.7 : 0.3) + 0.3 * Math.sin(z * 2.3) : 5.2 + r() ** 1.2 * 12, x = bankL(z) - d;
          if (x > DOCK.x - 0.8 && Math.abs(z - DOCK.z) < 1.1) return null; // not through the dock
          if ((Math.abs(d - pathAt(z)) < 0.95 && z < 35) || (kind === 'sunflower' && d < 6.5)) return null;
          const q = beds(kind, x, z, r); return q && { x, z, s: LAND.bare(x, z) ? 0.01 : q.s * 1.05, cell: q.cell, hue: q.hue };
        },
        extra: [ // the frame: big blooms close to the lens in both lower corners; the middle stays open for the dogs
          cam(2.9, -2.3, 'daisy', 1.5), cam(3.0, -2.35, 'hibiscus', 1.0), cam(3.7, -2.75, 'hibiscus', 1.1), cam(4.9, -3.7, 'sunflower', 0.95, 0.4), cam(5.5, -4.1, 'sunflower', 1.1, 0.7), cam(4.4, -3.55, 'sunflower', 0.8, 1),
          cam(2.7, 1.95, 'hibiscus', 0.75), cam(3.0, 2.6, 'hibiscus', 0.85), cam(2.9, 1.95, 'daisy', 1.4), cam(3.6, 2.2, 'leafy', 0.5),
          ...Array.from({ length: 90 }, (_, i) => { const a = R() * 6.28, q = Math.sqrt(R()) * 0.95, kind = ['clump', 'cosmos', 'clump', 'daisy'][i % 4], s = 0.6 + R() * 0.4, cell = [0, 1, 2, 3, 5, 6][(R() * 6) | 0];
            return { ...(i % 3 ? cam(2.5 + R() * 4, -2.0 - R() * 2.6, kind, s) : { kind, s, x: ISLET[0] - 0.1 + Math.cos(a) * q, z: ISLET[1] + Math.sin(a) * q }), cell }; }),
          ...Array.from({ length: 12 }, (_, i) => { const z = 24.3 + i * 0.2; return { kind: 'clump', s: 0.38 + (i * 0.37 % 1) * 0.25, cell: 6, x: bankL(z) - 0.3 - (i * 0.62 % 1) * 0.6, z }; }), // tufts between the stones there
        ],
      });
      plantMeadow(scene, { z0: 49, z1: 58, ground: bedH, tone: () => meadow, floor: 0.1, rootShade: true, wild: true, r: seeded(85), counts: { clump: 380, daisy: 36, cosmos: 36, hibiscus: 4, sunflower: 5 }, where: (kind, z, r) => { const x = bankL(z) + 1 + r() * 40, q = beds(kind, x, z, r); return q && !LAND.onWay(x, z) && { x, z, ...q }; } });
      plantMeadow(scene, { z0: -29, z1: 25, ground: bedH, tone: () => meadow, floor: 0.6, rootShade: true, wild: true, r: seeded(86), full: 12, middle: true, counts: { clump: 90 }, where: (kind, z, r) => { const x = bankR(z) + 0.6 + r() * 4, q = beds(kind, x, z, r); return q && Math.abs(z - HOUSE.z) > 4 ? { x, z, s: q.s * 1.2, cell: q.cell, hue: q.hue } : null; } }); // the far bank, where no wall stands
    } else grassTufts(1100, () => { const z = -95 + R() * 140, x = bankL(z) - 3.5 - R() * 9; return { p: at(x, z), h: 0.25 + R() * 0.4, c: C('#9fb845', '#b9c455', '#7fa33c') }; });
    if (SUMMER) { // the rocks carry their own small gardens, and the long left bank downstream its drifts of flowers
      const B = seeded(94), high = new Map(), green = []; for (const q of joints) if (q.y > 0.3) for (let i = 0; i < 2; i++) { const x = q.x + (B() - 0.5) * 0.1, z = q.z + (B() - 0.5) * 0.1; high.set(x, q.y); green.push({ kind: 'clump', x, z, s: 0.22 + B() * 0.30, cell: [6, 8, 1, 8, 6, 3, 2][(B() * 7) | 0], hue: 0.2 }); }
      plantMeadow(scene, { z0: -56, z1: 9, ground: (x, z) => high.get(x) ?? -1, tone: () => new THREE.Color('#6f9a3c'), rootShade: true, full: 30, middle: true, wild: true, r: B, counts: { clump: 0 }, where: () => null, extra: green });
      plantMeadow(scene, { z0: -72, z1: -8, ground: bedH, tone: (x, z) => new THREE.Color('#f1ddb2').lerp(new THREE.Color('#5fa03a'), turf(inland(x, z), z)), rootShade: true, full: 24, wild: true, r: B, counts: { clump: 130 }, where: (kind, z, r) => { const d = r() < 0.6 ? 0.2 + r() * 3.2 : 5.8 + r() * 6, x = bankL(z) - d, q = beds(kind, x, z, r, 0, true); return q && Math.abs(d - pathAt(z)) > 0.9 && !open_(x, z) && !LAND.bare(x, z) ? { x, z, s: q.s * 1.7, cell: q.cell, hue: q.hue } : null; } });
      const low = seeded(95); for (const [a, b, d, n] of [[-13, -20, 7.5, 5], [-27, -31, 6.6, 4], [-37, -46, 8, 6], [-54, -60, 6.8, 5]]) mixedTreeline(scene, V(bankL(a) - d, bedH(bankL(a) - d, a) - 0.1, a), V(bankL(b) - d, bedH(bankL(b) - d, b) - 0.1, b), { n, h: [0.7, 1.5], depth: 1.2, bush: true, r: low, hole: (p) => open_(p.x, p.z) || LAND.bare(p.x, p.z) });
    }
    if (SUMMER) {
      const S = seeded(91), spots = [], put = (x, z, s, kind, y = bedH(x, z)) => { if (LAND.bare(x, z)) s = 0.01; if (y > 0.02 && Math.hypot(x - DOCK.x, z - DOCK.z) > 1.6) spots.push({ x, z, y: y - 0.03, s, kind, turn: S() * 6.28 }); };
      for (let i = 0; i < 170; i++) { const z = i < 16 ? 22 + S() * 5 : 34 - S() ** 1.2 * 90, d = S() < 0.7 ? S() * 1.7 - 0.45 : 5.8 + S() * 6; if (turf(d, z) > 0.5) put(bankL(z) - d, z, 0.65 + S() * 0.45, i % 3 === 2 ? 1 : 0); } // seed heads and yellow stalks, thickest along the water
      const tall = spots.splice(0); for (let i = 0; i < 4; i++) put(ISLET[0] + 0.12 + S() * 0.40, ISLET[1] + (S() - 0.5) * 0.6, 0.8 + S() * 0.12, i === 3 ? 1 : 0); seedGrass(scene, spots.splice(0), S, true); // low and on the outer side: nothing crosses the dogs
      spots.push(...tall);
      // reeds stand in groups on the shallow edge of the bank
      const L = seeded(93); for (const q of joints) if (q.y > 0.35) spots.push({ x: q.x, z: q.z, y: q.y - 0.03, s: 0.2 + L() * 0.32, kind: L() < 0.35 ? 1 : 0, turn: L() * 6.28 }); // on the rocks in the river
      for (let i = 0; i < 105; i++) S(); // the rolls their old tufts took: the grass at the start keeps its shape
      for (const [z, n] of [[2.5, 9], [-3.5, 6], [-14, 12], [-21, 7], [-33, 12], [-45, 9]]) for (let i = 0; i < n; i++) { const Z = z + (L() + L() - 1) * 1.6, X = bankL(Z) + 0.25 + L() * 0.9; if (!open_(X, Z) && !LAND.bare(X, Z)) spots.push({ x: X, z: Z, y: -0.12, s: 1.0 + L() * 0.6, kind: 0, turn: L() * 6.28 }); }
      seedGrass(scene, spots, S, false, true);
      const pads = []; for (const [x, z, n, w] of [[-10.2, -3, 13, 1.7], [-6.6, -14.5, 16, 2.0], [-9.6, -23, 9, 1.4], [7.5, 2.5, 15, 1.9], [15.5, -4, 12, 1.7], [9.5, -20, 17, 2.2], [19, -30, 11, 1.6], [2.5, -41, 13, 1.8], [12, 24, 12, 1.8], [4.5, 13, 8, 1.2], [8.5, 42.5, 15, 1.7], [-2, 44, 9, 1.3], [-1.5, 1, 7, 1.0]]) for (let i = 0, k = 0; i < n && k < 200; k++) { const a = L() * 6.28, q = Math.sqrt(L()) * w, s = 0.15 + L() * 0.17, X = x + Math.cos(a) * q * 1.5, Z = z + Math.sin(a) * q; if (bedH(X, Z) > -0.12 || pads.some(([u, v, o]) => Math.hypot(X - u, Z - v) < (s + o) * 0.92)) continue; pads.push([X, Z, s, i % 5 === 1 ? 1 : i % 9 === 4 ? 2 : 0]); i++; }
      floats(scene, { pads, petals: Array.from({ length: 190 }, () => [-9 + L() * 30, 30 - L() * 90]), fish: Array.from({ length: 10 }, (_, i) => [[-5, 5, 11, 0, 8, 16, 3, -4, 13, 6][i], [0, 6, -9, -18, -26, -14, -36, -24, 16, 33][i], 0, 0.30 + L() * 0.16]), flow: Array.from({ length: 34 }, () => { const z = 30 - L() * 90; return [bankL(z) + 5 + L() * 24, z, 2 + L() * 3.5]; }) });
      roots(scene, Array.from({ length: 22 }, (_, i) => { const z = i < 7 ? 24.2 + i * 0.36 : 20 - (i - 7) * 3.1 - S() * 1.5; return [bankL(z) - 0.75, z]; }).filter(([, z]) => Math.abs(z - DOCK.z) > 1.6), bedH, S);
      glints(scene, 700, () => { const z = 14 - S() * 110; return [bankL(z) + 4 + S() * 34, z]; }, clock);
    }
    return [tick, (t) => (clock.value = t)];
  },
});

// heavier sun sparkle on this river
requestAnimationFrame(() => { const g = window.__game; if (g) g.R.painterly.uniforms.glint.value = 1.6; });
