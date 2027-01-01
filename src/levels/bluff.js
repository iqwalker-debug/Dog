// Level 6 — Dry limestone creek bed under a layered limestone bluff (painting 12). Boulder hopping.
import { runLevel, THREE, seeded, addDetail, matte, TEX } from '../world.js';
import { SUMMER } from '../cinema.js';
import { beds, drifts, leafMass, mixedTreeline, nearTrees, plantMeadow, shafts, turfed } from '../flora.js';
import { seedGrass } from '../props.js';
import { GREENS, PLANES, storedNoise, tiled } from './anime.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { surfMat, vista } from '../vista.js';
import { swing } from '../roadside.js';
import { sward, underPaws } from './sward.js';
import { SUN } from '../cinema.js';
import { placeProps } from '../props.js';
import * as wide from './places/bluff.js';
import { NOOKS, nooks } from './places/nooks.js';

const rnd = seeded(61), S = THREE.MathUtils.smoothstep;
// the bluff face winds; a wooded talus slope climbs to its foot
const cliffZ = (x) => -37 + 3 * Math.sin(x * 0.055 + 1) + 1.1 * Math.sin(x * 0.17);
const rise = (x) => (SUMMER ? S(x, 22, 46) : 1); // summer: the bluff climbs to the right; ahead and to the left the creek bed is a shelf high over the valley
const SW = { x: -2.7, z: -2.6 }; // summer: the old playground swing, on a level patch of trodden sand
const REST = { x: 2.4, z: 15.2, turn: 0.2 }, BOWL = { x: 0.7, z: 13.9 }, LOOK = { x: 4.6, z: 8.8 }; // summer: a bench under a parasol at the edge of the wood, water for the dogs, a rock to climb
const WALKS = [[[-3.2, -0.2], [-5.0, 3.2], [-4.2, 7.0], [-1.6, 10.2], [0.2, 12.6], [2.0, 14.2]], [[-1.6, 10.2], [1.0, 9.6], [2.4, 9.1]], [[2.0, 14.2], [7.5, 13.6], [14, 12.6], [21, 13.4]]]; // trodden ways between them
const walkD = (x, z) => { let best = 99; for (const w of WALKS) for (let i = 1; i < w.length; i++) { const [a, b] = w[i - 1], [c, d] = w[i], t = THREE.MathUtils.clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2), 0, 1); best = Math.min(best, Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t)); } return Math.min(best, wide.wayD(x, z)) + 0.22 * Math.sin(x * 1.3 + 1.7 * Math.sin(z * 0.9)); };
const SLABWAY = [[1.2, 5.6], [1.75, 3.6], [1.95, 2.2], [2.05, 0.6], [2.5, -1.4], [2.2, -3.6]]; // summer: the way the dogs take over the big slab, out to the edge
const wayD = (x, z) => { let best = 99; for (let i = 1; i < SLABWAY.length; i++) { const [a, b] = SLABWAY[i - 1], [c, d] = SLABWAY[i], t = THREE.MathUtils.clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2), 0, 1); best = Math.min(best, Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t)); } return best + 0.10 * Math.sin(x * 3.1 + 2 * Math.sin(z * 1.9)); };
const hill = (x, z) => S(-x - 0.22 * (z + 22) + 2.6 * Math.sin(z * 0.21 + 1) + 1.5 * Math.sin(x * 0.33 + z * 0.17), 8, 58) * S(Math.hypot(x + 30.4, (z + 33) * 0.8), 7, 25); // summer: 1 on the hillside that closes the left; it falls away before Windy Ledge
const land = (x, z) => 0.25 * Math.sin(x * 0.15) * Math.cos(z * 0.2) + 0.12 * Math.sin(x * 0.6 + z * 0.4)
  + S(-z, 20, 34) * 5 * rise(x) + (SUMMER ? 0 : S(cliffZ(x) - z, 0.6, 2.6) * 14)
  + S(z, 14, 26) * 2.5 + S(SUMMER ? x : Math.abs(x), 40, 56) * 3
  - (SUMMER ? (1 - rise(x)) * (S(-z, 2, 24) * 3.5 + S(-z, 5, 21) * 3.2 * (1 - S(x, 3, 11)) * (1 - S(-x, 14, 23)) + S(-z, 23, 46) * 22 * (1 - hill(x, z))) + S(-x, 43, 66) * 20 * (1 - S(-z, 16, 30)) - hill(x, z) * S(-z, 20, 56) * 9 : 0); // the meadow rolls over the edge; on the left it runs on along the hillside

// summer: under the end of the cliff the slope is broken rock, stepping down to the sea in blocks
const SEA = -19, hash2 = (a, b) => { const f = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return f - Math.floor(f); };
const crag = (x, z) => (SUMMER ? S(x, 3, 12) * (1 - S(x + 0.5 * (z + 30), 29, 37)) * S(-z, 22.6, 24.5) : 0);
const broken = (x, z, h) => {
  const u = x * 0.8 + z * 0.6, v = z * 0.8 - x * 0.6, j = Math.floor(v / 2.3), i = Math.floor(u / 3.1 + hash2(j, 3)), k = hash2(i, j); // blocks between the joints of the rock
  const deep = h - 9 * S(-z, 23, 33) - 0.6 * Math.sin(x * 0.45 + 1) * Math.sin(z * 0.3), q = deep / 1.9 + k * 0.9, f = q - Math.floor(q);
  return Math.max(-29, (Math.floor(q) + S(f, 0.62, 0.95) + 0.12 * f - k * 0.9) * 1.9);
};
const ground0 = (x, z) => { const h = land(x, z), k = crag(x, z); return k > 0 ? h + (broken(x, z, h) - h) * k : h; };

const base = (x, z) => { const h = SUMMER ? wide.shape(x, z, ground0(x, z)) : ground0(x, z); return SUMMER ? h + (land(SW.x, SW.z) - h) * (1 - S(Math.hypot(x - SW.x, z - SW.z), 2.2, 3.6)) : h; };

// boulders are part of the ground, so dogs climb over them; the first is the big slab the dogs cross in the painting
const boulders = [SUMMER ? { x: 3.7, z: 0.9, r: 4.3, h: 0.7, a: 1 } : { x: 0, z: 0, r: 5.6, h: 1.35, a: 1 }];
for (let i = 0; i < 5000 && boulders.length < 360; i++) {
  const k = rnd(), r = i < 300 ? 1.7 + k * k * 2.6 : 0.4 + k * k * 1.3, x = -44 + rnd() * 88, z = -21 + rnd() * 37;
  if (!(SUMMER && Math.hypot(SW.x - x, SW.z - z) < r + 2.6) && boulders.every((b) => Math.hypot(b.x - x, b.z - z) > (b.r + r) * 0.93)) boulders.push({ x, z, r, h: r > 1.6 ? 0.45 + r * 0.17 * (0.6 + rnd()) : r * (0.45 + rnd() * 0.3), a: rnd() * 6.28 });
}
// summer: rock breaks through in a few places only, [x, z, reach]; meadow closes over the rest
const CRAGS = [[3.7, 0.9, 5], [LOOK.x, LOOK.z, 3.4], [-11, -16.5, 6], [11.5, -17, 6.5], [20, 2, 6], [-19, 5, 6.5], [-30, -11, 6], [32, -9, 6.5], [30, 14, 4], [-33, 13, 4.5], [-9, 9.5, 3]];
const crags = (x, z) => { let k = 9; for (const [a, b, w] of CRAGS) k = Math.min(k, Math.hypot(x - a, z - b) / w); return k + 0.16 * Math.sin(x * 0.9 + 2 * Math.sin(z * 0.6)); }; // below 1: among the rocks
if (SUMMER) for (const [i, b] of boulders.entries()) if (i && crags(b.x, b.z) > (b.r > 1.6 ? 0.8 : 1) && !(b.r < 0.8 && i % 9 === 0)) { b.r = 0.02; b.h = 0.01; }
const OPEN = [[14, 0.5], [-17.5, 12.5], [-32.5, -4]]; // [x, z]: places kept open for play, 5 m round
if (SUMMER) { // no stone lies in the way there; the rock to climb is three slabs, one on the other
  for (const b of boulders) if (b !== boulders[0] && (Math.hypot(b.x - REST.x, b.z - REST.z) < b.r + 1.7 || Math.hypot(b.x - BOWL.x, b.z - BOWL.z) < b.r + 1 || Math.hypot(b.x - LOOK.x, b.z - LOOK.z) < b.r + 2.6 || walkD(b.x, b.z) < b.r + 0.3 || OPEN.some(([x, z]) => Math.hypot(b.x - x, b.z - z) < b.r + 4.5))) { b.r = 0.02; b.h = 0.01; }
  boulders.push({ x: LOOK.x, z: LOOK.z, r: 3.1, h: 0.75, a: 0.6, tint: 0 }, { x: LOOK.x - 0.6, z: LOOK.z - 0.3, r: 2.15, h: 1.35, a: 2.1, tint: 2 }, { x: LOOK.x - 1.0, z: LOOK.z - 0.1, r: 1.35, h: 1.9, a: 4.4, tint: 0 }, ...wide.SLABS);
}
// uneven outline, a shoulder no steeper than a dog can climb, then a worn, slightly tilted top
const cutRim = (b, q) => { let R = 1.12; for (let k = 0; k < 7; k++) { const c = Math.cos(q - (k + 0.7 * hash2(k, b.a)) * 0.8976); if (c > 0.1) R = Math.min(R, (0.70 + 0.32 * hash2(b.a, k + 5)) / c); } return b.r * (R + 0.02 * Math.sin(9 * q + b.a * 5)); }; // summer: broken off along straight faces, with corners
const rim = (b, q) => SUMMER ? cutRim(b, q) : b.r * (1 + 0.09 * Math.sin(2 * q + b.a) + 0.06 * Math.sin(3 * q + b.a * 2.3) + 0.03 * Math.sin(7 * q + b.a * 5));
const wob = (b, q) => 0.75 + 0.28 * Math.sin(2 * q + b.a * 3) + 0.14 * Math.sin(5 * q + b.a * 7); // where the upper step starts
// summer, big slabs: two worn steps with ledges between; no riser steeper than a dog can climb
const steps = (u, w) => (u < 0.3 ? u * 1.2 : u < w ? 0.36 + 0.07 * (u - 0.3) / (w - 0.3) : u < w + 0.3 ? 0.43 + (u - w) * 1.3 : 0.82 + 0.18 * (u - w - 0.3) / (1.7 - w));
function rockH(b, x, z) {
  const dx = x - b.x, dz = z - b.z, q = Math.atan2(dz, dx), u = Math.min(2, (rim(b, q) - Math.hypot(dx, dz)) * 1.5 / b.h);
  if (u <= 0) return 0;
  return b.h * (SUMMER && b.r > 1.6 ? steps(u, wob(b, q)) : SUMMER ? Math.min(1, 0.80 * u) * 0.92 + 0.04 * u : 1 - (1 - u / 2) ** 2) * (1 + 0.16 * (dx * Math.cos(b.a) + dz * Math.sin(b.a)) / b.r + 0.07 * Math.sin(x * 1.7 + b.a) * Math.cos(z * 1.4 - b.a));
}
function groundH(x, z) {
  let h = 0;
  for (const b of boulders) if (Math.abs(x - b.x) < b.r * 1.2 && Math.abs(z - b.z) < b.r * 1.2) h = Math.max(h, rockH(b, x, z));
  return base(x, z) + h;
}

// summer: 1 = meadow, 0 = the sand of the playground and the ground between the rocks
const spill = (x, z) => 1 - S(Math.min(Math.hypot((x - 2.1) / 1.8, z - 3.2), Math.hypot((x - 3.45) / 1.3, z - 1.0), Math.hypot((x - 0.6) / 1.3, z - 3.0)), 0.6, 1.35); // one drift runs over the near corner of the big slab
const grown = (x, z) => Math.max(S(crags(x, z), 0.45, 0.8), spill(x, z)) * S(Math.hypot(x - SW.x, z - SW.z) + 0.5 * Math.sin(x * 1.9 + z), 1.9, 3.0);
// soil and turf in the hollows of the slabs (the shader below draws the same patches)
const turf = (x, z) => 1.4 * grown(x, z) + Math.sin(x * 0.9 + 1.3 * Math.sin(z * 0.7)) * Math.sin(z * 1.1 + 1.7 * Math.sin(x * 0.5)) - 2 * (1 - S(Math.hypot(x - SW.x, z - SW.z), 1.5, 2.6));
const cover = (x, z) => turf(x, z) - (groundH(x, z) > base(x, z) + 0.04 ? 1.4 * (grown(x, z) - spill(x, z)) + 0.3 : 0); // above 0.3 something grows; thinner on rock
// broad shade that lies across the slope: long grass stands in it, the flowers stand in the sun between; the play place stays bright
const dusk = (x, z) => S(Math.sin(x * 0.133 + z * 0.30 + 1.4 * Math.sin(x * 0.08 - z * 0.05) + 0.8), 0.2, 0.45) * S(Math.hypot(x + 1, z - 1), 9, 14) * S(z, -22, -18) * S(Math.hypot(x + 17.5, z - 12.5), 1, 9) * (1 - 0.85 * S(Math.sin(x * 0.83 + 1.9 * Math.sin(z * 0.47)) * Math.sin(z * 0.91 + 1.6 * Math.sin(x * 0.39)), -0.05, 0.25)); // sun falls through the crowns in patches, and a clearing lies over the western play place
const DUSK = 'smoothstep(0.2, 0.45, sin(vDW.x*0.133 + vDW.z*0.30 + 1.4*sin(vDW.x*0.08 - vDW.z*0.05) + 0.8))*smoothstep(9., 14., distance(vDW.xz, vec2(-1., 1.)))*smoothstep(-22., -18., vDW.z)*smoothstep(1., 9., distance(vDW.xz, vec2(-17.5, 12.5)))*(1. - .85*smoothstep(-0.05, 0.25, sin(vDW.x*0.83 + 1.9*sin(vDW.z*0.47))*sin(vDW.z*0.91 + 1.6*sin(vDW.x*0.39))))';
const open = (x, z) => S(Math.min(...OPEN.map(([a, b]) => Math.hypot(x - a, z - b))), 5, 6); // 0 within 5 m of the three places kept open for play: short grass there, no big blooms
const isle = (x, z) => S(Math.sin(x * 0.55 + 1.7 * Math.sin(z * 0.31)) * Math.sin(z * 0.62 + 1.3 * Math.sin(x * 0.27) + 1), -0.10, 0.20); // 1 in an island of flowers
// limestone: blue-grey shade broken by cream leaf-dapple, with small dark pits
const FEET = { x: -60, z: -32, w: 120, d: 84, W: 1360, H: 952 }; // summer: where plants stand on bare ground, seen from above; the ground turns to dark soil and moss there
if (SUMMER) { FEET.map = new THREE.DataTexture(new Uint8Array(FEET.W * FEET.H * 2), FEET.W, FEET.H, THREE.RGFormat); FEET.map.minFilter = FEET.map.magFilter = THREE.LinearFilter; FEET.map.needsUpdate = true; const k = FEET.W / FEET.w; for (let j = 0; j < FEET.H; j++) for (let i = 0; i < FEET.W; i++) { const x = FEET.x + i / k, z = FEET.z + j / k; if (x > -8 && x < 24 && z > -6 && z < 18) FEET.map.image.data[(j * FEET.W + i) * 2 + 1] = 255 * Math.max(1 - S(walkD(x, z), 0.1, 0.95), 1 - S(wayD(x, z), 0.02, 0.62), 1 - S(Math.hypot(x - REST.x, z - REST.z + 0.5), 0.7, 2.0), 1 - S(Math.hypot(x - BOWL.x, z - BOWL.z), 0.4, 1.3)); } wide.wear(FEET); } // the second channel: worn by feet
FEET.add = (x, z, r) => { // one plant's foot, r metres wide to each side
  const k = FEET.W / FEET.w, u = (x - FEET.x) * k, v = (z - FEET.z) * k, R = r * k, P = FEET.map.image.data;
  for (let j = Math.max(1, Math.ceil(v - R)); j <= Math.min(FEET.H - 2, v + R); j++) for (let i = Math.max(1, Math.ceil(u - R)); i <= Math.min(FEET.W - 2, u + R); i++) { const q = (j * FEET.W + i) * 2; P[q] = Math.max(P[q], 255 * (1 - S(Math.hypot(i - u, j - v) / R, 0.25, 1))); }
};
const DUST = `if (feet.g > 0.) { float a_ = l_n(lp*5.3 + 3.), b_ = l_n(lp*17.), c_ = l_n(lp*41.), way = smoothstep(0.30, 0.52, feet.g + (a_ - 0.5)*0.35 + (b_ - 0.5)*0.22)*smoothstep(0.55, 0.8, normalize(vDN).y); vec3 dust = mix(vec3(0.36,0.24,0.13), vec3(0.68,0.51,0.31), a_*0.5 + b_*0.3 + feet.g*0.3)*(0.72 + 0.4*c_); dust *= 1. + 0.22*smoothstep(0.66, 0.74, c_)*smoothstep(0.45, 0.6, b_); dust = mix(dust, vec3(0.10,0.18,0.035)*(0.6 + c_), smoothstep(0.62, 0.70, a_)*smoothstep(0.95, 0.5, feet.g)); diffuseColor.rgb = mix(diffuseColor.rgb*(1. - 0.35*smoothstep(0.12, 0.40, feet.g)), dust, way); }`; // trodden earth with small stones, grass creeping in from its edges
const limestone = (joints = 1) => { // joints 0..1: how dark the cracks are
  const m = matte({ vertexColors: true, flatShading: SUMMER && joints === 1 }), hard = joints === 1; // the rocks: sharp faces, painted like the cliff
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        float l_h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float l_n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(l_h(i), l_h(i+vec2(1,0)), f.x), mix(l_h(i+vec2(0,1)), l_h(i+vec2(1,1)), f.x), f.y); }
${SUMMER ? `// short grass as one soft mass: painted blades without the holes between them, a lit side and a shade side
        vec3 softGrass(vec2 p, float lod, float n1, float n2){ float blade = smoothstep(0.02, 0.42, textureLod(uTurf, p/2.4, lod).g), sunny = smoothstep(0.30, 0.66, n1 + 0.30*(n2 - 0.5));
          return mix(vec3(0.050,0.135,0.048), vec3(0.215,0.370,0.060), sunny)*(0.74 + 0.52*blade); }` : ''}
${SUMMER && hard ? PLANES + 'varying vec2 vMoss;' : ''}`)
      .replace('#include <color_fragment>', SUMMER ? `#include <color_fragment>
        vec2 feet = textureLod(uFeet, (vDW.xz - vec2(${FEET.x}., ${FEET.z}.))/vec2(${FEET.w}., ${FEET.d}.), 0.).rg;
        ${hard ? 'vec3 fn = facet(vDW);' : ''} vec2 lp = vDW.xz + vDW.y*0.6; float n1 = l_n(lp*0.7), n2 = l_n(lp*2.9 + 7.), n3 = 0., n4 = 0., trf = 0., top = ${hard ? 'smoothstep(0.62, 0.86, fn.y)' : 'smoothstep(0.62, 0.93, normalize(vDN).y)'}, bare = 1. - smoothstep(0.03, 0.16, vColor.g - vColor.r), tl = turfLod(vDW.xz), jd = 1.;
        vec3 st = vec3(1.); if (bare > 0.) { n3 = l_n(lp*11.); n4 = l_n(lp*31.); // rock is worked out only where rock shows, and meadow only where something grows
        ${hard ? 'if (vDW.z <= -23.) {' : '{'} // the rocks further up get their paint below
        st = mix(vec3(0.56,0.60,0.74), vec3(1.10,1.00,0.84), smoothstep(0.25, 0.68, n1*0.55 + n2*0.30 + n3*0.15)); st = mix(st, vec3(1.02,0.76,0.48), 0.55*smoothstep(0.58, 0.82, l_n(lp*0.45 + 31.)*0.7 + n2*0.3)); // cool shade, cream light, ochre stains
        st *= 0.70 + 0.30*n4 + 0.32*n3;
        if (top < 1.) { float bd = vDW.y*2.6 + l_n(vDW.xz*0.5)*2. + l_n(vDW.xz*1.9)*0.5 + n3*0.12 + smoothstep(-22., -24., vDW.z)*(n2*1.6 + n1*2.), sd = fract(bd) - 0.5; st *= 1. - (1. - top)*smoothstep(0.30, 0.55, l_n(lp*1.1 + 19.))*(vDW.z < -23. ? 0.45 : 1.)*(0.55*smoothstep(-0.02, 0.0, sd)*smoothstep(0.30, 0.0, sd) - 0.22*smoothstep(-0.12, -0.03, sd)*step(sd, -0.02)); st *= 1. - 0.25*(1. - top); } // beds of rock: a dark line under each ledge, light on its lip
        vec2 q = vec2(lp.x*0.8 + lp.y*0.6, lp.y*0.8 - lp.x*0.6) + (vec2(n1, l_n(lp*0.7 + 50.)) - 0.5)*0.7 + (n2 - 0.5)*0.30 + (n3 - 0.5)*0.10; float far = 1. + 0.12*length(vViewPosition);
        vec2 ce = vec2(floor(q.y*0.62), 0.), jt = vec2(fract(q.x*0.36 + l_h(ce)) - 0.5, fract(q.y*0.62) - 0.5)/vec2(0.36, 0.62); // joints: long ones, and short ones across, like broken paving
        jd = min(abs(jt.x), abs(abs(jt.y) - 0.806)); float crag = smoothstep(-22., -24., vDW.z), broken = smoothstep(0.46, 0.60, l_n(q*1.3 + 9.)*0.7 + n2*0.3)*(1. - crag), crk = smoothstep(0.017*far*(0.5 + n3), 0.002, jd)*broken*top; if (crag > 0.) { vec2 cp = vec2(vDW.x + vDW.z*0.7, vDW.y*0.8 + vDW.z*0.3)*0.55 + (vec2(n2, n1) - 0.5)*0.5; crk = max(crk, crag*smoothstep(0.030, 0.006, abs(l_n(cp) - 0.5))*smoothstep(0.35, 0.55, l_n(cp*0.6 + 17.))); } // the fallen rock has a few wandering cracks, no paving
        st = mix(st, st*vec3(0.34, 0.30, 0.36), crk*${joints.toFixed(2)}); st *= 1. + 0.14*broken*top*smoothstep(0.03, 0.06, jd)*smoothstep(0.13, 0.06, jd);
        }
        trf = sin(vDW.x*0.9 + 1.3*sin(vDW.z*0.7))*sin(vDW.z*1.1 + 1.7*sin(vDW.x*0.5)) - 2.*smoothstep(2.6, 1.5, distance(vDW.xz, vec2(${SW.x.toFixed(2)}, ${SW.z.toFixed(2)}))) + (n2 - 0.5)*0.42 + (n3 - 0.5)*0.40 + (n4 - 0.5)*0.22${hard ? ' + vMoss.y - 1.7*smoothstep(0.10, 0.42, sin(vDW.x*1.7 + 1.4*sin(vDW.z*1.3))*sin(vDW.z*2.1 + 1.2*sin(vDW.x*1.5)) + (n2 - 0.5)*0.4)' : ''}; trf -= 0.7*smoothstep(0.80, 0.55, normalize(vDN).y); // turf lies on top, not down the sides
        ${hard ? `if (vDW.z > -23.) { // the rocks among the dogs: one stone, a light top, warm and cool sides, a few wandering cracks, moss along the edge of a step only
          float wa = abs(l_n(lp*0.9 + vec2(n2, n1)*0.35 + 60.) - 0.5), chip_ = l_n(vec2(dot(vDW.xz, normalize(vec2(-fn.z, fn.x) + 1e-4))*2.2, vDW.y*5.) + 3.);
          st = plane(normalize(mix(fn, normalize(vDN), 0.35)), n3)*mix(vec3(0.76,0.80,0.95), vec3(1.04,1.02,0.98), top)*(0.93 + 0.10*n3 + 0.07*n4)*(1. - (1. - top)*0.22*smoothstep(0.45, 0.7, chip_))*(1. - 0.55*smoothstep(0.016, 0.004, wa)*smoothstep(0.42, 0.58, n1));
          st = mix(st, mix(vec3(0.10,0.20,0.03), vec3(0.34,0.46,0.08), n3*0.6 + n4*0.4), 0.9*smoothstep(0.84, 0.92, vMoss.x + 0.42*(n2 - 0.5) + 0.30*(n3 - 0.5) + 0.16*(n4 - 0.5))*smoothstep(0.42, 0.60, n1*0.6 + n2*0.4)); }` : ''}
        }
        float lawn = smoothstep(0.20, 0.34, trf)*bare; vec3 sward = vec3(0.); if (bare < 1. || lawn > 0.) { float soft_ = ${hard ? 'step(-23., vDW.z)' : 'smoothstep(20., 13., length(vViewPosition))'}; if (soft_ < 1.) sward = turf(vDW.xz, l_n(vDW.xz*0.13 + 9.), distance(vDW, cameraPosition), tl); if (soft_ > 0.) sward = mix(sward, softGrass(vDW.xz, tl, n1, n2)${hard ? '' : '*mix(1., 0.62, smoothstep(7., 10., distance(vDW.xz, vec2(-1., 1.))))'}, soft_); } // the painted meadow shared with the river
        diffuseColor.rgb *= st; if (bare < 1.) diffuseColor.rgb = mix(sward*mix(vec3(0.62,0.74,0.80), vec3(1.), smoothstep(0.3, 0.7, n1*0.5 + n2*0.3 + l_n(lp*0.17)*0.3))*(vDW.z < 12. ? vec3(1.) : mix(vec3(1.), vec3(0.42,0.50,0.62), smoothstep(12., 16., vDW.z)*smoothstep(0.56, 0.46, l_n(lp*0.55 + 3.)*0.55 + l_n(lp*1.9)*0.45))), diffuseColor.rgb, bare); // leaf shade on the meadow under the trees
        ${hard ? `if (vDW.z > -23.) { if (trf > -0.8) { // the meadow runs over the rock as one soft mass: a lit side, a shade side, fine blades combed one way; its edge melts into the stone as moss
          if (lawn <= 0.) sward = softGrass(vDW.xz, tl, n1, n2); lawn = smoothstep(0.02, 0.40, trf + 1.2*(sward.g - 0.2))*bare;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20,0.235,0.085)*(0.6 + 0.8*n4), 0.75*top*smoothstep(-0.55, 0.12, trf + 0.5*(n3 - 0.5))); }
        diffuseColor.rgb = mix(diffuseColor.rgb, sward, lawn*top); ${DUST} }` : ''}
        if (bare > 0.${hard ? ' && vDW.z <= -23.' : ''}) { vec3 grass = mix(vec3(0.055,0.13,0.02), vec3(0.23,0.36,0.06), n3*0.6 + n4*0.4); diffuseColor.rgb = mix(diffuseColor.rgb, grass, bare*${(0.85 * joints).toFixed(2)}*top*smoothstep(0.13, 0.0, jd - 0.10*n3)*smoothstep(0.56, 0.70, n2*0.6 + n1*0.4)); // moss here and there in the joints
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16,0.115,0.055)*(0.6 + n4), 0.75*smoothstep(0.06, 0.24, trf)*bare${hard ? '*smoothstep(0.5, 0.9, top)' : ''}); diffuseColor.rgb = mix(diffuseColor.rgb, sward, lawn);
        float ft = feet.r; if (ft > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.17,0.12,0.062), vec3(0.11,0.19,0.035), smoothstep(0.36, 0.58, n2))*(0.55 + 0.9*n4), 0.8*top*(1. - lawn)*smoothstep(0.22, 0.75, ft + (n3 - 0.5)*0.35))*(1. - 0.3*ft*top); } // soil and moss round the foot of every plant, darkest in the middle
        ${hard ? '' : `if (vDW.z < -19. && vDW.x < 0.) { // the hillside on the left, seen from afar: long grass in waves, and flowers of every colour as strokes between the real ones
          float on_ = smoothstep(-19., -25., vDW.z)*smoothstep(0., -8., vDW.x), wv = l_n(vDW.xz*vec2(0.35, 0.9) + n1*1.5), tf = l_n(vDW.xz*vec2(2.6, 5.2)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.075,0.190,0.035), vec3(0.360,0.560,0.070), smoothstep(0.25, 0.75, wv*0.55 + tf*0.45))*(0.70 + 0.6*l_n(vDW.xz*vec2(9., 17.)))*1.25, 0.9*on_);
          for (int k = 0; k < 2; k++) { vec2 fp = vDW.xz*(k == 0 ? 1.1 : 2.3) + float(k)*17.3, fi = floor(fp); float h = l_h(fi), g = l_h(fi + 5.7); vec2 fd = fract(fp) - 0.5 - 0.5*(vec2(g, l_h(fi + 9.1)) - 0.5);
            vec3 fc = h < 0.26 ? vec3(0.92,0.92,0.86) : h < 0.52 ? vec3(0.95,0.66,0.04) : h < 0.74 ? vec3(0.24,0.30,0.85) : h < 0.88 ? vec3(0.85,0.20,0.10) : vec3(0.85,0.28,0.55);
            diffuseColor.rgb = mix(diffuseColor.rgb, fc, on_*smoothstep(0.10 + 0.16*g, 0.04 + 0.12*g, length(fd*vec2(1., 1.5)))*step(0.60, l_h(fi + 3.3)*0.5 + l_n(vDW.xz*0.33 + 40.)*0.4 + l_n(vDW.xz*0.12 + 11.)*0.45)); } }
        float sw_ = distance(vDW.xz, vec2(${SW.x.toFixed(2)}, ${SW.z.toFixed(2)})), near_ = length(vViewPosition); if (bare > 0. && sw_ < 8.) { // the playground: worn grass, roots of the tree beside it, petals the wind left
          float in_ = bare*(1. - lawn)*smoothstep(8., 6.5, sw_), worn = smoothstep(0.50, 0.62, n1*0.35 + n2*0.40 + n3*0.25 + 0.05*smoothstep(1., 4., sw_));
          if (worn*in_ > 0.) { float blade = l_n(vec2(vDW.x*31. + 5.*n2, vDW.z*8.)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.07,0.13,0.022), vec3(0.25,0.35,0.07), blade), in_*worn*smoothstep(0.25, 0.55, blade + 0.35*worn)); }
          vec2 rt = vDW.xz - vec2(-8.2, -3.2); float rr = length(rt), ra = (atan(rt.y, rt.x) + 0.10*sin(rr*1.7) + 0.05*sin(rr*4.1 + 2.) + 0.10*(n1 - 0.5))*2.2, rid = floor(ra), rc = (fract(ra) - 0.5)*rr/2.2, rw = (0.06 + 0.07*l_h(vec2(rid, 4.)))*smoothstep(9.5, 2., rr) + 0.01; // each root thins out along its way and dives under now and then
          if (rr < 9. && abs(rc) < 3.*rw) { float up_ = in_*smoothstep(0.30, 0.42, l_n(vec2(rid*3.7, rr*0.55)))*smoothstep(9., 8., rr); diffuseColor.rgb *= 1. - 0.45*up_*smoothstep(rw*2.6, rw, abs(rc - 0.4*rw)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.17,0.10,0.055), vec3(0.52,0.37,0.22), smoothstep(0.7, -0.8, rc/rw))*(0.7 + 0.5*l_n(vec2(rr*4., rc*90.))), up_*smoothstep(rw, rw*0.75, abs(rc))); }
          if (near_ < 11.) { vec2 pp = vDW.xz*7., pc = floor(pp), pf = fract(pp) - 0.5; float h = l_h(pc + 1.3), an = h*47.; pf += 0.5*(fract(h*vec2(17., 31.)) - 0.5); pf = mat2(cos(an), sin(an), -sin(an), cos(an))*pf; float d_ = length(pf*vec2(1., 1.7 + 0.8*pf.x))/0.17;
            if (h > 0.25) { diffuseColor.rgb *= 1. - 0.35*bare*smoothstep(1.35, 0.9, length((pf + vec2(0.03))*vec2(1., 1.7))/0.17)*smoothstep(11., 7., near_); diffuseColor.rgb = mix(diffuseColor.rgb, (h < 0.60 ? vec3(0.88,0.30,0.50) : h < 0.84 ? vec3(0.95,0.90,0.86) : vec3(0.95,0.66,0.12))*(0.8 + 0.25*step(0., pf.y)), bare*smoothstep(1., 0.8, d_)*smoothstep(11., 7., near_)); } } }`}
        ${DUST}
        diffuseColor.rgb *= mix(vec3(1.), vec3(0.46,0.57,0.74), ${DUSK});` : `#include <color_fragment>
        vec2 lp = vDW.xz + vDW.y*0.6, lq = vec2(lp.x*0.8 + lp.y*0.6, lp.y*0.8 - lp.x*0.6)*vec2(0.9, 1.7);
        float dap = l_n(lp*0.33)*0.45 + l_n(lq*1.3)*0.33 + l_n(lq*4.1)*0.22;
        diffuseColor.rgb *= mix(vec3(0.48,0.53,0.63), vec3(1.12,1.04,0.88), smoothstep(0.44, 0.54, dap));
        diffuseColor.rgb *= 1.0 - 0.35*smoothstep(0.74, 0.82, l_n(lp*7.3)*0.7 + l_n(lp*2.1)*0.3);
        float crk = abs(fract(lq.y*0.16 + l_n(lp*0.5)*0.22 + l_n(lp*2.7)*0.04) - 0.5); // broken joints across the slabs
        diffuseColor.rgb *= 1.0 - 0.6*smoothstep(0.008, 0.003, crk)*smoothstep(0.42, 0.6, l_n(lp*0.6 + 5.));`);
    if (SUMMER && hard) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aMoss; varying vec2 vMoss;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMoss = aMoss;');
    if (SUMMER) { storedNoise(sh, 'l_n'); turfed(sh); sh.uniforms.uFeet = { value: FEET.map }; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uFeet;'); }
    if (SUMMER) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*vec3(0.30, 0.26, 0.18);'); // warm bounce light in the shade
  };
  return m;
};

/** Summer: the bluff as one rock face. Beds of stone are swept along a bent line; each bed is cut into blocks that stand out or lie back, thin seams run between, gullies cut through. */
const cliffLine = new THREE.CatmullRomCurve3([[84, -30], [67, -34], [53, -37], [43, -35.5], [35, -38], [29.5, -43], [28, -51], [33, -64]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
function rockFace(scene, rnd) {
  const line = cliffLine, long = line.getLength(), low = -17, A = [0]; while (A.at(-1) < long) { const a = A.at(-1); A.push(Math.min(long, a + 1.25 - 0.75 * S(a, 36, 44) * (1 - S(a, 66, 74)))); } const N = A.length - 1; // finer where a dog comes near
  const hash = (a, b) => { const f = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return f - Math.floor(f); }, wave = (a, k) => Math.sin(a * 0.21 + k) * 0.6 + Math.sin(a * 0.53 + k * 2.1) * 0.4;
  const rows = []; let y = low; for (let j = 0; y < 18.5; j++) { // [height, how far out, bed, which edge of the bed, metres under the ledge above]
    const thin = Math.sin(y * 0.55) > 0.45, seam = !thin && j % 2 === 1, h = seam ? 0.22 + rnd() * 0.25 : thin ? 0.3 + rnd() * 0.55 : 1.2 + 4.2 * rnd() ** 1.5, out = (seam ? -0.5 : thin ? (j % 2 ? 0.1 : -0.35) - 0.5 : rnd() * 0.5) - (y - low) * 0.085; // walls of massive stone between bands of thin beds
    if (seam) rows.push([y + 0.02, out, j, 0, 0], [y + h - 0.02, out, j, 1, 0]); else rows.push(...[[0, -0.34, 0], [0.10, -0.06, 1], [0.5, 0.08, 1], [0.88, 0.02, 2], [1, -0.30, 3]].map(([k, o, e]) => [y + k * h - (e === 3 ? 0.02 : 0), out + o, j, e, thin ? 9 : (1 - k) * h])); y += h; } // each bed with worn, rounded edges
  rows.unshift([-30, 2.6, -1, 0], [-22, 1.9, -1, 1], [-18.6, 1.3, -1, 2], [-17.1, 0.3, -1, 3]); // its foot stands in the sea
  const top = y; for (const [d, up] of [[1.5, 0.25], [4, 0.6], [9, 0.7], [16, 0.2]]) rows.push([y + up, -(y - low) * 0.075 - d, 999, 9]);
  const arc = []; A.forEach((a, i) => { const g = Math.min(1, Math.abs(((a + 3 * wave(a, 1)) % 17) - 8) / 1.3), d = 2.2 * wave(a, 0) - 3 * (1 - g); arc.push(i ? arc[i - 1].s + Math.hypot(a - arc[i - 1].a, d - arc[i - 1].d) : 0); arc[i] = { a, d, s: arc[i] }; }); arc.forEach((q, i) => { arc[i] = q.s; }); // the length along the rock itself, so the paint does not stretch into the gullies
  const CORNERS = [[17.5, 99, 2.6, 69.4], [12.8, 14.9, 1.7, 70.6], [8.3, 10, 2.2, 71.6], [3.4, 4.6, 1.5, 70]]; // [from height, to height, how deep, from where along the wall]: corners that have broken off at the end of the bluff
  const rowY = {}; for (const [h, , bed, e] of rows) if (e === 0) rowY[bed] = h; // the foot of each bed: its joints lean from there, some left, some right
  const ledges = [], P = [], U = [], idx = [], p = new THREE.Vector3(), t = new THREE.Vector3();
  for (const [h, out, bed, e, drop = 9] of rows) for (let i = 0; i <= N; i++) {
    const a = A[i], w = 1.7 + 8 * hash(bed, 1) ** 2, tip = e === 9 ? 0 : (h - (rowY[bed] ?? h)) * (0.12 + 0.46 * Math.sin(A[i] * 0.42 + bed * 2.4)) + (e > 0 && e < 3 ? 0.5 * (hash(bed * 3 + e, 69) - 0.5) : 0), A_ = A[i] + tip, jog = e === 9 ? 0 : 5 * (hash(bed, 61) - 0.5), cut = A_ / w + hash(bed, 2) * 7 + 0.42 * Math.sin(A_ * 1.25 / w + bed * 2.1) + 0.2 * Math.sin(A_ * 2.6 / w + bed), block = Math.floor(cut), g = Math.min(1, Math.abs(((A_ + jog + 17 + 3 * wave(A_, 1)) % 17) - 8) / (1.3 + 1.2 * hash(bed, 63))); // g: 0 in a gully, which steps aside at every ledge
    const d = out - (e > 1 ? CORNERS.reduce((v, [lo, hi, deep, from]) => (h > lo && h < hi ? deep * S(a, from, from + 2.4) * (0.55 + 0.45 * Math.sin(3.1416 * Math.min(1, (h - lo) / Math.min(4, hi - lo)))) : v), 0) : 0) + 2.2 * wave(a + 0.5 * jog, h * 0.02) - 3 * (1 - g) * (e === 9 ? 0 : 1) + (e === 9 ? 0 : (hash(block, bed) + (hash(block + 1, bed) - hash(block, bed)) * S((cut - block) * w, w - 0.7, w) - 0.5) * 1.5 - (hash(block, bed + 31) < 0.14 ? 0.9 * S(Math.min(cut - block, block + 1 - cut) * w, 0, 0.5) : 0) + 0.9 * wave(a * 2.3, bed * 0.4) + 0.28 * wave(a * 9 + h, bed) - 0.45 * S(0.55 - Math.abs((cut - block) * w - 0.45), 0, 0.4) - (e > 1 && hash(block, bed + 77) < 0.4 ? 0.7 * S(1.3 - (cut - block) * w, 0, 0.9) : 0)); // some blocks have lost a corner
    line.getPointAt(a / long, p); line.getTangentAt(a / long, t); if (e === 3 && a > 40 && a < 72 && h > -9 && h < 12 && hash(i, bed + 9) < 0.16) ledges.push(Object.assign(new THREE.Vector3(p.x + t.z * (d + 0.15), h + 0.1, p.z - t.x * (d + 0.15)), { arc: arc[i], h })); P.push(p.x + t.z * d, h + (e === 9 ? 0 : 0.9 * wave(a * 0.6, 4) + (hash(block, bed + 50) - 0.5) * 0.26), p.z - t.x * d); U.push(arc[i], h, drop);
  }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < N; i++) { const q = j * (N + 1) + i, r = q + N + 1; idx.push(q, r, q + 1, q + 1, r, r + 1); }
  const flat = new THREE.BufferGeometry(); flat.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); flat.setAttribute('aFace', new THREE.Float32BufferAttribute(U, 3)); flat.setIndex(idx);
  flat.computeVertexNormals(); const g = flat.toNonIndexed(), soft = g.attributes.normal.clone(); g.computeVertexNormals(); { const q = g.attributes.normal; for (let i = 0; i < q.count; i++) { t.fromBufferAttribute(q, i); p.fromBufferAttribute(soft, i); t.multiplyScalar(0.25 + 2 * S(1 - t.dot(p), 0.10, 0.30)).add(p).normalize(); /* hard at a real corner, round elsewhere */ q.setXYZ(i, t.x, t.y, t.z); } } const n = g.attributes.normal, G = g.attributes.position, col = [], c = new THREE.Color(), sun = new THREE.Vector3(-0.72, 0.60, 0.35), warm = new THREE.Color('#ffe0a4'), cool = new THREE.Color('#aaa3b4');
  for (let f = 0; f < n.count; f++) { // the light is painted: warm sun from the upper left, so faces and lips that look there are bright and the sides of the blocks lie in blue-violet shade
    const h = G.getY(f), sunny = t.fromBufferAttribute(n, f).dot(sun), lit = S(sunny, -0.05, 0.62); c.copy(cool).lerp(warm, lit).multiplyScalar(0.92 + 0.84 * lit + 0.22 * S(soft.getY(f), 0.15, 0.55) - 0.25 * S(-soft.getY(f), 0.08, 0.4));
    if (h > top) c.set('#6f9a35'); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const SHW = 1024, SHH = 400, shade = new Uint8Array(SHW * SHH), aw = arc[N]; // the shadows of the bushes on the ledges, thrown down and away from the sun: arc length by height -18..22
  ledges.forEach((q, n) => { const w = 0.55 + 0.45 * hash(n, 5), X = q.arc - 0.9 * w - 0.2, Y = q.h - 1.55 * w; for (let j = Math.floor((Y - 2 * w + 18) * 10); j < (Y + 2 * w + 18) * 10; j++) for (let i = Math.floor((X - 2 * w) / aw * SHW); i < (X + 2 * w) / aw * SHW; i++) { const u = (i / SHW * aw - X) / (1.6 * w), v = (j / 10 - 18 - Y) / (1.8 * w), k = Math.hypot(u + 0.35 * v, v) + 0.16 * Math.sin(5 * Math.atan2(v, u) + n); if (i >= 0 && j >= 0 && j < SHH) shade[j * SHW + i] = Math.max(shade[j * SHW + i], 255 * (1 - S(k, 0.7, 1))); } });
  const cast = new THREE.DataTexture(shade, SHW, SHH, THREE.RedFormat); cast.minFilter = cast.magFilter = THREE.LinearFilter; cast.needsUpdate = true;
  const m = matte({ vertexColors: true }); m.onBeforeCompile = (sh) => {
    sh.uniforms.uCast = { value: cast }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aFace; varying vec4 vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFace = vec4(aFace, normal.y);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vFace; uniform sampler2D uCast;\nfloat rk(vec2 p){ return 0.; }').replace('#include <color_fragment>', `#include <color_fragment>
      bool turf = vColor.g > vColor.r*1.15 && vColor.g > vColor.b; diffuseColor.rgb = turf ? diffuseColor.rgb*(0.6 + 0.8*rk(vFace.xy*vec2(7., 9.))) : diffuseColor.rgb; if (!turf) { // one stone in painted light: large soft planes, shade under every ledge, a few water stains, the shadow of the trees on top, moss on the ledges
        vec2 fp = vFace.xy; float a1 = rk(fp*vec2(0.35, 0.55)), a2 = rk(vec2(fp.x*1.7 + fp.y*0.5, fp.y*2.6) + 9.), a3 = rk(fp*vec2(7., 9.) + a2*2.), w1 = abs(rk(fp*vec2(0.62, 0.11) + (vec2(a2, a3) - 0.5)*vec2(0.24, 0.10) + 40.) - 0.5);
        float under = smoothstep(0.16, 0.0, vFace.z - 0.12 - 1.7*pow(rk(vec2(fp.x*0.38, 5.)), 2.) - 0.14*a2)*(1. - smoothstep(0.30, 0.6, vFace.w)); // how far the ledge above throws its shade
        float bush = textureLod(uCast, vec2(fp.x/ARC, (fp.y + 18.)/40.), 0.).r; float crown = fp.y < TOP - 7. ? 0. : smoothstep(-0.25, 0.25, fp.y - TOP + 0.4 + 5.5*rk(vec2(fp.x*0.16, 3.)) + 1.3*(a1 - 0.5) + 0.5*(a2 - 0.5)); // the trees on the edge
        float run = smoothstep(0.60, 0.72, rk(vec2(fp.x*0.30 + 0.22*a1, fp.y*0.03 + 33.))); // where water comes down
        float a4 = rk(fp*vec2(23., 27.)), pc = rk(fp*vec2(0.21, 0.29) + 83. + a2*0.45)*0.8 + a1*0.2, pw = rk(fp*vec2(0.27, 0.36) + 31. + a2*0.45)*0.8 + a3*0.2, w2 = abs(rk(fp*vec2(1.5, 0.34) + a2*0.5 + 70.) - 0.5), w3 = abs(rk(fp*vec2(0.16, 0.95) + a2*0.5 + 12.) - 0.5);
        diffuseColor.rgb *= mix(vec3(1.), vec3(0.50,0.57,0.72), 0.9*smoothstep(0.38, 0.50, pc))*mix(vec3(1.), vec3(1.02,0.75,0.45), 0.8*smoothstep(0.53, 0.61, pw)); // weathered blue-grey over most of it, ochre where it broke
        diffuseColor.rgb *= (0.72 + 0.34*a3 + 0.30*a4)*(1. - 0.55*smoothstep(0.42, 0.56, a2)*smoothstep(0.022, 0.005, w2))*(1. - 0.42*smoothstep(0.40, 0.56, a1)*smoothstep(0.024, 0.006, w3)); // grain, cracks down the blocks and short level ones
        float li = a2*0.50 + a3*0.32 + a4*0.18; diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.36,0.41,0.37), vec3(0.50,0.27,0.05), step(0.5, pw))*(0.6 + 0.8*a4), 0.8*smoothstep(0.585, 0.61, li)*smoothstep(0.42, 0.52, a1)); // lichen, pale and orange
        diffuseColor.rgb *= (0.86 + 0.10*a2 + 0.16*a3)*mix(vec3(0.95,0.96,1.0), vec3(1.06,1.03,0.98), smoothstep(0.3, 0.7, a1))*(1. - 0.40*smoothstep(0.44, 0.62, a1)*smoothstep(0.014, 0.004, w1));
        diffuseColor.rgb *= mix(vec3(1.), vec3(0.66,0.585,0.51), 0.85*run)*mix(vec3(1.), mix(vec3(0.84,0.84,0.90), vec3(0.52,0.51,0.62), smoothstep(0., 0.25, vColor.r - vColor.b)), max(under, crown))*mix(vec3(1.), vec3(0.34,0.37,0.54), bush);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.10,0.20,0.035)*(0.6 + a3), smoothstep(0.35, 0.8, vFace.w)*smoothstep(0.42, 0.58, a1*0.5 + a2*0.5)); }`.replaceAll('TOP', top.toFixed(1)).replace('ARC', aw.toFixed(2)))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*vec3(0.52, 0.48, 0.44);');
    storedNoise(sh, 'rk'); };
  const face = new THREE.Mesh(g, m); face.name = 'bluff'; scene.add(face); return { top: top + 0.4, ledges };
}

/** A pebble broken along a few flat faces. */
function chip(fine) {
  const r = seeded(29), cuts = Array.from({ length: 9 }, () => ({ n: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), d: 0.62 + r() * 0.25 })), g = fine ? new THREE.DodecahedronGeometry(1) : new THREE.IcosahedronGeometry(1), P = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); let R = 1; for (const c of cuts) { const k = v.dot(c.n); if (k > 0.05) R = Math.min(R, c.d / k); } P.setXYZ(i, v.x * R, v.y * R, v.z * R); } g.computeVertexNormals(); return g;
}

/** Rock that fell from the cliff: blocks with broken corners, big ones in the surf, small ones on the ledges. Adds them to the lists of the rock mesh; returns [x, z, radius at the waterline]. */
function fallen(pos, col, idx, tints) {
  const r = seeded(19), shapes = [2, 2, 2, 2, 4, 4, 4, 4].map((fine) => {
    const cuts = Array.from({ length: 13 }, () => ({ n: new THREE.Vector3(r() - 0.5, (r() - 0.5) * 0.9, r() - 0.5).normalize(), d: 0.52 + r() * 0.3 })), g0 = new THREE.IcosahedronGeometry(1, fine); g0.deleteAttribute('uv'); g0.deleteAttribute('normal'); const g = mergeVertices(g0, 1e-3), P = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); let R = 0.95; for (const c of cuts) { const k = v.dot(c.n); if (k > 0.05) R = Math.min(R, c.d / k); } v.multiplyScalar(R * (1 + 0.025 * Math.sin(v.x * 17 + v.y * 23) * Math.sin(v.z * 19))); P.setXYZ(i, v.x, v.y, v.z); } return g; });
  const wet = [], m = new THREE.Matrix4(), v = new THREE.Vector3(), p = new THREE.Vector3(), t = new THREE.Vector3(), c = new THREE.Color(), sea = new THREE.Color('#5d5a50');
  const put = (x, z, s) => {
    const h = Math.max(base(x, z), SEA - s * 0.75), o = pos.length / 3, g = shapes[((r() * 4) | 0) + (s > 1.3 ? 4 : 0)], P = g.attributes.position, tint = tints[(r() * tints.length) | 0];
    m.compose(p.set(x, h + s * (0.1 + 0.25 * r()), z), new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 0.8, r() * 6.28, (r() - 0.5) * 0.8)), t.set(s * (0.95 + r() * 0.5), s * (0.6 + r() * 0.35), s * (0.8 + r() * 0.3)));
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); c.copy(tint).lerp(sea, 0.8 * (1 - S(v.y + 0.3 * Math.sin(v.x * 2 + v.z * 3), SEA + 0.2, SEA + 1.1))); col.push(c.r, c.g, c.b); } // dark and wet to the height of the surf
    for (let i = 0; i < g.index.count; i++) idx.push(o + g.index.getX(i)); if (h - s * 0.4 < SEA) wet.push([x, z, s * 0.95]); };
  for (let i = 0; i < 74; i++) { cliffLine.getPointAt(0.5 + 0.5 * (i + r()) / 74, p); cliffLine.getTangentAt(0.5 + 0.5 * (i + 0.5) / 74, t); const s = 0.45 + 2.3 * r() ** 2.4, d = 1.6 + s * 0.6 + r() ** 1.6 * 11, x = p.x + t.z * d, z = p.z - t.x * d; if (z < -25) put(x, z, s); } // round the end of the cliff
  for (let i = 0; i < 60; i++) { const x = 6 + r() * 24, z = -25.5 - r() * 22, s = 0.3 + 1.5 * r() ** 3; put(x, z, s); }
  for (let i = 0; i < 46; i++) { const k = (i / 8) | 0, a = r() * 6.28, d = 7 * r() ** 1.5, s = (i % 8 ? 0.4 + 1.5 * r() ** 2 : 1.9 + 1.5 * r()); put([10, 15, 21, 25, 18, 13][k] + Math.cos(a) * d, [-50, -57, -52, -61, -66, -44][k] + Math.sin(a) * d, s); } // reefs of it, out in the surf
  return wet;
}

/** The sea at the foot of the cliff: deep blue like the far sea, which it fades into, green over the shelf, with surf that runs up the rocks and draws back. One draw call. */
function surf(scene, wet) {
  const x0 = 2, z0 = -92, w = 62, d = 64, P = [], D = [], I = [], land = [], n = w + 1;
  for (let i = 0; i <= w; i += 1) for (let j = 0; j <= d; j += 1) if (base(x0 + i, z0 + j) > SEA && z0 + j > -58) land.push([x0 + i, z0 + j, 0.4]);
  for (let i = 0; i <= 60; i++) { const p = cliffLine.getPointAt(0.4 + 0.6 * i / 60); land.push([p.x, p.z, 3.2]); } land.push(...wet);
  for (let j = 0; j <= d; j++) for (let i = 0; i <= w; i++) { const x = x0 + i, z = z0 + j; P.push(x, SEA, z); D.push(land.reduce((m, q) => Math.min(m, Math.hypot(q[0] - x, q[1] - z) - q[2]), 40), S(z, z0 + 1, z0 + 15) * S(x, x0, x0 + 9)); if (i && j) { const q = j * n + i; I.push(q - n - 1, q - 1, q, q - n - 1, q, q - n); } }
  const g = new THREE.BufferGeometry().setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 2));
  const m = new THREE.Mesh(g, surfMat()); m.name = 'surf'; m.userData.treatAsOpaque = true; scene.add(m);
}

/** Summer: flowers in every gap between the stones, woods on the right and behind, and the valley ahead and on the left. */
function summerWoods({ scene, terrain, rnd, tone, V, C, onBed }) {
  const cliff = rockFace(scene, rnd);
  const im4 = new THREE.Matrix4(), foot = (ground) => { // every card stands on the ground of its own spot, a little sunk
    const im = scene.children.at(-1); for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, im4); const e = im4.elements; e[13] = ground(e[12], e[14]) - 0.3 - e[5] * 0.02; im.setMatrixAt(i, im4); } im.computeBoundingSphere(); };
  const row = (x0, z0, x1, z1, runs, o, ground = base) => { for (let k = 0; k < runs; k++) { const p = (q) => new THREE.Vector3(x0 + (x1 - x0) * q / runs, 0, z0 + (z1 - z0) * q / runs); mixedTreeline(scene, p(k), p(k + 1), { cols: GREENS, r: rnd, ...o }); foot(ground); } };
  const skip = (trees) => { for (let i = 0; i < trees * 6; i++) rnd(); }; // for rows that are gone or have their own seed: what is planted after them keeps its place
  const join = (k) => { // the last k rows in one draw call, for rows that come into view together
    const set = scene.children.slice(-k), all = (f) => Float32Array.from(set.flatMap((o) => Array.from(f(o).array))), g = set[0].geometry.clone(); g.setAttribute('aRect', new THREE.InstancedBufferAttribute(all((o) => o.geometry.attributes.aRect), 4));
    const im = new THREE.InstancedMesh(g, set[0].material, set.reduce((n, o) => n + o.count, 0)); im.instanceMatrix.array.set(all((o) => o.instanceMatrix)); im.instanceColor = new THREE.InstancedBufferAttribute(all((o) => o.instanceColor), 3); im.computeBoundingSphere(); im.name = set[0].name; scene.remove(...set); set.forEach((o) => o.geometry.dispose()); scene.add(im); };
  row(82, -37, 33, -45, 3, { n: 14, h: [4, 8], depth: 4 }, () => cliff.top); // on the bluff, and at its foot
  row(70, -31, 34, -32, 2, { n: 14, h: [2.5, 6], depth: 4 }); skip(36);
  { // sunbeams in the wood on the right
    skip(104);
    shafts(scene, [[50, -5, 0.9], [51.5, -9, 1.3], [53, -13, 0.8], [47.5, 3, 0.7], [50, 17, 1.2], [51.5, 13, 0.9], [48, 24, 0.8]].map(([x, z, w]) => [x, base(x, z) + 6.8, z - 4, w])); }
  { // the wood round the walk, in layers outside its hedge: dark trunks, a sunlit middle, bushes, pale trees in the air behind; the thinner places let the sky down
    const r = seeded(5), hole = ({ x, z }) => wide.inside(x, z) || Math.sin(x * 0.11 + 2) * Math.sin(z * 0.13 + x * 0.05) > 0.62; skip(101 + 56 + 48);
    for (const part of wide.sections()) { const was = scene.children.length, out = (k, d) => { const e = part[Math.min(part.length - 1, k)]; return [e.x + e.nx * d, e.z + e.nz * d]; };
      for (const [d, step, o] of [[4.6, 9, { n: 6, h: [1.8, 3.2], depth: 1.5, bush: true }], [7.5, 12, { n: 2, h: [8.5, 12], depth: 2, lit: 0.62 }], [10.5, 12, { n: 5, h: [6.5, 10.5], depth: 3, lit: 1.08 }], [13, 12, { n: 6, h: [3.6, 6], depth: 2, bush: true, lit: 0.7 }], [17, 12, { n: 5, h: [9, 14], depth: 4, lit: 1.12, veil: '#a9cfe0' }]]) for (let k = 0; k < part.length - 1; k += step) row(...out(k, d), ...out(k + step, d), 1, { ...o, r, hole });
      join(scene.children.length - was); } }
  row(-50, -22, -71, -56, 3, { n: 14, h: [9, 14], depth: 8 }); join(3); row(-46, -25, -58, -57, 2, { n: 17, h: [3, 6], depth: 7, bush: true }); row(-41, -30, -45, -57, 2, { n: 20, h: [3, 6], depth: 7, bush: true }); row(-39, -36, -42, -55, 2, { n: 24, h: [3, 6], depth: 9, bush: true }); join(6); // the far picture is coarse from here on round
  row(-66, -56, -41, -56.5, 2, { n: 26, h: [4, 8], depth: 5 }); row(-62, -50, -44, -52, 2, { n: 22, h: [3, 5], depth: 8, bush: true }); // the far edge of the shoulder on the left
  { const r = seeded(29); row(-15, -33, -27, -57, 2, { n: 12, h: [4, 7.5], depth: 7, r, lit: 1.15 }); row(-13, -29, -25, -55, 1, { n: 16, h: [3, 5], depth: 5, bush: true, r, lit: 1.2 }); row(-24, -31, -46, -44, 1, { n: 9, h: [2.4, 4.4], depth: 10, bush: true, r, lit: 1.15 }); } // shrubs down its side
  row(-42, -24, 20, -24, 3, { n: 13, h: [0.9, 2.2], depth: 2.5, bush: true }); // the near edge of the far picture stays behind these
  vista(scene, { coast: true, turn: 0.3, glint: 0.32, far: [7000, 1000, 260], near: 4.5 });
  const tall = [], heap = [], twigs = []; // no tree at the drop or anywhere the lens can reach, but two high crowns: the valley stays open
  const rim = (q) => { const e = wide.edge[(q * wide.edge.length) | 0]; return [e.x + e.nx * 4, e.z + e.nz * 4]; }; // round the limits of the walk
  for (let i = 0; i < 20; i++) { const [x, z] = rim((i + 0.2 + rnd() * 0.6) / 20); tall.push({ p: V(x + (rnd() - 0.5) * 4, z + (rnd() - 0.5) * 4), h: 6 + rnd() * 4, turn: rnd() * 6, k: 0.75 + rnd() * 0.3 }); } // whole trees where the player comes close
  for (let i = 0; i < 44; i++) { // loose bushes between them, no two alike
    const [x, z] = rim((i + rnd()) / 44), w = 0.5 + rnd() * 0.7, bx = x + (rnd() - 0.3) * 5 * Math.sign(x), bz = z + (rnd() - 0.5) * 5, tint = ['#ffffff', '#d6dc8c', '#a8d8c0', '#dfe65a'][(rnd() * 4) | 0];
    for (let j = 0, n = 3 + rnd() * 4; j < n; j++) { const a = j * 2.4, d = w * 0.75 * Math.sqrt(j), p = V(bx + Math.cos(a) * d, bz + Math.sin(a) * d); p.y += w * (0.35 + 0.5 * rnd() + (j ? 0 : 0.4)); heap.push({ p, s: w * (0.7 + rnd() * 0.4), k: 0.7 + 0.6 * rnd(), tint }); if (j % 2) twigs.push({ p: p.clone().add(new THREE.Vector3((rnd() - 0.5) * w, w * (0.5 + rnd() * 0.5), (rnd() - 0.5) * w)), s: w * (0.8 + rnd() * 0.5), k: 0.9 + 0.4 * rnd(), tint }); }
  }
  { const r = seeded(23); for (let i = 0; i < 150; i++) { const cove = i < 90, x = cove ? 4 + r() * 26 : -44 - r() * 20, z = cove ? -23.5 - r() * 15 : -22 - r() * 26, h = base(x, z), w = cove ? 0.35 + 0.5 * r() : 0.9 + 0.9 * r(); if (h < SEA + 2) continue; // scrub on the broken ledges, and over the bare shoulder on the left
    for (let j = 0; j < (cove ? 3 : 4); j++) heap.push({ p: new THREE.Vector3(x + (r() - 0.5) * w * 1.8, h + w * (0.2 + 0.45 * r() + (j ? 0 : 0.4)), z + (r() - 0.5) * w * 1.8), s: w * (0.7 + 0.4 * r()), k: 0.6 + 0.6 * r(), tint: ['#ffffff', '#d6dc8c', '#a8d8c0', '#dfe65a'][(r() * 4) | 0] }); } }
  tall.push({ p: V(-8.2, -3.2), h: 12.5, turn: 3.1, k: 1.05, kind: 2 }, { p: V(20, 5), h: 12, turn: 3, k: 0.85, kind: 2 }); // high crowns that frame the view from above: the lens passes under them
  cliff.ledges.forEach((q, i) => { const f = (n) => { const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); }, w = 0.22 + 0.4 * f(1) ** 2, tint = ['#ffffff', '#dfe65a', '#a8d8c0'][i % 3]; for (let j = 0; j < 3; j++) (j < 2 ? heap : twigs).push({ p: q.clone().add(new THREE.Vector3((f(j + 2) - 0.5) * w * 2.4, w * (j < 1 ? 0.3 : -0.35), (f(j + 5) - 0.5) * w * 2.4)), s: w * (0.8 + 0.5 * f(j + 8)), k: 0.55 + 0.6 * f(j + 11), tint }); }); // plants that found a hold on the ledges, some hang over
  const more = wide.greens(base); heap.push(...more.heap); twigs.push(...more.twigs); tall.push(...more.trees);
  const reach = (q) => wide.inside(q.p.x, q.p.z); nearTrees(scene, tall.filter(reach), true); nearTrees(scene, tall.filter((q) => !reach(q))); // drawn bark, and boughs that melt at the lens, only where a dog can walk up to the tree
  leafMass(scene, heap); leafMass(scene, twigs, true);
  const soil = C('#5f8a34'), earth = C('#33461c'), root = (x, z) => (turf(x, z) > 0.2 || S(-z, 19, 23) || S(z, 13, 18) ? soil : earth); // what the feet of the plants fade into: never pale sand
  const footed = (q) => { if (q.kind === 'clump' && q.s > 0.3) FEET.add(q.x, q.z, 0.08 + q.s * 0.36); return q; };
  const free = (p) => walkD(p.x, p.z) > 0.62 && Math.hypot(p.x - REST.x, p.z - REST.z + 0.4) > 1.5 && Math.hypot(p.x - BOWL.x, p.z - BOWL.z) > 0.8;
  const low = (q) => { const k = 1 - S(Math.hypot(q.x - 2.4, q.z - 1), 3.6, 6); return k > 0 && q.kind === 'clump' ? { ...q, s: Math.min(q.s, 1.4 - 1.08 * k), cell: q.cell === 3 || q.cell === 11 ? (q.s > 0.8 ? 5 : q.s > 0.55 ? 2 : 6) : q.cell } : q; }; // short grass where the dogs stand at the start
  const tuft = (q) => { const d = dusk(q.x, q.z), k = Math.abs(Math.sin(q.x * 12.9 + q.z * 78.2) * 43758.5) % 1; // in the shade: long blades, a flower here and there
    if (q.kind !== 'clump') return { ...q, s: q.s * 1.35 }; if (k < d * 0.86) { const f = isle(q.x, q.z), n = Math.abs(Math.sin(q.x * 53.1 + q.z * 29.3) * 19417.7) % 1; return n < 0.12 + 0.5 * f ? { ...q, cell: [1, 5, 0, 5, 1, 2][(k * 97 | 0) % 6], hue: undefined, s: 0.5 + 0.3 * k, lit: -0.25 * d } : { ...q, cell: n < 0.66 ? 7 : n < 0.84 ? 8 : n < 0.93 ? 6 : 4, s: Math.max(q.s, 0.62 + 0.36 * k), lit: (0.35 * n - 0.6) * d }; }
    const grass = q.cell === 6 || q.cell === 7, h = (n) => Math.abs(Math.sin(q.x * 41.3 + q.z * 17.7 + n) * 24634.6) % 1;
    if (Math.hypot(q.x + 1, q.z - 1) > 8) { const m = isle(q.x, q.z); // away from the play place: islands where flowers of every colour stand together, long grass between
      return h(1) < (grass ? 0.30 + 0.60 * m : 0.55 + 0.45 * m) ? { ...q, cell: !grass && h(2) < 0.25 ? q.cell : [0, 3, 2, 1, 11, 5, 0, 2, 3][(h(3) * 9) | 0], hue: undefined, s: 0.60 + 0.46 * m * h(4), lit: 0.12 - 0.6 * d } : { ...q, cell: h(2) < 0.86 ? 7 : 4, hue: undefined, s: 0.48 + 0.28 * h(4), lit: 0.08 - 0.6 * d }; }
    return grass ? { ...q, s: q.s * 0.8, lit: 0.10 } : spill(q.x, q.z) > 0.2 && k > 0.25 ? { ...q, cell: 6, hue: undefined, s: Math.min(q.s * 0.7, 0.34), lit: 0.12 } : { ...q, s: Math.min(q.s * 1.3, Math.max(q.s, 0.8)), lit: 0.10 }; };
  const MIX = [0, 5, 3, 1, 0, 5, 11, 1, 3, 0, 5, 2], mixed = (q) => { // no belt of one colour: every flowering tuft draws its own, few of them pink; low where the slope begins, so the eye passes over
    if (q.kind !== 'clump' || q.cell === 6 || q.cell === 7 || q.cell === 4 || q.cell === 8) return q; const h = Math.abs(Math.sin(q.x * 27.1 + q.z * 63.7) * 35711.3) % 1;
    return { ...q, cell: MIX[(h * 12) | 0], hue: undefined }; }, brow = (q) => (Math.hypot(q.x + 30.4, q.z + 28) < 9 ? { ...q, s: Math.min(q.s, q.z < -27 ? 0.26 : 0.4) } : q.z < -4 && q.z > -23 && q.x > -20 && q.x < 9 ? { ...q, s: Math.min(q.s, q.z > -13 ? 0.40 : 0.55) } : q.z < -23 && q.x < 0 ? { ...q, s: q.s * (1 + 1.3 * S(-q.z, 23, 34)), lit: 0.2 } : q); // seen from afar only: whole drifts
  const EYES = [[-0.93, 1.59, 5.08], [-1.06, 2.29, 6.47]], PACK = [[-0.5, 0.24, 0.5], [1.12, 1.1, 1.43], [2.69, 1.13, 1.45], [4.28, 1.14, 1.45]]; // the start: the lens on a wide screen and on a phone, and the dogs
  const clearOf = (q) => q.kind !== 'clump' || q.z < 0 || q.z > 7 || EYES.every(([ex, ey, ez]) => PACK.every(([x, y, z]) => { const L = Math.hypot(x - ex, z - ez), ux = (x - ex) / L, uz = (z - ez) / L, a = (q.x - ex) * ux + (q.z - ez) * uz, side = Math.abs((q.x - ex) * uz - (q.z - ez) * ux); return a < 0.3 || a > L + 0.8 || side > 1.4 * a / L + 0.5 * q.s || groundH(q.x, q.z) + q.s * 1.4 < ey + (y - 0.14 - ey) * a / L; })); // stands before no dog there: its tip stays under the line to the paws
  const plant = (z0, z1, counts, where, extra, middle = false, own = rnd) => plantMeadow(scene, { z0, z1, counts, middle, ground: groundH, tone: root, floor: -40, rootShade: true, wild: true, crisp: true, full: 14, r: own, extra: extra?.map((q) => (q.z < 9 ? mixed(q) : q)).filter((q) => clearOf(q) && !bladed(q)).map(footed), where: (kind, z, r) => { const p = where(z, r, kind), q = p && drifts(p.x + 28.5, p.z + 143.1, r, true); return q && Math.hypot(p.x - SW.x, p.z - SW.z) > 1.9 && free(p) ? seen(brow(low(mixed(tuft({ kind, ...q, ...p, s: Math.min(q.hue === undefined || q.cell === 4 ? p.s ?? q.s : Math.max(p.s ?? q.s, turf(p.x, p.z) > 0.5 ? 0.6 : 0.3), z > -21.5 && z < 18.5 && Math.abs(p.x) < 39 ? 0.72 : wide.inside(p.x, z) ? (wide.bare(p.x, z) ? 0.001 : 0.72) : z > -27 && z < 25 && Math.abs(p.x) < 45 ? 0.46 : 9) }))))) : null; } }); // no plant taller than a dog where dogs walk; lower still in the strip outside, where the lens stands
  const green0 = (x, z) => (groundH(x, z) > base(x, z) + 0.04 ? turf(x, z) - 1.4 * (grown(x, z) - spill(x, z)) - 0.3 - 1.7 * S(Math.sin(x * 1.7 + 1.4 * Math.sin(z * 1.3)) * Math.sin(z * 2.1 + 1.2 * Math.sin(x * 1.5)), 0.10, 0.42) : turf(x, z) - 0.2); // above 0 the shader paints grass there
  const lowAt = (x, z) => EYES.reduce((m, [ex, ey, ez]) => PACK.reduce((n, [px, py, pz]) => { const L = Math.hypot(px - ex, pz - ez), a = ((x - ex) * (px - ex) + (z - ez) * (pz - ez)) / L, side = Math.abs((x - ex) * (pz - ez) - (z - ez) * (px - ex)) / L; return a < 0.3 || a > L + 0.8 || side > 1.15 * a / L ? n : Math.min(n, Math.max(0.06, ey + (py + 0.05 - ey) * a / L - groundH(x, z))); }, m), 0.34); // how tall grass may be there: its tip stays under the elbow of every dog at the start
  const seen = (q) => (clearOf(q) && !bladed(q) ? footed(q) : null), bladed = (q) => (q.cell === 6 || q.cell === 7) && Math.hypot(q.x + 0.93, q.z - 5.4) < 7.2 && q.z < 6.5; // single blades stand there instead, see sward
  const gap = (x, z) => (cover(x, z) < 0.3 ? null : { x, z }), cam = (deep, right, kind, s, turn) => ({ kind, s, turn, x: -0.93 + 0.094 * deep + 0.996 * right, z: 5.08 - 0.996 * deep + 0.094 * right }); // metres from the start camera
  const field = (x0, x1, z0, z1, n, size = 0.55) => plant(z0, z1, { clump: n }, (z, r) => { const x = x0 + r() * (x1 - x0); return groundH(x, z) > base(x, z) + 0.04 || base(x, z) < SEA + 3 || (crag(x, z) > 0.5 && Math.abs(base(x, z - 0.8) - base(x, z)) > 0.5) ? null : { x, z, s: size * (0.6 + r() + 0.5 * r() ** 4) }; }, [], true); // tall grass and flowers up to the edge of the walk
  const T = seeded(53), skirts = boulders.filter((b) => b.r > 0.6 && b.z < 30).flatMap((b) => Array.from({ length: Math.round(b.r * 1.6) }, () => { const q = T() * 6.283, d = rim(b, q) * (1 + 0.1 * T()), k = T(); return low({ kind: 'clump', x: b.x + Math.cos(q) * d, z: b.z + Math.sin(q) * d, s: 0.24 + 0.32 * T(), cell: k < 0.5 ? 7 : k < 0.78 ? 6 : k < 0.9 ? 2 : 5, hue: k < 0.78 ? undefined : k < 0.9 ? 0.7 : 0.9 }); })).filter((p) => free(p) && groundH(p.x, p.z) < base(p.x, p.z) + 0.05); // tufts at the foot of every rock
  for (const x of [-30, 0, 30]) plant(-22, 14, { clump: 400 }, (z, r) => gap(x - 15 + r() * 30, z), skirts.filter((p) => Math.abs(p.x - x) <= 15), true); // tufts and flowers between the stones
  for (const x of [-32, 0, 32]) { field(x - 16, x > 9 ? 60 : x + 16, x > 9 ? -37 : -31, -18, x > 9 ? 1050 : 420, x > 9 ? 0.80 : 0.5); field(x - 16, x + 16, 12.5, 24, 950, 0.7), field(x - 16, x + 16, 24, 30, 340); }
  { const r = seeded(57); plant(-58, -22, { clump: 640 }, (z, q) => { const x = -50 + q() * 46; return base(x, z) < -24 || hill(x, z) < 0.03 || Math.hypot(x + 30.4, z + 28) < 9 || Math.sin(x * 0.42 + 1.7 * Math.sin(z * 0.23)) * Math.sin(z * 0.37 + 1.3 * Math.sin(x * 0.19)) < 0.7 * q() - 0.55 ? null : { x, z, s: 1.1 + 1.1 * q() ** 2 }; }, [], true, r); } // the hillside on the left stands in flower all the way down
  for (const x of [-42, 42]) field(x - 8, x + 8, -22, 14, 860);
  { const r = seeded(83), sow = (x0, x1, z0, z1, n) => plant(z0, z1, { clump: n }, (z, r) => { const x = x0 + r() * (x1 - x0); return wide.inside(x, z) && !wide.bare(x, z) && groundH(x, z) < base(x, z) + 0.04 ? { x, z, s: 0.55 * (0.6 + r() + 0.5 * r() ** 4) } : null; }, [], true, r);
    for (const x of [-32, 0, 32]) sow(x - 16, x + 16, 30.5, 48.5, 950); sow(48, 59, -26, 28, 330); sow(-58, -49, -4, 23, 290);
    for (const n of NOOKS) plant(n.z - 4, n.z + 4, { clump: 170 }, (z, r) => { const x = n.x + (r() - 0.5) * 8; return Math.hypot(x - n.x, z - n.z) < 4 && wide.inside(x, z) && !wide.bare(x, z) ? { x, z, s: 0.34 + 0.4 * r() } : null; }, [], true, r); nooks(scene, groundH, wide.edge); } // the new land
  plant(-13, 14, { clump: 960 }, (z, r) => { const x = -14 + r() * 28, k = cover(x, z); return k > 0.6 ? { x, z } : k > 0.24 ? { x, z, s: 0.13 + r() * 0.2 } : null; }); // thick turf in the hollows where the play is, thinning out over its edge
  for (const o of tall) if (Math.abs(o.p.x) < 12 && o.p.z < 12 && o.p.z > -12) plant(o.p.z - 2.6, o.p.z + 2.6, { clump: 100 }, (z, r) => { const x = o.p.x + (r() - 0.5) * 5.2; return Math.hypot(x - o.p.x, z - o.p.z) > 0.5 ? { x, z, s: 0.4 + r() * 0.35 } : null; });
  plant(-13, 14, { clump: 0, hibiscus: 0, sunflower: 0 }, (z, r) => gap(-11 + r() * 18, z), [ // big blooms in the lower corners
    cam(2.9, -2.3, 'hibiscus', 0.9), cam(3.6, -2.8, 'hibiscus', 1), cam(4.6, -3.7, 'sunflower', 0.9, 0.5), cam(5.2, -4.1, 'sunflower', 1, 0.8), cam(4.0, -2.2, 'hibiscus', 0.8),
    ...Array.from({ length: 40 }, (_, i) => cam(2.6 + rnd() * 3.6, (i % 3 ? -1 : 1) * (1.9 + rnd() * 2.4), 'clump', 0.45 + rnd() * 0.4)).map((q) => ({ ...drifts(q.x + 28.5, q.z + 143.1, rnd, true), ...q })).map(low).filter((q) => cover(q.x, q.z) > 0.3)], true);
  plant(-1, 5, { clump: 170 }, (z, r) => { const e = cam(2.4 + r() * 3, (r() < 0.5 ? 1 : -1) * (2 + r() * 1.8)); return gap(e.x, Math.min(e.z, 8.9)); });
  const fill = seeded(73); for (const x of [-30, 0, 30]) plant(-22, 32, { clump: x < 0 ? 640 : 420 }, (z, r) => { const X = x - 15 + r() * 30; return Math.hypot(X + 1, z - 1) > 9 && (z > -5 || X < -16 || X > 24) ? gap(X, z) : null; }, [], true, fill); // no bare lawn between the tufts
  const big = seeded(71); for (let x0 = -45; x0 < 45; x0 += 9) plant(-22, 22, { daisy: 62, cosmos: 62 }, (z, r, kind) => { const x = x0 + r() * 9, t = r(); return isle(x, z) > 0.4 + 0.5 * r() && Math.hypot(x + 1, z - 1) > 9 && dusk(x, z) < 0.4 && open(x, z) === 1 && gap(x, z) ? { x, z, s: 0.7 + 1.5 * t * t, sink: 0.34 * t * t } : null; }, [], true, big); // big open blooms near the lens, in the islands
  const K = seeded(37); let asked = 0; tiled(sward(scene, { r: seeded(39), n: 6200, ground: groundH, sun: new THREE.Vector3(...SUN.offset), spot: (r) => { // the ground round the dogs at the start, thickest at the lens
    const bed = asked++ >= 4800, a = 0.1 + (r() - 0.5) * 3.4, d = 1.1 + 6.4 * r(), x = bed ? 0.4 + 3.4 * r() : -0.93 + Math.sin(a) * d, z = bed ? 1.9 + 2.6 * r() : 5.4 - Math.cos(a) * d, /* the last ones fill the shade before the big slab */ g = green0(x, z), way = wayD(x, z), k = r(), h = Math.sin(x * 2.3 + 1.7 * Math.sin(z * 1.9)) * Math.sin(z * 2.9 + 1.3 * Math.sin(x * 1.3)); // h: patches of long and of short grass
    if (Math.hypot(x - SW.x, z - SW.z) < 2.1 || walkD(x, z) < 0.35) return null;
    if (k < 0.03 && way < 0.8 && way > 0.15) return { x, z, kind: 'stone', tall: 0.04 + 0.11 * r() ** 2 };
    if (g < 0.12 || Math.hypot(groundH(x + 0.06, z) - groundH(x - 0.06, z), groundH(x, z + 0.06) - groundH(x, z - 0.06)) > 0.11 || r() < 1 - S(way, 0.2, 0.42)) return null;
    const room = lowAt(x, z); if (room < 0.035) return null;
    if (k > 0.91) return { x, z, kind: 'clover', tall: Math.min(room, 0.045 + 0.03 * r()) }; if (k > 0.86) return { x, z, kind: 'bloom', tall: Math.min(room, 0.09 + 0.09 * r()) };
    return { x, z, kind: 'grass', blades: d < 3 ? 9 : 7, plain: d > 2.8, tall: Math.min(room, (0.09 + 0.10 * r() + 0.15 * Math.max(0, h)) * (0.6 + 0.4 * S(way, 0.4, 0.9)) * Math.min(1, 0.5 + g)) }; } }), 3);
  { // single blades and big open flowers go with the lens over the whole meadow; the start has its own
    const W = 512, H = 256, D = new Uint16Array(W * H * 4), half = THREE.DataUtils.toHalfFloat, rect = [-46, -24, 92, 48]; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = rect[0] + (i + 0.5) / W * 92, z = rect[1] + (j + 0.5) / H * 48, h = groundH(x, z), here = S(Math.hypot(x + 0.93, z - 5.4), 6.6, 8.4), q = (j * W + i) * 4, way = S(walkD(x, z), 0.35, 0.8) * S(Math.hypot(x - SW.x, z - SW.z), 2.2, 3), g = h > base(x, z) + 0.04 ? 0 : (0.42 + 0.58 * S(turf(x, z), 0.1, 0.3)) * S(turf(x, z), -0.9, -0.5) * way * here;
      D[q] = half(h); D[q + 1] = half(g * (0.3 + 0.7 * open(x, z)) * (0.78 + 0.22 * Math.sin(x * 1.1 + 2 * Math.sin(z * 0.8)) * Math.sin(z * 1.3))); D[q + 2] = half(g * open(x, z) * S(turf(x, z), 0, 0.3) * (0.35 + 0.65 * isle(x, z)) * (1 - 0.8 * dusk(x, z))); D[q + 3] = half(dusk(x, z)); }
    const map = new THREE.DataTexture(D, W, H, THREE.RGBAFormat, THREE.HalfFloatType); map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
    const near = sward(scene, { r: seeded(83), n: 2300, sun: new THREE.Vector3(...SUN.offset), follow: { size: [12, 12], map, rect }, spot: (r) => { const x = r() * 12, z = r() * 12, k = r(); return k < 0.13 ? { x, z, kind: 'head', tall: 0.34 + 0.32 * r() } : k < 0.17 ? { x, z, kind: 'bloom', tall: 0.14 + 0.12 * r() } : { x, z, kind: 'grass', blades: 5, tall: 0.24 + 0.30 * r() }; } }); scene.userData.near = near;
  }
  plant(12, 16, { clump: 0 }, () => null, Array.from({ length: 96 }, (_, i) => ({ kind: 'clump', x: 1.1 - 2.2 * K(), z: 14.0 + 1.7 * K(), s: 0.5 + 0.26 * K(), cell: i % 7 ? 2 : i % 2 ? 1 : 5, hue: 0.9, turn: K() * 6 })).filter((q) => walkD(q.x, q.z) > 0.35 && Math.hypot(q.x - BOWL.x, q.z - BOWL.z) > 0.7), true); // the pink bank where the way comes out of the wood
  plant(1, 5, { clump: 0 }, () => null, Array.from({ length: 50 }, (_, i) => ({ ...(i % 2 ? cam(1.0 + 1.9 * K(), 0.42 + 1.4 * K() ** 1.5, 'clump', 0.28 + 0.2 * K()) : cam(1.9 + 1.5 * K(), -0.55 - 0.9 * K(), 'clump', 0.32 + 0.18 * K())), cell: [1, 0, 5, 3, 2, 0, 1, 7, 3][i % 9], hue: [0.2, 0.5, 0.9, 0.2, 0.7, 0.9, 0.2][i % 7] })).filter((q) => cover(q.x, q.z) > 0.3), true); // small mixed flowers and grass in the lower corners of a phone, whose lens stands 1.4 m further back
  { // the flower mass of the first picture: a mixed bed between the lens and the swings, a low one in the grass of the slab and in the shade behind it, and a wreath round the swings
    const r = seeded(101), bed = (n, x0, x1, z0, z1, s0, s1) => Array.from({ length: n }, () => ({ kind: 'clump', x: x0 + r() * (x1 - x0), z: z0 + r() * (z1 - z0), s: s0 + r() * (s1 - s0), cell: 0, lit: 0.14, turn: r() * 6 })).filter((q) => free(q) && Math.hypot(q.x - SW.x, q.z - SW.z) > 2.1);
    plant(-6, 5, { clump: 0 }, () => null, [
      ...bed(110, -3.7, -1.1, -0.7, 3.8, 0.34, 0.66), ...bed(190, -2.3, 0.35, 0.3, 5.0, 0.2, 0.42), ...bed(230, 0.5, 4.2, 1.7, 5.2, 0.18, 0.36).filter((q) => green0(q.x, q.z) > 0.1),
      ...Array.from({ length: 120 }, () => { const a = r() * 6.283, d = 2.15 + 1.3 * r() ** 1.4, lens = S(Math.sin(a), -0.2, 0.7); return { kind: 'clump', x: SW.x + Math.cos(a) * d, z: SW.z + Math.sin(a) * d, s: (0.42 + 0.24 * r()) * (1 - 0.3 * lens), cell: 0, lit: 0.14, turn: r() * 6 }; }).filter((q) => free(q) && Math.hypot(groundH(q.x + 0.1, q.z) - groundH(q.x - 0.1, q.z), groundH(q.x, q.z + 0.1) - groundH(q.x, q.z - 0.1)) < 0.2)], true); }
  const L = seeded(95), green = (x, z) => turf(x, z) > 0.5 || base(x, z) > SEA + 3 && z < -18;
  const heads = []; for (let i = 0; i < 900 && heads.length < 80; i++) { const x = -18 + L() * 44, z = -24 + L() * 38; if (green(x, z) && Math.hypot(x - SW.x, z - SW.z) > 2) heads.push({ x, y: groundH(x, z) - 0.03, z, s: 0.5 + L() * 0.45, kind: i % 3 === 2 ? 1 : 0, turn: L() * 6.28 }); } seedGrass(scene, heads.filter((q) => q.x < 0.3 || q.x > 8 || q.z < -4 || q.z > 6.5), L); // none between the start camera and the dogs: a thin stem drops out before a dark coat and leaves pale marks on it
}

/** The bench, the water bowl and the whirligig. A dog that stands at the bowl drinks; one that runs past the wheel sets it spinning. Returns the per-frame tick. */
function rest(scene) {
  const mill = { x: LOOK.x - 2.0, z: LOOK.z - 1.5, turn: -1.15 }, my = groundH(mill.x, mill.z), M = new THREE.Matrix4(), pin = new THREE.Matrix4().makeRotationY(mill.turn).setPosition(mill.x - Math.sin(mill.turn) * 0.16, my + 1.9, mill.z - Math.cos(mill.turn) * 0.16), c = new THREE.Color(1.9, 1.75, 1.5);
  let wheel, a = 0, v = 1; const thirst = new Map(), ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#dff2ff', transparent: true, opacity: 0.5 })); ring.position.set(BOWL.x, groundH(BOWL.x, BOWL.z) + 0.165, BOWL.z); ring.visible = false; scene.add(ring);
  placeProps(scene, (add) => {
    add('bench', REST.x, groundH(REST.x, REST.z), REST.z, { turn: REST.turn, big: true, c }); add('bowl', BOWL.x, groundH(BOWL.x, BOWL.z), BOWL.z, { big: true, c }); add('mill', mill.x, my, mill.z, { turn: mill.turn, big: true, c });
    add('wheel', 0, 0, 0, { big: true, c, live: (set) => { wheel = set; } });
  }, 'rest', true);
  return (t, dt) => {
    const g = window.__game; if (!g) return; v += ((1.2 + 0.9 * Math.sin(t * 0.5) + 0.5 * Math.sin(t * 1.3)) - v) * Math.min(1, dt * 0.5); let sips = 0;
    [g, ...g.buddies].forEach((b) => {
      const d = b.dog, p = d.group.position, run = b === g ? Math.abs(g.speed) : b.vel.length(); if (Math.hypot(p.x - mill.x, p.z - mill.z) < 1.8) v = Math.min(14, v + run * 6 * dt);
      const to = Math.atan2(BOWL.x - p.x, BOWL.z - p.z), near = Math.hypot(BOWL.x - p.x, BOWL.z - p.z) < 1.35; let q = thirst.get(d) ?? 4; // seconds it still wants to drink; it grows thirsty again elsewhere
      if (near && run < (b === g ? 0.2 : 9) && q > 0 && Math.cos(d.group.rotation.y - to) > (b === g ? 0.6 : -2)) { q -= dt; if (q <= 0) q = -15; sips++; if (b === g) d.sniff(q > 0); else { b.sniff = 0.3; b.heading += Math.atan2(Math.sin(to - b.heading), Math.cos(to - b.heading)) * Math.min(1, dt * 3); } }
      else { if (b === g && thirst.has(d)) d.sniff(false); if (q <= 0 && (q += dt) > 0) q = 4; else if (q > 0) q = Math.min(4, q + dt * 0.2); }
      if (near || thirst.has(d)) thirst.set(d, q);
    });
    ring.visible = sips > 0; ring.scale.setScalar(0.03 + 0.11 * (t * 1.8 % 1)); a += v * dt; wheel?.(M.makeRotationZ(a).premultiply(pin));
  };
}

runLevel({
  id: 'bluff', clearAir: true, feel: true, breeze: true, name: 'Limestone Bluff', seed: 62,
  fog: ['#c3d9d8', 50, 230], groundTint: '#a39c86',
  groundH, waterY: null,
  bounds: SUMMER ? wide.bounds : { x0: -42, x1: 42, z0: -22, z1: 22 }, // summer: the lens, 6 m behind the dog, stays out of the trees all round
  start: { x: -0.5, z: 0.5, heading: Math.PI * (SUMMER ? 0.97 : 0.85) },
  player: 'redGolden', buddies: ['doodle', 'collie', 'husky'],
  low: [[REST.x, REST.z, REST.turn, 1.1, 0.4, groundH(REST.x, REST.z) + 1]], // the lens looks past the bench
  blocked: SUMMER ? (x, z) => { const c = Math.cos(REST.turn), s = Math.sin(REST.turn), dx = x - REST.x, dz = z - REST.z; return (Math.abs(dx * c - dz * s) < 1.35 && Math.abs(dx * s + dz * c) < 0.55) || Math.hypot(x - BOWL.x, z - BOWL.z) < 0.55 || wide.blocked(x, z); } : undefined,
  ...(SUMMER ? { posts: wide.posts, places: wide.places, things: wide.things } : {}),
  treatSpot: (r) => { if (SUMMER && LOOK.won && wide.treatSpots.length) return wide.treatSpots.shift(); const b = boulders[(r() * boulders.length) | 0]; if (SUMMER && !LOOK.won) { LOOK.won = true; r(); r(); return { x: LOOK.x - 1.0, z: LOOK.z - 0.1 }; } // the first one waits on top of the rock
    return { x: b.x + (r() - 0.5) * b.r, z: b.z + (r() - 0.5) * b.r }; },
  marks: [['cone', -1.1, -6.2], ['hydrant', -17.2, -12.4], ['cone', -30, 2.2], ['hydrant', 26, 9.4], ...(SUMMER ? [['cone', -36.4, 25], ['hydrant', 41.6, 28.2]] : [])].map(([kind, x, z]) => ({ kind, x, z })),
  camps: [{ x: 14, z: 0.5, foes: ['raccoon', 'raccoon'] }, { x: -17.5, z: 12.5, foes: ['raccoon', 'skunk'] }, { x: -32.5, z: -4, foes: ['king', 'raccoon'] }], // bandits, on open dry ground (combat.js)
  poops: [[-5.6, -14], [-24, -4.6], [7.8, 7.6]].map(([x, z]) => ({ x, z })),
  build({ scene, terrain, scatter, grass, forest, rnd }) {
    const C = (h) => new THREE.Color(h), V = (x, z) => new THREE.Vector3(x, base(x, z), z), pick = (a) => a[(rnd() * a.length) | 0];
    const [lime, grey, warm, gravel, green, gap] = (SUMMER ? ['#f2e8d0', '#dcd6ca', '#fbeac4', '#d8c79c', '#94cc48', '#8f8266'] : ['#e4dcc8', '#c3bfb5', '#f0e2c0', '#b5a98c', '#6f8a3a', '#5d5644']).map(C);
    const shade = C('#2f6424'), wet = C('#5d5a50');
    const tone = (x, z) => gravel.clone().lerp(lime, 0.5 + 0.5 * Math.sin(x * 0.7 + z * 0.9)).lerp(green, Math.max(S(-z, 19, 23), S(z, 13, 18), S(Math.abs(x), 41, 46), SUMMER ? grown(x, z) : 0) * 0.85).lerp(warm, SUMMER ? S(Math.hypot(base(x + 0.5, z) - base(x - 0.5, z), base(x, z + 0.5) - base(x, z - 0.5)), 0.9, 1.5) * Math.max(S(z, -24, -18), S(x, 14, 20)) : 0).lerp(shade, SUMMER ? S(-z, 25, 33) * S(-x, -14, 0) * 0.85 : 0).lerp(grey, crag(x, z) * 0.95).lerp(wet, SUMMER ? 0.75 * crag(x, z) * (1 - S(base(x, z), SEA + 0.3, SEA + 1.4)) : 0); // bare stone where it is steep; wood floor on the spur
    // gravel bed; it runs under the rocks, never through them
    const bed = terrain({
      ...(SUMMER ? { w: 190, d: 130, cz: 7 } : { w: 150, d: 100, cz: -8 }), seg: 1.4, // the same grid, 20 m wider on both sides and 30 m deeper
      height: base, material: limestone(0.35), detail: TEX.pebbles,
      color: tone,
    });
    if (SUMMER) tiled(bed, 25);

    // rock shells sampled from the same height the dogs walk on, all in one mesh
    const pos = [], col = [], idx = [], moss = [], c = new THREE.Color(), ROCK = SUMMER ? ['#cdc4b4', '#bdb6ac', '#d3c5aa'].map(C) : [lime, grey, warm];
    const ledges = (b) => { // each band has its own points, so the lips stay sharp; dark under every lip
      const n = b.r > 4 ? 60 : 36, tint = 'tint' in b ? ROCK[b.tint] : pick(ROCK), at = (j, q) => { const w = wob(b, q), R = rim(b, q), u = [0, 2, w + 0.3, w, 0.3, 0][j]; return j ? R - u * b.h / 1.5 : 0; };
      for (let j = 0; j < 6; j++) {
        const o = pos.length / 3, shade = [[0, 0], [0, 0], [0.05, 0.75], [0.3, 0], [0.05, 0.9], [0.9, 1]][j];
        for (const e of [0, 1]) for (let i = 0; i <= n; i++) {
          const q = i / n * 6.2832, foot = j + e > 5, d = foot ? rim(b, q) * 1.02 : Math.max(at(j + e, q), 0), x = b.x + Math.cos(q) * d, z = b.z + Math.sin(q) * d;
          pos.push(x, base(x, z) + (foot ? -0.3 : j + e === 5 ? 0 : rockH(b, x, z)), z); c.copy(tint).lerp(gap, shade[e]); col.push(c.r, c.g, c.b); moss[pos.length / 3 - 1] = j + e === 2 || j + e === 4; // the edge of a step
          if (i < n) { const p = o + i, r = o + n + 1 + i; if (!e) { if (j) idx.push(p, p + 1, r); idx.push(p + 1, r + 1, r); } }
        }
      }
    };
    const rings = [0.25, 0.5, 0.68, 0.8, 0.89, 0.96, 1, 1.02];
    for (const b of boulders) {
      if (b.r < 0.05) { rnd(); continue; } // grown over
      if (SUMMER && b.r > 1.6) { ledges(b); continue; }
      const n = b.r > 5 ? 72 : b.r > 1.6 ? (SUMMER ? 22 : 32) : SUMMER ? 11 : 16, o = pos.length / 3, tint = pick(ROCK);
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
    if (SUMMER) { surf(scene, fallen(pos, col, idx, [lime, grey, warm])); wide.rocks(pos, col, idx, ROCK, groundH); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); if (SUMMER) g.setAttribute('aMoss', new THREE.Float32BufferAttribute(Array.from({ length: pos.length / 3 }, (_, i) => [moss[i] ? 1 : 0, 1.4 * spill(pos[i * 3], pos[i * 3 + 2]) - 0.3]).flat(), 2)); // an edge; how much meadow runs over it
    const rocks = new THREE.Mesh(g, addDetail(limestone(), TEX.boulder, { scale: 0.4, strength: 0.8 })); rocks.castShadow = rocks.receiveShadow = true; scene.add(rocks); rocks.name = 'ground'; /* dogs walk on it: it never melts */ if (SUMMER) tiled(rocks, 15);

    if (SUMMER) { // gravel and small stones on every bare place, up to the lens
      const L = seeded(77), n = 1100; scatter(chip(), matte({ flatShading: true }), n, (i) => { // grit; the pebbles and cobbles below are the other two sizes
        let x, z, k = 0; do { const c = i % 5 < 2 ? [-1.6, -0.6, 4.6] : i % 5 === 2 ? [2 + 9 * L(), 12.5, 3] : CRAGS[(L() * CRAGS.length) | 0], a = L() * 6.28, d = c[2] * Math.sqrt(L()); x = c[0] + Math.cos(a) * d; z = c[1] + Math.sin(a) * d; } while (k++ < 6 && grown(x, z) > 0.5 && walkD(x, z) > 0.8);
        const s = 0.014 + 0.042 * L() ** 3; return { p: new THREE.Vector3(x, groundH(x, z) + s * 0.25, z), s: new THREE.Vector3(s * (1 + 0.6 * L()), s * 0.7, s), c: [lime, grey, warm, C('#b9b2a6')][(L() * 4) | 0].clone().multiplyScalar(0.62 + 0.36 * L()) }; }); }
    // rounded cobbles packed between the rocks
    const onBed = () => { let x, z; do { x = -45 + rnd() * 90; z = -21 + rnd() * 37; } while (groundH(x, z) > base(x, z)); return V(x, z); };
    const cobbles = scatter(SUMMER ? chip(true) : new THREE.SphereGeometry(1, 6, 4), matte({ flatShading: SUMMER }), SUMMER ? 1500 : 3000, (i) => {
      let r = 0.08 + rnd() * rnd() * 0.32;
      const p = onBed(); if (SUMMER && Math.hypot(p.x - SW.x, p.z - SW.z) < 7) r = i % 4 ? 0.03 + 0.12 * (r - 0.08) : 0.07 + 0.25 * (r - 0.08); if (SUMMER && grown(p.x, p.z) > 0.5) p.y = -60; // not in the meadow
      return { p, s: new THREE.Vector3(r * 1.35, r * 0.75, r), c: pick([lime, grey, warm, C('#9aa0a3')]).clone().multiplyScalar((0.75 + rnd() * 0.25) * (SUMMER ? 0.9 : 1)) };
    });
    if (SUMMER) { const m = cobbles.instanceMatrix.array, c = cobbles.instanceColor.array; let k = 0; for (let i = 0; i < 1500; i++) if (m[i * 16 + 13] > -50) { m.copyWithin(k * 16, i * 16, i * 16 + 16); c.copyWithin(k * 3, i * 3, i * 3 + 3); k++; } cobbles.count = k; } // the ones under the meadow are not drawn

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
    if (!SUMMER) scatter(block, addDetail(matte({ vertexColors: true, flatShading: true, emissive: '#8a7448', emissiveIntensity: 0.5 }), TEX.boulder, { scale: 0.22, strength: 0.6 }), list.length, (i) => list[i]);

    // trees on top, a dark-to-light band below, and woods closing both ends and the near bank
    if (SUMMER) { summerWoods({ scene, terrain, rnd, tone, V, C, onBed }); for (const m of scene.children) if (m.name === 'ground' || m.name === 'bluff') m.renderOrder = 1; /* after the plants and dogs, so hidden ground is never painted */ return [swing(scene, V(SW.x, SW.z), 0.62), rest(scene), wide.build(scene, groundH), underPaws(scene), () => { const c = window.__game?.camera.position; if (c) scene.userData.near.visible = Math.hypot(c.x + 0.93, c.z - 5.4) > 1.2; }]; } // at the start the ground has its own blades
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
if (SUMMER) window.__game.camera.layers.enable(1); // the blooms at the lens
if (SUMMER) window.__game.R.painterly.uniforms.mistY.value = -90, window.__game.R.painterly.uniforms.clouds.value.set(0.8, 75.3); // no water here: cloud shadows cross the whole valley side, with no line at height 0
