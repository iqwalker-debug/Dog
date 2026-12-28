// Level 5 — Shaded oak trail pack walk (paintings 11 & 14).
// You are the walker: 4 dogs on verlet-rope leashes trot ahead, sniff, pull, and sit when you stop.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createPainterlyRenderer } from '../painterly.js';
import { createDog } from '../dog.js';
import { updateTrees } from '../trees.js';
import { addDetail, matte, TEX } from '../textures.js';
import { makeSky, makeGrass, leafTexture, updateBrush } from '../scenery.js';
import { CINEMA, SUMMER, SUN } from '../cinema.js';
import { makeForest, scatter, seeded, upright } from '../world.js';
import { mixedTreeline, nearTrees, plantMeadow } from '../flora.js';
import { makeAir } from '../air.js';
import { GREENS, drift, selfLit, sunBox, tiled } from './anime.js';
import { vista } from '../vista.js';
import { makeAdult } from '../people.js';

const canvas = document.getElementById('game');
const hud = document.getElementById('hud');
const help = document.getElementById('help');
help.textContent = 'W/S walk · A/D drift · Shift brisk · V camera · Space call dogs · L next level · 1 swimming hole';
const R = createPainterlyRenderer(canvas);
const scene = new THREE.Scene();
scene.fog = SUMMER ? new THREE.Fog('#8cc0f2', 30, 330) : new THREE.Fog('#c3d58c', 16, 95);
const camera = new THREE.PerspectiveCamera(CINEMA ? 58 : 70, innerWidth / innerHeight, 0.05, 300);
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

// seeded random so the trail is the same every visit
const rnd = seeded(7);
const pick = (a) => a[(rnd() * a.length) | 0];

const TO_SUN = SUMMER ? SUN.offset : CINEMA ? [-10, 17, -24] : [-8, 34, 6];
// ---------- light: shadows follow the walker so the canopy dapples the path ----------
scene.add(SUMMER ? new THREE.HemisphereLight('#bccbff', '#c8ba94', 3.4) : new THREE.HemisphereLight('#e2e2ea', '#c8c08a', 2.1));
const sun = new THREE.DirectionalLight('#ffe6b8', 4.2);
if (CINEMA) { sun.color.set(SUN.color); R.painterly.toSun = TO_SUN; R.painterly.uniforms.mistY.value = -50; }
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 90 });
sun.shadow.bias = -0.0008;
if (SUMMER) { sun.intensity = SUN.power; sun.shadow.camera.far = 110; sun.shadow.normalBias = 0.04; }
scene.add(sun, sun.target);

makeSky(scene, { radius: 280, cover: 0.5 });

// ---------- path + terrain ----------
const pathPts = [], pathX = (z) => 6 * Math.sin(z * 0.04) + 3 * Math.sin(z * 0.11);
for (let z = 14; z >= -150; z -= 6) pathPts.push(new THREE.Vector3(pathX(z), 0, z));
const path = new THREE.CatmullRomCurve3(pathPts);
const PATH_LEN = path.getLength();
const samples = path.getSpacedPoints(500);
function pathDist(x, z) {
  let best = 1e9;
  for (const p of samples) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) best = d; }
  return Math.sqrt(best);
}
const baseH = (x, z) => z * (SUMMER ? 0.075 : -0.035) + // summer: down along a hillside, the valley open ahead and to the left
  0.5 * Math.sin(x * 0.07) * Math.cos(z * 0.05) + 0.2 * Math.sin(x * 0.21 + z * 0.17);
const bank = (x, z, d) => (SUMMER && x < pathX(z) ? -18 * THREE.MathUtils.smoothstep(d, 3, 44) : THREE.MathUtils.smoothstep(d, 2.5, 14) * 1.8);
const groundH = (x, z, d = pathDist(x, z)) => baseH(x, z) + bank(x, z, d) + Math.sin(x * 1.3 + z * 0.9) * 0.04;

const [dirt, dirtLight, litter, moss, under] = (SUMMER ? ['#e9c088', '#fbe3b0', '#c4ad62', '#8fa84a', '#66883e'] : ['#b89f92', '#dac4b0', '#b0896c', '#93a04c', '#6f8a3c']).map((c) => new THREE.Color(c));
/** The painted color of the ground at a point; the meadow takes its own from here. */
function groundTone(x, z, d = pathDist(x, z)) {
  const n = Math.sin(x * 3.1) * Math.cos(z * 2.7) * 0.5 + 0.5;
  return dirt.clone().lerp(dirtLight, n * 0.6)
    .lerp(litter, THREE.MathUtils.smoothstep(d, SUMMER ? 0.7 : 1.0, SUMMER ? 1.1 : 2.2) * 0.8)
    .lerp(moss.clone().lerp(under, n), THREE.MathUtils.smoothstep(d, ...(SUMMER ? [0.95, 1.5] : [2, 4.5])));
}
const ground = new THREE.PlaneGeometry(90, 180, ...(SUMMER ? [120, 240] : [180, 360])).rotateX(-Math.PI / 2).translate(0, 0, -68);
{
  const P = ground.attributes.position, col = [];
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), d = pathDist(x, z);
    P.setY(i, groundH(x, z, d) - (SUMMER ? 0.1 * (1 - THREE.MathUtils.smoothstep(d, 1.4, 2.2)) : 0)); // summer: room for the worn path laid on top
    const c = groundTone(x, z, d);
    col.push(c.r, c.g, c.b);
  }
  ground.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  ground.computeVertexNormals();
}
const groundMat = addDetail(matte({ vertexColors: true }), TEX.forest, { scale: 0.4, strength: 0.5 });
if (SUMMER) { // sand stays sandy in the blue shade: light bounced off the sunlit path
  const detail = groundMat.onBeforeCompile;
  groundMat.onBeforeCompile = (sh, r) => { detail(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*vec3(0.50, 0.34, 0.18)*smoothstep(0.02, 0.14, vColor.r - vColor.g);'); };
}
const groundMesh = new THREE.Mesh(ground, groundMat);
groundMesh.receiveShadow = true;
scene.add(groundMesh); if (SUMMER) tiled(groundMesh, 30);

// helper: place along path at arc length s with lateral offset
const tmpT = new THREE.Vector3(), E = new THREE.Euler();
function onPath(s, lateral = 0, out = new THREE.Vector3()) {
  const u = THREE.MathUtils.clamp(s / PATH_LEN, 0, 1);
  path.getPointAt(u, out); path.getTangentAt(u, tmpT);
  out.x += -tmpT.z * lateral; out.z += tmpT.x * lateral;
  out.y = groundH(out.x, out.z);
  return out;
}

/** Summer: the worn path, a strip with two ruts in its shape and one baked picture (color, relief, ragged grassy edge) that repeats along it. */
function wornPath() {
  const W = 3.8, L = 7.6, w = 640, h = 1280, H = new Float32Array(w * h), C = new Float32Array(w * h * 3), A = new Uint8Array(w * h).fill(255), S = THREE.MathUtils.smoothstep;
  const cell = (i, j, n) => { const v = Math.sin(i * 127.1 + ((j % n) + n) % n * 311.7 + n) * 43758.5453; return v - Math.floor(v); };
  const noise = (x, y, n) => { const i = Math.floor(x), j = Math.floor(y), a = S(x - i, 0, 1), b = S(y - j, 0, 1), m = (p, q, k) => p + (q - p) * k; return m(m(cell(i, j, n), cell(i + 1, j, n), a), m(cell(i, j + 1, n), cell(i + 1, j + 1, n), a), b); }; // repeats after n cells along the path
  const rut = (x) => Math.exp(-(((Math.abs(x) - 0.62) / 0.24) ** 2)); // x = metres from the middle
  const [sand, light, damp] = cols('#e6bd85', '#fbe6b8', '#cc9b64'), stone = cols('#f4ead4', '#d9c6a4', '#b7a894', '#e9d2a2', '#a99c90'), blade = cols('#4f9434', '#74b03a', '#94c848', '#3d7a2c');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = (i / w - 0.5) * W, y = j / h, k = j * w + i, n1 = noise(i / w * 6, y * 12, 12), n2 = noise(i / w * 30, y * 60, 60), n3 = noise(i / w * 150, y * 300, 300), g = rut(x + (n1 - 0.5) * 0.16);
    H[k] = n1 * 0.022 + n2 * 0.010 + n3 * 0.004 - g * (0.012 + 0.012 * n2);
    const t = THREE.MathUtils.clamp(0.25 + n1 * 0.5 + n2 * 0.35 + (n3 - 0.5) * 0.35 - g * 0.55, 0, 1);
    for (let c = 0; c < 3; c++) { const v = [sand, light, damp].map((q) => q.toArray()[c]); C[k * 3 + c] = t < 0.4 ? v[2] + (v[0] - v[2]) * t / 0.4 : v[0] + (v[1] - v[0]) * (t - 0.4) / 0.6; }
    if (Math.abs(x) > 1.08 + n1 * 0.3 + n2 * 0.12) A[k] = 0;
    const turf = S(0.30 + (n1 - 0.5) * 0.34 + (n2 - 0.5) * 0.2 - Math.abs(x), 0, 0.07); // a grassy crown between the ruts
    if (turf) { const b = blade[(n3 * 3.99) | 0].toArray(); H[k] += turf * n3 * 0.03; for (let c = 0; c < 3; c++) C[k * 3 + c] += (b[c] * (0.35 + n3 * 0.5) - C[k * 3 + c]) * turf; }
  }
  const px = w / W;
  for (let q = 0; q < 2600; q++) { // pebbles: swept out of the ruts, thick at the edges
    const x = (rnd() < 0.72 ? (rnd() < 0.5 ? -1 : 1) * (0.85 + rnd() * 0.5) : (rnd() - 0.5) * 2), R = (0.008 + rnd() ** 4 * 0.045) * px; if (rut(x) > 0.35 && rnd() < 0.85) continue;
    const X = (x / W + 0.5) * w, Y = rnd() * h, c = pick(stone), e = 0.65 + rnd() * 0.35, turn = rnd() * 3.14, cs = Math.cos(turn), sn = Math.sin(turn), n = Math.ceil(R * 1.5);
    for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) {
      const u = (a * cs + b * sn) / R, v = (b * cs - a * sn) / R / e, d = u * u + v * v, i = Math.round(X + a); if (d > 1.9 || i < 0 || i >= w) continue;
      const k = ((Math.round(Y + b) % h + h) % h) * w + i;
      if (d < 1) { H[k] += Math.sqrt(1 - d) * R / px * 0.7; for (let m = 0; m < 3; m++) C[k * 3 + m] = c.toArray()[m] * (0.9 - 0.1 * v); } else for (let m = 0; m < 3; m++) C[k * 3 + m] *= 0.80; // a dark seat round each stone
    }
  }
  for (let q = 0; q < 5200; q++) { // blades creep in from both sides, and a few grow on the crown
    const crown = q % 5 === 0, side = rnd() < 0.5 ? -1 : 1, x = crown ? (rnd() - 0.5) * 0.6 : side * (1.36 - rnd() ** 2 * 0.42), len = (crown ? 0.1 : 0.09 + rnd() * 0.16) * px, a = (crown ? rnd() * 6.28 : (side > 0 ? Math.PI : 0) + (rnd() - 0.5) * 1.9), c = pick(blade), X = (x / W + 0.5) * w, Y = rnd() * h;
    for (let t = 0; t < len; t += 0.7) { const f = t / len, half = (1 - f) * 2.2; for (let b = -half; b <= half; b++) { const i = Math.round(X + Math.cos(a) * t - Math.sin(a) * b), j = (Math.round(Y + Math.sin(a) * t + Math.cos(a) * b) % h + h) % h; if (i < 0 || i >= w) continue; const k = j * w + i; A[k] = 255; H[k] += 0.006; for (let m = 0; m < 3; m++) C[k * 3 + m] = c.toArray()[m] * (0.6 + 0.6 * f); } }
  }
  const color = new Uint8Array(w * h * 4), relief = new Uint8Array(w * h * 4), one = new THREE.Color(), up = new THREE.Vector3();
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, dx = H[j * w + Math.min(i + 1, w - 1)] - H[j * w + Math.max(i - 1, 0)], dy = H[((j + 1) % h) * w + i] - H[((j + h - 1) % h) * w + i];
    one.fromArray(C, k * 3).convertLinearToSRGB(); up.set(-dx * px / 2, -dy * px / 2, 1).normalize();
    color.set([one.r * 255, one.g * 255, one.b * 255, A[k]].map((v) => Math.min(255, v)), k * 4); relief.set([up.x * 127 + 128, up.y * 127 + 128, up.z * 127 + 128, 255], k * 4);
  }
  const tex = (data, space) => { const t = new THREE.DataTexture(data, w, h); t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.colorSpace = space; t.needsUpdate = true; return t; };
  const map = tex(color, THREE.SRGBColorSpace), mat = selfLit(matte({ map, normalMap: tex(relief, THREE.NoColorSpace), alphaTest: 0.5 }));
  mat.emissive.setRGB(0.42, 0.30, 0.17); // sand stays sandy in the blue shade: light bounced off the sunlit path
  const N = Math.round(PATH_LEN / 0.45), K = 16, pos = [], uv = [], idx = [], mid = new THREE.Vector3();
  for (let j = 0; j <= N; j++) {
    const s = j / N * PATH_LEN; path.getPointAt(j / N, mid); path.getTangentAt(j / N, tmpT);
    for (let i = 0; i <= K; i++) {
      const lat = (i / K - 0.5) * W, x = mid.x - tmpT.z * lat, z = mid.z + tmpT.x * lat;
      pos.push(x, groundH(x, z, Math.abs(lat)) + 0.012 - 0.055 * rut(lat + 0.05 * Math.sin(s * 0.9)) + 0.012 * Math.sin(s * 1.7 + lat * 3), z); uv.push(i / K, s / L);
      if (i < K && j < N) { const a = j * (K + 1) + i; idx.push(a, a + 1, a + K + 1, a + 1, a + K + 2, a + K + 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const strip = new THREE.Mesh(g, mat); strip.receiveShadow = true; scene.add(strip);
}

const cols = (...a) => a.map((c) => new THREE.Color(c)), midLeaf = cols('#93b45a', '#aec262', '#83a65a', '#c3cc66'), lowLeaf = cols('#7ba372', '#8fb07c', '#6b9870', '#a8bb7c');
/** Summer trail: an open way through tall trees, so the sky and its cloud show; flowers and grass crowd both edges. */
function summerWood() {
  wornPath();
  const at = (s, d) => onPath(s, d), line = { r: rnd, cols: GREENS }, tall = [], N = 24;
  for (let s = -4, i = 0; s < PATH_LEN; s += 11 + rnd() * 5, i++) for (const side of [-1, 1]) if (side < 0 ? i % 3 === 2 : s > 42) /* the cloud stands to the right of the start */ tall.push({ p: at(s, side * (9 + rnd() * 4)), h: (6.5 + rnd() * 3) * (side > 0 && s < 60 ? 0.8 : 1), turn: (rnd() - 0.5) * 1.6 });
  nearTrees(scene, tall);
  for (let s = 0; s < PATH_LEN - 1; s += N) { // woods up the hill on the right; on the left only low growth, so the valley shows over it
    const row = (d, o) => mixedTreeline(scene, at(s, d), at(Math.min(s + N, PATH_LEN), d), { ...line, ...o });
    row(11, { n: 9, h: [1.6, 3], depth: 3, bush: true }); row(18, { n: 12, h: [5.5, 9], depth: 6 }); row(-26, { n: 9, h: [2, 5], depth: 12, bush: true });
  }
  vista(scene, { turn: -0.4 }); // the lake lies where the path first points
  const mid = (z) => { let b = samples[0]; for (const p of samples) if (Math.abs(p.z - z) < Math.abs(b.z - z)) b = p; return b.x; };
  plantMeadow(scene, {
    z0: -150, z1: 12, ground: (x, z) => groundH(x, z), tone: (x, z) => groundTone(x, z), floor: -40, r: rnd, counts: { clump: 640, daisy: 56, cosmos: 50, hibiscus: 3, sunflower: 3, leafy: 10 },
    where: (kind, z, r) => {
      if (kind === 'clump' && r() < 0.14) { const x = mid(z) + (r() - 0.5) * 0.36; return { x, z, s: 0.13 + r() * 0.12, cell: drift(x, z, r) }; } // low tufts on the crown
      const d = 1.35 + r() ** 1.6 * (kind === 'clump' ? 9 : 4.6), x = mid(z) + (r() < 0.5 ? -d : d), clear = pathDist(x, z);
      if (clear < 1.22 || ((kind === 'sunflower' || kind === 'hibiscus') && clear < 2.6)) return null;
      return { x, z, s: 0.5 + r() * 0.4, cell: drift(x, z, r) };
    },
  });
}

// ---------- oak tunnel: real trees, leaf clumps overhead, layered understory, far trees closing the horizon ----------
if (SUMMER) summerWood(); else {
const canopy = makeForest(scene, rnd, 1200); // overhead clumps: lit from below, their shade comes from the dapple cards
canopy.mesh.castShadow = canopy.mesh.receiveShadow = false;
const forest = makeForest(scene, rnd, 3600);
const sunLeaf = cols('#d3dc62', '#bccf5c', '#e6e070', '#a5c45c').map((c) => c.multiplyScalar(1.7));
const lit = new Set(); // leaf and bark materials are shared between trees: brighten each once
for (let s = 0; s < PATH_LEN; s += 5 + rnd() * 2) for (const side of [-1, 1]) {
  const tree = forest.tree(onPath(s, side * (5 + rnd() * 4.5)), 6.5 + rnd() * 2.5, null, 0, 0.12);
  const leaves = tree.children[1]; leaves.castShadow = leaves.receiveShadow = false; // sun glows through; see the dapple cards
  for (const { material: m } of tree.children) if (!lit.has(m)) { lit.add(m); m.color.multiplyScalar(1.6); }
  path.getTangentAt(s / PATH_LEN, tmpT);
  tree.rotateOnWorldAxis(tmpT, -side * (0.05 + rnd() * 0.08)); // lean over the path
  forest.bush(onPath(s + rnd() * 3, side * (2.9 + rnd() * 2)), 1 + rnd() * 1.4);
}
const barkCols = cols('#c9ac8e', '#b3967a', '#d9bfa0');
for (let s = 0; s < PATH_LEN; s += 1.1) {
  for (let k = 0; k < 3; k++) { // arch overhead, open along the middle so some sky shows
    const a = (rnd() < 0.5 ? -1 : 1) * (0.3 + rnd() * 1.05), p = onPath(s + rnd(), Math.sin(a) * 8);
    canopy.blob(p.x, p.y + 2.6 + Math.cos(a) * 5.5 + rnd() * 1.5, p.z, 0.8 + rnd() * 0.7, pick(sunLeaf));
  }
  for (const side of [-1, 1]) for (let k = 0; k < 5; k++) { // understory wall, taller away from the path
    const d = rnd(), p = onPath(s + rnd(), side * (2.9 + d * 5));
    forest.blob(p.x, p.y + 0.25 + rnd() * (0.4 + d * 3.4), p.z, 0.4 + d * 0.7, pick(rnd() < 0.5 ? midLeaf : lowLeaf));
  }
}
for (let s = 0; s < PATH_LEN - 1; s += 14) for (const side of [-1, 1]) forest.treeline(onPath(s, side * 15), onPath(s + 14, side * 15), { n: 7, h: [8, 13], depth: 6 });
forest.treeline(new THREE.Vector3(-22, 5, -156), new THREE.Vector3(22, 5, -156), { n: 16, h: [8, 13], depth: 5 });

// bent oak limbs that arch over the trail; local +x points away from the path
const limb = new THREE.CatmullRomCurve3([[0, -0.4, 0], [0.35, 1.6, 0.2], [0.1, 3.4, -0.2], [-1.1, 5, 0.1], [-3, 6.1, -0.2], [-5.4, 6.5, 0.5]].map((p) => new THREE.Vector3(...p)));
const limbGeo = new THREE.TubeGeometry(limb, 18, 0.16, 7);
{
  const P = limbGeo.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { const k = ((i / 8) | 0) / 18; limb.getPointAt(k, c); v.fromBufferAttribute(P, i).sub(c).multiplyScalar(1.15 - k + 0.1 * Math.sin(i * 1.7)).add(c); P.setXYZ(i, v.x, v.y, v.z); }
  limbGeo.computeVertexNormals();
}
scatter(scene, limbGeo, addDetail(new THREE.MeshStandardMaterial({ roughness: 1 }), TEX.forest, { scale: 0.9, strength: 0.7 }), 56, (i) => {
  const side = i % 2 ? 1 : -1, s = (i + rnd()) / 56 * PATH_LEN, p = onPath(s, side * (2.7 + rnd() * 1.6)); // onPath leaves the tangent in tmpT
  return { p, s: new THREE.Vector3(0.8 + rnd() * 0.35, 0.8 + rnd() * 0.35, 0.8 + rnd() * 0.4), c: pick(barkCols), rot: E.set(0, Math.atan2(-tmpT.x * side, -tmpT.z * side) + (rnd() - 0.5) * 0.9, 0) };
}, { cast: true });
}

// sun dapple: unseen leaf sprays that only cast shadows, so the light on the path has big bright gaps
const dapple = scatter(scene, new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: leafTexture(), alphaTest: 0.45, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }), SUMMER ? 900 : 2600, () => {
  const p = onPath(rnd() * PATH_LEN, (rnd() - 0.5) * 20);
  return { p: p.setY(p.y + 8 + rnd() * 2), s: 0.9 + rnd() * 1.3 };
}, { cast: true, receive: false });
if (SUMMER) { const n = dapple.count; dapple.onBeforeShadow = () => { dapple.count = n; }; dapple.onBeforeRender = () => { dapple.count = 0; }; } // the shadow pass is the only one that draws them

// ---------- grass, limestone rocks, leaf litter, wildflowers ----------
const edge = (min, w) => onPath(rnd() * PATH_LEN, (rnd() < 0.5 ? -1 : 1) * (min + rnd() * w));
if (!SUMMER) makeGrass(scene, 3200, () => { const h = 0.1 + rnd() * rnd() * 0.5; return { p: edge(1.9, 2.6), h, w: h * 1.6, c: pick(rnd() < 0.4 ? midLeaf : lowLeaf) }; });
const rockGeo = new THREE.IcosahedronGeometry(1, 1); // a ball chopped by random planes: flat limestone faces
{
  const P = rockGeo.attributes.position, v = new THREE.Vector3();
  const cuts = Array.from({ length: 13 }, () => [new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), 0.55 + rnd() * 0.25]);
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); for (const [n, d] of cuts) v.addScaledVector(n, -Math.max(0, v.dot(n) - d)); P.setXYZ(i, v.x, v.y, v.z); }
  rockGeo.computeVertexNormals();
}
const rockCols = cols('#d8d2c4', '#c4c0b6', '#e2dac8', '#b7b6b0').map((c) => c.multiplyScalar(0.88));
scatter(scene, rockGeo, addDetail(matte({ roughness: 0.95 }), TEX.boulder, { scale: 0.5, strength: 0.6 }), SUMMER ? 170 : 300, (i) => {
  const r = i < 60 ? 0.05 + rnd() * 0.08 : 0.14 + rnd() * rnd() * 0.6, p = i < 60 ? edge(0.3, 1) : edge(1.5 + r * 0.6, 1.8); // only small stones on the path itself
  return { p: p.setY(p.y + r * 0.2), s: new THREE.Vector3(r * 1.5, r * 0.95, r * 1.2), c: pick(rockCols), rot: E.set(rnd() * 0.5, rnd() * 6, rnd() * 0.5) };
}, { cast: true });
// flat star: n points, inner radius k (leaves and petals)
const star = (r, n, k, tilt) => {
  const g = new THREE.CircleGeometry(r, n * 2), P = g.attributes.position;
  for (let i = 2; i < P.count; i += 2) P.setXY(i, P.getX(i) * k, P.getY(i) * k);
  return g.rotateX(tilt);
};
const litterCols = SUMMER ? cols('#ffb0cc', '#ffd7e6', '#ffe28a', '#a8cc58') : cols('#c39a78', '#a67c62', '#d9b684', '#b98a6a', '#e6cda6', '#c47a44');
scatter(scene, star(0.05, 5, 0.62, -Math.PI / 2), matte({ side: THREE.DoubleSide }), SUMMER ? 900 : 10000, () => {
  const p = onPath(rnd() * PATH_LEN, (rnd() + rnd() - 1) * 4);
  return { p: p.setY(p.y + 0.04), s: new THREE.Vector3(1.5, 1, 0.8).multiplyScalar((SUMMER ? 0.35 : 0.6) + rnd() * (SUMMER ? 0.5 : 0.9)), c: pick(litterCols), rot: E.set((rnd() - 0.5) * 0.5, rnd() * 6, (rnd() - 0.5) * 0.5) };
});
if (!SUMMER) {
const flowers = [];
while (flowers.length < 700) { // small clusters, one color each
  const c = edge(1.8, 1.4), yellow = rnd() < 0.75;
  for (let k = 0; k < 8; k++) { const p = c.clone(); p.x += (rnd() - 0.5) * 0.7; p.z += (rnd() - 0.5) * 0.7; const h = 0.25 + rnd() * 0.3; p.y = groundH(p.x, p.z) + h; flowers.push({ p, h, yellow }); }
}
scatter(scene, new THREE.CylinderGeometry(0.005, 0.007, 1, 3).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: '#7f9a3c' }), flowers.length, (i) => ({ p: flowers[i].p, s: new THREE.Vector3(1, flowers[i].h, 1) }));
scatter(scene, star(0.055, 6, 0.45, -Math.PI / 3), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, emissive: '#6a5200', roughness: 0.7 }), flowers.length,
  (i) => ({ p: flowers[i].p, s: flowers[i].yellow ? 1 : 0.7, c: new THREE.Color(flowers[i].yellow ? '#f6cc22' : '#f4f1e6'), rot: E.set(0, rnd() - 0.5, 0) }));
scatter(scene, new THREE.SphereGeometry(0.016, 5, 3), new THREE.MeshStandardMaterial({ color: '#c98a1c' }), flowers.length, (i) => ({ p: flowers[i].p }));
}

// ---------- people ----------
function makePerson({ shirt = '#f2f0ea', bottoms = '#d9caa6', skin = '#d7a27c', hair = '#3b2a1e', long = false, summer } = {}) {
  if (SUMMER) return makeAdult({ ground: (x, z) => groundH(x, z, 0.5), ...summer });
  const g = new THREE.Group(), mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
  const add = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
  add(new THREE.CapsuleGeometry(0.17, 0.45, 4, 10), mat(shirt), 0, 1.25, 0).scale.set(1.05, 1, 0.7);
  add(new THREE.SphereGeometry(0.12, 14, 10), mat(skin), 0, 1.72, 0);
  add(new THREE.SphereGeometry(0.125, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(hair), 0, 1.74, -0.01);
  if (long) add(new THREE.SphereGeometry(0.06, 8, 6), mat(hair), 0, 1.84, -0.08); // bun
  const limbs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.1, 0.95, 0); g.add(hip);
    add(new THREE.CapsuleGeometry(0.07, 0.75, 4, 8), mat(long ? bottoms : skin), 0, -0.45, 0, hip);
    if (!long) add(new THREE.CapsuleGeometry(0.085, 0.25, 4, 8), mat(bottoms), 0, -0.12, 0, hip);
    add(new THREE.BoxGeometry(0.1, 0.06, 0.24), mat('#e8e6e0'), 0, -0.9, 0.04, hip);
    const sh = new THREE.Group(); sh.position.set(s * 0.24, 1.48, 0); g.add(sh);
    add(new THREE.CapsuleGeometry(0.05, 0.55, 4, 8), mat(skin), 0, -0.32, 0, sh);
    limbs.push({ hip, sh, s });
  }
  for (const part of [g, ...limbs.flatMap((l) => [l.hip, l.sh])]) { // one mesh per moving part, colors in the vertices; the torso bobs on its own
    const list = part.children.filter((o) => o.isMesh && o !== g.children[0]);
    const geo = mergeGeometries(list.map((o) => { o.updateMatrix(); const q = o.geometry.applyMatrix4(o.matrix), c = o.material.color; q.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: q.attributes.position.count }, () => c.toArray()).flat(), 3)); return q; }));
    part.remove(...list); const one = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })); one.castShadow = true; part.add(one);
  }
  let ph = 0;
  return {
    group: g,
    hand: (side, out = new THREE.Vector3()) => limbs[side > 0 ? 1 : 0].sh.localToWorld(out.set(0, -0.62, 0.05)),
    update(dt, speed, holdLeashes = false) {
      ph += dt * speed * 4.2;
      const a = Math.min(1, speed) * 0.45;
      limbs.forEach((l) => {
        l.hip.rotation.x = Math.sin(ph + (l.s > 0 ? Math.PI : 0)) * a;
        l.sh.rotation.x = holdLeashes ? -0.55 : Math.sin(ph + (l.s > 0 ? 0 : Math.PI)) * a * 0.8;
      });
      g.children[0].position.y = 1.25 + Math.abs(Math.sin(ph)) * 0.03;
    },
  };
}
const walker = makePerson({ shirt: '#f4f2ec', bottoms: '#d6c7a3', hair: '#4a3324', summer: { model: 'bob' } });
scene.add(walker.group);
const npcs = [
  { p: makePerson({ shirt: '#9fb58a', bottoms: '#3f5f8f', hair: '#1c1714', long: true, summer: { model: 'hat', size: 0.98 } }), s: 16, lat: 0.2, v: 1.05 },
  { p: makePerson({ shirt: '#3f5e86', bottoms: '#2d3346', hair: '#c9a46a', summer: { model: 'pack', size: 1.05 } }), s: 34, lat: 0.5, v: 1.15 },
  { p: makePerson({ shirt: '#f0eee6', bottoms: '#33415a', hair: '#e6d4ae', long: true, summer: { model: 'bob', tint: '#b9d6e8' } }), s: 36, lat: -0.3, v: 1.15 },
];
npcs.forEach((n) => scene.add(n.p.group));

// ---------- the pack (painting 14 order) ----------
const pack = [
  { breed: 'creamGolden', leash: '#d8364a', slot: SUMMER ? -1.05 : -0.8, ahead: SUMMER ? 3.6 : 2.4 },
  { breed: 'bernedoodle', leash: '#7fd6b8', slot: SUMMER ? -0.36 : -0.28, ahead: SUMMER ? 4.9 : 3.6 },
  { breed: 'husky', leash: '#e8822e', slot: SUMMER ? 0.36 : 0.28, ahead: SUMMER ? 5.2 : 3.9 },
  { breed: 'redGolden', leash: '#1d1d20', slot: SUMMER ? 1.05 : 0.8, ahead: SUMMER ? 3.7 : 2.5 },
].map((d, i) => {
  const dog = createDog(d.breed); dog.setGround((x, z) => groundH(x, z, 0.5));
  const start = onPath(6 + d.ahead, d.slot);
  dog.group.position.copy(start);
  scene.add(dog.group, dog.drops);
  // verlet leash
  const N = 16, pts = [], prev = [];
  for (let k = 0; k < N; k++) { pts.push(start.clone()); prev.push(start.clone()); }
  const leashMat = new THREE.MeshStandardMaterial({ color: d.leash, roughness: 0.6 });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), leashMat); mesh.castShadow = true; scene.add(mesh);
  const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.09, 4, 8), leashMat); scene.add(handle);
  return { ...d, dog, pts, prev, mesh, handle, heading: Math.PI, vel: new THREE.Vector3(), sniffT: 3 + rnd() * 8 + i * 2, sniffing: 0, wander: rnd() * 10 };
});

const LEASH_LEN = SUMMER ? 5 : 3.6, LINKS = 15;
function stepLeash(L, hand, collar, dt) {
  const { pts, prev } = L, g = -9.8 * dt * dt, seg = LEASH_LEN / LINKS;
  for (let k = 1; k < pts.length - 1; k++) {
    const p = pts[k], v = p.clone().sub(prev[k]).multiplyScalar(0.96);
    prev[k].copy(p); p.add(v); p.y += g;
    const floor = groundH(p.x, p.z, 0.5) + 0.01; if (p.y < floor) p.y = floor;
  }
  pts[0].copy(hand); pts[pts.length - 1].copy(collar);
  for (let it = 0; it < 18; it++) {
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], b = pts[k + 1], d = b.clone().sub(a), len = d.length() || 1e-6;
      const diff = (len - seg) / len;
      if (len < seg) continue; // rope: only resists stretching
      const wA = k === 0 ? 0 : 0.5, wB = k + 1 === pts.length - 1 ? 0 : 0.5;
      a.addScaledVector(d, diff * wA); b.addScaledVector(d, -diff * wB);
    }
  }
  if (SUMMER && !L.laid) { L.laid = true; pts.forEach((p, k) => prev[k].copy(p.lerpVectors(hand, collar, k / LINKS))); } // starts slack in the hand, not whipped up from the ground
  L.mesh.geometry.dispose();
  L.mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, SUMMER ? 0.006 : 0.011, 5);
}

// ---------- input ----------
const keys = {};
let thirdPerson = false, bob = 0;
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyV') thirdPerson = !thirdPerson;
  if (e.code === 'F3') { e.preventDefault(); hud.style.display = hud.style.display === 'block' ? 'none' : 'block'; }
  if (e.code === 'Space') pack.forEach((d) => { d.sniffing = 0; d.dog.sniff(false); });
  if (e.code === 'Digit1') location.search = '';
  if (e.code === 'KeyL') location.search = '?level=bluff';
});
addEventListener('keyup', (e) => (keys[e.code] = false));
let drag = null;
canvas.addEventListener('pointerdown', (e) => (drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }));
addEventListener('pointermove', (e) => { if (drag) { drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y; } });
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => (drag = null)); // iOS cancels a drag it takes over

// ---------- loop ----------
R.setup(scene, camera);
if (SUMMER && R.painterly.ao) R.painterly.ao.configuration.color.set('#1c2560');
const air = SUMMER ? makeAir(scene) : null;
if (SUMMER && R.painterly.ao) R.painterly.ao.configuration.transparencyAware = false; // only motes and drops are see-through here: no two extra full-screen passes to keep creases off them
const clock = new THREE.Clock();
let s = 6, lateral = 0, speed = 0, t = 0;
const wp = new THREE.Vector3(), tan = new THREE.Vector3(), hand = new THREE.Vector3(), collar = new THREE.Vector3(), tgt = new THREE.Vector3(), look = new THREE.Vector3();

function tick() {
  const dt = Math.min(clock.getDelta(), 0.05); t += dt;

  // walker
  let fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  let side = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  if (drag) { fwd = THREE.MathUtils.clamp(-drag.dy / 100 + 0.5, -1, 1); side = THREE.MathUtils.clamp(drag.dx / 100, -1, 1); }
  const top = keys.ShiftLeft || keys.ShiftRight ? 2.4 : 1.4;
  speed = THREE.MathUtils.lerp(speed, fwd * top, 1 - Math.exp(-dt * 3));
  // dogs that are sniffing hold you back a little
  const holding = pack.filter((d) => d.sniffing > 0).length;
  s = THREE.MathUtils.clamp(s + speed * dt * (1 - holding * 0.12), 0, PATH_LEN - 12);
  lateral = THREE.MathUtils.clamp(lateral + side * dt * 1.2, -1.1, 1.1);
  onPath(s, lateral, wp);
  path.getTangentAt(s / PATH_LEN, tan);
  const yaw = Math.atan2(tan.x, tan.z);
  walker.group.position.copy(wp); walker.group.rotation.y = yaw;
  walker.update(dt, Math.abs(speed), true);

  // NPC walkers ahead, looping
  npcs.forEach((n) => {
    n.s = Math.min(n.s + n.v * dt, PATH_LEN); if (n.s > s + 60) n.s = s + 14 + rnd() * 6;
    if (n.s < s + 8) n.s = s + 8;
    onPath(n.s, n.lat, n.p.group.position);
    path.getTangentAt(n.s / PATH_LEN, tmpT); n.p.group.rotation.y = Math.atan2(tmpT.x, tmpT.z);
    n.p.update(dt, n.s < PATH_LEN ? n.v : 0); // stop at the trail's end
  });

  // camera: POV holding leashes, or 3rd-person behind
  if (thirdPerson) {
    camera.position.lerp(tgt.copy(wp).addScaledVector(tan, -4.2).setY(wp.y + 2.6), 1 - Math.exp(-dt * 4));
    look.copy(wp).addScaledVector(tan, 3).setY(wp.y + 0.6);
  } else {
    // walking head bob: a little rise on each step and a slight side sway, scaled by speed
    bob += dt * Math.abs(speed) * 2.4; const bobK = Math.min(1, Math.abs(speed) / 1.5);
    camera.position.copy(wp).addScaledVector(tan, -0.05).setY(wp.y + 1.62 + Math.abs(Math.sin(bob)) * 0.03 * bobK)
      .add(tmpT.set(-tan.z, 0, tan.x).multiplyScalar(Math.sin(bob * 0.5) * 0.02 * bobK));
    look.copy(wp).addScaledVector(tan, 7).setY(groundH(wp.x + tan.x * 7, wp.z + tan.z * 7) + (SUMMER ? 0.75 : 0.25));
    const up = upright(); // a phone held upright: step back and up, so the dogs do not hide the path
    camera.position.addScaledVector(tan, -1.3 * up); camera.position.y += 0.8 * up;
    camera.fov = (CINEMA ? 58 : 70) + (CINEMA ? 16 : 6) * up; camera.updateProjectionMatrix();
  }
  camera.lookAt(look);
  walker.group.visible = thirdPerson;

  // dogs
  pack.forEach((d, i) => {
    const dog = d.dog, p = dog.group.position;
    // hand: in POV the leashes gather just below the camera; in 3rd person, the walker's hands
    if (thirdPerson) walker.hand(i < 2 ? -1 : 1, hand);
    else hand.copy(camera.position).addScaledVector(tan, 0.42).add(tmpT.set(-tan.z, 0, tan.x).multiplyScalar((i - 1.5) * (SUMMER ? 0.16 : 0.04))).setY(camera.position.y - (SUMMER ? 0.7 : 0.55));
    d.handle.position.copy(hand); d.handle.rotation.set(0.4, yaw, 0);

    // sniff breaks
    d.sniffT -= dt;
    if (d.sniffT < 0 && d.sniffing <= 0) { d.sniffing = 1.5 + rnd() * 2.5; d.sniffT = 6 + rnd() * 10; d.wander = rnd() * 10; }
    if (d.sniffing > 0) d.sniffing -= dt;
    dog.sniff(d.sniffing > 0);

    // target slot ahead on the path, with a little weave
    const lat = d.slot + Math.sin(t * 0.4 + d.wander) * 0.35 + (d.sniffing > 0 ? Math.sign(d.slot) * 0.6 : 0);
    onPath(s + d.ahead + Math.sin(t * 0.3 + i) * 0.4, lat, tgt);
    const want = tgt.sub(p).setY(0);
    const dist = want.length();
    const maxV = d.sniffing > 0 ? 0 : Math.max(0.2, Math.abs(speed) * 1.15 + dist * 0.8);
    d.vel.lerp(want.normalize().multiplyScalar(Math.min(maxV, dist * 2.2)), 1 - Math.exp(-dt * 3));
    // personal space
    pack.forEach((o) => { if (o !== d) { const away = p.clone().sub(o.dog.group.position).setY(0); const l = away.length(); if (l < 0.7) d.vel.addScaledVector(away.normalize(), (0.7 - l) * 3 * dt * 20); } });
    p.x += d.vel.x * dt; p.z += d.vel.z * dt;
    // leash keeps them within reach
    const fromHand = p.clone().sub(hand).setY(0), reach = LEASH_LEN * 0.9;
    if (fromHand.length() > reach) { fromHand.setLength(reach); p.x = hand.x + fromHand.x; p.z = hand.z + fromHand.z; } // never up: a taut leash must not lift the dog

    const v = Math.hypot(d.vel.x, d.vel.z);
    if (v > 0.15) d.heading = Math.atan2(d.vel.x, d.vel.z);
    else if (d.sniffing <= 0) d.heading = THREE.MathUtils.lerp(d.heading, yaw, dt);
    dog.group.rotation.y = d.heading;
    dog.update(dt, v, false, groundH(p.x, p.z, 0.5));
    dog.setFurDetail(camera.position.distanceTo(p) < 6 ? 24 : 12);

    stepLeash(d, hand, dog.collarWorld(collar), dt);
  });

  // shadows follow the walker
  if (SUMMER) sunBox(sun, wp, yaw, 22); else { sun.position.copy(wp).add(tgt.set(...TO_SUN)); sun.target.position.copy(wp); }

  updateTrees(t); if (SUMMER) updateBrush(pack.map((d) => d.dog), dt); if (air) air(t, camera, wp);
  R.render(dt);
  if (hud.style.display === 'block') hud.textContent = `${(1 / dt).toFixed(0)} fps · ${s.toFixed(0)}/${PATH_LEN.toFixed(0)} m`;
  requestAnimationFrame(tick);
}
tick();
window.__game = { scene, camera, R, pack, walker, setThirdPerson: (v) => (thirdPerson = v), walk: (v) => (keys.KeyW = v) };
