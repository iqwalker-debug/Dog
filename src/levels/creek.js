// Level 7 — Hill-country creek (painting 15): a leaning live oak frames the view, a tan path with daisies and
// prickly pear on the left, a calm pool with stepping slabs, stacked limestone ledges right, blue hills behind.
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { whole } from '../props.js';
import { folding } from '../sight.js';
import { runLevel, THREE, seeded, softTexture, makeRiverbedMaterial, addDetail, matte, TEX } from '../world.js';
import { foliageMaterial, foliageDepth, leafTexture } from '../scenery.js';
import { SUMMER } from '../cinema.js';
import { barked, beds, glade, leafMass, mixedTreeline, nearTrees, plantMeadow, shafts, turfed } from '../flora.js';
import { storedNoise, summerBed, tiled, PLANES } from './anime.js';
import { vista } from '../vista.js';
import { wetShine } from '../textures.js';
import * as wide from './places/creek.js';

const rnd = seeded(71), { smoothstep, lerp, clamp } = THREE.MathUtils;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { cx, pathX } = wide;
const PEARS = [];                                                      // the prickly pears: no dog walks into one
const OAK = V(-9, 0, 23);                                             // the framing oak

function base(x, z) {
  const d = SUMMER ? wide.across(x, z) : Math.abs(x - cx(z));
  const pool = Math.exp(-((z + 6) ** 2) / 40) * 0.7;                 // deep swimming pool
  const bed = -0.55 - pool + Math.sin(x * 1.1 + z * 0.7) * 0.05;
  const edge = Math.sin(z * 0.9) * 0.35 + Math.sin(z * 2.3 + x) * 0.15; // ragged shoreline
  let h = lerp(bed, 0.55, smoothstep(d + edge, 3.5, 6.5));
  h += smoothstep(d, 8, 30) * 2.5 + 0.2 * Math.sin(x * 0.2) * Math.cos(z * 0.15);
  if (SUMMER) h -= smoothstep(-z, 51, 70) * 26 + smoothstep(Math.abs(x), 43, 56) * 16, h = wide.shape(x, z, h); // summer: the creek runs along a shelf and spills over its end, high above the valley
  return h;
}
const hill = (x, z) => { const a = Math.atan2(x, z + 5); return smoothstep(Math.hypot(x, z + 5), 62, 150) * (28 + 8 * Math.sin(a * 3 + 1) + 4 * Math.sin(a * 7)); };

// limestone (flat tops the dogs can stand on): stepping slabs, low rocks left, stacked ledges right. w = x, d = z.
const shapes = SUMMER ? [31, 39, 47, 55, 63].map(wornShape) : [], slabs = [], LIFT = SUMMER ? 0.07 : 0; // summer: the rocks stand a little higher out of the water; plants keep the places they had
const slab = (x, z, w, d, top, rot) => slabs.push({ x, z, w, d, top: top + LIFT, rot, v: slabs.length % (SUMMER ? 5 : 2), ...(SUMMER && { turn: slabs.length % 10 > 4 ? -1 : 1, h: clamp(top + LIFT - base(x, z) + 0.25, 0.45, 1.3) }) });
for (let z = -50; z < 40; z += 3 + rnd() * 4) for (let k = (rnd() * 3) | 0; k >= 0; k--) slab(cx(z) + (rnd() - 0.5) * 8, z + (rnd() - 0.5) * 2, 1 + rnd() * 1.5, 0.8 + rnd() * 0.9, 0.06 + rnd() * 0.16, rnd() * 3);
for (let z = -50; z < 40; z += 1.6 + rnd() * 3) { const w = 0.7 + rnd() * 1.7; slab(cx(z) - 4.9 - rnd() * 0.8, z, w, w * 0.8, 0.2 + rnd() * 0.3, rnd() * 3); }
for (let z = -50; z < 40; z += 5 + rnd() * 3.5) {
  const n = 1 + ((rnd() * 3) | 0);
  for (let k = 0; k <= n; k++) slab(cx(z) + 4.7 + k * 1.15 + rnd() * 0.4, z + (rnd() - 0.5) * 1.6, 2.2 + rnd() * 1.2, 2.6 + rnd() * 2, 0.28 + k * 0.52 + rnd() * 0.14, (rnd() - 0.5) * 0.5);
}
if (SUMMER) for (let x = -7; x < 7; x += 1.5 + rnd()) slab(cx(-50.5) + x, -50.6 + (rnd() - 0.5) * 1.4, 1.6 + rnd() * 1.4, 1.3 + rnd() * 0.9, 0.05 + rnd() * 0.3, (rnd() - 0.5) * 0.7); // the lip of the fall
const OLD = slabs.length; if (SUMMER) wide.stones(slab, base);
for (const s of SUMMER ? slabs : []) if ([[-6.7, -10.3], [-3.3, -5.6]].some(([x, z]) => Math.hypot(s.x - x, s.z - z) < 1.2)) { s.v = 4; s.turn = 1; s.top -= LIFT; } // a dog that lies on the rim of these two stays in sight of a phone
function slabTop(x, z, flat = false) { // flat = without the step and the hollows in a stone's top
  let h = -9;
  for (const s of slabs) {
    const c = Math.cos(s.rot), sn = Math.sin(s.rot), lx = (x - s.x) * c - (z - s.z) * sn, lz = (x - s.x) * sn + (z - s.z) * c;
    if ((lx / s.w * 2) ** 4 + (lz / s.d * 2) ** 4 < 0.8) h = Math.max(h, s.top + (SUMMER && !flat ? s.h * shapes[s.v].top(s.turn * lx / s.w, s.turn * lz / s.d) : 0)); // paws stand on the drawn stone
  }
  return h;
}
const dryLand = (x, z) => Math.max(base(x, z), slabTop(x, z)), groundH = SUMMER ? (x, z) => wide.footing(x, z, dryLand(x, z)) : dryLand;

// summer: a worn slab of limestone. A broken outline with bites out of it, blunt edges, a hollow top, and to one side what is left of the next bed. Top at y = 0, unit footprint and depth.
function wornShape(seed) {
  const r = seeded(seed), N = 22, k = Array.from({ length: 6 }, () => r() * 6.283), rough = Array.from({ length: N }, () => r() - 0.5);
  const bites = [0, 1, 2].map((i) => ({ a: k[5] + i * 2.1 + r(), w: 0.16 + 0.22 * r(), d: 0.07 + 0.09 * r() })), turn = r() * 6.283, off = 0.02 + 0.14 * r(), ends = 0.10 + 0.12 * r();
  const edge = (i) => { const a = i / N * 6.283, c = Math.cos(a), s = Math.sin(a); let R = 0.5 / (c ** 4 + s ** 4) ** 0.25 * (0.95 + 0.05 * Math.sin(2 * a + k[0]) + 0.045 * Math.sin(3 * a + k[1]) + 0.03 * Math.sin(5 * a + k[2])) + 0.05 * rough[i]; for (const b of bites) { const d = Math.atan2(Math.sin(a - b.a), Math.cos(a - b.a)) / b.w; R -= b.d * Math.exp(-d * d); } return [c * R, s * R]; };
  const top = (x, z) => { const u = x * Math.cos(turn) + z * Math.sin(turn) - off - 0.07 * Math.sin(7 * (z * Math.cos(turn) - x * Math.sin(turn)) + k[3]), v = z * Math.cos(turn) - x * Math.sin(turn); return 0.10 * smoothstep(u, 0, 0.05) * smoothstep(0.42 - Math.abs(v + ends - 0.16), 0, 0.10) + 0.025 * Math.sin(x * 7 + k[4]) * Math.sin(z * 6 + k[1]); };
  return { r, N, edge, top };
}
function wornSlab({ r, N, edge, top }, low) { // low = worn round at the shoulder
  const pos = [], idx = [];
  const rings = [[-1, 1.0], [-0.62, 1.03], [-0.46, 0.95], ...(low ? [[-0.26, 0.98], [-0.11, 0.90], [0, 0.78], [0, 0.68]] : [[-0.20, 1.0], [-0.07, 0.97], [0, 0.90], [0, 0.74]]), [0, 0.56], [0, 0.38], [0, 0.18]];
  rings.forEach(([y, q], j) => { for (let i = 0; i < N; i++) { const [x, z] = edge(i), f = q + (j < 5 ? 0.035 * (r() - 0.5) : 0), u = x * f, w = z * f; pos.push(u, j > 4 ? top(u, w) : y + (j ? 0.09 * (r() - 0.5) * (j < 4 ? 1 : 0.5) : 0), w); } });
  pos.push(0, top(0, 0), 0);
  for (let j = 0; j < rings.length; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N; if (j === rings.length - 1) idx.push(a, rings.length * N, b); else idx.push(a, a + N, b, b, a + N, b + N); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(pos.length).fill(1), 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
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
  const curve = new THREE.CatmullRomCurve3(pts), long = curve.getLength(), strips = Math.max(1, Math.round(r0 * 7.8)), g = new THREE.TubeGeometry(curve, seg, 1, 24), P = g.attributes.position, o = V(), p = V();
  for (let i = 0; i < P.count; i++) {
    const k = ((i / 25) | 0) / seg; curve.getPointAt(k, o); p.fromBufferAttribute(P, i).sub(o);
    p.multiplyScalar(lerp(r0, r1, k ** 0.7) * (1 + 0.12 * Math.sin((i % 25 % 24) * 2.36 + k * 9)) + (r0 > 0.6 ? 0.5 * Math.exp(-k * 16) : 0)).add(o); P.setXYZ(i, p.x, p.y, p.z);
  }
  const col = [], rough = seeded(5); // dark furrows between sunlit ridges
  for (let i = 0; i < P.count; i++) { const j = (i / 25) | 0, q = i % 25 % 24, n = Math.sin(q * 2.36 + j * 0.12) + 0.7 * Math.sin(q * 5.1 + j * 0.9), c = SUMMER ? 0.55 + 0.32 * n + (rough() - 0.5) * 0.9 : n > 0.6 ? 1.7 : n > -0.3 ? 0.75 : 0.1; col.push(c, c * 0.95, c * 0.88); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  if (SUMMER) { // where the bark picture lies: metres along, strips round; and no seam in the light
    const N = g.attributes.normal, U = g.attributes.uv, q = []; for (let i = 0; i < P.count; i++) q.push(U.getX(i) * long, U.getY(i) * strips);
    for (let j = 0; j <= seg; j++) { const a = j * 25, b = a + 24; o.fromBufferAttribute(N, a).add(p.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, o.x, o.y, o.z); N.setXYZ(b, o.x, o.y, o.z); }
    g.setAttribute('aBark', new THREE.Float32BufferAttribute(q, 2)); }
  return g;
}
// summer: drawn bark with moss, for the oak and the roots of every near tree
const barkMat = (moss = 0.30) => {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aBark; varying vec2 vBark; varying vec3 vAt; varying float vFoot;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vBark = aBark; vec4 at = vec4(position, 1.); vFoot = position.y - ${base(OAK.x, OAK.z).toFixed(2)};\n#ifdef USE_INSTANCING\nat = instanceMatrix*at; vFoot = position.y;\n#endif\nvAt = at.xyz;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vBark; varying vec3 vAt; varying float vFoot;')
      .replace('#include <map_fragment>', `vec3 wood = barkAt(vBark, barkLod(vAt)); diffuseColor.rgb = mossy(wood, vAt, max(vFoot, 0.), ${moss.toFixed(2)})*vec3(1.05,1.,0.95);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*vec3(0.16,0.19,0.30);'); // cool light from the sky in the shade
    barked(sh);
  };
  return m;
};
/** Ivy on a limb made by limb(): vines that climb from ring j0 to j1 with leaves on both sides. */
function ivy(g, vines, r) {
  const P = g.attributes.position, N = g.attributes.normal, pos = [], nor = [], col = [], a = V(), n = V(), x = V(), y = V(), c = new THREE.Color();
  for (const [q0, j0, j1, sway] of vines) for (let j = j0; j < j1; j += 0.34) {
    const q = q0 + sway * Math.sin(j * 0.55 + q0), thin = 1 - 0.6 * (j - j0) / (j1 - j0);
    for (let k = 0; k < 3; k++) { if (r() > thin + 0.25) continue; const w = (Math.round(q + (r() - 0.5) * 4.5 * thin) % 24 + 24) % 24, i = Math.floor(j) * 25 + w;
      a.fromBufferAttribute(P, i).lerp(x.fromBufferAttribute(P, i + 25), j % 1); n.fromBufferAttribute(N, i); y.set((r() - 0.5) * 1.6, -1, (r() - 0.5) * 1.6).cross(n).normalize(); x.crossVectors(n, y).normalize(); a.addScaledVector(n, 0.035 + r() * 0.05).addScaledVector(y, (r() - 0.5) * 0.18);
      const s = 0.055 + 0.075 * r() * thin, tilt = 0.5 * r(); c.set(['#2f7a2c', '#3f9434', '#255f2c', '#6fb63c', '#4aa03a'][(r() * 5) | 0]); const dot = (u, v, h, l) => { pos.push(a.x + (y.x * u + x.x * v + n.x * h) * s, a.y + (y.y * u + x.y * v + n.y * h) * s, a.z + (y.z * u + x.z * v + n.z * h) * s); nor.push(n.x + y.x * u * 0.5, n.y + 0.4, n.z + y.z * u * 0.5); col.push(c.r * l, c.g * l, c.b * l); };
      const tip = [0, 1.5, tilt], rim = [[-0.55, -0.35, 0.1], [-1, 0.35, 0.15], [-0.45, 0.6, 0.25], tip, [0.45, 0.6, 0.25], [1, 0.35, 0.15], [0.55, -0.35, 0.1]];
      for (let m = 0; m < 6; m++) { dot(0, -0.1, 0.35, 1.25); dot(...rim[m], m < 3 ? 0.75 : 1.1); dot(...rim[m + 1], m < 3 ? 0.75 : 1.1); } }
  }
  const out = new THREE.BufferGeometry(); for (const [k, v] of [['position', pos], ['normal', nor], ['color', col]]) out.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); return out;
}

/** The mark you steer by: an old stone bell tower over a village on a wooded knoll, where the creek leaves for the sea (tools/blender/belltown.py). One card, its tower's foot at (x, y, z). */
function bellTower(scene, x, y, z) {
  const map = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}bake/belltown.webp`); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(60, 45).translate(0, 10.8, 0), new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.02, depthWrite: false, fog: false })); m.position.set(x, y, z); m.name = 'bell tower'; scene.add(m);
}

// summer ground: worn earth with grit and stones where the path runs, dark soil under the turf elsewhere
const PATH = `
  if (vWPos.y > -0.30 && vWPos.y < 0.45) { // the shore: warm sand and pebbles, dark where the water wets it, a thin line of foam
    vec2 q = vWPos.xz; float n2 = nn(q*4.3), n3 = nn(q*19.), far = smoothstep(20., 8., distance(vWPos, cameraPosition)), y = vWPos.y + 0.10*(nn(q*1.7) - 0.5) + 0.035*(nn(q*6.) - 0.5); vec3 shore = mix(vec3(0.60,0.44,0.25), vec3(0.95,0.77,0.49), n2*0.6 + n3*0.4);
    for (int i = 0; i < 2; i++) { vec2 p = q*(i < 1 ? 11. : 5.) + float(i)*7.3, c = floor(p), f = fract(p) - 0.5 + 0.30*(vec2(nh(c + 3.), nh(c + 7.)) - 0.5); float h = nh(c + 1.7), r = 0.20 + 0.18*h, d = length(f*vec2(1., 1.25)) - r + 0.08*(n3 - 0.5);
      if (h > (i < 1 ? 0.52 : 0.70)) shore = mix(shore*(1. - 0.45*far*smoothstep(0.14, 0.0, d)), mix(vec3(0.46,0.38,0.32), vec3(1.02,0.90,0.70), fract(h*17.))*(0.72 + 0.55*smoothstep(-0.25, 0.25, f.x*-0.7 - f.y)), far*smoothstep(0.03, -0.03, d)); }
    shore *= mix(vec3(0.46,0.42,0.42), vec3(1.), smoothstep(0.045, 0.085, y)); // wet edge
    shore = mix(shore, vec3(1.05,1.08,1.08), 0.45*smoothstep(0.012, 0.0, abs(vWPos.y - 0.004 + 0.016*(n2 - 0.5) - 0.004*sin(uTime*0.9 + q.x + q.y)))*smoothstep(0.35, 0.7, n3*0.5 + 0.5*nn(q*5. + 0.2*uTime)));
    diffuseColor.rgb = mix(diffuseColor.rgb, shore, smoothstep(-0.28, -0.04, vWPos.y)); }
  float gl = turfLod(vWPos.xz); if (vWPos.y > 0.05) { vec2 q = vWPos.xz; float n1 = nn(q*0.9), n2 = nn(q*4.3), n3 = nn(q*19.), dry = smoothstep(0.13, 0.19, vWPos.y + (n2 - 0.5)*0.14 + (n3 - 0.5)*0.09), away = distance(vWPos, cameraPosition);
    float side = q.x - (7.*sin(q.y*0.045) + 2.*sin(q.y*0.13) - 11. + 1.5*sin(q.y*0.08)); ${wide.WAYS} float w = abs(side) + (n1 - 0.5)*0.55 + (n2 - 0.5)*0.42 + (n3 - 0.5)*0.12;
    vec3 soil = turf(q, nn(q*0.13 + 9.), away, gl)*0.78;
    soil *= mix(vec3(1.), vec3(1.95,1.65,1.20)*(0.72 + 0.56*n1), clamp(-vWood.x, 0., 1.)); // SPOTS: the sun finds the ground there
    float floor_ = smoothstep(0.30, 0.62, vWood.x + (n1 - 0.5)*0.5 + (n2 - 0.5)*0.35); if (floor_ > 0.) { // under the trees: brown litter with fallen leaves, moss between
      vec3 litter = mix(vec3(0.075,0.050,0.030), vec3(0.24,0.15,0.07), n3*0.6 + 0.4*n2); litter = mix(litter, soil*0.55, 0.75*smoothstep(0.40, 0.58, n1*0.4 + n2*0.6));
      if (away < 18.) for (int i = 0; i < 2; i++) { vec2 lp = q*(i < 1 ? 6.5 : 9.) + float(i)*3.7, lc = floor(lp), lf = fract(lp) - 0.5; float h = nh(lc + 1.3), an = h*47.; lf += 0.35*(vec2(nh(lc + 5.), nh(lc + 9.)) - 0.5); lf = mat2(cos(an), sin(an), -sin(an), cos(an))*lf; float leaf = abs(lf.y) - 0.20*(1. - 6.*lf.x*lf.x);
        if (h > 0.42) litter = mix(litter, mix(vec3(0.30,0.12,0.03), vec3(0.72,0.42,0.09), fract(h*13.))*(0.7 + 0.5*step(0., lf.y)), smoothstep(0.03, -0.02, leaf)*smoothstep(18., 10., away)*step(abs(lf.x), 0.41)); }
      soil = mix(soil, litter, floor_*0.85); }
    float crown = 1.; vec3 earth = vec3(0.); if (w < 0.9) { earth = mix(vec3(0.40,0.27,0.15), vec3(0.86,0.67,0.43), n1*0.45 + n2*0.35 + n3*0.2); earth *= 1. - 0.30*smoothstep(0.22, 0.05, abs(abs(side) - 0.45)); // two worn lines
    vec2 c = floor(q*5.), f = fract(q*5.) - 0.5; float h = nh(c), d = length(f + 0.5*(vec2(nh(c + 3.), nh(c + 7.)) - 0.5) + 0.12*(n3 - 0.5)) - 0.05 - 0.20*h*h, near = smoothstep(16., 7., away);
    if (h > 0.7) earth = mix(earth*mix(1. - 0.5*near, 1., smoothstep(0., 0.10, d)), vec3(0.72,0.62,0.48)*(0.6 + 0.7*n3), near*smoothstep(0.02, -0.03, d)); // stones, each in its own dark ring
    crown = smoothstep(0.20, 0.08, abs(side) + (n2 - 0.5)*0.42 + (n1 - 0.5)*0.3); // grass between the two lines
    }
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(soil, earth, smoothstep(0.86, 0.72, w)*(1. - crown)), dry);
    patch_ = vWood.y > 0.02 ? smoothstep(0.42, 0.62, 0.45*vWood.y + 0.40*n2 + 0.25*nn(q*9.)) * smoothstep(0., 0.25, vWood.y) : 0.; }`; // where a beam lands: broken by the leaves it came through
// once plain spots: x, z, reach, the pictures that grow there (cells of wild.webp, see beds), real blooms
const SPOTS = [[24, 10, 9, [2, 5, 2, 0, 5, 6], { cosmos: 34, daisy: 30 }], [-12.5, -35, 7.5, [3, 5, 0, 3, 5, 6], { daisy: 40, cosmos: 8 }], [-19, -5, 8, [2, 5, 11, 2, 6, 3], { daisy: 26, cosmos: 22 }]];
const pathGround = (mat) => {
  const inner = mat.onBeforeCompile; mat.onBeforeCompile = (sh, r) => { inner(sh, r); turfed(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vWood; float patch_ = 0.;').replace('#include <color_fragment>', '#include <color_fragment>' + PATH).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*vec3(2.1,1.55,0.70)*patch_;');
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aWood; varying vec2 vWood;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWood = aWood;'); }; return mat;
};
// summer limestone: beds of rock on the sides, broken joints and moss on top, cool shade and cream light
const limestone = () => {
  const m = matte({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nfloat s_n(vec2 p){ }' + PLANES)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 lp = vDW.xz + vDW.y*0.6; float n1 = s_n(lp*0.8), n2 = s_n(lp*3.7), n3 = s_n(lp*13.), n4 = s_n(lp*37.); vec3 fn = normalize(normalize(vDN) + 0.30*facet(vDW) + vec3(n2 - 0.5, 0.5*(n3 - 0.5), n1 - 0.5)*0.5); float top = smoothstep(0.55, 0.85, fn.y); // worn: round edges, uneven faces
        diffuseColor.rgb /= 1. - 0.45*wetK; // the stone is wet in a narrow band only, not all over its top
        #ifdef MATTE
          matteA = 1.;
        #endif
        vec3 pl_ = plane(fn, n2); diffuseColor.rgb *= mix(vec3(dot(pl_, vec3(0.3, 0.6, 0.1))), pl_, 0.70)*(1.24 + 0.26*top)*mix(vec3(0.98,0.98,1.02), vec3(1.20,1.14,1.00), smoothstep(0.36, 0.60, n1*0.45 + n2*0.35 + n3*0.2))*(0.80 + 0.22*n4 + 0.18*n3);
        float bed = vDW.y*2.7 + n1*0.9 + n2*0.22; bed += 0.33*sin(bed*2.6 + n1*2.); float id = floor(bed), seam = min(fract(bed), 1. - fract(bed)), run = vDW.x*0.8 + vDW.z*0.6; // a few beds of uneven thickness; their seams open and close, and each bed is broken into blocks at its own places
        float open_ = smoothstep(0.34, 0.62, s_n(vec2(run*1.5 + id*5.3, id*7.7))), block = run*(0.7 + 0.5*fract(id*0.618)) + id*0.37 + n1*0.7, joint = min(fract(block), 1. - fract(block));
        diffuseColor.rgb *= 1. - (1. - top)*(0.60*open_*smoothstep(0.05 + 0.05*n3, 0.01, seam) + 0.50*smoothstep(0.035 + 0.02*n3, 0.008, joint)*step(0.3, n2) + 0.26*s_n(vec2(id*7.3, floor(block)*3.1)) + 0.20*smoothstep(0.62, 0.40, n2*0.5 + n3*0.5));
        float crk = abs(fract(lp.x*0.33 + lp.y*0.21 + n1*0.9 + n2*0.12) - 0.5); diffuseColor.rgb *= 1. - 0.7*top*smoothstep(0.022, 0.006, crk);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.05,0.11,0.02), vec3(0.22,0.32,0.06), n3), 0.85*smoothstep(0.60, 0.68, n1*0.6 + n2*0.4)*smoothstep(0.1, 0.25, vDW.y)*(0.35 + 0.65*top));
        float tide = vDW.y + 0.07*(n2 - 0.5) + 0.03*(n3 - 0.5); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.06,0.13,0.02), vec3(0.25,0.36,0.06), n3*0.6 + n4*0.4), 0.88*(1. - 0.75*top)*smoothstep(0.02, 0.06, tide)*smoothstep(0.17, 0.08, tide)*smoothstep(0.44, 0.60, n1*0.4 + n2*0.6)); // moss just over the water
        diffuseColor.rgb *= mix(vec3(1.), vec3(0.36,0.33,0.30), smoothstep(0.085, 0.05, tide)); // and a dark wet band at the waterline`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*vec3(0.20, 0.18, 0.13);'); // warm bounce light in the shade
    wetShine(sh, { splash: 0.08, band: [0.04, 0.03] });
    storedNoise(sh, 's_n');
  };
  return m;
};
const WOODS = ['#ffffff', '#b4c4a0', '#8ea58c', '#a4b890', '#ffe08a', '#c2d2b0']; // dark and light trees side by side, a gold one now and then

const S0 = { x: pathX(28) + 3, z: 28, heading: Math.PI * (SUMMER ? 0.99 : 0.93) };
runLevel({
  id: 'creek', name: 'Hill-Country Creek', seed: 72, clearAir: true, feel: true,
  fog: ['#a4c6dc', 50, 420],
  groundH, waterY: 0,
  waterOpts: { w: 70, ...(SUMMER ? { d: 146, cz: 21.5, area: { x0: -26, x1: 26, z0: -60, z1: 97 } } : { d: 150, cz: -5 }), ground: base, maxDepth: 1.3, clear: 0.42, color: '#2a8f86', deep: '#0e5560', trees: '#7f9a35' },
  bounds: SUMMER ? { x0: -43, x1: 43, z0: -49.5, z1: 97 } : { x0: -40, x1: 40, z0: -48, z1: 38 },
  posts: [[OAK.x, OAK.z, 1.5]], // the lens stays on the dog's side of the old oak
  blocked: (x, z) => Math.hypot(x - OAK.x, z - OAK.z) < 1.3 || (SUMMER && (wide.open(x, z) < (z > -46 ? -0.4 : 0) || wide.solid(x, z) || PEARS.some((p) => Math.hypot(x - p.x, z - p.z) < 0.9))), // summer: a hedge (0.4 m into it), a fence or a cliff closes the land; the far rows of trees are flat cards
  start: S0,
  player: 'golden', buddies: ['doodle', 'frenchie'],
  ...(SUMMER && { treats: 16, places: wide.places, things: wide.things }),
  treatSpot: SUMMER ? wide.treatSpot : (r) => { const z = -45 + r() * 80; return { x: cx(z) + (r() - 0.5) * 22, z }; },
  marks: [['hydrant', 18], ['cone', 0], ['hydrant', -20], ['cone', -40]].map(([kind, z]) => ({ kind, x: pathX(z) + 0.9, z })).concat(SUMMER ? wide.marks : []), // beside the path
  camps: [{ x: -5.5, z: 6.5, foes: ['raccoon', 'raccoon'] }, { x: -14.5, z: -28, foes: ['raccoon', 'skunk'] }, { x: 3.5, z: -43, foes: ['king', 'raccoon'] }], // bandits, on open dry ground (combat.js)
  poops: [9, -10, -30].map((z) => ({ x: pathX(z), z })).concat(SUMMER ? wide.poops : []),
  build({ scene, terrain, scatter, grass, forest, rnd: R }) {
    const C = (s) => new THREE.Color(s), pick = (a) => C(a[(R() * a.length) | 0]);
    const [bedGold, bedDeep, green, dry, dirt, shade, lime] = (SUMMER ? ['#f0e4c6', '#6fc0b4', '#7dba3c', '#a3c94e', '#fbe0b0', '#ecc592', '#f3e6c6'] : ['#c2a45c', '#6f8a55', '#8fae50', '#b9bd62', '#f3d6ae', '#cba98a', '#e2d3ae']).map(C);
    const onPath = (x, z) => 1 - smoothstep(Math.abs(x - pathX(z)) + Math.sin(z * 1.7) * 0.2 + Math.sin(z * 4.1) * 0.1, ...(SUMMER ? [0.65, 1.0] : [0.9, 1.5])), way = (x, z) => (SUMMER ? Math.max(onPath(x, z), 1 - smoothstep(wide.sideway(x, z), 0.65, 1)) : onPath(x, z));
    const tone = (x, z, y = base(x, z)) => {
      const n = Math.sin(x * 2.1) * Math.cos(z * 1.7) * 0.5 + 0.5;
      if (y < 0.05) return bedGold.clone().lerp(bedDeep, clamp(-y - 0.4, 0, 1) * 0.8).multiplyScalar(0.9 + n * 0.2);
      return green.clone().lerp(dry, n * 0.6).lerp(lime, 0.7 * smoothstep(-y, -0.45, -0.1)).lerp(Math.sin(x * 3.1 + z) + Math.sin(z * 2.7 - x * 1.3) + Math.sin(x * 1.1 - z * 5.3) > 0.7 ? shade : dirt, way(x, z));
    };
    const bedMat = SUMMER ? pathGround(summerBed(makeRiverbedMaterial(C('#ffffff')))) : makeRiverbedMaterial(C('#ffffff'));
    const bedMesh = terrain({ ...(SUMMER ? { w: 112, d: 184, cz: 20 } : { w: 100, d: 110, cz: -5 }), seg: SUMMER ? 1.5 : 2, height: base, material: bedMat, detail: TEX.forest, color: tone });
    const wood = [], feet = []; // summer: [x, z, reach] of the near trunks and of the spots where a light beam lands
    const lawn = (x, z) => [-0.1, -0.05, 0, 0.05, 0.1].reduce((s, a) => s + glade({ x: x * Math.cos(a) + z * Math.sin(a), z: z * Math.cos(a) - x * Math.sin(a) }) / 5, 0); // 0..1: grass, where the wood stands open
    const woods = (x, z) => Math.max(smoothstep(Math.abs(x - cx(z)), 12.5, 17) * (1 - 0.85 * lawn(x, z)), ...wood.map(([X, Z, w]) => 1.1 * Math.exp(-((x - X) ** 2 + (z - Z) ** 2) / (w * w)))), dark = (x, z) => woods(x, z) * (1 - smoothstep(wide.open(x, z), -1.5, 1.5) * smoothstep(Math.abs(x - cx(z)), 15, 17)), sunny = (x, z) => SPOTS.reduce((k, [X, Z, w]) => Math.max(k, smoothstep(w + 1 - Math.hypot(x - X, z - Z), 0, 5)), 0), landing = (x, z) => Math.min(1, feet.reduce((s, [X, Z, w]) => s + Math.exp(-(((x - X) / w) ** 2 + ((z - Z) / w / 1.7) ** 2)), 0));
    // valley floor and hills beyond the playable ground (sunk under it so they never show through)
    if (!SUMMER) terrain({ w: 330, d: 330, cz: -5, seg: 0.25, height: (x, z) => base(x, z) + hill(x, z) - (Math.abs(x) < 46 && Math.abs(z + 5) < 51 ? 5 : 0.05),
      color: (x, z) => green.clone().lerp(C('#4c7488'), smoothstep(Math.hypot(x, z), 60, 110)) });

    for (const v of SUMMER ? [0, 1, 2, 3, 4, 5, 6] : [0, 1]) {
      const list = slabs.filter((s) => (SUMMER && s.z > 52 ? 5 + s.v % 2 : s.v) === v); // 5, 6: round the pond, a mesh of their own, not drawn from the start
      scatter(SUMMER ? whole(wornSlab(shapes[v % 5], v === 4)) : slabGeo(31 + v * 8), addDetail(SUMMER ? folding(limestone()) : matte({ vertexColors: true }), TEX.boulder, { scale: 0.35, strength: 0.9 }), list.length, (i) => {
        const s = list[i];
        return { p: V(s.x, s.top, s.z), s: V(s.w, s.h ?? clamp(s.top - base(s.x, s.z) + 0.25, 0.45, 1.3), s.d), rot: new THREE.Euler(0, s.rot + (s.turn < 0 ? Math.PI : 0), 0), c: pick(SUMMER ? ['#ebe2ce', '#dcd4c2', '#eee0c2', '#ded3b9'] : ['#f6eedd', '#e6dcc8', '#fbf5e8', '#ecdfc8']) };
      }, { cast: true });
    }

    // the framing oak: a leaning trunk whose limb sweeps over the view, leaf sprays hanging from it
    const o = (x, y, z) => V(OAK.x + x * (SUMMER ? 0.8 : 1), base(OAK.x, OAK.z) + y, OAK.z + z);
    const main = SUMMER ? [o(0, -0.4, 0), o(0.6, 2.4, 0), o(2, 4.8, -0.3), o(4.4, 6.5, -0.7), o(7.2, 7.1, -1.2), o(9.6, 6.9, -1.7), o(12, 6.2, -2.2)] : [o(0, -0.4, 0), o(0.7, 2, 0), o(2.2, 4.2, -0.3), o(5, 5.7, -0.8), o(8.5, 6.1, -1.3), o(12, 5.8, -1.8), o(17, 4.8, -2.4)];
    const twigs = SUMMER ? [[o(4.4, 6.5, -0.7), o(6, 6, -1.4), o(7.6, 5.2, -2)], [o(7.2, 7.1, -1.2), o(8.8, 7.6, -0.6), o(10.6, 7.6, 0)], [o(4.4, 6.5, -0.7), o(5.8, 7.8, -1.6), o(8, 8.8, -2.6)], [o(2, 4.8, -0.3), o(3.2, 7, -1.6), o(5.4, 8.8, -3)]] : [[o(5, 5.7, -0.8), o(6.6, 5.2, -1.4), o(8, 4.2, -2)], [o(8.5, 6.1, -1.3), o(10, 5.2, -0.8), o(11, 4.2, -0.6)], [o(12, 5.7, -1.8), o(13, 6.6, -2.4), o(14.6, 7, -3)], [o(2.2, 4.2, -0.3), o(3.4, 6.4, -1.6), o(5.6, 8, -3)]];
    const up = [o(0, -0.4, 0), o(-0.4, 3, -0.3), o(0.2, 6, -0.8), o(2.5, 9, -1.4)];
    const spread = (n, r0, long, r, at, y) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5 * r()) / n * 6.28, l = long * (0.7 + 0.6 * r()), b = (r() - 0.5) * 0.9; // roots: out of the trunk, over the ground, then into it
      return limb([0.1, 0.35, 0.65, 1].map((k, j) => { const e = a + b * k * k, d = r0 * 2 + k * l, x = at.x + Math.cos(e) * d, z = at.z + Math.sin(e) * d; return V(x, y(x, z) + [r0 * 2.2, r0 * 0.7, r0 * 0.15, -0.12][j], z); }), r0, r0 * 0.25, 8); });
    const K7 = seeded(77), trunk = limb(main, 0.75, 0.07, 48);
    const bark = new THREE.Mesh(mergeGeometries([trunk, limb(up, 0.75, 0.15), ...twigs.map((t) => limb(t, 0.15, 0.03, 12)), ...(SUMMER ? spread(8, 0.26, 2.3, K7, OAK, base) : [])]),
      SUMMER ? barkMat() : addDetail(matte({ color: '#f0cda4', emissive: '#3a2a1c', vertexColors: true }), TEX.boulder, { scale: 0.9, strength: 1 }));
    bark.castShadow = bark.receiveShadow = true; scene.add(bark);
    if (SUMMER) { const m = new THREE.Mesh(ivy(trunk, [[3, 0, 20, 2.5], [8, 0, 14, 2], [13, 0, 24, 3], [18, 1, 17, 2], [21, 0, 11, 1.5]], K7), matte({ vertexColors: true, side: THREE.DoubleSide })); m.receiveShadow = true; m.name = 'ivy'; scene.add(m); }
    const twig = []; // sunlit sprigs of every near tree
    if (SUMMER) { // dense dark boughs, small sunlit sprigs round their rim
      const K = seeded(41), mass = [], heap = (c, r, n) => { const sunny = K() < 0.5 ? 1 : 0.35; for (let i = 0; i < n; i++) { // an uneven heap round c: n dark boughs inside, sunlit sprigs all over and past its rim
        const dir = () => { const a = K() * 6.28, y = K() * 2 - 1, q = Math.sqrt(1 - y * y); return V(Math.cos(a) * q, y * 0.62, Math.sin(a) * q).multiplyScalar(1 + 0.28 * Math.sin(a * 3 + c.x * 5)); };
        const d = dir(), t = K() ** 0.5 * 0.75; mass.push({ p: d.multiplyScalar(r * t).add(c), s: 0.42 + K() * 0.3, k: 0.16 + 0.22 * K() + 0.1 * d.y / r });
        for (let j = 0; j < 3; j++) { const e = dir(), y = e.y; twig.push({ p: e.multiplyScalar(r * (0.7 + K() * 0.5)).add(c), s: 0.36 + K() * 0.28, k: 0.22 + sunny * (0.25 + 0.75 * smoothstep(y, -0.5, 0.6)) + K() ** 3 * 0.5 }); } } };
      const along = (pts, k0, n, r, m = 7) => { const c = new THREE.CatmullRomCurve3(pts); for (let i = 0; i < n; i++) heap(c.getPoint(k0 + (1 - k0) * (i + K() * 0.6) / n).add(V((K() - 0.5) * r, (K() - 0.3) * r, (K() - 0.5) * r * 1.5)), r * (0.7 + K() * 0.6), m); };
      along(main.map((p, i) => V(p.x, p.y + (i < 5 ? 0.5 : 0), p.z)), 0.5, 8, 0.85); twigs.forEach((t) => along(t, 0.4, 5, 0.75)); along(up, 0.45, 8, 2, 11);
      for (const [x, y, z, r] of [[-1.5, 6.8, -1, 2.2], [1.2, 9.6, -1.6, 2.4], [4.2, 9.9, -3, 2.2], [-2.6, 9, 1.6, 2.2], [2.2, 8.4, 1.8, 2]]) heap(o(x, y, z), r, 18);
      leafMass(scene, mass);
    }
    if (!SUMMER) {
    const sprays = [], leafy = (pts, k0, n, spread, size) => { const c = new THREE.CatmullRomCurve3(pts); for (let i = 0; i < n; i++) sprays.push({ p: c.getPoint(k0 + (1 - k0) * (i + R()) / n).add(V((R() - 0.5) * spread, (R() - 0.42) * spread, (R() - 0.5) * spread * 1.4)), s: size * (0.7 + R() * 0.7) }); };
    leafy(main.map((p, i) => V(p.x, p.y + (i < 6 ? 0.8 : 0), p.z)), 0.4, 430, 1.6, 0.52); twigs.forEach((t) => leafy(t, 0.35, 95, 1.3, 0.5)); leafy(up, 0.5, 380, 4.6, 1.1);
    const leaves = scatter(new THREE.PlaneGeometry(1, 1), foliageMaterial({ map: leafTexture() }), sprays.length, (i) => ({ p: sprays[i].p, s: sprays[i].s, rot: new THREE.Euler((R() - 0.5) * 2.4, R() * 6.28, R() * 6.28), c: pick(['#e6da50', '#c2cc4a', '#9dba48', '#f0dc58']) }), { cast: true });
    leaves.customDepthMaterial = foliageDepth(leafTexture());
    }

    // groves on both banks (clear of the path and the opening view), glowing understory behind them
    const clear = (x, z) => Math.abs(x - pathX(z)) > 2.2 && Math.hypot(x - S0.x, z - S0.z - 3) > 11;
    const tall = [];
    for (let i = 0; i < 30; i++) {
      const z = -52 + (i / 30) * 94, side = i % 2 ? -1 : 1, x = cx(z) + side * (SUMMER ? 17.5 + R() * 5 : 10 + R() * 12); // summer crowns hang lower: further from the banks
      if (clear(x, z)) { if (SUMMER) tall.push({ p: V(x, base(x, z) - 0.1, z), h: 6 + R() * 3, turn: (R() - 0.5) * 1.6, k: 0.95 + R() ** 2 * 0.40 }); else forest.tree(V(x, base(x, z), z), 5 + R() * 3); }
    }
    if (SUMMER) {
      for (const [x, z, h] of [[-15, -24, 6.5], [24, 6, 7]]) tall.push({ p: V(x, base(x, z) - 0.1, z), h, turn: 0, k: 1.3, tint: '#ff9a28' }); // two trees already gold
      for (let i = tall.length; i--;) if (glade(tall[i].p)) tall.splice(i, 1); // the wood opens there
      for (const { p } of tall) if (wide.open(p.x, p.z) > -1) wide.trunk(p.x, p.z);
      nearTrees(scene, [...tall, ...wide.grove(base)], true, true);
      const foot = new THREE.InstancedMesh(mergeGeometries(spread(6, 0.13, 0.95, K7, V(0, 0, 0), () => 0)), bark.material, tall.length), M4 = new THREE.Matrix4(); tall.forEach(({ p, h }, i) => foot.setMatrixAt(i, M4.makeRotationY(i * 1.7).scale(V(h / 7, h / 7, h / 7)).setPosition(p.x, p.y + 0.06, p.z))); foot.computeBoundingSphere(); foot.receiveShadow = true; foot.name = 'tree feet'; scene.add(foot);
      const from = [[-7, 7, 20, 0.7], [-4.6, 7.6, 19, 0.5], [-2.6, 6.6, 21, 0.8], [0.4, 6.6, 20, 0.6], [-10, 9, 21, 0.9], ...tall.filter((_, i) => i % 2).map(({ p, h }) => [p.x - Math.sign(p.x - cx(p.z)) * 2.4, p.y + h * 0.75, p.z + 1, 0.9])]; shafts(scene, from);
      feet.push(...from.map(([x, y, z, w]) => { let k = (y + 0.3) / 0.545; for (let i = 0; i < 4; i++) k = (y - base(x - 0.203 * k, z + 0.814 * k)) / 0.545; return [x - 0.203 * k, z + 0.814 * k, w * 1.5]; }));
      for (const { p } of tall) wood.push([p.x, p.z, 3.2]); wood.push([OAK.x, OAK.z, 3.6]);
      const A = bedMesh.geometry.attributes.position, W = []; for (let i = 0; i < A.count; i++) W.push(dark(A.getX(i), A.getZ(i)) - sunny(A.getX(i), A.getZ(i)), landing(A.getX(i), A.getZ(i))); bedMesh.geometry.setAttribute('aWood', new THREE.Float32BufferAttribute(W, 2)); tiled(bedMesh, 28); for (const m of scene.children) if (m.material === bedMat) m.renderOrder = 1; // after the turf that hides most of it
      leafMass(scene, twig, true);
    } else for (let i = 0; i < 210; i++) {
      const z = -52 + R() * 94, x = cx(z) + (R() < 0.5 ? -1 : 1) * (9 + R() * 16), s = 0.6 + R() * 0.9;
      if (clear(x, z)) forest.blob(x, base(x, z) + s * 0.6, z, s, pick(['#b9c247', '#93ab40', '#cdc84c', '#6f9440']));
    }
    const hole = (p) => wide.open(p.x, p.z) > -4 && (R(), R(), true); // no card where a dog could come close to it; the rolls are still taken, so the rest stays where it was
    const step = SUMMER ? 18 : 12;
    for (let z = SUMMER ? -50 : -58; z < 48; z += step) for (const s of [-1, 1]) {
      const x0 = cx(z) + s * 26, x1 = cx(z + step) + s * 26;
      if (SUMMER) { mixedTreeline(scene, V(x0, base(x0, z), z), V(x1, base(x1, z + step), z + step), { n: 14, h: [6, 10], depth: 9, cols: WOODS, bark: true, open: true, lit: 1.12, r: R, hole }); continue; }
      forest.treeline(V(x0, base(x0, z), z), V(x1, base(x1, z + 12), z + 12), { n: 6, h: [4, 8], depth: 7, cols: ['#b5c046', '#8fa93f', '#cbc84e', '#6d9445'] });
    }
    if (SUMMER) for (const [x0, x1, z, y] of [[cx(48) - 17, cx(48) + 17, 48, 0.5], [-46, -22, -57, -4], [9, 46, -57, -4]]) mixedTreeline(scene, V(x0, y, z), V(x1, y, z), { n: 16, h: [6, 9], depth: 5, cols: WOODS, bark: true, open: true, lit: 1.12, r: R, hole });
    if (SUMMER) mixedTreeline(scene, V(cx(44) - 19, 0.4, 44.5), V(cx(44) + 19, 0.4, 44.5), { n: 22, h: [3, 5.6], depth: 2, bush: true, bark: true, open: true, lit: 1.12, r: R, hole }); // hides the feet of the trees behind you
    if (SUMMER) for (const s of [-1, 1]) for (const z of [-52, -20, 12]) mixedTreeline(scene, V(cx(z) + s * 20, base(cx(z) + s * 20, z), z), V(cx(z + 32) + s * 20, base(cx(z + 32) + s * 20, z + 32), z + 32), { n: 16, h: [1.8, 3.8], depth: 6, cols: WOODS, bush: true, bark: true, open: true, lit: 1.12, r: R, hole });
    if (SUMMER) for (const s of [-1, 1]) for (const [a, b] of [[-54, -4], [-4, 46]]) mixedTreeline(scene, V(cx(a) + s * 25, base(cx(a) + s * 25, a) - 0.3, a), V(cx(b) + s * 25, base(cx(b) + s * 25, b) - 0.3, b), { n: 34, h: [4, 6.5], depth: 3, bush: true, bark: true, open: true, lit: 1.12, r: R, hole }); // a tall hedge behind the trunks: no sea between them
    if (!SUMMER) for (const z of [48, -60]) forest.treeline(V(cx(z) - 13, 0, z), V(cx(z) + 13, 0, z), { n: 12, h: [5, 8], depth: 5, cols: z > 0 ? ['#a9b844', '#7f9c40'] : ['#8fae58', '#6f9a68'] });
    if (SUMMER) vista(scene, { coast: true, turn: 0.45, lift: 6, glint: 0.4, bow: [0.085, 0] });
    if (SUMMER) bellTower(scene, -9, 1.5, -128);
    // wooded hills all round: sunny green near, blue with distance
    const near = C('#8fae52'), mid = C('#4a8088'), blue = C('#2f62a0');
    if (!SUMMER) for (let r = 62; r < 152; r += 8) for (let a = R() * 0.1; a < 6.28; a += (5.5 + R() * 3) / r) {
      const x = Math.sin(a) * r, z = Math.cos(a) * r - 5 + (R() - 0.5) * 6, s = 3.6 + R() * 1.8, k = (r - 62) / 90;
      if (r < 75 && Math.abs(x - cx(z)) < 9) continue;
      forest.blob(x, base(x, z) + hill(x, z) + s * 0.6, z, s, (k < 0.4 ? near.clone().lerp(mid, k / 0.4) : mid.clone().lerp(blue, (k - 0.4) / 0.6)).offsetHSL((R() - 0.5) * 0.04, 0, (R() - 0.5) * 0.09));
    }

    // a dry spot on the bank, never on rock
    const bank = (minD, maxD, left = 0.6) => { for (;;) {
      const z = -48 + R() * 88, x = cx(z) + (R() < left ? -1 : 1) * (minD + R() ** 1.4 * (maxD - minD)), y = base(x, z);
      if (y > 0.12 && y > slabTop(x, z, true) - LIFT) return V(x, y - 0.05, z);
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
    const pears = [V(-4.9, 0, 27.4), V(-6.6, 0, 25.6)]; for (let i = 0; i < (SUMMER ? 8 : 24); i++) pears.push(bank(7, 15, 0.7)); PEARS.push(...pears.filter((b) => onPath(b.x, b.z) < 0.1));
    for (const b of pears) if (onPath(b.x, b.z) < 0.1) for (let k = 0; k < 4; k++) { const x = b.x + (R() - 0.5) * 0.7, z = b.z + (R() - 0.5) * 0.5; pad(V(x, base(x, z) - 0.08, z), R() * 6, (R() - 0.5) * 0.9, 0.17 + R() * 0.07, 2); }
    const spines = softTexture((g, s) => { g.fillStyle = '#e9efdf'; g.fillRect(0, 0, s, s); for (let j = 1; j < 10; j++) for (let i = 0; i < 12; i++) { const x = (i + (j % 2) / 2) * s / 12, y = j * s / 10; g.fillStyle = '#6d7f55'; g.fillRect(x, y, 5, 5); g.fillStyle = '#fffbe6'; g.fillRect(x + 1, y - 2, 3, 3); } });
    scatter(new THREE.SphereGeometry(1, ...(SUMMER ? [8, 6] : [10, 7])).translate(0, 0.93, 0), matte({ map: spines, emissive: '#24381c', roughness: 0.9 }), pads.length,
      (i) => ({ p: pads[i].p, s: V(pads[i].s * 0.82, pads[i].s, pads[i].s * 0.2), rot: pads[i].e, c: pick(['#a6cc84', '#b8d68c', '#90be86']) }), { cast: true });

    // pebbles shed along the path edges
    scatter(new THREE.DodecahedronGeometry(1), matte({ flatShading: true }), 260, () => {
      const z = -46 + R() * 86, x = pathX(z) + (R() < 0.5 ? -1 : 1) * (0.8 + R() * 0.6), s = 0.04 + R() ** 3 * 0.12;
      return { p: V(x, base(x, z), z), s: V(s * 1.3, s * 0.7, s), c: pick(['#ead9b8', '#d8c3a0', '#c9b596']) };
    }, { cast: true });

    if (SUMMER) {
      const free = (x, z) => onPath(x, z) < 0.15 && slabTop(x, z, true) - LIFT < base(x, z), soil = C('#4f8430'), count = { daisy: 50, cosmos: 34, hibiscus: 3, sunflower: 3, leafy: 10 };
      const skip = (n) => { while (n--) R(); }; // the rolls that the plants of the old south end took: the first view keeps every flower in its place
      const grow = (kind, x, z, tall, r) => { const q = beds(kind, x + 160, z + 254, r, 0.92 * smoothstep(woods(x, z), 0.25, 0.6), true);
        const low = q && x > cx(z) && q.cell === 6; return q && { x, z, s: tall * (low ? q.s + 0.18 : q.s), cell: low ? [7, 4, 7, 5, 9][Math.abs((x * 7 + z * 13) | 0) % 5] : q.cell, hue: q.hue, lit: 0.9 * landing(x, z) }; };
      // the pattern is shifted so the first view has blue at the dogs, white and yellow beside the path and pink beyond
      // spot(z, r) -> x; tall = largest plant; blooms keep out of the opening view
      const plant = (z0, z1, tall, counts, spot, extra, full = 6.2) => plantMeadow(scene, { z0, z1, ground: base, tone: () => soil, floor: 0.12, rootShade: true, full, own: true, wild: true, r: R, counts, extra, where: (kind, z, r) => { const x = spot(z, r); const w = free(x, z) && ((kind !== 'hibiscus' && kind !== 'sunflower') || Math.hypot(x - S0.x, z - S0.z) > 7) ? grow(kind, x, z, tall, r) : null; if (w && (wide.sideway(x, z) < 0.9 || wide.solid(x, z))) w.s = 0; return w; } });
      const sn = Math.sin(S0.heading), cs = Math.cos(S0.heading), cam = (deep, right, kind, s, turn) => ({ kind, s, turn, x: S0.x - 4.6 * sn + sn * deep - cs * right, z: S0.z - 4.6 * cs + cs * deep + sn * right }); // metres from the start camera
      const bankX = (side, reach) => (z, r) => cx(z) + side * (4.8 + r() ** 1.2 * reach);
      const left = (z, r) => { const q = r(); return q < 0.40 ? lerp(pathX(z) + 0.8, cx(z) - 4.6, r()) : q < 0.72 ? pathX(z) - 0.8 - r() ** 1.3 * 5 : cx(z) - 6 - r() * 14; }; // thick turf between path and water, thinner up the bank
      const T = seeded(57), skirts = slabs.slice(0, OLD).flatMap((s) => Array.from({ length: Math.round((s.w + s.d) * 0.6) }, () => { const q = T() * 6.283, c = Math.cos(q), e = Math.sin(q), k = (0.5 + 0.06 * T()) / (c ** 4 + e ** 4) ** 0.25, u = c * k * s.w, v = e * k * s.d, a = T(); return { kind: 'clump', x: s.x + u * Math.cos(s.rot) + v * Math.sin(s.rot), z: s.z - u * Math.sin(s.rot) + v * Math.cos(s.rot), s: 0.20 + 0.20 * T(), cell: a < 0.5 ? 7 : a < 0.8 ? 6 : a < 0.9 ? 4 : 8, hue: a < 0.8 ? undefined : 0.9 }; })).concat(Array.from({ length: 330 }, (_, i) => { const z = -50 + 97 * T(), side = i % 2 ? 1 : -1; let x = cx(z) + side * 2.5; while (base(x, z) < 0.17 && Math.abs(x - cx(z)) < 9) x += side * 0.08; return { kind: 'clump', x: x + side * 0.35 * T() ** 2, z, s: 0.16 + 0.16 * T(), cell: T() < 0.6 ? 6 : 7 }; })).filter((p) => free(p.x, p.z)); // tufts at the foot of the rocks on the banks, and short grass that hangs over the lip of the shore
      plant(-52, 38, 0.85, { clump: 820 }, left); skip(9430); plantMeadow(scene, { z0: -52, z1: 47, ground: base, tone: () => soil, floor: 0.12, rootShade: true, full: 7.3, own: true, wild: true, middle: true, r: T, counts: { clump: 0 }, extra: skirts, where: () => null }); plant(-52, 38, 1.12, { clump: 540 }, (z, r) => cx(z) + 4.8 + r() ** 1.2 * 15, [], 7.3); skip(3287); plant(-52, 38, 0.95, count, bankX(1, 11)); skip(441);
      const D = seeded(167); for (const [X, Z, w, cells, kinds] of SPOTS) plantMeadow(scene, { z0: Z - w, z1: Z + w, long: 2 * w, ground: base, tone: () => soil, floor: 0.12, rootShade: true, full: 10, own: true, wild: true, r: D, counts: { clump: 34 * w, ...kinds }, where: (kind, _, r) => {
        const a = r() * 6.283, d = Math.sqrt(r()), x = X + Math.sin(a) * d * w, z = Math.min(Math.max(Z + Math.cos(a) * d * w, Z - w), Z + w - 0.01), c = cells[(r() * cells.length) | 0], s = (0.42 + 0.45 * r()) * (1.1 - 0.4 * d); return free(x, z) && wide.sideway(x, z) > 1.1 && !wide.solid(x, z) ? { x, z, s: kind === 'clump' ? s : 0.8 + 0.6 * r(), cell: c, hue: 0.7, lit: 0.35 } : null; } });
      for (const [e, n] of [[-1, 2474], [1, 2040]]) { plant(-52, 38, 1, { clump: 330 }, (z, r) => cx(z) + e * (13.5 + r() * 10.5)); skip(n); } // the shade plants under the trees
      plant(-52, 38, 0.95, count, bankX(-1, 17), [cam(3.0, -2.1, 'hibiscus', 0.9), cam(3.6, -2.7, 'hibiscus', 1), cam(4.6, -3.4, 'sunflower', 0.9, 0.5), cam(2.9, 2.0, 'hibiscus', 0.8), cam(3.7, 2.5, 'daisy', 1.2), cam(3.2, 1.6, 'cosmos', 0.9), cam(3.4, -1.7, 'cosmos', 1), cam(3.9, -1.15, 'hibiscus', 0.6), cam(4.3, 1.35, 'sunflower', 0.62, 0.4), cam(4.5, -1.6, 'sunflower', 0.7, 0.9), cam(3.6, 1.0, 'hibiscus', 0.55), ...Array.from({ length: 26 }, (_, i) => cam(3 + R() * 2, (i % 2 ? 1 : -1) * (0.3 + R() * 1.5), i % 2 ? 'daisy' : 'cosmos', 0.8 + R() * 0.5))]);
      plantMeadow(scene, { z0: -52, z1: 38, ground: base, tone: () => soil, floor: 0.12, rootShade: true, full: 8, r: R, counts: { clump: 46 }, where: (kind, z, r) => ({ x: pathX(z) + (r() - 0.5) * 0.3, z, s: 0.14 + r() * 0.12, cell: (r() * 3) | 0 }) }); // short grass on the crown of the path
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
    if (SUMMER) return [(t) => { bedMesh.material.userData.uniforms.uTime.value = t; }, ...wide.build({ scene, base, groundH, bark: barkMat, way, dark, WOODS })]; // the mirror water draws its own shore
    const wet = slabs.filter((s) => base(s.x, s.z) < -0.2);
    const foam = scatter(new THREE.RingGeometry(0.5, 0.525, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#eef8f4', transparent: true, opacity: 0.35, depthWrite: false }), wet.length,
      (i) => { const s = wet[i], k = 1.02 + R() * 0.12; return { p: V(s.x, 0.02, s.z), s: V(s.w * k, 1, s.d * k), rot: new THREE.Euler(0, s.rot, 0) }; }, { receive: false });
    foam.renderOrder = 3;

    return [(t) => { bedMesh.material.userData.uniforms.uTime.value = t; foam.material.opacity = 0.25 + Math.sin(t * 2) * 0.08; }];
  },
});
if (SUMMER) window.__game.R.painterly.uniforms.clouds.value.set(0.7, 207.7); // large cloud shadows aslant over the meadow; at this place the first 5 minutes keep the start in the sun
