// Level 6 — Dry limestone creek bed under a layered limestone bluff (painting 12). Boulder hopping.
import { runLevel, THREE, seeded, addDetail, matte, TEX } from '../world.js';
import { SUMMER } from '../cinema.js';
import { mixedTreeline, nearTrees, plantMeadow } from '../flora.js';
import { GREENS, drift, storedNoise, tiled } from './anime.js';
import { vista } from '../vista.js';
import { swing } from '../roadside.js';

const rnd = seeded(61), S = THREE.MathUtils.smoothstep;
// the bluff face winds; a wooded talus slope climbs to its foot
const cliffZ = (x) => -37 + 3 * Math.sin(x * 0.055 + 1) + 1.1 * Math.sin(x * 0.17);
const rise = (x) => (SUMMER ? S(x, 22, 46) : 1); // summer: the bluff climbs to the right; ahead and to the left the creek bed is a shelf high over the valley
const SW = { x: -2.7, z: -2.6 }; // summer: the old playground swing, on a level patch of trodden sand
const land = (x, z) => 0.25 * Math.sin(x * 0.15) * Math.cos(z * 0.2) + 0.12 * Math.sin(x * 0.6 + z * 0.4)
  + S(-z, 20, 34) * 5 * rise(x) + S(cliffZ(x) - z, 0.6, 2.6) * 14 * rise(x)
  + S(z, 14, 26) * 2.5 + S(SUMMER ? x : Math.abs(x), 40, 56) * 3
  - (SUMMER ? (1 - rise(x)) * (S(-z, 2, 24) * 3.5 + S(-z, 23, 46) * 22) + S(-x, 43, 66) * 20 : 0);

const base = (x, z) => { const h = land(x, z); return SUMMER ? h + (land(SW.x, SW.z) - h) * (1 - S(Math.hypot(x - SW.x, z - SW.z), 2.2, 3.6)) : h; };

// boulders are part of the ground, so dogs climb over them; the first is the big slab the dogs cross in the painting
const boulders = [SUMMER ? { x: 3.7, z: 0.9, r: 4.3, h: 1.1, a: 1 } : { x: 0, z: 0, r: 5.6, h: 1.35, a: 1 }];
for (let i = 0; i < 5000 && boulders.length < 360; i++) {
  const k = rnd(), r = i < 300 ? 1.7 + k * k * 2.6 : 0.4 + k * k * 1.3, x = -44 + rnd() * 88, z = -21 + rnd() * 37;
  if (!(SUMMER && Math.hypot(SW.x - x, SW.z - z) < r + 2.6) && boulders.every((b) => Math.hypot(b.x - x, b.z - z) > (b.r + r) * 0.93)) boulders.push({ x, z, r, h: r > 1.6 ? 0.45 + r * 0.17 * (0.6 + rnd()) : r * (0.45 + rnd() * 0.3), a: rnd() * 6.28 });
}
// uneven outline, a shoulder no steeper than a dog can climb, then a worn, slightly tilted top
const rim = (b, q) => b.r * (1 + 0.09 * Math.sin(2 * q + b.a) + 0.06 * Math.sin(3 * q + b.a * 2.3) + 0.03 * Math.sin(7 * q + b.a * 5) + (SUMMER ? 0.16 * (Math.abs(Math.sin(2.5 * q + b.a * 3)) - 0.64) : 0)); // summer: broken corners
const wob = (b, q) => 0.75 + 0.28 * Math.sin(2 * q + b.a * 3) + 0.14 * Math.sin(5 * q + b.a * 7); // where the upper step starts
// summer, big slabs: two worn steps with ledges between; no riser steeper than a dog can climb
const steps = (u, w) => (u < 0.3 ? u * 1.2 : u < w ? 0.36 + 0.07 * (u - 0.3) / (w - 0.3) : u < w + 0.3 ? 0.43 + (u - w) * 1.3 : 0.82 + 0.18 * (u - w - 0.3) / (1.7 - w));
function rockH(b, x, z) {
  const dx = x - b.x, dz = z - b.z, q = Math.atan2(dz, dx), u = Math.min(2, (rim(b, q) - Math.hypot(dx, dz)) * 1.5 / b.h);
  if (u <= 0) return 0;
  return b.h * (SUMMER && b.r > 1.6 ? steps(u, wob(b, q)) : 1 - (1 - u / 2) ** 2) * (1 + 0.16 * (dx * Math.cos(b.a) + dz * Math.sin(b.a)) / b.r + 0.07 * Math.sin(x * 1.7 + b.a) * Math.cos(z * 1.4 - b.a));
}
function groundH(x, z) {
  let h = 0;
  for (const b of boulders) if (Math.abs(x - b.x) < b.r * 1.2 && Math.abs(z - b.z) < b.r * 1.2) h = Math.max(h, rockH(b, x, z));
  return base(x, z) + h;
}

// summer: soil and turf in the hollows of the slabs (the shader below draws the same patches)
const turf = (x, z) => Math.sin(x * 0.9 + 1.3 * Math.sin(z * 0.7)) * Math.sin(z * 1.1 + 1.7 * Math.sin(x * 0.5)) - 2 * (1 - S(Math.hypot(x - SW.x, z - SW.z), 2.2, 3.4));
// limestone: blue-grey shade broken by cream leaf-dapple, with small dark pits
const limestone = (joints = 1) => { // joints 0..1: how dark the cracks are
  const m = matte({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        float l_h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float l_n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(l_h(i), l_h(i+vec2(1,0)), f.x), mix(l_h(i+vec2(0,1)), l_h(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', SUMMER ? `#include <color_fragment>
        vec2 lp = vDW.xz + vDW.y*0.6; float n1 = l_n(lp*0.7), n2 = l_n(lp*2.9 + 7.), n3 = l_n(lp*11.), n4 = l_n(lp*31.), top = smoothstep(0.62, 0.93, normalize(vDN).y), bare = 1. - smoothstep(0.03, 0.16, vColor.g - vColor.r);
        vec3 st = mix(vec3(0.56,0.60,0.74), vec3(1.10,1.00,0.84), smoothstep(0.25, 0.68, n1*0.55 + n2*0.30 + n3*0.15)); st = mix(st, vec3(1.02,0.76,0.48), 0.55*smoothstep(0.58, 0.82, l_n(lp*0.45 + 31.)*0.7 + n2*0.3)); // cool shade, cream light, ochre stains
        st *= 0.70 + 0.30*n4 + 0.32*n3;
        float bd = vDW.y*2.6 + l_n(vDW.xz*0.5)*2. + l_n(vDW.xz*1.9)*0.5 + n3*0.12, sd = fract(bd) - 0.5; st *= 1. - (1. - top)*smoothstep(0.30, 0.55, l_n(lp*1.1 + 19.))*(0.55*smoothstep(-0.02, 0.0, sd)*smoothstep(0.30, 0.0, sd) - 0.22*smoothstep(-0.12, -0.03, sd)*step(sd, -0.02)); st *= 1. - 0.25*(1. - top); // beds of rock: a dark line under each ledge, light on its lip
        vec2 q = vec2(lp.x*0.8 + lp.y*0.6, lp.y*0.8 - lp.x*0.6) + (vec2(n1, l_n(lp*0.7 + 50.)) - 0.5)*0.7 + (n2 - 0.5)*0.30 + (n3 - 0.5)*0.10; float far = 1. + 0.12*length(vViewPosition);
        vec2 ce = vec2(floor(q.y*0.62), 0.), jt = vec2(fract(q.x*0.36 + l_h(ce)) - 0.5, fract(q.y*0.62) - 0.5)/vec2(0.36, 0.62); // joints: long ones, and short ones across, like broken paving
        float jd = min(abs(jt.x), abs(abs(jt.y) - 0.806)), broken = smoothstep(0.46, 0.60, l_n(q*1.3 + 9.)*0.7 + n2*0.3), crk = smoothstep(0.017*far*(0.5 + n3), 0.002, jd)*broken*(0.25 + 0.75*top); st = mix(st, st*vec3(0.34, 0.30, 0.36), crk*${joints.toFixed(2)}); st *= 1. + 0.14*broken*top*smoothstep(0.03, 0.06, jd)*smoothstep(0.13, 0.06, jd);
        diffuseColor.rgb *= mix(mix(vec3(0.42,0.60,0.44), vec3(1.05,1.02,0.86), smoothstep(0.3, 0.7, n1*0.5 + n2*0.3 + l_n(lp*0.17)*0.3))*(0.72 + 0.5*n4)*mix(vec3(1.), vec3(0.42,0.50,0.62), smoothstep(12., 16., vDW.z)*smoothstep(0.56, 0.46, l_n(lp*0.55 + 3.)*0.55 + l_n(lp*1.9)*0.45)), st, bare); // leaf shade on the meadow under the trees
        vec3 grass = mix(vec3(0.055,0.13,0.02), vec3(0.23,0.36,0.06), n3*0.6 + n4*0.4); diffuseColor.rgb = mix(diffuseColor.rgb, grass, bare*${(0.85 * joints).toFixed(2)}*top*smoothstep(0.13, 0.0, jd - 0.10*n3)*smoothstep(0.56, 0.70, n2*0.6 + n1*0.4)); // moss here and there in the joints
        float trf = sin(vDW.x*0.9 + 1.3*sin(vDW.z*0.7))*sin(vDW.z*1.1 + 1.7*sin(vDW.x*0.5)) - 2.*smoothstep(3.4, 2.2, distance(vDW.xz, vec2(${SW.x.toFixed(2)}, ${SW.z.toFixed(2)}))) + (n2 - 0.5)*0.42 + (n3 - 0.5)*0.40 + (n4 - 0.5)*0.22; trf -= 0.7*smoothstep(0.80, 0.55, normalize(vDN).y); // turf lies on top, not down the sides
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16,0.115,0.055)*(0.6 + n4), 0.75*smoothstep(0.30, 0.48, trf)*bare); diffuseColor.rgb = mix(diffuseColor.rgb, grass, smoothstep(0.44, 0.56, trf)*bare);` : `#include <color_fragment>
        vec2 lp = vDW.xz + vDW.y*0.6, lq = vec2(lp.x*0.8 + lp.y*0.6, lp.y*0.8 - lp.x*0.6)*vec2(0.9, 1.7);
        float dap = l_n(lp*0.33)*0.45 + l_n(lq*1.3)*0.33 + l_n(lq*4.1)*0.22;
        diffuseColor.rgb *= mix(vec3(0.48,0.53,0.63), vec3(1.12,1.04,0.88), smoothstep(0.44, 0.54, dap));
        diffuseColor.rgb *= 1.0 - 0.35*smoothstep(0.74, 0.82, l_n(lp*7.3)*0.7 + l_n(lp*2.1)*0.3);
        float crk = abs(fract(lq.y*0.16 + l_n(lp*0.5)*0.22 + l_n(lp*2.7)*0.04) - 0.5); // broken joints across the slabs
        diffuseColor.rgb *= 1.0 - 0.6*smoothstep(0.008, 0.003, crk)*smoothstep(0.42, 0.6, l_n(lp*0.6 + 5.));`);
    if (SUMMER) storedNoise(sh, 'l_n');
    if (SUMMER) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*vec3(0.30, 0.26, 0.18);'); // warm bounce light in the shade
  };
  return m;
};

/** Summer: flowers in every gap between the stones, woods on the right and behind, and the valley ahead and on the left. */
function summerWoods({ scene, terrain, rnd, tone, V, C, onBed }) {
  const row = (x0, z0, x1, z1, runs, o, at = V) => { for (let k = 0; k < runs; k++) { const p = (q) => at(x0 + (x1 - x0) * q / runs, z0 + (z1 - z0) * q / runs); mixedTreeline(scene, p(k), p(k + 1), { cols: GREENS, r: rnd, ...o }); } };
  row(40, 0, 72, 0, 2, { n: 14, h: [4, 7], depth: 2.5 }, (x) => V(x, cliffZ(x) - 3.5));
  row(34, -31, 60, -31, 2, { n: 8, h: [4, 7], depth: 5 }); row(30, -25, 54, -25, 2, { n: 12, h: [1.8, 3.6], depth: 3, bush: true });
  row(54, -24, 54, 34, 4, { n: 11, h: [7, 11], depth: 6 }); row(48, -24, 48, 28, 4, { n: 12, h: [2.4, 4.6], depth: 3, bush: true }); row(58, -24, 58, 34, 2, { n: 24, h: [4, 6.5], depth: 3, bush: true }); // no sky between the trunks
  for (const z of [-41, -47]) row(20.5, z, 42, z, 4, { n: 14, h: [4, 7.5], depth: 4 }); // the slope of the bluff is wooded
  row(-38, 33, 58, 33, 2, { n: 18, h: [7, 11], depth: 6 }); row(-40, 27, 50, 27, 2, { n: 18, h: [2, 4], depth: 3, bush: true });
  row(-50, -20, -50, 28, 4, { n: 14, h: [9, 14], depth: 7 }); row(-44.5, -20, -44.5, 26, 4, { n: 12, h: [2, 4], depth: 3, bush: true }); // woods on the left, where the far picture is coarse
  row(-42, -23.5, 20, -23.5, 3, { n: 14, h: [0.9, 2.2], depth: 2.5, bush: true }); // the near edge of the far picture stays behind these
  vista(scene, { coast: true, turn: 0.3, glint: 0.32, far: [7000, 1000, 260] });
  const tall = []; for (let i = 0; i < 15; i++) { const back = i > 8, x = back ? -38 + (i - 9) * 15 + rnd() * 5 : -40 + i * 10 + rnd() * 4, z = back ? 19 + rnd() * 4 : -21.5 - rnd() * 2; if (back || x < -14 || x > 16) tall.push({ p: V(x, z), h: 5.5 + rnd() * 2.5, turn: (rnd() - 0.5) * 1.6 }); }
  tall.push({ p: V(-6.6, -0.6), h: 8.4, turn: 2, k: 0.62 }, { p: V(-8.4, -5), h: 7.5, turn: 1, k: 0.75 }, { p: V(9.5, -9), h: 6.5, turn: 3, k: 0.8 }); // dark crowns that frame the view
  nearTrees(scene, tall);
  const soil = C('#5f8a34'), root = (x, z) => (turf(x, z) > 0.36 ? soil : tone(x, z)); // what the feet of the plants fade into
  const plant = (z0, z1, counts, where, extra) => plantMeadow(scene, { z0, z1, counts, ground: groundH, tone: root, floor: -9, rootShade: true, full: 18, r: rnd, extra, where: (kind, z, r) => { const p = where(z, r); return p && Math.hypot(p.x - SW.x, p.z - SW.z) > 1.9 ? { s: 0.34 + r() * 0.3 + r() ** 4 * 0.6, cell: drift(p.x, p.z, r), ...p } : null; } });
  const gap = (x, z) => (groundH(x, z) > base(x, z) + 0.04 && turf(x, z) < 0.5 ? null : { x, z }), cam = (deep, right, kind, s, turn) => ({ kind, s, turn, x: -0.93 + 0.094 * deep + 0.996 * right, z: 5.08 - 0.996 * deep + 0.094 * right }); // metres from the start camera
  plant(-22, 14, { clump: 1300 }, (z, r) => gap(-45 + r() * 90, z)); // tufts and flowers between the stones
  plant(-13, 14, { clump: 2600 }, (z, r) => { const x = -14 + r() * 28; const k = turf(x, z); return k > 0.5 ? { x, z } : k > 0.28 && r() < 0.6 ? { x, z, s: 0.13 + r() * 0.16 } : null; }); // thick turf in the hollows where the play is, thinning out over its edge
  plant(-13, 14, { clump: 90, daisy: 8 }, (z, r) => ({ x: -14 + r() * 28, z, s: 0.12 + r() * 0.13 })); // tufts in the joints
  plant(-32, -20, { clump: 1000 }, (z, r) => ({ x: -46 + r() * 92, z })); plant(12.5, 27, { clump: 2100, daisy: 90, cosmos: 90 }, (z, r) => ({ x: -44 + (r() + r()) * 44, z, s: 0.55 + r() * 0.55 })); // tall grass and flowers under the big trees
  for (const o of tall) if (o.p.z < 12 && o.p.z > -12) plant(o.p.z - 2.6, o.p.z + 2.6, { clump: 90, daisy: 8, cosmos: 8 }, (z, r) => { const x = o.p.x + (r() - 0.5) * 5.2; return Math.hypot(x - o.p.x, z - o.p.z) > 0.5 ? { x, z, s: 0.4 + r() * 0.35 } : null; });
  plant(-13, 14, { daisy: 60, cosmos: 60, hibiscus: 0, sunflower: 0 }, (z, r) => gap(-11 + r() * 18, z), [ // big blooms in the lower corners, the nearest out of focus
    cam(1.75, -0.92, 'daisy', 1.5), cam(2.0, -1.25, 'daisy', 1.7), cam(1.9, 1.1, 'cosmos', 1.4), cam(2.2, -0.95, 'cosmos', 1.3),
    cam(2.9, -2.3, 'hibiscus', 0.9), cam(3.6, -2.8, 'hibiscus', 1), cam(4.6, -3.7, 'sunflower', 0.9, 0.5), cam(5.2, -4.1, 'sunflower', 1, 0.8), cam(4.0, -2.2, 'hibiscus', 0.8), cam(2.9, 2.4, 'hibiscus', 0.8), cam(3.5, 2.9, 'hibiscus', 0.9),
    ...Array.from({ length: 34 }, (_, i) => cam(2.6 + rnd() * 2.6, (i % 2 ? 1 : -1) * (1.9 + rnd() * 1.8), i % 3 ? 'cosmos' : 'daisy', 0.6 + rnd() * 0.4))]);
  plant(0, 5, { clump: 60 }, (z, r) => { const e = cam(2.4 + r() * 3, (r() < 0.5 ? 1 : -1) * (2 + r() * 1.8)); return { x: e.x, z: Math.min(e.z, 8.9) }; });
}

runLevel({
  id: 'bluff', name: 'Limestone Bluff', seed: 62,
  fog: ['#c3d9d8', 50, 230], groundTint: '#a39c86',
  groundH, waterY: null,
  bounds: { x0: -42, x1: 42, z0: -22, z1: 22 },
  start: { x: -0.5, z: 0.5, heading: Math.PI * (SUMMER ? 0.97 : 0.85) },
  player: 'redGolden', buddies: ['doodle', 'collie', 'husky'],
  treatSpot: (r) => { const b = boulders[(r() * boulders.length) | 0]; return { x: b.x + (r() - 0.5) * b.r, z: b.z + (r() - 0.5) * b.r }; },
  build({ scene, terrain, scatter, grass, forest, rnd }) {
    const C = (h) => new THREE.Color(h), V = (x, z) => new THREE.Vector3(x, base(x, z), z), pick = (a) => a[(rnd() * a.length) | 0];
    const [lime, grey, warm, gravel, green, gap] = (SUMMER ? ['#f2e8d0', '#dcd6ca', '#fbeac4', '#d8c79c', '#94cc48', '#8f8266'] : ['#e4dcc8', '#c3bfb5', '#f0e2c0', '#b5a98c', '#6f8a3a', '#5d5644']).map(C);
    const tone = (x, z) => gravel.clone().lerp(lime, 0.5 + 0.5 * Math.sin(x * 0.7 + z * 0.9)).lerp(green, Math.max(S(-z, 19, 23), S(z, 13, 18), S(Math.abs(x), 41, 46)) * 0.85).lerp(warm, SUMMER ? S(Math.hypot(base(x + 0.5, z) - base(x - 0.5, z), base(x, z + 0.5) - base(x, z - 0.5)), 0.9, 1.5) : 0); // bare stone where it is steep
    // gravel bed; it runs under the rocks, never through them
    const bed = terrain({
      w: 150, d: 100, cz: -8, seg: 1.4, height: base, material: limestone(0.35), detail: TEX.pebbles,
      color: tone,
    });
    if (SUMMER) tiled(bed, 25);

    // rock shells sampled from the same height the dogs walk on, all in one mesh
    const pos = [], col = [], idx = [], c = new THREE.Color();
    const ledges = (b) => { // each band has its own points, so the lips stay sharp; dark under every lip
      const n = b.r > 4 ? 44 : 26, tint = pick([lime, grey, warm]), at = (j, q) => { const w = wob(b, q), R = rim(b, q), u = [0, 2, w + 0.3, w, 0.3, 0][j]; return j ? R - u * b.h / 1.5 : 0; };
      for (let j = 0; j < 6; j++) {
        const o = pos.length / 3, shade = [[0, 0], [0, 0], [0.05, 0.75], [0.3, 0], [0.05, 0.9], [0.9, 1]][j];
        for (const e of [0, 1]) for (let i = 0; i <= n; i++) {
          const q = i / n * 6.2832, foot = j + e > 5, d = foot ? rim(b, q) * 1.02 : Math.max(at(j + e, q), 0), x = b.x + Math.cos(q) * d, z = b.z + Math.sin(q) * d;
          pos.push(x, base(x, z) + (foot ? -0.3 : j + e === 5 ? 0 : rockH(b, x, z)), z); c.copy(tint).lerp(gap, shade[e]); col.push(c.r, c.g, c.b);
          if (i < n) { const p = o + i, r = o + n + 1 + i; if (!e) { if (j) idx.push(p, p + 1, r); idx.push(p + 1, r + 1, r); } }
        }
      }
    };
    const rings = [0.25, 0.5, 0.68, 0.8, 0.89, 0.96, 1, 1.02];
    for (const b of boulders) {
      if (SUMMER && b.r > 1.6) { ledges(b); continue; }
      const n = b.r > 5 ? 72 : b.r > 1.6 ? (SUMMER ? 22 : 32) : SUMMER ? 11 : 16, o = pos.length / 3, tint = pick([lime, grey, warm]);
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
    const rocks = new THREE.Mesh(g, addDetail(limestone(), TEX.boulder, { scale: 0.4, strength: 0.8 })); rocks.castShadow = rocks.receiveShadow = true; scene.add(rocks); if (SUMMER) tiled(rocks, 15);

    // rounded cobbles packed between the rocks
    const onBed = () => { let x, z; do { x = -45 + rnd() * 90; z = -21 + rnd() * 37; } while (groundH(x, z) > base(x, z)); return V(x, z); };
    scatter(new THREE.SphereGeometry(1, 6, SUMMER ? 3 : 4), matte(), SUMMER ? 1500 : 3000, () => {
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
        if (!SUMMER || y < 1 + 18 * rise(mx)) list.push({ p: new THREE.Vector3(mx, y + h / 2, cliffZ(mx) + out - (y - 3) * 0.05 + rnd() * 0.8), s: new THREE.Vector3(w * 1.01, h * (0.9 + rnd() * 0.14), 3.4), rot: new THREE.Euler(0, -Math.atan(cliffZ(mx + 0.5) - cliffZ(mx - 0.5)) + (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.05), c: pick(gold).clone().multiplyScalar(seam ? 0.45 : 1.1 + rnd() * 0.12) });
        x += w;
      }
      y += h;
    }
    scatter(block, addDetail(matte({ vertexColors: true, flatShading: true, emissive: '#8a7448', emissiveIntensity: 0.5 }), TEX.boulder, { scale: 0.22, strength: 0.6 }), list.length, (i) => list[i]);

    // trees on top, a dark-to-light band below, and woods closing both ends and the near bank
    if (SUMMER) { summerWoods({ scene, terrain, rnd, tone, V, C, onBed }); return [swing(scene, V(SW.x, SW.z), 0.62)]; }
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
