// Real branching trees from EZ-Tree (github.com/dgreenheck/ez-tree, MIT).
// A handful of variants are generated once and shared (geometry + material) by every placed tree.
// EZ-Tree's leaf wind shader doesn't support InstancedMesh, so each placement is a light Mesh clone.
import * as THREE from 'three';
import { Tree } from '@dgreenheck/ez-tree';
import { SUMMER } from './cinema.js';
import { foliageMaterial, foliageDepth, leafTexture, updateWind } from './scenery.js';

// live-oak palette (yellow-green, like the paintings)
const LEAF_COLORS = SUMMER ? ['#6fae34', '#57993a', '#86bd3e', '#4a8c3c', '#79b040'] : ['#a9bf45', '#8fae3c', '#bcc24a', '#7fa23a', '#c4bf48'];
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
  t.options.leaves.size *= SUMMER ? 1.65 : 1.35;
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
  const map = leafTexture(); // painted sprays instead of EZ-Tree's photo leaves
  out.leafMat = foliageMaterial({ map, color: v.yellow && !SUMMER ? '#dba62e' : LEAF_COLORS[i % LEAF_COLORS.length], sway: 0.04 });
  out.leafDepth = foliageDepth(map); // dappled shadows: leaf cards cast cut-out shadows, not squares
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
