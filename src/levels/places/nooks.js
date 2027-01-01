// Summer bluff: a small thing to walk to at three plain spots of the hedge: a gate under roses, beehives, a stone lantern. Each stands in a gap of the hedge, outside the walk.
import * as THREE from 'three';
import { seeded } from '../../world.js';
import { kit, worn } from '../trackside.js';

const WOOD = 0, ROCK = 1, SMOOTH = 2;
export const NOOKS = [{ x: 55.4, z: -18.6 }, { x: -38.8, z: 40.2 }, { x: -56.6, z: 15.2 }]; // the hedge leaves these open
export const nearNook = (x, z, r) => NOOKS.some((n) => Math.hypot(x - n.x, z - n.z) < r);

export function nooks(scene, ground, edge) {
  const mat = worn(), r = seeded(61);
  const place = (n, build) => { // z runs out of the walk, x along the hedge
    const e = edge.reduce((a, b) => (Math.hypot(b.x - n.x, b.z - n.z) < Math.hypot(a.x - n.x, a.z - n.z) ? b : a)), turn = Math.atan2(e.nx, e.nz), x0 = e.x + e.nx * 0.75, z0 = e.z + e.nz * 0.75, y = ground(x0, z0), c = Math.cos(turn), s = Math.sin(turn), K = kit(r);
    build(K, (x, z) => ground(x0 + x * c + z * s, z0 - x * s + z * c) - y); const m = K.done(mat); m.position.set(x0, y, z0); m.rotation.y = turn; m.castShadow = m.receiveShadow = true; m.name = 'nook'; scene.add(m); };
  const leaf = (K, x, y, z, s, col) => K.add(new THREE.CircleGeometry(s, 5), col, SMOOTH, x, y, z, (r() - 0.5) * 1.6, r() * 6.3, r() * 3), GREEN = ['#3f7d2c', '#57963a', '#2f6428', '#79b148'];

  place(NOOKS[0], (K, g) => { // a white gate under an arch of roses
    for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) K.box(0.08, 2.3, 0.08, s * 0.85, 1.0, z, '#f2ead8'); for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8, x = 0.85 * Math.cos(a), y = 2.12 + 0.62 * Math.sin(a); K.box(0.36, 0.06, 0.5, x, y, 0, '#f2ead8', WOOD, 0, 0, a + Math.PI / 2); }
    for (let i = 0; i < 9; i++) K.box(0.10, 0.95 + 0.14 * Math.sin(Math.PI * i / 8), 0.035, -0.68 + i * 0.17, 0.52, 0.02, '#f6efdd'); for (const h of [0.25, 0.8]) K.box(1.5, 0.08, 0.04, 0, h, -0.02, '#e6dcc4'); K.add(new THREE.TorusGeometry(0.06, 0.014, 5, 10), '#b8863a', SMOOTH, 0.55, 0.62, -0.06);
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) K.box(0.46, 0.24, 0.32, s * (1.2 + i * 0.47 + (j % 2) * 0.16), g(s * (1.2 + i * 0.47), 0.05) + 0.08 + j * 0.23, 0.05, ['#cbbba0', '#b9aa93', '#d8c7a6', '#a89c8b'][(r() * 4) | 0], ROCK);
    for (let i = 0; i < 520; i++) { const side = r() < 0.5 ? -1 : 1, k = r(), a = Math.PI * r(), low = k < 0.45, x = low ? side * (0.88 + 0.16 * (r() - 0.3)) : 0.95 * Math.cos(a), y = low ? 0.1 + 2.0 * r() : 2.16 + 0.72 * Math.sin(a) + 0.1 * r(), z = (r() - 0.5) * 0.62; leaf(K, x, y, z, 0.06 + 0.04 * r(), GREEN[(r() * 4) | 0]); if (i % 6 === 0) { const c = ['#ff7fae', '#ffd0df', '#f0486e'][(r() * 3) | 0]; K.add(new THREE.IcosahedronGeometry(0.065 + 0.03 * r(), 1), c, SMOOTH, x, y + 0.03, z - 0.09); } }
  });
  place(NOOKS[1], (K, g) => { // three painted beehives on a bench
    K.box(2.5, 0.09, 0.6, 0, 0.42, 0.1, '#a8794c'); for (const x of [-1.05, 0, 1.05]) K.box(0.12, 0.7, 0.5, x, 0.1, 0.1, '#8d6440');
    [['#ffd45a', '#f2c03c'], ['#8ed0e0', '#72bccf'], ['#fff3dc', '#f0dfbd']].forEach(([a, b], i) => { const x = -0.82 + i * 0.82, n = i === 1 ? 3 : 2; for (let j = 0; j < n; j++) { K.box(0.54, 0.27, 0.46, x, 0.61 + j * 0.28, 0.1, j % 2 ? b : a); K.box(0.2, 0.03, 0.03, x, 0.66 + j * 0.28, -0.14, '#7a5636'); } K.box(0.34, 0.05, 0.02, x, 0.52, -0.135, '#33241a', SMOOTH); K.box(0.42, 0.03, 0.12, x, 0.485, -0.18, '#a8794c'); K.box(0.64, 0.07, 0.56, x, 0.50 + n * 0.28 + 0.02, 0.1, '#c9563a', WOOD, 0.05); });
    K.planter(0.9, 1.75, g(1.75, 0) + 0.12, 0); K.add(new THREE.CylinderGeometry(0.17, 0.14, 0.3, 12), '#8fa3ad', SMOOTH, -1.6, g(-1.6, -0.05) + 0.15, -0.05); K.add(new THREE.TorusGeometry(0.15, 0.012, 5, 12, Math.PI), '#6d7f88', SMOOTH, -1.6, g(-1.6, -0.05) + 0.30, -0.05);
  });
  place(NOOKS[2], (K, g) => { // a stone lantern between two pieces of old wall
    const c = ['#c9bfae', '#b8ae9e', '#a69c8e']; K.box(0.95, 0.24, 0.95, 0, 0.06, 0, c[1], ROCK); K.box(0.7, 0.16, 0.7, 0, 0.25, 0, c[0], ROCK, 0, 0.05); K.add(new THREE.CylinderGeometry(0.17, 0.23, 0.85, 8), c[1], ROCK, 0, 0.74, 0); K.box(0.66, 0.13, 0.66, 0, 1.2, 0, c[0], ROCK);
    for (const x of [-0.21, 0.21]) for (const z of [-0.21, 0.21]) K.box(0.11, 0.42, 0.11, x, 1.46, z, c[2], ROCK); K.box(0.32, 0.36, 0.32, 0, 1.45, 0, '#ffd884', SMOOTH); K.add(new THREE.CylinderGeometry(0.16, 0.68, 0.32, 4, 1).rotateY(Math.PI / 4), c[1], ROCK, 0, 1.82, 0); K.add(new THREE.SphereGeometry(0.11, 10, 8), c[0], ROCK, 0, 2.06, 0);
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - (j === 2); i++) K.box(0.47, 0.24, 0.36, s * (0.95 + i * 0.48 + (j % 2) * 0.2), g(s * (0.95 + i * 0.48), 0.15) + 0.08 + j * 0.23, 0.15, ['#cbbba0', '#b9aa93', '#d8c7a6', '#a89c8b'][(r() * 4) | 0], ROCK);
    for (let i = 0; i < 260; i++) { const s = r() < 0.6 ? 1 : -1, x = s * (0.75 + 1.7 * r()), f = r() ** 1.5; leaf(K, x, g(x, 0) + 0.80 - 0.62 * f, -0.07 - 0.09 * r(), 0.06 + 0.04 * r(), GREEN[(r() * 4) | 0]); } K.planter(0.6, 0, 0.44, -0.36);
  });
}
