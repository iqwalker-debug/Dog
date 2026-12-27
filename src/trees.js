// Real branching trees from EZ-Tree (github.com/dgreenheck/ez-tree, MIT).
// A handful of variants are generated once and shared (geometry + material) by every placed tree.
// EZ-Tree's leaf wind shader doesn't support InstancedMesh, so each placement is a light Mesh clone.
import * as THREE from 'three';
import { Tree } from '@dgreenheck/ez-tree';
import { SUMMER } from './cinema.js';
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
