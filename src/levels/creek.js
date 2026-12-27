// Level 7 — Hill-country creek (painting 15): a leaning live oak frames the view, a tan path with daisies and
// prickly pear on the left, a calm pool with stepping slabs, stacked limestone ledges right, blue hills behind.
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { runLevel, THREE, seeded, softTexture, makeRiverbedMaterial, addDetail, TEX } from '../world.js';
import { foliageMaterial, foliageDepth, leafTexture } from '../scenery.js';
import { SUMMER } from '../cinema.js';
import { mixedTreeline, nearTrees, plantMeadow } from '../flora.js';
import { GREENS, drift, summerBed } from './anime.js';

const rnd = seeded(71), { smoothstep, lerp, clamp } = THREE.MathUtils;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cx = (z) => 7 * Math.sin(z * 0.045) + 2 * Math.sin(z * 0.13);   // creek centerline
const pathX = (z) => cx(z) - 11 + Math.sin(z * 0.08) * 1.5;
const OAK = V(-9, 0, 23);                                             // the framing oak

function base(x, z) {
  const d = Math.abs(x - cx(z));
  const pool = Math.exp(-((z + 6) ** 2) / 40) * 0.7;                 // deep swimming pool
  const bed = -0.55 - pool + Math.sin(x * 1.1 + z * 0.7) * 0.05;
  const edge = Math.sin(z * 0.9) * 0.35 + Math.sin(z * 2.3 + x) * 0.15; // ragged shoreline
  let h = lerp(bed, 0.55, smoothstep(d + edge, 3.5, 6.5));
  h += smoothstep(d, 8, 30) * 2.5 + 0.2 * Math.sin(x * 0.2) * Math.cos(z * 0.15);
  return h;
}
const hill = (x, z) => { const a = Math.atan2(x, z + 5); return smoothstep(Math.hypot(x, z + 5), 62, 150) * (28 + 8 * Math.sin(a * 3 + 1) + 4 * Math.sin(a * 7)); };

// limestone (flat tops the dogs can stand on): stepping slabs, low rocks left, stacked ledges right. w = x, d = z.
const slabs = [];
const slab = (x, z, w, d, top, rot) => slabs.push({ x, z, w, d, top, rot, v: slabs.length % 2 });
for (let z = -50; z < 40; z += 3 + rnd() * 4) for (let k = (rnd() * 3) | 0; k >= 0; k--) slab(cx(z) + (rnd() - 0.5) * 8, z + (rnd() - 0.5) * 2, 1 + rnd() * 1.5, 0.8 + rnd() * 0.9, 0.06 + rnd() * 0.16, rnd() * 3);
for (let z = -50; z < 40; z += 1.6 + rnd() * 3) { const w = 0.7 + rnd() * 1.7; slab(cx(z) - 4.9 - rnd() * 0.8, z, w, w * 0.8, 0.2 + rnd() * 0.3, rnd() * 3); }
for (let z = -50; z < 40; z += 5 + rnd() * 3.5) {
  const n = 1 + ((rnd() * 3) | 0);
  for (let k = 0; k <= n; k++) slab(cx(z) + 4.7 + k * 1.15 + rnd() * 0.4, z + (rnd() - 0.5) * 1.6, 2.2 + rnd() * 1.2, 2.6 + rnd() * 2, 0.28 + k * 0.52 + rnd() * 0.14, (rnd() - 0.5) * 0.5);
}
function slabTop(x, z) {
  let h = -9;
  for (const s of slabs) {
    const c = Math.cos(s.rot), sn = Math.sin(s.rot), lx = (x - s.x) * c - (z - s.z) * sn, lz = (x - s.x) * sn + (z - s.z) * c;
    if ((lx / s.w * 2) ** 4 + (lz / s.d * 2) ** 4 < 0.8) h = Math.max(h, s.top);
  }
  return h;
}
const groundH = (x, z) => Math.max(base(x, z), slabTop(x, z));

// weathered block, top at y = 0, unit footprint and depth: rounded lip, a bedding crack, uneven outline
function slabGeo(seed) {
  const r = seeded(seed), N = 14, rings = [[-1, 0.96], [-0.62, 1.02], [-0.56, 0.9], [-0.5, 1], [-0.2, 1], [-0.05, 0.9], [0, 0.74], [0.02, 0.4]], pos = [], idx = [], col = [];
  const out = Array.from({ length: N }, () => 0.9 + r() * 0.16);
  rings.forEach(([y, k]) => { for (let i = 0; i < N; i++) {
    const a = i / N * 6.283, c = Math.cos(a), s = Math.sin(a), q = 0.5 * k * (out[i] + (r() - 0.5) * 0.09) / (c ** 4 + s ** 4) ** 0.25;
    pos.push(c * q, y + (r() - 0.5) * (y > -0.1 ? 0.12 : 0.06), s * q);
  } });
  pos.push(0, 0.03, 0);
  for (let j = 0; j < rings.length; j++) for (let i = 0; i < N; i++) {
    const a = j * N + i, b = j * N + (i + 1) % N;
    if (j === rings.length - 1) idx.push(a, pos.length / 3 - 1, b); else idx.push(a, a + N, b, b, a + N, b + N);
  }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g = g.toNonIndexed(); g.computeVertexNormals();
  // cream sunlit top, ochre sides, dark cracks; each facet is one dab of paint
  for (let i = 0; i < g.attributes.position.count; i += 3) {
    const y = [0, 1, 2].reduce((a, k) => a + g.attributes.position.getY(i + k) / 3, 0), c = new THREE.Color(y > -0.08 ? '#fff6e0' : Math.abs(y + 0.56) < 0.05 ? '#94866c' : y < -0.6 ? '#bfa987' : '#e0cfae').multiplyScalar(0.86 + r() * 0.2);
    for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
// tapered limb along a curve
function limb(pts, r0, r1, seg = 28) {
  const curve = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(curve, seg, 1, 24), P = g.attributes.position, o = V(), p = V();
  for (let i = 0; i < P.count; i++) {
    const k = ((i / 25) | 0) / seg; curve.getPointAt(k, o); p.fromBufferAttribute(P, i).sub(o);
    p.multiplyScalar(lerp(r0, r1, k ** 0.7) * (1 + 0.12 * Math.sin((i % 25 % 24) * 2.36 + k * 9)) + (r0 > 0.6 ? 0.5 * Math.exp(-k * 16) : 0)).add(o); P.setXYZ(i, p.x, p.y, p.z);
  }
  const col = []; // dark furrows between sunlit ridges
  for (let i = 0; i < P.count; i++) { const j = (i / 25) | 0, q = i % 25 % 24, n = Math.sin(q * 2.36 + j * 0.12) + 0.7 * Math.sin(q * 5.1 + j * 0.9), c = n > 0.6 ? 1.7 : n > -0.3 ? 0.75 : 0.1; col.push(c, c * 0.95, c * 0.88); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals(); return g;
}

const S0 = { x: pathX(28) + 3, z: 28, heading: Math.PI * 0.93 };
runLevel({
  id: 'creek', name: 'Hill-Country Creek', seed: 72,
  fog: ['#a4c6dc', 50, 420],
  groundH, waterY: 0,
  waterOpts: { w: 70, d: 150, cz: -5, ground: base, maxDepth: 1.3, clear: 0.42, color: '#2a8f86', deep: '#0e5560', trees: '#7f9a35' },
  bounds: { x0: -40, x1: 40, z0: -48, z1: 38 },
  blocked: (x, z) => Math.hypot(x - OAK.x, z - OAK.z) < 1.3,
  start: S0,
  player: 'golden', buddies: ['doodle', 'frenchie'],
  treatSpot: (r) => { const z = -45 + r() * 80; return { x: cx(z) + (r() - 0.5) * 22, z }; },
  marks: [['hydrant', 18], ['cone', 0], ['hydrant', -20], ['cone', -40]].map(([kind, z]) => ({ kind, x: pathX(z) + 0.9, z })), // beside the path
  poops: [9, -10, -30].map((z) => ({ x: pathX(z), z })),
  build({ scene, terrain, scatter, grass, forest, rnd: R }) {
    const C = (s) => new THREE.Color(s), pick = (a) => C(a[(R() * a.length) | 0]);
    const [bedGold, bedDeep, green, dry, dirt, shade, lime] = (SUMMER ? ['#f0e4c6', '#6fc0b4', '#7dba3c', '#a3c94e', '#fbe0b0', '#ecc592', '#f3e6c6'] : ['#c2a45c', '#6f8a55', '#8fae50', '#b9bd62', '#f3d6ae', '#cba98a', '#e2d3ae']).map(C);
    const onPath = (x, z) => 1 - smoothstep(Math.abs(x - pathX(z)) + Math.sin(z * 1.7) * 0.2 + Math.sin(z * 4.1) * 0.1, 0.9, 1.5);
    const tone = (x, z, y = base(x, z)) => {
      const n = Math.sin(x * 2.1) * Math.cos(z * 1.7) * 0.5 + 0.5;
      if (y < 0.05) return bedGold.clone().lerp(bedDeep, clamp(-y - 0.4, 0, 1) * 0.8).multiplyScalar(0.9 + n * 0.2);
      return green.clone().lerp(dry, n * 0.6).lerp(lime, 0.7 * smoothstep(-y, -0.45, -0.1)).lerp(Math.sin(x * 3.1 + z) + Math.sin(z * 2.7 - x * 1.3) + Math.sin(x * 1.1 - z * 5.3) > 0.7 ? shade : dirt, onPath(x, z));
    };
    const bedMat = makeRiverbedMaterial(C('#ffffff')); if (SUMMER) summerBed(bedMat);
    const bedMesh = terrain({ w: 100, d: 110, cz: -5, seg: SUMMER ? 1.5 : 2, height: base, material: bedMat, detail: TEX.forest, color: tone });
    // valley floor and hills beyond the playable ground (sunk under it so they never show through)
    terrain({ w: 330, d: 330, cz: -5, seg: 0.25, height: (x, z) => base(x, z) + hill(x, z) - (Math.abs(x) < 46 && Math.abs(z + 5) < 51 ? 5 : 0.05),
      color: (x, z) => green.clone().lerp(C('#4c7488'), smoothstep(Math.hypot(x, z), 60, 110)) });

    for (const v of [0, 1]) {
      const list = slabs.filter((s) => s.v === v);
      scatter(slabGeo(31 + v * 8), addDetail(new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true }), TEX.boulder, { scale: 0.35, strength: 0.9 }), list.length, (i) => {
        const s = list[i];
        return { p: V(s.x, s.top, s.z), s: V(s.w, clamp(s.top - base(s.x, s.z) + 0.25, 0.45, 1.3), s.d), rot: new THREE.Euler(0, s.rot, 0), c: pick(['#f6eedd', '#e6dcc8', '#fbf5e8', '#ecdfc8']) };
      }, { cast: true });
    }

    // the framing oak: a leaning trunk whose limb sweeps over the view, leaf sprays hanging from it
    const o = (x, y, z) => V(OAK.x + x, base(OAK.x, OAK.z) + y, OAK.z + z);
    const main = [o(0, -0.4, 0), o(0.7, 2, 0), o(2.2, 4.2, -0.3), o(5, 5.7, -0.8), o(8.5, 6.1, -1.3), o(12, 5.8, -1.8), o(17, 4.8, -2.4)];
    const twigs = [[o(5, 5.7, -0.8), o(6.6, 5.2, -1.4), o(8, 4.2, -2)], [o(8.5, 6.1, -1.3), o(10, 5.2, -0.8), o(11, 4.2, -0.6)], [o(12, 5.7, -1.8), o(13, 6.6, -2.4), o(14.6, 7, -3)], [o(2.2, 4.2, -0.3), o(3.4, 6.4, -1.6), o(5.6, 8, -3)]];
    const up = [o(0, -0.4, 0), o(-0.4, 3, -0.3), o(0.2, 6, -0.8), o(2.5, 9, -1.4)];
    const bark = new THREE.Mesh(mergeGeometries([limb(main, 0.75, 0.07, 48), limb(up, 0.75, 0.15), ...twigs.map((t) => limb(t, 0.15, 0.03, 12))]),
      addDetail(new THREE.MeshStandardMaterial({ color: '#f0cda4', emissive: '#3a2a1c', roughness: 1, vertexColors: true }), TEX.boulder, { scale: 0.9, strength: 1 }));
    bark.castShadow = bark.receiveShadow = true; scene.add(bark);
    const sprays = [], leafy = (pts, k0, n, spread, size) => { const c = new THREE.CatmullRomCurve3(pts); for (let i = 0; i < n; i++) sprays.push({ p: c.getPoint(k0 + (1 - k0) * (i + R()) / n).add(V((R() - 0.5) * spread, (R() - 0.42) * spread, (R() - 0.5) * spread * 1.4)), s: size * (0.7 + R() * 0.7) }); };
    leafy(main.map((p, i) => V(p.x, p.y + (i < 6 ? 0.8 : 0), p.z)), 0.4, 430, 1.6, 0.52); twigs.forEach((t) => leafy(t, 0.35, 95, 1.3, 0.5)); leafy(up, 0.5, 380, 4.6, 1.1);
    const leaves = scatter(new THREE.PlaneGeometry(1, 1), foliageMaterial({ map: leafTexture() }), sprays.length, (i) => ({ p: sprays[i].p, s: sprays[i].s, rot: new THREE.Euler((R() - 0.5) * 2.4, R() * 6.28, R() * 6.28), c: pick(SUMMER ? ['#86c440', '#a4d64c', '#6fb03a', '#b8e05e'] : ['#e6da50', '#c2cc4a', '#9dba48', '#f0dc58']) }), { cast: true });
    leaves.customDepthMaterial = foliageDepth(leafTexture());

    // groves on both banks (clear of the path and the opening view), glowing understory behind them
    const clear = (x, z) => Math.abs(x - pathX(z)) > 2.2 && Math.hypot(x - S0.x, z - S0.z - 3) > 11;
    const tall = [];
    for (let i = 0; i < 30; i++) {
      const z = -52 + (i / 30) * 94, side = i % 2 ? -1 : 1, x = cx(z) + side * (SUMMER ? 14 + R() * 8 : 10 + R() * 12); // summer crowns hang lower: further from the banks
      if (clear(x, z)) { if (SUMMER) tall.push({ p: V(x, base(x, z) - 0.1, z), h: 6 + R() * 3, turn: (R() - 0.5) * 1.6 }); else forest.tree(V(x, base(x, z), z), 5 + R() * 3); }
    }
    if (SUMMER) nearTrees(scene, tall); else for (let i = 0; i < 210; i++) {
      const z = -52 + R() * 94, x = cx(z) + (R() < 0.5 ? -1 : 1) * (9 + R() * 16), s = 0.6 + R() * 0.9;
      if (clear(x, z)) forest.blob(x, base(x, z) + s * 0.6, z, s, pick(['#b9c247', '#93ab40', '#cdc84c', '#6f9440']));
    }
    const step = SUMMER ? 18 : 12;
    for (let z = -58; z < 48; z += step) for (const s of [-1, 1]) {
      const x0 = cx(z) + s * 26, x1 = cx(z + step) + s * 26;
      if (SUMMER) { mixedTreeline(scene, V(x0, base(x0, z), z), V(x1, base(x1, z + step), z + step), { n: 12, h: [5, 8], depth: 9, cols: GREENS, r: R }); continue; }
      forest.treeline(V(x0, base(x0, z), z), V(x1, base(x1, z + 12), z + 12), { n: 6, h: [4, 8], depth: 7, cols: ['#b5c046', '#8fa93f', '#cbc84e', '#6d9445'] });
    }
    if (SUMMER) for (const z of [48, -60]) mixedTreeline(scene, V(cx(z) - 15, 0, z), V(cx(z) + 15, 0, z), { n: 16, h: [5, 8], depth: 5, cols: GREENS, r: R });
    if (SUMMER) for (const s of [-1, 1]) for (const z of [-52, -20, 12]) mixedTreeline(scene, V(cx(z) + s * 20, base(cx(z) + s * 20, z), z), V(cx(z + 32) + s * 20, base(cx(z + 32) + s * 20, z + 32), z + 32), { n: 14, h: [1.8, 3.4], depth: 6, cols: GREENS, bush: true, r: R });
    if (!SUMMER) for (const z of [48, -60]) forest.treeline(V(cx(z) - 13, 0, z), V(cx(z) + 13, 0, z), { n: 12, h: [5, 8], depth: 5, cols: z > 0 ? ['#a9b844', '#7f9c40'] : ['#8fae58', '#6f9a68'] });
    // wooded hills all round: sunny green near, blue with distance
    const near = C(SUMMER ? '#79b83e' : '#8fae52'), mid = C(SUMMER ? '#4f9a8c' : '#4a8088'), blue = C(SUMMER ? '#4f8fd0' : '#2f62a0'), wide = SUMMER ? 1.4 : 1; // summer: half as many, larger
    for (let r = 62; r < 152; r += 8 * wide) for (let a = R() * 0.1; a < 6.28; a += (5.5 + R() * 3) * wide / r) {
      const x = Math.sin(a) * r, z = Math.cos(a) * r - 5 + (R() - 0.5) * 6, s = (3.6 + R() * 1.8) * wide, k = (r - 62) / 90;
      if (r < 75 && Math.abs(x - cx(z)) < 9) continue;
      forest.blob(x, base(x, z) + hill(x, z) + s * 0.6, z, s, (k < 0.4 ? near.clone().lerp(mid, k / 0.4) : mid.clone().lerp(blue, (k - 0.4) / 0.6)).offsetHSL((R() - 0.5) * 0.04, 0, (R() - 0.5) * 0.09));
    }

    // a dry spot on the bank, never on rock
    const bank = (minD, maxD, left = 0.6) => { for (;;) {
      const z = -48 + R() * 88, x = cx(z) + (R() < left ? -1 : 1) * (minD + R() ** 1.4 * (maxD - minD)), y = base(x, z);
      if (y > 0.12 && y > slabTop(x, z)) return V(x, y - 0.05, z);
    } };
    if (!SUMMER) grass(15000, () => {
      let p = bank(4.6, 24); while (R() < onPath(p.x, p.z) * 1.6) p = bank(4.6, 24);
      const wet = smoothstep(-Math.abs(p.x - cx(p.z)), -8, -5), h = 0.22 + R() * 0.25 + wet * R() * 0.45;
      return { p, h: h * (1 - onPath(p.x, p.z) * 0.6), w: 0.45 + R() * 0.4, c: pick(wet > 0.4 ? ['#a2c667', '#c0d673', '#84b57a', '#dfe08a'] : ['#c4d468', '#a9c65f', '#dcd97e', '#94b866']) };
    });

    // prickly pear: pads growing out of pads
    const pads = [];
    const pad = (p, dir, tilt, s, lvl) => {
      const e = new THREE.Euler(tilt * 0.4, dir, tilt, 'YXZ'), top = V(0, s * 1.75, 0).applyEuler(e).add(p);
      pads.push({ p, e, s }); if (lvl) for (let k = 1 + ((R() * 2.4) | 0); k > 0; k--) pad(top.clone(), dir + (R() - 0.5) * 1.6, tilt + (R() - 0.5) * 1.7, s * (0.75 + R() * 0.2), lvl - 1);
    };
    const pears = [V(-4.9, 0, 27.4), V(-6.6, 0, 25.6)]; for (let i = 0; i < (SUMMER ? 8 : 24); i++) pears.push(bank(7, 15, 0.7));
    for (const b of pears) if (onPath(b.x, b.z) < 0.1) for (let k = 0; k < 4; k++) { const x = b.x + (R() - 0.5) * 0.7, z = b.z + (R() - 0.5) * 0.5; pad(V(x, base(x, z) - 0.08, z), R() * 6, (R() - 0.5) * 0.9, 0.17 + R() * 0.07, 2); }
    const spines = softTexture((g, s) => { g.fillStyle = '#e9efdf'; g.fillRect(0, 0, s, s); for (let j = 1; j < 10; j++) for (let i = 0; i < 12; i++) { const x = (i + (j % 2) / 2) * s / 12, y = j * s / 10; g.fillStyle = '#6d7f55'; g.fillRect(x, y, 5, 5); g.fillStyle = '#fffbe6'; g.fillRect(x + 1, y - 2, 3, 3); } });
    scatter(new THREE.SphereGeometry(1, ...(SUMMER ? [8, 6] : [10, 7])).translate(0, 0.93, 0), new THREE.MeshStandardMaterial({ map: spines, emissive: '#24381c', roughness: 0.9 }), pads.length,
      (i) => ({ p: pads[i].p, s: V(pads[i].s * 0.82, pads[i].s, pads[i].s * 0.2), rot: pads[i].e, c: pick(['#a6cc84', '#b8d68c', '#90be86']) }), { cast: true });

    // pebbles shed along the path edges
    scatter(new THREE.DodecahedronGeometry(1), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), 260, () => {
      const z = -46 + R() * 86, x = pathX(z) + (R() < 0.5 ? -1 : 1) * (0.8 + R() * 0.6), s = 0.04 + R() ** 3 * 0.12;
      return { p: V(x, base(x, z), z), s: V(s * 1.3, s * 0.7, s), c: pick(['#ead9b8', '#d8c3a0', '#c9b596']) };
    }, { cast: true });

    if (SUMMER) {
      const free = (x, z) => onPath(x, z) < 0.15 && slabTop(x, z) < base(x, z), size = (r) => 0.55 + r() * 0.4, count = { daisy: 60, cosmos: 60, hibiscus: 3, sunflower: 3, leafy: 10 };
      const plant = (side, reach, counts, extra) => plantMeadow(scene, { z0: -52, z1: 38, ground: base, tone, floor: 0.12, r: R, counts, extra, where: (kind, z, r) => { const x = cx(z) + side * (4.8 + r() ** 1.2 * reach); return free(x, z) && ((kind !== 'hibiscus' && kind !== 'sunflower') || Math.hypot(x - S0.x, z - S0.z) > 7) ? { x, z, s: size(r), cell: drift(x, z, r) } : null; } });
      const cam = (deep, right, kind, s, turn) => ({ kind, s, turn, x: S0.x - 1.0 + 0.218 * deep + 0.976 * right, z: S0.z + 4.5 - 0.976 * deep + 0.218 * right }); // metres from the start camera
      plant(-1, 17, { clump: 420, ...count }, [cam(3.0, -2.1, 'hibiscus', 0.9), cam(3.6, -2.7, 'hibiscus', 1), cam(4.6, -3.4, 'sunflower', 0.9, 0.5), cam(2.9, 2.0, 'hibiscus', 0.8), cam(3.7, 2.5, 'daisy', 1.2), cam(3.2, 1.6, 'cosmos', 0.9), cam(3.4, -1.7, 'cosmos', 1)]);
      plant(1, 17, { clump: 300 }); plant(1, 6, count);
    } else {
    // drifts of black-eyed susans, and white / lavender wildflower spires
    const heads = [], spire = [];
    const drift = (n, spread, f) => { for (let i = 0; i < n; i++) { const c = bank(5, 15, 0.65); for (let k = 0; k < 10; k++) { const x = c.x + (R() - 0.5) * spread, z = c.z + (R() - 0.5) * spread; if (base(x, z) > 0.12 && onPath(x, z) < 0.2 && slabTop(x, z) < base(x, z)) f(V(x, base(x, z), z)); } } };
    drift(170, 1.5, (p) => heads.push({ p, h: 0.36 + R() * 0.4, rot: new THREE.Euler(0.5 + R() * 0.5, (R() - 0.5) * 2, 0, 'YXZ') }));
    drift(90, 2.2, (p) => { const h = 0.5 + R() * 0.45, c = R() < 0.65 ? '#fbf7e6' : '#b9a5d6'; heads.push({ p, h, stem: true }); for (let k = 0; k < 9; k++) spire.push({ p: V(p.x + (R() - 0.5) * 0.09, p.y + h * (0.5 + k / 17), p.z + (R() - 0.5) * 0.09), s: 0.034 * (1.2 - k / 14), c }); });
    const susans = heads.filter((f) => !f.stem), petals = new THREE.CircleGeometry(0.085, 24).rotateX(-Math.PI / 2), PP = petals.attributes.position;
    for (let i = 1; i < PP.count; i++) if (i % 2) PP.setXYZ(i, PP.getX(i) * 0.55, 0, PP.getZ(i) * 0.55); // notches between petals
    const at = (f) => V(f.p.x, f.p.y + f.h, f.p.z);
    scatter(petals, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, emissive: '#6a4200', roughness: 0.8 }), susans.length, (i) => ({ p: at(susans[i]), rot: susans[i].rot, c: pick(['#ffc21c', '#f7ae12', '#ffd23c']) }));
    scatter(new THREE.OctahedronGeometry(0.03, 0), new THREE.MeshStandardMaterial({ color: '#3a2412' }), susans.length, (i) => ({ p: at(susans[i]) }));
    scatter(new THREE.CylinderGeometry(0.006, 0.009, 1, 3).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: '#6c8c3a' }), heads.length, (i) => ({ p: heads[i].p, s: V(1, heads[i].h, 1) }));
    scatter(new THREE.OctahedronGeometry(1), new THREE.MeshStandardMaterial({ roughness: 1, emissive: '#3a3830' }), spire.length, (i) => ({ p: spire[i].p, s: spire[i].s, c: C(spire[i].c) }));

    }

    // pale ripple rings where the water meets the stepping slabs
    if (SUMMER) return [(t) => { bedMesh.material.userData.uniforms.uTime.value = t; }]; // the mirror water draws its own shore
    const wet = slabs.filter((s) => base(s.x, s.z) < -0.2);
    const foam = scatter(new THREE.RingGeometry(0.5, 0.525, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#eef8f4', transparent: true, opacity: 0.35, depthWrite: false }), wet.length,
      (i) => { const s = wet[i], k = 1.02 + R() * 0.12; return { p: V(s.x, 0.02, s.z), s: V(s.w * k, 1, s.d * k), rot: new THREE.Euler(0, s.rot, 0) }; }, { receive: false });
    foam.renderOrder = 3;

    return [(t) => { bedMesh.material.userData.uniforms.uTime.value = t; foam.material.opacity = 0.25 + Math.sin(t * 2) * 0.08; }];
  },
});
