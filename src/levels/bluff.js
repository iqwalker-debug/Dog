// Level 6 — Dry limestone creek bed under a layered limestone bluff (painting 12). Boulder hopping.
import { runLevel, THREE, seeded, addDetail, TEX } from '../world.js';

const rnd = seeded(61), S = THREE.MathUtils.smoothstep;
// the bluff face winds; a wooded talus slope climbs to its foot
const cliffZ = (x) => -37 + 3 * Math.sin(x * 0.055 + 1) + 1.1 * Math.sin(x * 0.17);
const base = (x, z) => 0.25 * Math.sin(x * 0.15) * Math.cos(z * 0.2) + 0.12 * Math.sin(x * 0.6 + z * 0.4)
  + S(-z, 20, 34) * 5 + S(cliffZ(x) - z, 0.6, 2.6) * 14
  + S(z, 14, 26) * 2.5 + S(Math.abs(x), 40, 56) * 3;

// boulders are part of the ground, so dogs climb over them; the first is the big slab the dogs cross in the painting
const boulders = [{ x: 0, z: 0, r: 5.6, h: 1.35, a: 1 }];
for (let i = 0; i < 5000 && boulders.length < 360; i++) {
  const k = rnd(), r = i < 300 ? 1.7 + k * k * 2.6 : 0.4 + k * k * 1.3, x = -44 + rnd() * 88, z = -21 + rnd() * 37;
  if (boulders.every((b) => Math.hypot(b.x - x, b.z - z) > (b.r + r) * 0.93)) boulders.push({ x, z, r, h: r > 1.6 ? 0.45 + r * 0.17 * (0.6 + rnd()) : r * (0.45 + rnd() * 0.3), a: rnd() * 6.28 });
}
// uneven outline, a shoulder no steeper than a dog can climb, then a worn, slightly tilted top
const rim = (b, q) => b.r * (1 + 0.09 * Math.sin(2 * q + b.a) + 0.06 * Math.sin(3 * q + b.a * 2.3) + 0.03 * Math.sin(7 * q + b.a * 5));
function rockH(b, x, z) {
  const dx = x - b.x, dz = z - b.z, u = Math.min(2, (rim(b, Math.atan2(dz, dx)) - Math.hypot(dx, dz)) * 1.5 / b.h);
  if (u <= 0) return 0;
  return b.h * (1 - (1 - u / 2) ** 2) * (1 + 0.16 * (dx * Math.cos(b.a) + dz * Math.sin(b.a)) / b.r + 0.07 * Math.sin(x * 1.7 + b.a) * Math.cos(z * 1.4 - b.a));
}
function groundH(x, z) {
  let h = 0;
  for (const b of boulders) if (Math.abs(x - b.x) < b.r * 1.2 && Math.abs(z - b.z) < b.r * 1.2) h = Math.max(h, rockH(b, x, z));
  return base(x, z) + h;
}

// limestone: blue-grey shade broken by cream leaf-dapple, with small dark pits
const limestone = () => {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        float l_h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float l_n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(l_h(i), l_h(i+vec2(1,0)), f.x), mix(l_h(i+vec2(0,1)), l_h(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 lp = vDW.xz + vDW.y*0.6, lq = vec2(lp.x*0.8 + lp.y*0.6, lp.y*0.8 - lp.x*0.6)*vec2(0.9, 1.7);
        float dap = l_n(lp*0.33)*0.45 + l_n(lq*1.3)*0.33 + l_n(lq*4.1)*0.22;
        diffuseColor.rgb *= mix(vec3(0.48,0.53,0.63), vec3(1.12,1.04,0.88), smoothstep(0.44, 0.54, dap));
        diffuseColor.rgb *= 1.0 - 0.35*smoothstep(0.74, 0.82, l_n(lp*7.3)*0.7 + l_n(lp*2.1)*0.3);
        float crk = abs(fract(lq.y*0.16 + l_n(lp*0.5)*0.22 + l_n(lp*2.7)*0.04) - 0.5); // broken joints across the slabs
        diffuseColor.rgb *= 1.0 - 0.6*smoothstep(0.008, 0.003, crk)*smoothstep(0.42, 0.6, l_n(lp*0.6 + 5.));`);
  };
  return m;
};

runLevel({
  id: 'bluff', name: 'Limestone Bluff', seed: 62,
  fog: ['#c3d9d8', 50, 230], groundTint: '#a39c86',
  groundH, waterY: null,
  bounds: { x0: -42, x1: 42, z0: -22, z1: 22 },
  start: { x: -0.5, z: 0.5, heading: Math.PI * 0.85 },
  player: 'redGolden', buddies: ['doodle', 'collie', 'husky'],
  treatSpot: (r) => { const b = boulders[(r() * boulders.length) | 0]; return { x: b.x + (r() - 0.5) * b.r, z: b.z + (r() - 0.5) * b.r }; },
  build({ scene, terrain, scatter, grass, forest, rnd }) {
    const C = (h) => new THREE.Color(h), V = (x, z) => new THREE.Vector3(x, base(x, z), z), pick = (a) => a[(rnd() * a.length) | 0];
    const lime = C('#e4dcc8'), grey = C('#c3bfb5'), warm = C('#f0e2c0'), gravel = C('#b5a98c'), green = C('#6f8a3a'), gap = C('#5d5644');
    // gravel bed; it runs under the rocks, never through them
    terrain({
      w: 150, d: 100, cz: -8, seg: 1.4, height: base, material: limestone(), detail: TEX.pebbles,
      color: (x, z) => gravel.clone().lerp(lime, 0.5 + 0.5 * Math.sin(x * 0.7 + z * 0.9)).lerp(green, Math.max(S(-z, 19, 23), S(z, 13, 18), S(Math.abs(x), 41, 46)) * 0.85),
    });

    // rock shells sampled from the same height the dogs walk on, all in one mesh
    const pos = [], col = [], idx = [], c = new THREE.Color();
    const rings = [0.25, 0.5, 0.68, 0.8, 0.89, 0.96, 1, 1.02];
    for (const b of boulders) {
      const n = b.r > 5 ? 72 : b.r > 1.6 ? 32 : 16, o = pos.length / 3, tint = pick([lime, grey, warm]);
      pos.push(b.x, base(b.x, b.z) + rockH(b, b.x, b.z), b.z); col.push(tint.r, tint.g, tint.b);
      rings.forEach((k, j) => {
        for (let i = 0; i < n; i++) {
          const q = i / n * 6.2832, d = rim(b, q) * k, x = b.x + Math.cos(q) * d, z = b.z + Math.sin(q) * d;
          pos.push(x, base(x, z) + (j === 7 ? -0.3 : rockH(b, x, z)), z);
          c.copy(tint).lerp(gap, j > 5 ? 0.8 : j > 4 ? 0.35 : 0); col.push(c.r, c.g, c.b); // dark crevice round the foot
          const p = o + 1 + j * n + i, p1 = o + 1 + j * n + (i + 1) % n;
          if (!j) idx.push(o, p1, p); else idx.push(p - n, p1 - n, p, p1 - n, p1, p);
        }
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const rocks = new THREE.Mesh(g, addDetail(limestone(), TEX.boulder, { scale: 0.4, strength: 0.8 })); rocks.castShadow = rocks.receiveShadow = true; scene.add(rocks);

    // rounded cobbles packed between the rocks
    const onBed = () => { let x, z; do { x = -45 + rnd() * 90; z = -21 + rnd() * 37; } while (groundH(x, z) > base(x, z)); return V(x, z); };
    scatter(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshStandardMaterial({ roughness: 1 }), 3000, () => {
      const r = 0.08 + rnd() * rnd() * 0.32;
      return { p: onBed(), s: new THREE.Vector3(r * 1.35, r * 0.75, r), c: pick([lime, grey, warm, C('#9aa0a3')]).clone().multiplyScalar(0.75 + rnd() * 0.25) };
    });

    // layered bluff: rows of worn blocks, thick ledges jutting over thin shadowed seams
    const block = new THREE.BoxGeometry(1, 1, 1, 3, 2, 1), P = block.attributes.position, bc = [];
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), w = Math.sin(x * 9 + y * 7) * 0.012;
      P.setXYZ(i, x * (1 - 0.05 * (2 * Math.abs(y)) ** 3), y * (1 - 0.05 * (2 * Math.abs(x)) ** 3), z * (1 - 0.08 * (2 * Math.abs(y)) ** 3) + w);
      const k = y < -0.4 ? 0.35 : y < 0 ? 0.85 : 1.1; bc.push(k, k * (y < -0.4 ? 0.95 : 1), k * (y < -0.4 ? 1.1 : 1));
    }
    block.computeVertexNormals(); block.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3));
    const list = [], gold = ['#f8e6b8', '#f3deac', '#fcecc6', '#eed8a4', '#e6dabc'].map(C);
    for (let y = 3.2, j = 0; y < 19; j++) {
      const seam = j % 3 === 2, h = seam ? 0.35 + rnd() * 0.35 : 0.8 + rnd() * rnd() * 2.6, out = seam ? -1.1 : rnd() * 0.8 + (j % 3 ? 0.7 : 0) + (y > 15 ? 0.7 : 0);
      for (let x = -74 + rnd() * 2; x < 74;) {
        const w = 1 + rnd() * rnd() * 3.6, mx = x + w / 2;
        list.push({ p: new THREE.Vector3(mx, y + h / 2, cliffZ(mx) + out - (y - 3) * 0.05 + rnd() * 0.8), s: new THREE.Vector3(w * 1.01, h * (0.9 + rnd() * 0.14), 3.4), rot: new THREE.Euler(0, -Math.atan(cliffZ(mx + 0.5) - cliffZ(mx - 0.5)) + (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.05), c: pick(gold).clone().multiplyScalar(seam ? 0.45 : 1.1 + rnd() * 0.12) });
        x += w;
      }
      y += h;
    }
    scatter(block, addDetail(new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true, flatShading: true, emissive: '#8a7448', emissiveIntensity: 0.5 }), TEX.boulder, { scale: 0.22, strength: 0.6 }), list.length, (i) => list[i]);

    // trees on top, a dark-to-light band below, and woods closing both ends and the near bank
    const dark = ['#4d7a3c', '#3f6b3a', '#5d8a3e'], mid = ['#6f9a3c', '#8fb04a', '#57853a'], light = ['#a9bf4e', '#c2c552', '#d3b548', '#8fb04a'];
    const row = (x0, z0, x1, z1, runs, o, at = V) => { // short runs, so the feet follow the ground
      const p = (k) => at(x0 + (x1 - x0) * k / runs, z0 + (z1 - z0) * k / runs);
      for (let k = 0; k < runs; k++) forest.treeline(p(k), p(k + 1), o);
    };
    row(-72, 0, 72, 0, 12, { n: 5, h: [5, 9], depth: 2.5, cols: [...dark, ...mid] }, (x) => V(x, cliffZ(x) - 3.5));
    row(-60, -31.5, 60, -31.5, 10, { n: 4, h: [5, 9], depth: 3, cols: dark });
    row(-60, -27, 60, -27, 10, { n: 5, h: [3, 6], depth: 3, cols: [...mid, ...dark] });
    row(-54, -23, 54, -23, 12, { n: 9, h: [1, 3], depth: 3, cols: [...light, ...mid] });
    for (const s of [-1, 1]) {
      row(s * 54, -34, s * 54, 34, 5, { n: 5, h: [8, 13], depth: 5, cols: [...dark, ...mid] });
      row(s * 47, -30, s * 47, 28, 5, { n: 9, h: [1.5, 4.5], depth: 3, cols: [...light, ...mid] });
    }
    row(-58, 33, 58, 33, 6, { n: 5, h: [8, 13], depth: 5, cols: [...dark, ...mid] });
    row(-50, 26, 50, 26, 8, { n: 6, h: [1.5, 5], depth: 3, cols: [...mid, ...light] });
    // brush rooted on the ledges
    for (let i = 0; i < 60; i++) { const x = -60 + rnd() * 120; forest.blob(x, 8 + rnd() * 11, cliffZ(x) + 2, 0.4 + rnd() * 0.6, C(pick([...dark, ...mid]))); }
    for (let i = 0; i < 9; i++) forest.tree(V(-36 + i * 9 + rnd() * 4, -21 - rnd() * 1.5), 5 + rnd() * 3, null, 0, 0.35);
    for (let i = 0; i < 6; i++) forest.tree(V(-38 + i * 15 + rnd() * 5, 18 + rnd() * 4), 6 + rnd() * 3, null, 0, 0.3);
    // yellow-green shrubs and sumac in the gaps
    for (let i = 0; i < 90; i++) {
      const p = onBed(), s = 0.18 + rnd() * 0.2, cc = C(pick(['#d6d84a', '#b9cc45', '#c9cf3e', '#9dbb42', '#dda743']));
      for (let j = 0; j < 5; j++) forest.blob(p.x + (rnd() - 0.5) * s * 2.6, p.y + s * (0.5 + j * 0.6), p.z + (rnd() - 0.5) * s * 2.6, s * (1.15 - j * 0.17), cc);
    }
    // dry and green tufts in the cracks
    grass(2200, (i) => ({ p: i < 1300 ? onBed() : V(-46 + rnd() * 92, rnd() < 0.5 ? -21 - rnd() * 6 : 15 + rnd() * 9), h: 0.18 + rnd() * 0.3, w: 0.3 + rnd() * 0.3, c: C(pick(['#d8c27a', '#c4ad62', '#a9b558', '#8fae48'])) }));
  },
});
