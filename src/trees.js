// Real branching trees from EZ-Tree (github.com/dgreenheck/ez-tree, MIT).
// A handful of variants are generated once and shared (geometry + material) by every placed tree.
// EZ-Tree's leaf wind shader doesn't support InstancedMesh, so each placement is a light Mesh clone.
import * as THREE from 'three';
import { Tree } from '@dgreenheck/ez-tree';
import { SUMMER } from './cinema.js';
import { treeMat, treeShade } from './flora.js';
import { boughs, foliageMaterial, foliageDepth, leafTexture, updateWind } from './scenery.js';

// live-oak palette (yellow-green, like the paintings)
const LEAF_COLORS = SUMMER ? ['#7fa03a', '#5f8a3a', '#98ac44', '#4f7f42', '#86a03c'] : ['#a9bf45', '#8fae3c', '#bcc24a', '#7fa23a', '#c4bf48'];
const VARIANTS = [
  { preset: 'Oak Medium', seed: 101 }, { preset: 'Oak Large', seed: 202 }, { preset: 'Oak Medium', seed: 303 },
  { preset: 'Oak Large', seed: 404 }, { preset: 'Oak Small', seed: 505 }, { preset: 'Aspen Medium', seed: 606, yellow: true },
];
const BUSHES = [{ preset: 'Bush 2', seed: 22 }, { preset: 'Bush 2', seed: 44 }, { preset: 'Oak Small', seed: 55 }];

const cache = new Map();

function build(v, i) {
  const key = v.preset + v.seed;
  if (cache.has(key)) return cache.get(key);
  const t = new Tree();
  t.loadPreset(v.preset);
  t.options.seed = v.seed;
  t.options.bark.tint = 0xd9c8b0;
  // fuller, broader canopies like Texas live oaks
  t.options.leaves.size *= 1.35;
  t.options.leaves.count = Math.round(t.options.leaves.count * (SUMMER ? 0.7 : 1.4));
  if (SUMMER) for (const k in t.options.branch.sections) { // same trees for under half of the triangles
    t.options.branch.sections[k] = k > 1 ? 2 : Math.max(4, Math.round(t.options.branch.sections[k] * 0.6)); t.options.branch.segments[k] = Math.min(t.options.branch.segments[k], [7, 4, 3, 3][k]);
  }
  t.generate();
  const box = new THREE.Box3().setFromObject(t);
  const out = { branches: t.branchesMesh, leaves: t.leavesMesh, height: box.max.y - box.min.y, baseY: box.min.y };
  // light the canopy as one round mass (normals point out from its middle), not as flat cards facing every way
  const g = t.leavesMesh.geometry, P = g.attributes.position, N = g.attributes.normal, v3 = new THREE.Vector3();
  g.computeBoundingBox(); const mid = g.boundingBox.getCenter(new THREE.Vector3()), half = g.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  for (let k = 0; k < P.count; k++) { v3.fromBufferAttribute(P, k).sub(mid).divide(half).normalize(); N.setXYZ(k, v3.x, v3.y, v3.z); }
  if (SUMMER) { // gather the twigs' leaves into a few big boughs: one camera-facing card for each cell that holds leaves
    const cell = Math.max(half.x, half.y, half.z) / 4.2, cells = new Map(), n = new THREE.Vector3(), list = [];
    for (let k = 0; k < P.count; k += 4) { v3.set(0, 0, 0); for (let j = 0; j < 4; j++) v3.add(n.fromBufferAttribute(P, k + j)); v3.multiplyScalar(0.25); const id = [v3.x, v3.y, v3.z].map((q) => Math.round(q / cell)).join(), c = cells.get(id) || cells.set(id, { c: new THREE.Vector3(), w: 0 }).get(id); c.c.add(v3); c.w++; }
    const most = Math.max(...[...cells.values()].map((c) => c.w));
    for (const { c, w } of cells.values()) { c.divideScalar(w); list.push({ c, s: cell * (0.85 + 0.45 * Math.min(1, w / most * 2)), n: n.copy(c).sub(mid).divide(half).normalize().clone() }); }
    out.leaves = { geometry: boughs(list) };
  }
  const map = leafTexture(); // painted sprays instead of EZ-Tree's photo leaves
  out.leafMat = foliageMaterial({ map, color: v.yellow && !SUMMER ? '#dba62e' : LEAF_COLORS[i % LEAF_COLORS.length], sway: 0.04 });
  out.leafDepth = foliageDepth(map); // dappled shadows: leaf cards cast cut-out shadows, not squares
  if (SUMMER) { const m = t.branchesMesh.material; out.branches = { geometry: t.branchesMesh.geometry, material: new THREE.MeshLambertMaterial({ map: m.map, color: '#c9b39a', emissive: '#211a22' }) }; } // blue-violet, readable shade on the bark
  cache.set(key, out);
  return out;
}

/** Place a tree. opts: height (m), variant index, bush, rotation */
export function placeTree(scene, pos, { height = 8, variant, bush = false, rot = Math.random() * 6.28, rnd = Math.random } = {}) {
  const list = bush ? BUSHES : VARIANTS;
  const i = variant ?? (rnd() * list.length) | 0;
  const v = build(list[i % list.length], i);
  const g = new THREE.Group();
  const b = new THREE.Mesh(v.branches.geometry, v.branches.material);
  const l = new THREE.Mesh(v.leaves.geometry, v.leafMat);
  b.castShadow = l.castShadow = true; b.receiveShadow = l.receiveShadow = true;
  l.customDepthMaterial = v.leafDepth;
  g.add(b, l);
  const s = height / v.height;
  g.scale.setScalar(s);
  g.position.set(pos.x, pos.y - v.baseY * s - 0.1, pos.z);
  g.rotation.y = rot;
  scene.add(g);
  return g;
}

/** Call every frame so leaves sway in the breeze. */
export const updateTrees = updateWind;

// debug hook: window.__trees.placeTree(scene, pos, opts)
if (typeof window !== 'undefined') window.__trees = { placeTree, VARIANTS, BUSHES };

// ---- summer conifers: tiers of hanging boughs round a trunk, with sky between them. height = metres, wide = reach of the lowest tier, bare = trunk without boughs, tiers, droop = how far a tip hangs, lean = metres at the top
const CONIFERS = [
  { height: 10, wide: 1.9, bare: 0.06, tiers: 12, each: 8, droop: 0.35, lean: 0.1, taper: 1.05 }, // spruce
  { height: 8, wide: 2.6, bare: 0.04, tiers: 9, each: 10, droop: 0.22, lean: -0.15, taper: 0.8 }, // broad fir
  { height: 10, wide: 2.5, bare: 0.42, tiers: 5, each: 11, droop: 0.05, lean: 0.9, taper: 0.45 }, // shore pine: a bare, leaning trunk under flat shelves
  { height: 7, wide: 1.5, bare: 0.12, tiers: 8, each: 7, droop: 0.5, lean: 0.35, taper: 0.6, gap: 0.35 }, // a thin, ragged one
];
let conifer;
/** spots = [{ p, h, turn, k, tint }] (k: light, 1 = in the sun). Four draw calls, for any number of trees. */
export function conifers(scene, spots) {
  conifer ??= CONIFERS.map((c, n) => {
    const pos = [], uv = [], col = [], idx = [], f = (a) => { const q = Math.sin(a * 91.7 + n * 17.3) * 43758.5; return q - Math.floor(q); }, bend = (y) => c.lean * (y / c.height) ** 2;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { // trunk
      const y = [-0.4, 0.3, 0.6, 0.97][j] * (j ? c.height : 1), r = c.height * [0.024, 0.015, 0.010, 0.003][j], a = i / 5 * 6.2832; pos.push(bend(y) + Math.cos(a) * r, y, Math.sin(a) * r); uv.push((3.04 + 0.92 * Math.abs(i / 2.5 - 1)) / 4, 0.02 + 0.15 * j); col.push(0.34 + 0.24 * Math.max(0, -Math.sin(a)), 0, 0, 1);
      if (j < 3 && i < 5) { const q = j * 6 + i; idx.push(q, q + 6, q + 1, q + 1, q + 6, q + 7); } }
    const card = (x, y, z, s, l, id) => { const q = pos.length / 3; for (const [u, v] of [[0, 1], [1, 1], [1, 0], [0, 0]]) { pos.push(x, y, z); uv.push((3.015 + u * 0.97) / 4, 0.5075 + v * 0.485); col.push(l, s / 4, id, 1); } idx.push(q, q + 1, q + 2, q, q + 2, q + 3); };
    for (let t = 0, id = 0; t < c.tiers; t++) { // from the top down, the outside first: it hides the rest early
      const u = t / (c.tiers - 1), y = c.height * (0.93 - (0.93 - c.bare) * u) , r = c.wide * (0.10 + 0.90 * u ** c.taper);
      for (let i = 0; i < (t ? c.each : 1); i++) { id++; if (f(id) < (c.gap || 0.12) && t) continue; const a = i * 6.2832 / c.each + t * 1.9 + f(id + 50) * 0.7, d = t ? r * (i % 3 ? 0.62 + 0.30 * f(id + 90) : 0.25) : 0, s = Math.max(c.height * 0.045, r * (0.21 + 0.13 * f(id + 20)));
        card(bend(y) + Math.cos(a) * d, y - d * c.droop + (f(id + 7) - 0.5) * 0.3, Math.sin(a) * d, s, 0.26 + 0.30 * (1 - u) + 0.62 * d / r * f(id + 33) + 0.40 * Math.max(0, -Math.sin(a) * 0.6 + 0.4) * f(id + 3), f(id + 11)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, c.height / 2, 0), c.height * 0.62); return g;
  });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), C = new THREE.Color();
  conifer.forEach((g, n) => {
    const mine = spots.filter((_, i) => (i * 7 + (i >> 2)) % 4 === n); if (!mine.length) return; const im = new THREE.InstancedMesh(g, treeMat(), mine.length);
    mine.forEach(({ p, h, turn = 0, k = 1 }, i) => { const s = h / CONIFERS[n].height, w = 0.88 + 0.24 * ((i * 0.618) % 1); im.setMatrixAt(i, M.compose(p, Q.setFromEuler(E.set(0, turn, 0)), S.set(s * w, s, s * w))); im.setColorAt(i, C.setRGB([0.58, 0.70, 0.82, 0.64][(i + n) % 4] * k, k, [1.5, 1.2, 1.0, 1.35][(i + n) % 4] * k)); });
    im.computeBoundingSphere(); im.castShadow = true; im.customDepthMaterial = treeShade(); im.name = 'conifer'; scene.add(im);
  });
}
