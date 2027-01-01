// Level 5 — Shaded oak trail pack walk (paintings 11 & 14).
// Summer: an old railway line, long out of use, running down a hillside over the sea.
// You are the walker: 4 dogs on verlet-rope leashes trot ahead, sniff, pull, and sit when you stop.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createPainterlyRenderer } from '../painterly.js';
import { createDog } from '../dog.js';
import { conifers, updateTrees } from '../trees.js';
import { addDetail, matte, TEX } from '../textures.js';
import { SKY_GLSL, skyUniforms, makeSky, makeGrass, leafTexture, updateBrush } from '../scenery.js';
import { CINEMA, SUMMER, SUN } from '../cinema.js';
import { makeForest, scatter, seeded, upright } from '../world.js';
import { drifts, leafMass, mixedTreeline, nearTrees, plantMeadow, treeMat, turfed } from '../flora.js';
import { makeAir } from '../air.js';
import { GREENS, STONE, storedNoise, sunBox, tiled } from './anime.js';
import { sward, underPaws } from './sward.js';
import { SITES, trackside } from './trackside.js';
import { createSound } from '../feel.js';
import { surfMat, vista } from '../vista.js';
import { roadside, bed } from '../roadside.js';
import { placeProps, seedGrass } from '../props.js';
import { setOff } from '../sight.js';
import { makeAdult } from '../people.js';
import { touchButtons, steer, farUp } from '../touch.js';
import { createGuide, phone } from '../guide.js';

const canvas = document.getElementById('game');
const hud = document.getElementById('hud');
const help = document.getElementById('help');
help.textContent = `W/S walk · A/D drift · Shift brisk · V camera · Space call dogs${SUMMER ? ' (at the signal: sit)' : ''} · L next level · 1 swimming hole`;
const R = createPainterlyRenderer(canvas);
const scene = new THREE.Scene();
scene.fog = SUMMER ? new THREE.Fog('#8cc0f2', 60, 620) : new THREE.Fog('#c3d58c', 16, 95);
const camera = new THREE.PerspectiveCamera(CINEMA ? 58 : 70, innerWidth / innerHeight, 0.05, 300);
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

// seeded random so the trail is the same every visit
const rnd = seeded(7);
const pick = (a) => a[(rnd() * a.length) | 0];

const TO_SUN = SUMMER ? SUN.offset : CINEMA ? [-10, 17, -24] : [-8, 34, 6];
// ---------- light: shadows follow the walker so the canopy dapples the path ----------
scene.add(SUMMER ? new THREE.HemisphereLight('#bccbff', '#c8ba94', 3.4) : new THREE.HemisphereLight('#e2e2ea', '#c8c08a', 2.1));
const sun = new THREE.DirectionalLight('#ffe6b8', 4.2);
if (CINEMA) { sun.color.set(SUN.color); R.painterly.toSun = TO_SUN; R.painterly.uniforms.mistY.value = SUMMER ? -200 : -50; if (SUMMER) R.painterly.uniforms.beyond.value = -165, R.painterly.uniforms.clouds.value.set(1, 75.45); }
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 90 });
sun.shadow.bias = -0.0008;
if (SUMMER) { sun.intensity = SUN.power; sun.shadow.camera.far = 110; sun.shadow.normalBias = 0.12; }
scene.add(sun, sun.target);

const SKY_TURN = 2.14; makeSky(scene, { radius: 280, cover: 0.5, streaks: true }).rotation.y = SUMMER ? SKY_TURN : 0; // summer: a lone tower stands over the bay in the first view

// ---------- path + terrain ----------
const GRADE = 0.34, pathPts = [], pathX = (z) => SUMMER ? 6.5 * Math.sin((z + 23.4) * 0.05) : 6 * Math.sin(z * 0.04) + 3 * Math.sin(z * 0.11);
for (let z = 14; z >= -150; z -= 6) pathPts.push(new THREE.Vector3(pathX(z), 0, z));
const path = new THREE.CatmullRomCurve3(pathPts);
const PATH_LEN = path.getLength();
const samples = path.getSpacedPoints(500);
function pathDist(x, z) {
  let best = 1e9;
  for (const p of samples) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) best = d; }
  return Math.sqrt(best);
}
const baseH = (x, z) => z * (SUMMER ? GRADE : -0.035) + // summer: down along a hillside, the hill on the left, the sea ahead and to the right
  0.5 * Math.sin(x * 0.07) * Math.cos(z * 0.05) + 0.2 * Math.sin(x * 0.21 + z * 0.17);
// summer: what the line passes, metres along it: [from, to]. The sea first, then a wood that closes over the rails, a cutting full of flowers, a halt, and an open bend over the sea
const WOOD = [31, 57], CUT = [63, 86], HALT = [94, 110], within = ([a, b], s, soft = 5) => THREE.MathUtils.smoothstep(s, a - soft, a + soft) * (1 - THREE.MathUtils.smoothstep(s, b - soft, b + soft)), along = (z) => (14 - z) * 1.025;
const bank = (x, z, d) => { const k = THREE.MathUtils.smoothstep; const c = SUMMER ? within(CUT, along(z)) : 0; if (SUMMER && x < pathX(z)) d = Math.max(0, d - 2.6 * within(HALT, along(z), 3) * k(d, 1.5, 4)); return SUMMER ? c * (x > pathX(z) ? 2.5 * k(d, 1.5, 4.4) * (1 - k(d, 6, 16)) : 1.5 * k(d, 1.5, 4)) - (x > pathX(z) ? 24 * k(d, 1.6, 27) + 0.045 * Math.max(0, d - 12) ** 2 : 26 * k(d, 13, 40) + 0.06 * Math.max(0, d - 24) ** 2 - (2.7 + 1.1 * Math.sin(z * 0.09)) * k(d, 1.9, 8)) : k(d, 2.5, 14) * 1.8; }; // summer: a bank rises on the left, the right falls away to the sea
const groundH = (x, z, d = pathDist(x, z)) => baseH(x, z) + bank(x, z, d) + Math.sin(x * 1.3 + z * 0.9) * 0.04;

const [dirt, dirtLight, litter, moss, under] = (SUMMER ? ['#cdb794', '#e8dabb', '#a8a062', '#7f9a42', '#547a36'] : ['#b89f92', '#dac4b0', '#b0896c', '#93a04c', '#6f8a3c']).map((c) => new THREE.Color(c));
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
  groundMat.onBeforeCompile = (sh, r) => { detail(sh, r); turfed(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*vec3(0.50, 0.34, 0.18)*smoothstep(0.02, 0.14, vColor.r - vColor.g);')
    .replace('#include <common>', '#include <common>\nfloat gn(vec2 p){ return 0.; }\nfloat rk(vec2 p){ return gn(p); }' + STONE)
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 slope = vec2(vDW.x - (vDW.y - vDW.z*0.34)*0.9*clamp(vDN.x*5., -1., 1.), vDW.z); /* measured along the bank, so the picture does not stretch down it */ vec3 facet = normalize(cross(dFdx(vDW), dFdy(vDW))); bool onCape = vDW.z < -157.; float tl = turfLod(slope), grassy = onCape ? smoothstep(0., 0.05, vColor.g - vColor.r - 0.05 + 0.16*(gn(vDW.xz*0.8) - 0.5)) : smoothstep(0.02, 0.12, vColor.g - vColor.r); if (grassy > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, turf(slope, gn(vDW.xz*0.13 + 9.), distance(vDW, cameraPosition), tl), grassy); // the painted meadow shared with the river
      if (onCape && grassy < 1.) { float bd = gn(vec2(7., vDW.y*0.9 + 1.2*gn(vDW.xz*0.12))); vec3 c = stone(mix(vec3(0.60,0.53,0.42), vec3(0.42,0.41,0.43), smoothstep(0.35, 0.65, bd)), vec2(vDW.x - vDW.z, vDW.y)*0.5, facet.y); c *= (0.50 + 0.85*max(dot(facet, vec3(0.50, 0.33, 0.80)), 0.))*(1. - 0.4*smoothstep(0.10, 0.03, abs(bd - 0.5))); diffuseColor.rgb = mix(c, diffuseColor.rgb, grassy); } // the sides of the cape: broken beds of stone`);
    storedNoise(sh, 'gn'); };
}
const groundMesh = new THREE.Mesh(ground, groundMat);
groundMesh.receiveShadow = true;
scene.add(groundMesh); if (SUMMER) tiled(groundMesh, 30);

// summer: past the end of the line the hillside runs out into a cape with a lighthouse, the landmark of the whole walk
const HEAD = { sea: -86, from: 158, long: 98 }, CAPE = { x: 0, z: -230, y: 0 };
const headAxis = (z) => { const t = (-z - HEAD.from) / HEAD.long; return -4 + 15 * Math.max(t, 0) ** 1.3 + 2.5 * Math.sin(t * 6.5); };
const capeH = (x, z) => { // a long low headland: a turf back that sinks toward the sea and rises once more under the lighthouse, broken sides, coves
  const k = THREE.MathUtils.smoothstep, t = (-z - HEAD.from) / HEAD.long, dx = x - headAxis(z), right = dx > 0, n = Math.sin(x * 0.31 + z * 0.17) * 0.6 + Math.sin(z * 0.43 - x * 0.23) * 0.4, m = Math.sin(x * 0.83 + 1.3 * Math.sin(z * 0.37)) * Math.sin(z * 0.71 + 1.1 * Math.sin(x * 0.53));
  const wide = (12 + 30 * (1 - k(t, 0, 0.42)) + 6 * k(t, 0.45, 0.7)) * Math.sqrt(Math.max(1 - k(t, 0.74, 1.0), 0)) + (right ? 3.4 * Math.sin(z * 0.24 + 0.5) + 1.8 * Math.sin(z * 0.57) : 3.8 * Math.sin(z * 0.19 + 2.2) + 1.6 * Math.sin(z * 0.63 + 1));
  const d = wide - Math.abs(dx) + 1.6 * m, turf = -54.5 - 11 * k(t, 0, 0.42) + 3.5 * k(t, 0.5, 0.72) - 7 * k(t, 0.8, 1) - (right ? 0.20 : 0.13) * Math.abs(dx) + 0.8 * n + 0.35 * m;
  const steep = 5 + 5 * (0.5 + 0.5 * Math.sin(z * 0.13 + (right ? 0 : 2))), top = THREE.MathUtils.lerp(turf, HEAD.sea - 7, k(-d, -4 - steep * 0.35, steep)), side = k(turf - 1.6 - top, 0, 3);
  const step = 3.4 + 0.9 * Math.sin(x * 0.11 - z * 0.09), q = top / step + 0.45 * n + 0.2 * m, f = q - Math.floor(q); // the sides break in ledges, here thick, there thin, never level for long
  return THREE.MathUtils.lerp(groundH(x, z) - 0.15, top + side * 0.8 * ((Math.floor(q) + k(f, 0.5, 0.95) - 0.45 * n - 0.2 * m) * step - top) + side * 0.5 * m, k(-z, HEAD.from, HEAD.from + 20)); // up to -158 it lies just under the hill, which ends there
};
CAPE.x = headAxis(CAPE.z); CAPE.y = capeH(CAPE.x, CAPE.z);
if (SUMMER) {
  const W = 104, L = 104, g = new THREE.PlaneGeometry(W, L, W, L).rotateX(-Math.PI / 2).translate(0, 0, -154 - L / 2), P = g.attributes.position, [grass, lime] = ['#6a9a3a', '#d8c8a4'].map((c) => new THREE.Color(c)), c = new THREE.Color(), k = THREE.MathUtils.smoothstep;
  for (let i = 0; i < P.count; i++) P.setY(i, capeH(P.getX(i), P.getZ(i)));
  g.computeVertexNormals(); const pos = [...P.array], nor = [...g.attributes.normal.array], col = [], idx = [];
  for (let i = 0; i < P.count; i++) { c.copy(lime).lerp(grass, k(nor[i * 3 + 1], 0.60, 0.80) * k(P.getY(i), HEAD.sea + 4, HEAD.sea + 9)); col.push(c.r, c.g, c.b); }
  { const I = g.index.array; for (let i = 0; i < I.length; i += 3) if (Math.max(P.getY(I[i]), P.getY(I[i + 1]), P.getY(I[i + 2])) > HEAD.sea - 1.5) idx.push(I[i], I[i + 1], I[i + 2]); }
  // rocks that broke off: heaps of them at the foot, some out in the surf
  const r = seeded(43), wet = [], rock = new THREE.IcosahedronGeometry(1, 1).attributes.position, v = new THREE.Vector3(), q = new THREE.Quaternion();
  for (let i = 0, made = 0; i < 4000 && made < 120; i++) {
    const x = (r() - 0.5) * 90, z = -176 - r() * 80, h = capeH(x, z), out = made % 5 === 0, s = 0.7 + 2.6 * r() ** 2.5; if (out ? h > HEAD.sea - 3 || ![[4, 0], [-4, 0], [0, 4], [0, -4], [7, 3], [-7, 3]].some(([a, b]) => capeH(x + a, z + b) > HEAD.sea + 1) : Math.abs(h - HEAD.sea) > 2.6) continue; made++;
    const cuts = Array.from({ length: 7 }, () => [new THREE.Vector3(r() - 0.5, r() - 0.4, r() - 0.5).normalize(), 0.45 + r() * 0.35]), o = pos.length / 3, y = Math.max(h, HEAD.sea - 0.4 * s) + 0.15 * s, tall = 0.7 + r() * 0.8; q.setFromEuler(new THREE.Euler(r(), r() * 6, r()));
    for (let j = 0; j < rock.count; j++) { v.fromBufferAttribute(rock, j); let R = 1; for (const [n, d] of cuts) { const u = v.dot(n); if (u > 0.05) R = Math.min(R, d / u); } v.multiplyScalar(R * s).applyQuaternion(q); pos.push(x + v.x * 1.2, y + v.y * tall, z + v.z); v.normalize(); nor.push(v.x, v.y, v.z); col.push(lime.r, lime.g, lime.b); idx.push(o + j); }
    wet.push([x, z, s]);
  }
  const land = new THREE.BufferGeometry().setIndex(idx); land.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); land.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); land.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mat = groundMat.clone(); mat.fog = false; mat.onBeforeCompile = groundMat.onBeforeCompile; const m = new THREE.Mesh(land, mat); m.name = 'cape'; scene.add(m);
  { // the sea round it: surf on the rocks, fading out into the painted sea
    const x0 = -56, z0 = -276, w = 116, d = 104, e = 2, n = w / e + 1, shore = [...wet], SP = [], D = [], I = []; for (let x = -50; x <= 50; x += 1.5) for (let z = -178; z >= -258; z -= 1.5) if (capeH(x, z) > HEAD.sea && [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].some(([a, b]) => capeH(x + a, z + b) <= HEAD.sea)) shore.push([x, z, 0.8]);
    for (let j = 0; j <= d / e; j++) for (let i = 0; i <= w / e; i++) { const x = x0 + i * e, z = z0 + j * e, off = capeH(x, z) > HEAD.sea && z > -258 ? 0 : shore.reduce((a, s) => Math.min(a, Math.hypot(s[0] - x, s[1] - z) - s[2]), 40); SP.push(x, HEAD.sea, z); D.push(off, (1 - k(off, 7, 17)) * k(x, x0, x0 + 14) * k(-x, -(x0 + w), -(x0 + w) + 10)); if (i && j) { const u = j * n + i; I.push(u - n - 1, u - 1, u, u - n - 1, u, u - n); } }
    const sg = new THREE.BufferGeometry().setIndex(I); sg.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3)); sg.setAttribute('aD', new THREE.Float32BufferAttribute(D, 2)); const water = new THREE.Mesh(sg, surfMat()); water.name = 'surf'; water.userData.treatAsOpaque = true; scene.add(water);
  }
  // the lighthouse: a white tower with a red band, gallery, lantern and dome, the keeper's house beside it
  const parts = [], paint = (geo, f) => { const q = geo.index ? geo.toNonIndexed() : geo; q.deleteAttribute('uv'); const p = q.attributes.position, out = []; for (let i = 0; i < p.count; i++) { c.set(f(p.getX(i), p.getY(i), p.getZ(i), i)); out.push(c.r, c.g, c.b); } q.setAttribute('color', new THREE.Float32BufferAttribute(out, 3)); parts.push(q); };
  const wear = (x, y, z) => Math.sin(x * 3.1 + z * 2.3) * Math.sin(y * 0.9 + x * 1.7), box = (w, h, d, x, y, z, col2, turn = 0) => paint(new THREE.BoxGeometry(w, h, d).rotateY(turn).translate(x, y, z), () => col2);
  const wall = (x, y, z) => (y > 8.2 && y < 12.3 ? (wear(x, y, z) > 0.55 ? '#d2705a' : '#c8402f') : y > 15.2 && wear(x * 2, y, z * 2) > 0.1 ? '#c9b79a' : wear(x, y, z) > 0.6 ? '#ddd3bd' : y < 1.2 ? '#cfc7b4' : '#fbf5e6');
  paint(new THREE.CylinderGeometry(1.75, 2.75, 17, 28, 34).translate(0, 8.5, 0), wall); paint(new THREE.CylinderGeometry(3.1, 3.3, 1.0, 28).translate(0, 0.3, 0), () => '#b9b1a2');
  paint(new THREE.CylinderGeometry(2.55, 1.8, 0.7, 28).translate(0, 17.2, 0), (x, y) => (y > 17.3 ? '#f4ecd8' : '#b5a68f')); paint(new THREE.TorusGeometry(2.45, 0.055, 5, 28).rotateX(Math.PI / 2).translate(0, 18.6, 0), () => '#c8402f'); paint(new THREE.TorusGeometry(2.45, 0.04, 5, 28).rotateX(Math.PI / 2).translate(0, 18.1, 0), () => '#c8402f');
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; box(0.08, 1.1, 0.08, Math.cos(a) * 2.45, 18.1, Math.sin(a) * 2.45, '#c8402f'); if (i < 8) { const b = i / 8 * 6.2832; box(0.12, 2.5, 0.12, Math.cos(b) * 1.36, 18.8, Math.sin(b) * 1.36, '#fbf5e6', -b); } }
  paint(new THREE.CylinderGeometry(1.32, 1.32, 2.4, 16).translate(0, 18.8, 0), (x, y) => (y > 18.8 ? '#dff4ff' : '#6fa8c8')); paint(new THREE.SphereGeometry(0.55, 10, 8).translate(0, 18.7, 0), () => '#fff2b0');
  paint(new THREE.SphereGeometry(1.62, 18, 8, 0, 6.2832, 0, 1.57).scale(1, 0.95, 1).translate(0, 20.0, 0), (x, y, z) => (wear(x * 2, y * 3, z * 2) > 0.5 ? '#a8362a' : '#d2452f')); paint(new THREE.SphereGeometry(0.22, 8, 6).translate(0, 21.7, 0), () => '#d2452f'); box(0.06, 1.6, 0.06, 0, 22.3, 0, '#5a5550');
  for (const [y, a] of [[4.5, 1.35], [7.4, 1.75], [13.6, 1.5]]) { const R = 2.75 - y / 17; box(0.75, 1.25, 0.3, Math.cos(a) * R, y, Math.sin(a) * R, '#41566a', Math.PI / 2 - a); box(0.95, 0.16, 0.42, Math.cos(a) * R, y - 0.7, Math.sin(a) * R, '#d8ccb4', Math.PI / 2 - a); }
  box(1.2, 2.2, 0.4, 0.3, 1.6, 2.65, '#2f6f86'); // door
  const roof = new THREE.CylinderGeometry(0.02, 3.1, 1.9, 4, 1).rotateY(Math.PI / 4).scale(1.75, 1, 1.1); box(7, 2.8, 4.2, 6.6, 1.0, 0.8, '#f6eedb'); paint(roof.translate(6.6, 3.35, 0.8), () => '#c2553a'); box(0.6, 1.5, 0.6, 8.2, 4.0, 0.4, '#b9a48c'); for (const x of [4.6, 6.6, 8.6]) box(0.8, 1, 0.1, x, 1.3, 2.93, x === 6.6 ? '#2f6f86' : '#41566a');
  for (let i = 0; i < 9; i++) box(2.6, 0.9, 0.35, -9 + i * 2.55, 0.1 - Math.abs(i - 4) * 0.06, 6.4 + Math.sin(i * 1.3) * 0.25, i % 3 ? '#efe6d2' : '#ddd0b8', Math.cos(i * 1.3) * 0.12); // a low white wall
  const light = mergeGeometries(parts.map((q) => { q.computeVertexNormals(); return q; })), tower = new THREE.Mesh(light, matte({ vertexColors: true, fog: false })); tower.position.set(CAPE.x, CAPE.y - 0.3, CAPE.z); tower.scale.setScalar(0.74); tower.name = 'lighthouse'; scene.add(tower);
}

// helper: place along path at arc length s with lateral offset
const tmpT = new THREE.Vector3(), E = new THREE.Euler();
function onPath(s, lateral = 0, out = new THREE.Vector3()) {
  const u = THREE.MathUtils.clamp(s / PATH_LEN, 0, 1);
  path.getPointAt(u, out); path.getTangentAt(u, tmpT);
  out.x += -tmpT.z * lateral; out.z += tmpT.x * lateral;
  out.y = groundH(out.x, out.z);
  return out;
}

const cols = (...a) => a.map((c) => new THREE.Color(c)), midLeaf = cols('#93b45a', '#aec262', '#83a65a', '#c3cc66'), lowLeaf = cols('#7ba372', '#8fb07c', '#6b9870', '#a8bb7c');
/** Summer trail: an open way through tall trees, so the sky and its cloud show; flowers and grass crowd both edges. */
function summerWood() {
  oldRailway(); const grow = (x, z, r) => drifts(x + 119.7, z + 100.7, r, true); // this part of the pattern has a drift on both sides of the first view
  const at = (s, d) => onPath(s, d), line = { r: rnd, cols: GREENS }, tall = [], wood = [], firs = [], heap = [], N = 24;
  for (let s = WOOD[0], i = 0; s < WOOD[1]; s += 5.6, i++) wood.push({ p: at(s, i % 2 ? 6.2 + i * 1.7 + rnd() * 0.6 : -(4.4 + rnd())), h: (i % 2 ? 8.4 : 8.6) + rnd() * 1.2, turn: i * 1.3, k: 0.8 + 0.3 * rnd(), kind: i % 2 ? 0 : 2 }); // crowns over the rails; the ones on the sea side stand back, so the halt far below shows between them
  for (let s = 9, i = 0; s < PATH_LEN; s += (s > 112 ? 15 : 8.5) + rnd() * 3, i++) if (!within(WOOD, s, 1)) tall.push({ p: at(s, -(within(HALT, s, 3) ? 8 + rnd() * 3 : 5 + rnd() * 7)), h: 3.4 + rnd() * 3, turn: i, k: 0.65 + rnd() * 0.35, kind: [0, 1, 2, 0, 3, 1][i % 6] }); // round leafy trees up the bank
  for (const [s, d, h] of [[24, 9, 4.6], [70, 9, 5], [90, 7.5, 5], [152, 8.5, 6], [161, 6, 6]]) tall.push({ p: at(s, d), h, turn: s, k: 0.45, kind: s % 2 }); // a few below the line on the sea side
  for (let s = 14, i = 0; s < PATH_LEN; s += i % 3 ? 2.4 : 13, i++) if (!within(WOOD, s, 1) && !within(HALT, s, 2)) firs.push({ p: at(s, -(3.8 + rnd() * 6)), h: 2.6 + rnd() * 3.2, turn: i * 2.4, k: 0.8 + rnd() * 0.35 }); // conifers in twos and threes between them
  for (let s = 4, i = 0; s < PATH_LEN; s += 4 + rnd() * 3, i++) { // round shrubs: lit on top, dark at the foot and between the clumps
    const left = i % 3 > 0, q = at(s, left ? -(3 + rnd() * 5) : 3.4 + rnd() * 4), R = 0.45 + rnd() * 0.6; if (left && within(HALT, s, 2)) continue; const tint = pick(['#ffffff', '#d6dc8c', '#c4e0b4', '#eef0a0']);
    for (let j = 0; j < 6; j++) { const a = j * 2.4, u = j / 5, w = R * Math.sqrt(1 - u * u * 0.85); heap.push({ p: new THREE.Vector3(q.x + Math.cos(a) * w, groundH(q.x + Math.cos(a) * w, q.z + Math.sin(a) * w) + R * (0.15 + 1.25 * u), q.z + Math.sin(a) * w), s: R * (0.62 + 0.3 * rnd()), k: 0.38 + 0.62 * u + 0.2 * rnd(), tint }); }
  }
  const eye = at(26, 0).clone(), roof = haltAt().p; eye.y += 2.4; roof.y += 3; // the halt shows from before the wood: no plant stands in this line of sight
  const lamp = new THREE.Vector3(CAPE.x, CAPE.y + 4, CAPE.z), views = [[eye, roof, 0.97], ...[50, 72, 84].map((s) => [at(s, 0).clone().setY(at(s, 0).y + 2.2), lamp, 1])]; // and so does the lighthouse from further down
  const open = (q, w, top) => views.every(([a, b, end]) => { const t = (a.z - q.p.z) / (a.z - b.z); return t < 0.06 || t > end || Math.abs(q.p.x - a.x - (b.x - a.x) * t) > w + 0.8 || q.p.y + top < a.y + (b.y - a.y) * t - 1.6; });
  const room = [[SITES.washing, -3.2, 3.2], [SITES.handcar - 0.6, -2.9, 3], [SITES.bridge, 0, 6.8], [SITES.hut, -4, 2.6], [SITES.hut - 3, -2.4, 2], [SITES.viewpoint, 3.4, 3]].map(([s, d, r]) => [at(s, d).clone(), r]), apart = (q, w) => room.every(([p, r]) => Math.hypot(p.x - q.p.x, p.z - q.p.z) > r + 0.6 * w); // what is built beside the line stands free
  const keep = (l, w, top) => l.splice(0, l.length, ...l.filter((q) => apart(q, w(q)) && open(q, w(q), top(q))));
  keep(tall, (q) => q.h * 0.4, (q) => q.h); keep(firs, (q) => q.h * 0.25, (q) => q.h); keep(heap, (q) => q.s, (q) => q.s);
  heap.push(...haltGreen()); const far = []; { const r = seeded(31), bush = (list, x, z, w) => { const h = capeH(x, z), tint = ['#ffffff', '#d6dc8c', '#c4e0b4'][(r() * 3) | 0]; if (h > HEAD.sea + 6) for (let j = 0; j < 3; j++) list.push({ p: new THREE.Vector3(x + (r() - 0.5) * w * 2, h + w * (0.2 + 0.4 * r()), z + (r() - 0.5) * w * 2), s: w * (0.7 + 0.4 * r()), k: 0.55 + 0.6 * r(), tint }); };
    for (let i = 0; i < 70; i++) bush(heap, -24 + r() * 44, -155 - r() * 22, 0.5 + r() * 0.9); // down the slope past the end of the line
    for (let i = 0; i < 90; i++) { const g = (i / 9) | 0, z = -180 - g * 6.5 + (r() - 0.5) * 7, side = g % 2 ? 1 : -1; if (Math.abs(z - CAPE.z) < 4 && i % 3) continue; bush(far, headAxis(z) + side * (3 + r() * 9), z, 0.5 + r() * 0.9); } // thickets on the back of the headland, in groups
    for (const [a, b, h] of [[-5, 2, 2.2], [-6.5, 0, 1.7], [9, 1, 1.9], [10.5, -1, 1.5]]) for (let j = 0; j < 7; j++) far.push({ p: new THREE.Vector3(CAPE.x + a + Math.cos(j * 2.4) * 0.8, capeH(CAPE.x + a, CAPE.z + b) + h * (0.5 + j / 6), CAPE.z + b + Math.sin(j * 2.4) * 0.8), s: 1.0 - j * 0.07, k: 0.5 + j * 0.1, tint: '#c4e0b4' }); } // wind-bent trees beside the lighthouse
  for (const l of [tall, wood, firs, heap, far]) l.sort((p, q) => q.p.z - p.p.z); // the nearest first: it hides the rest early
  const k0 = scene.children.length; nearTrees(scene, wood); scene.children.slice(k0).forEach((o) => { o.castShadow = false; }); // the wood's shade on the rails comes from the dapple cards, with gaps of sun
  const half = at(74, 0).z; nearTrees(scene, tall.filter((q) => q.p.z > half)); nearTrees(scene, tall.filter((q) => q.p.z <= half)); // two halves: the one behind you, or out of the sun's box, is not drawn
  conifers(scene, firs); leafMass(scene, heap); { const k1 = scene.children.length, leaf = treeMat(), m = leaf.clone(); Object.defineProperty(m, 'visible', { get: () => leaf.visible }); m.fog = false; m.onBeforeCompile = leaf.onBeforeCompile; m.customProgramCacheKey = leaf.customProgramCacheKey; leafMass(scene, far); scene.children.slice(k1).forEach((o) => { o.material = m; o.castShadow = false; }); } halt();
  for (let s = 0; s < PATH_LEN - 1; s += N) { // woods up the hill on the left; on the right only low growth, so the sea shows over it
    const row = (d, o) => { mixedTreeline(scene, at(s, d), at(Math.min(s + N, PATH_LEN), d), { ...line, ...o }); const im = scene.children.at(-1), m = new THREE.Matrix4(); /* each on the ground of its own spot */ for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); const e = m.elements; e[13] = groundH(e[12], e[14]) - 0.25; im.setMatrixAt(i, m); } im.computeBoundingSphere(); };
    row(-5, { n: 4, h: [0.8, 1.7], depth: 5, bush: true }); row(-20, s % 72 ? { n: 8, h: [2, 4], depth: 6, bush: true } : { n: 12, h: [5, 9], depth: 6 });
    row(5.6, { n: 3, h: [0.8, 1.5], depth: 3, bush: true }); row(13, { n: 6, h: [1.6, 3.2], depth: 7, bush: true }); row(27, { n: 9, h: [2, 5], depth: 12, bush: true });
  }
  vista(scene, { coast: true, turn: -0.1, glint: 0.2, far: [7000, 1000, 260], air: 1 }); // land on the left, sea on the right, the headland where the line first points
  const mid = (z) => { let b = samples[0]; for (const p of samples) if (Math.abs(p.z - z) < Math.abs(b.z - z)) b = p; return b.x; };
  const beds = []; // where a dog walk slows down: big blooms close to the rails, one side at a time
  for (let s = 8.6, side = 1; s < PATH_LEN; s += 8 + rnd() * 5, side = -side) for (let k = 0; k < 22; k++) {
    const p = at(s + (rnd() - 0.5) * 3.4, (k % 3 ? side : -side) * (1.2 + rnd() ** 1.7 * 1.3)), kind = k < 2 ? 'hibiscus' : k < 4 ? 'sunflower' : 'clump';
    if (k < 4 && pathDist(p.x, p.z) < 2.3) continue; const q = grow(p.x, p.z, rnd); beds.push({ kind, x: p.x, z: p.z, ...q, s: k < 4 ? 0.85 + rnd() * 0.3 : q.s * 0.85 });
  }
  for (const [s, d, kind, k] of [[8.1, -1.5, 0, 0.9], [8.6, -1.7, 3, 0.85], [8.9, 1.6, 2, 0.95], [8.4, 1.6, 0, 0.8], [9.6, -1.6, 5, 0.9], [9.9, 1.6, 'sunflower', 0.9]]) { const p = at(s, d); beds.push({ kind: kind === 'sunflower' ? kind : 'clump', cell: kind, hue: 0.7, x: p.x, z: p.z, s: k }); } // tall ones in the lower corners of the first view
  for (let s = 2; s < PATH_LEN; s += 0.64) for (const d of [-0.3, 0.3, -0.85, 0.85]) if (rnd() < 0.3) { const p = at(s + 0.62 - 0.4, d + (rnd() - 0.5) * 0.4); beds.push({ kind: 'clump', x: p.x, z: p.z, s: 0.001 * rnd(), cell: rnd() < 0.7 ? 1 : 5 }); } // too small to see: single blades grow between the sleepers now, and the rest of the line stays where it was
  for (let i = 0; i < 500; i++) { const s = CUT[0] - 3 + rnd() * (CUT[1] - CUT[0] + 6), p = at(s, (i % 2 ? 1 : -1) * (1.35 + rnd() ** (i % 2 ? 0.8 : 1.3) * (i % 2 ? 5 : 3.6))), q = grow(p.x, p.z, rnd); beds.push({ kind: 'clump', x: p.x, z: p.z, ...q }); } // the cutting: flowers up both walls
  for (let i = 0; i < 220; i++) { const h = (k) => { const v = Math.sin((i + 1) * k) * 43758.5453; return v - Math.floor(v); }, s = i < 100 ? 1.5 + h(12.99) * 15 : 17 + h(12.99) * 75, d = 1.9 + h(78.23) * 5.5, p = at(s, -d); if (pathDist(p.x, p.z) > 1.6) { const q = grow(p.x, p.z, seeded(400 + i)); beds.push({ kind: 'clump', x: p.x, z: p.z, ...q, s: q.s + d * 0.05 }); } } // the bank on the left, thickest in the first view: grass right up it (own numbers, so the rest of the line stays where it was)
  const thick = (x, z) => Math.sin(x * 0.9 + 1.7 * Math.sin(z * 0.5)) * Math.sin(z * 0.8 + 1.3 * Math.sin(x * 0.7)); // -1..1: dark gaps to crowds of flowers
  const lowAt = (q) => { const c = pathDist(q.x, q.z); return q.x > pathX(q.z) && c < 3.4 && within(HALT, along(q.z), 4) > 0 ? { ...q, s: q.s * (q.kind === 'clump' ? 0.42 : 0.001) } : q; }; beds.forEach((q, i) => { beds[i] = lowAt(q); }); // the golden walks between the rail and the fence of the halt
  plantMeadow(scene, {
    z0: -150, z1: 20, ground: (x, z) => groundH(x, z), tone: (x, z) => groundTone(x, z), floor: -60, middle: true, rootShade: true, wild: true, full: 14, r: rnd, counts: { clump: 860, hibiscus: 3, sunflower: 4 }, extra: beds,
    where: (kind, z, r) => {
      if (kind === 'clump' && r() < 0.12) { const x = mid(z) + (r() - 0.5) * 0.95; return thick(x * 3, z * 1.6) < 0 ? null : { x, z, s: 0.001 * r(), cell: r() < 0.6 ? 6 : 1 }; } // the same
      const d = 1.0 + (kind === 'clump' ? (r() < 0.22 ? r() * 0.7 : r() ** 1.2 * 9) : 0.15 + r() ** 1.8 * 4.6), left = r() < 0.62, x = mid(z) + (left ? -d * (kind === 'clump' ? 1.7 : 1.3) : d), clear = pathDist(x, z), k = thick(x, z), big = r() ** 3;
      if (clear < (kind === 'clump' ? 0.98 : 1.1) || ((kind === 'sunflower' || kind === 'hibiscus') && clear < 2.2)) return null;
      const q = grow(x, z, r); if (kind !== 'clump') return k < -0.1 ? null : lowAt({ kind, x, z, s: 0.42 + big * 0.75 });
      const up = left ? Math.min(1, Math.max(0, clear - 1.8) / 3) : 0; return lowAt({ kind, x, z, ...q, s: q.s * (clear < 1.5 ? 0.45 : clear < 2.4 ? 0.62 : 1 + 0.35 * up) }); // one colour to a drift, quiet grass between; taller up the bank
    },
  });
  { // single blades and open flowers beside the rails; they go with the lens
    const W = 128, H = 1024, rect = [-14, -154, 28, 174], D = new Uint16Array(W * H * 4), half = THREE.DataUtils.toHalfFloat, S = THREE.MathUtils.smoothstep;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = rect[0] + (i + 0.5) / W * rect[2], z = rect[1] + (j + 0.5) / H * rect[3], q = (j * W + i) * 4, wide = Math.abs(x - pathX(z)) > 5, d = wide ? 5 : pathDist(x, z), n = Math.sin(x * 3.1 + 1.6 * Math.sin(z * 1.7)) * Math.sin(z * 2.3 + 1.4 * Math.sin(x * 1.9)), halt = x < pathX(z) ? within(HALT, along(z), 2) : 0;
      const trod = x > pathX(z) ? 1 - 0.6 * within(HALT, along(z), 3) * (1 - S(d, 3.0, 3.6)) : 1, verge = trod * S(d, 0.80, 1.35 + 0.25 * n) * (1 - S(d, 3.0, 4.4)) * (1 - halt * S(d, 1.2, 1.5));
      D[q] = half(wide ? baseH(x, z) : groundH(x, z, d)); D[q + 1] = half(verge * (0.8 + 0.2 * n) * (0.36 + 0.64 * S(d, 1.9, 3.0))); D[q + 2] = half(verge * 0.6 * S(d, 2.1, 2.8)); D[q + 3] = half(0);
    }
    const map = new THREE.DataTexture(D, W, H, THREE.RGBAFormat, THREE.HalfFloatType); map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
    sward(scene, { r: seeded(83), n: 1450, sun: new THREE.Vector3(...SUN.offset), follow: { size: [8, 11], map, rect }, spot: (r) => { const x = r() * 8, z = r() * 11, k = r(); return k < 0.08 ? { x, z, kind: 'head', tall: 0.34 + 0.32 * r() } : k < 0.24 ? { x, z, kind: 'bloom', tall: 0.20 + 0.16 * r() } : { x, z, kind: 'grass', blades: 5, tall: 0.24 + 0.30 * r() }; } });
  }
  tiled(sward(scene, { r: seeded(41), n: 16000, ground: groundH, sun: new THREE.Vector3(...SUN.offset), spot: (r) => { // tufts, clover and small flowers between the sleepers, low enough for every paw
    const s = 1 + r() * (PATH_LEN - 2), d = (r() - 0.5) * 1.6, k = r(), gap = Math.abs((s - 0.3) / 0.64 % 1 - 0.5) < 0.30, wild = Math.sin(s * 1.9 + 2.2 * Math.sin(s * 0.7)) + 0.9 * Math.sin(d * 5 + s * 1.3) + 0.5 * Math.abs(d); if (!gap || Math.abs(Math.abs(d) - 0.6) < 0.1 || wild < 0.25) return null; const { x, z } = at(s, d);
    return k < 0.12 ? { x, z, kind: 'bloom', hue: [4, 4, 0, 4, 2][(k * 100 | 0) % 5], tall: 0.10 + 0.08 * r() } : k < 0.18 ? { x, z, kind: 'clover', tall: 0.06 + 0.04 * r() } : { x, z, kind: 'grass', blades: 11, plain: true, tall: 0.10 + 0.11 * r() }; } }), 12);
  const own = seeded(29), side = (s, d) => { const p = onPath(s, d); return { x: p.x, y: p.y, z: p.z }; };
  camera.layers.enable(1);
  seedGrass(scene, Array.from({ length: 170 }, (_, i) => ({ ...side(i < 24 ? 2 + own() * 9 : own() * PATH_LEN, (own() < 0.62 ? -1 : 1) * (1.5 + own() ** 1.5 * 4)), s: 0.5 + own() * 0.45, kind: i % 3 === 2 ? 1 : 0, turn: own() * 6.28 })).filter((_, i) => i < 24 || i % 5 < 2), own); // sparse: single blades stand between them
}

// rails: flaking rust on the sides, a worn head that mirrors the sky
const steelMat = matte({ vertexColors: true });
steelMat.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, skyUniforms); storedNoise(Object.assign(sh, { fragmentShader: sh.fragmentShader
    .replace('#include <common>', `#include <common>\nvarying vec3 vRW; ${SKY_GLSL}\nfloat rn(vec2 p){ return 0.; }\nfloat worn, fleck;`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      worn = smoothstep(0.30, 0.42, vColor.b); fleck = rn(vec2(vRW.x*9. + vRW.y*60., vRW.z*9.))*0.6 + rn(vec2(vRW.x*31., vRW.z*31. + vRW.y*90.))*0.4;
      diffuseColor.rgb = mix(diffuseColor.rgb*mix(vec3(0.55, 0.50, 0.50), vec3(1.30, 1.10, 0.95), smoothstep(0.3, 0.7, fleck)), diffuseColor.rgb*(0.62 + 0.2*fleck), worn);`)
    .replace('#include <emissivemap_fragment>', `vec3 eye = normalize(vViewPosition), up = (vec4(reflect(-eye, normal), 0.)*viewMatrix).xyz; up.xz = mat2(${Math.cos(SKY_TURN).toFixed(4)}, ${Math.sin(SKY_TURN).toFixed(4)}, ${(-Math.sin(SKY_TURN)).toFixed(4)}, ${Math.cos(SKY_TURN).toFixed(4)})*up.xz; up.y = abs(up.y);
      totalEmissiveRadiance += worn*(0.25 + 0.75*pow(1. - max(dot(eye, normal), 0.), 2.))*(0.85 + 0.25*fleck)*sceneSky(textureLod(tSky, vec2(atan(up.x, -up.z)*.15915 + .5, (degrees(asin(min(up.y, 1.)))*1.2 + 4.)/94.), 3.5).rgb);`) }), 'rn');
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRW = position;');
};
/** The halt: an old shelter on the hill side, a fence towards the sea, and a signal that waits for the dogs. All of it is made in Blender (tools/blender/halt.py). */
let signal;
const WORN = new THREE.Color(1.9, 1.75, 1.5); // the pictures hold their own shade: this brings them up to the summer light
const haltAt = () => ({ p: onPath((HALT[0] + HALT[1]) / 2, -3.05).clone(), turn: Math.atan2(tmpT.x, tmpT.z), y: 2.3 * GRADE + 0.12 }); // local: +x is the hill, +z down the line; the deck is level, so its lower end stands on legs
/** Climbers on the shelter, bushes behind it and weeds at the fence, for leafMass. */
function haltGreen() {
  const r = seeded(5), out = [], { p, turn, y } = haltAt(), Y = new THREE.Vector3(0, 1, 0), add = (x, h, z, s, k) => out.push({ p: new THREE.Vector3(x, h, z).applyAxisAngle(Y, turn).add(p), s: s * (0.75 + 0.5 * r()), k: k + 0.3 * r(), tint: ['#ffffff', '#d6dc8c', '#c4e0b4'][(r() * 3) | 0] });
  for (let i = 0; i < 13; i++) add(0.98 + 0.12 * r(), y + i * 0.21, -2.28 + 0.3 * (r() - 0.5), 0.17 + 0.010 * i, 0.5 + i * 0.03); // up the corner post
  for (let i = 0; i < 12; i++) add(1.2 - i * 0.13 + 0.1 * r(), y + 2.92 - i * 0.03, -2.35 + 0.8 * r() * (1 - i / 14), 0.26 - i * 0.011, 0.9); // and over the roof
  for (let i = 0; i < 26; i++) add(1.5 + r() * 0.8, y - 0.1 + r() * 0.9, -2.8 + i * 0.22, 0.32, 0.5 + 0.3 * r());
  for (let s = HALT[0] - 5; s < HALT[1] + 6; s += 1.7) if (r() < 0.6) for (let j = 0; j < 3; j++) { const q = onPath(s + (r() - 0.5) * 0.9, 2.45 + r() * 0.4); q.y += 0.12 + 0.18 * j; out.push({ p: q.clone(), s: 0.14 + 0.12 * r(), k: 0.5 + 0.2 * j, tint: '#d6dc8c' }); }
  return out;
}
function halt() {
  const spots = [], a = new THREE.Vector3(), b = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), c = WORN;
  const { p, turn, y } = haltAt(), at = (x, h, z) => new THREE.Vector3(x, h, z).applyAxisAngle(Y, turn).add(p), put = (name, q, o) => spots.push([name, q.x, q.y, q.z, { c, big: true, ...o }]);
  put('shelter', at(0, y, 0), { turn }); const board = at(0.75, 0, -3.5); /* toward the hill: the bench shows from the track */ board.y = groundH(board.x, board.z); put('name', board, { turn: turn - 0.12 }); halt.seat = { at: at(0.50, y, -0.20), turn: turn - Math.PI / 2 }; // between the book and the flask
  for (let s = HALT[0] - 5; s < HALT[1] + 6; s += 1.7) { // the fence follows the ground: every panel is slanted, its post upright
    a.copy(onPath(s, 2.35)); b.copy(onPath(s + 1.7, 2.35)).sub(a).divideScalar(1.7); if (s + 1.7 >= HALT[1] + 6) b.y -= 0.42; /* the last rails have come down */ X.crossVectors(Y, b).normalize(); const m = M.makeBasis(X, Y, b).setPosition(a).clone(), dice = Array.from({ length: 5 }, rnd); // five throws a panel
    put(`fence${+(dice[0] < 0.3)}`, a, { c: WORN.clone().multiplyScalar(0.85 + 0.25 * dice[1]), live: (set) => set(m) });
  }
  const q = onPath(HALT[1] - 2, 2.0).clone(), t2 = Math.atan2(tmpT.x, tmpT.z), pin = q.clone().add(new THREE.Vector3(0, 3, 0)).addScaledVector(tmpT, -0.12), Q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1); let set, tip = 0;
  put('signal', q, { turn: t2 }); put('arm', pin, { turn: t2, live: (f) => { set = f; } });
  const box = onPath(HALT[1] - 4.6, 2.0).clone(); put('cabinet', box, { turn: t2 + 0.15 }); const box2 = onPath(HALT[0] - 1.5, -2.1).clone(); put('cabinet', box2, { turn: t2 - 0.3, s: [0.8, 0.8, 0.8] });
  for (const g of signs) put('sign', g.p, { turn: g.turn });
  placeProps(scene, (add) => spots.forEach((o) => add(...o)), 'halt', true);
  { // pictures on the walls (tools/posters.py): [corner of the picture, along its width, up its height, x, y, w, h in the 1024 x 768 sheet]; the tall one lies on its side there
    const pos = [], uv = [], idx = [], wall = (z, h, w, t, ...q) => [new THREE.Vector3(0.826, h - t / 2, -z - w / 2), new THREE.Vector3(0, 0, w), new THREE.Vector3(0, t, 0), ...q];
    for (const [o, u, v, sx, sy, sw, sh, side] of [wall(0.05, 1.50, 0.48, 0.67, 0, 0, 364, 512), wall(-0.55, 1.46, 0.39, 0.565, 364, 0, 354, 512), wall(1.45, 1.55, 0.375, 0.53, 718, 0, 306, 432), wall(-1.12, 1.55, 0.44, 0.33, 0, 512, 341, 256), [new THREE.Vector3(-0.165, 1.065, 2.095), new THREE.Vector3(-0.33, 0, 0), new THREE.Vector3(0, 0.79, 0), 364, 512, 660, 256, true]]) {
      for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const k = o.clone().addScaledVector(u, i).addScaledVector(v, j); pos.push(...at(k.x, y + k.y, k.z).toArray()); const [e, f] = side ? [1 - j, 1 - i] : [i, 1 - j]; uv.push((sx + 1 + (sw - 2) * e) / 1024, 1 - (sy + 1 + (sh - 2) * f) / 768); }
      const n = pos.length / 3 - 4; idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
    const g = new THREE.BufferGeometry().setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const map = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}bake/posters.webp`); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, color: '#c4bfc8', side: THREE.DoubleSide })); m.name = 'posters'; scene.add(m);
  }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff4a30' })); lamp.position.copy(pin).add(new THREE.Vector3(-0.07, -0.02, 0).applyAxisAngle(Y, t2)); scene.add(lamp);
  signal = { s: HALT[1] - 2, clear: false, tick(dt) {
    const to = this.clear ? -0.9 : 0; if (Math.abs(to - tip) > 1e-3) { tip += (to - tip) * (1 - Math.exp(-dt * 4)); set?.(M.compose(pin, Q.setFromEuler(E.set(0, t2, tip, 'YXZ')), one)); E.order = 'XYZ'; }
    lamp.material.color.set(this.clear ? '#5dffa0' : '#ff4a30'); } };
}
/** Ballast, sleepers and rails along the whole path. The ballast lies a little under the ground the dogs walk on, the sleepers level with it. */
const signs = [];
function oldRailway() {
  const N = Math.round(PATH_LEN / 0.9), strip = (prof, uvs) => { // sweep a profile [lateral, height] along the path
    const K = prof.length, pos = [], uv = [], idx = [], mid = new THREE.Vector3();
    for (let j = 0; j <= N; j++) {
      const s = j / N * PATH_LEN; path.getPointAt(j / N, mid); path.getTangentAt(j / N, tmpT);
      prof.forEach(([lat, h], i) => { const x = mid.x - tmpT.z * lat, z = mid.z + tmpT.x * lat; pos.push(x, groundH(x, z, Math.abs(lat)) + h, z); uv.push(uvs(i, s), s / bed.L); if (i < K - 1 && j < N) { const a = j * K + i; idx.push(a, a + 1, a + K + 1, a, a + K + 1, a + K); } });
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const stones = new THREE.Mesh(strip(Array.from({ length: 13 }, (_, i) => { const lat = (i / 12 - 0.5) * bed.W; return [lat, -0.045 + 0.05 * THREE.MathUtils.smoothstep(Math.abs(lat), 0.9, 1.4)]; }), (i) => i / 12), bed.material(rnd)); stones.receiveShadow = true; stones.name = 'track'; scene.add(stones);
  const G = 0.6, prof = [[-0.062, 0.01], [-0.05, 0.026], [-0.011, 0.04], [-0.011, 0.105], [-0.034, 0.115], [-0.034, 0.142], [-0.022, 0.15], [0.022, 0.15], [0.034, 0.142], [0.034, 0.115], [0.011, 0.105], [0.011, 0.04], [0.05, 0.026], [0.062, 0.01]]; // a rail cut through
  for (const side of [-1, 1]) {
    let g = strip(prof.map(([x, h]) => [side * G + x, h]), () => 0); const P = g.attributes.position, col = [], [rust, brown, steel] = cols('#b56a3a', '#7a4527', '#a9b0b8'), c = new THREE.Color();
    for (let i = 0; i < P.count; i++) { const k = i % prof.length; c.copy(k === 6 || k === 7 ? steel : k === 5 || k === 8 ? rust : brown).multiplyScalar(0.85 + 0.3 * Math.abs(Math.sin(i * 12.9898))); col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g = g.toNonIndexed(); g.computeVertexNormals(); g.setIndex([...Array(g.attributes.position.count).keys()]); // hard edges
    const m = new THREE.Mesh(g, steelMat); m.castShadow = m.receiveShadow = true; scene.add(m); tiled(m, 50);
  }
  roadside(scene, 'sleeper', Array.from({ length: Math.floor(PATH_LEN / 0.64) }, (_, i) => { const p = onPath(i * 0.64 + 0.3, 0); return { p: p.clone().setY(p.y + 0.006), turn: Math.atan2(tmpT.x, tmpT.z) + (rnd() - 0.5) * 0.07, tilt: Math.atan(GRADE), s: 0.94 + rnd() * 0.1, tone: 0.8 + rnd() * 0.35 }; }), 48);
  for (const s of [12, 128]) signs.push({ p: onPath(s, -2.3).clone(), turn: Math.atan2(tmpT.x, tmpT.z) + Math.PI + 0.35 });
  signs.lamps = roadside(scene, 'sign', signs);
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
const dapple = scatter(scene, new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: leafTexture(), alphaTest: 0.45, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }), SUMMER ? 640 : 2600, () => {
  const p = SUMMER ? rnd() < 0.5 ? onPath(WOOD[0] - 3 + rnd() * (WOOD[1] - WOOD[0] + 3), (rnd() - 0.5) * 9) : onPath(5 + ((rnd() * PATH_LEN / 8) | 0) * 8 + 12 + rnd() ** 2 * 3.4 * (rnd() < 0.5 ? -1 : 1), (rnd() - 0.5) * 5) : onPath(rnd() * PATH_LEN, (rnd() - 0.5) * 20); // summer: bands of leaf shade across the line, open sun between
  return { p: p.setY(p.y + 8 + rnd() * 2), s: 0.9 + rnd() * 1.3 };
}, { cast: true, receive: false });
if (SUMMER) { const n = dapple.count; dapple.onBeforeShadow = () => { dapple.count = n; }; dapple.onBeforeRender = () => { dapple.count = 0; }; } // the shadow pass is the only one that draws them

// ---------- grass, limestone rocks, leaf litter, wildflowers ----------
const edge = (min, w) => onPath(rnd() * PATH_LEN, (rnd() < 0.5 ? -1 : 1) * (min + rnd() * w));
if (!SUMMER) makeGrass(scene, 3200, () => { const h = 0.1 + rnd() * rnd() * 0.5; return { p: edge(1.9, 2.6), h, w: h * 1.6, c: pick(rnd() < 0.4 ? midLeaf : lowLeaf) }; });
const rockGeo = new THREE.IcosahedronGeometry(1, SUMMER ? 2 : 1); // a ball chopped by random planes: flat limestone faces
{
  const P = rockGeo.attributes.position, v = new THREE.Vector3();
  const cuts = Array.from({ length: 13 }, () => [new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), 0.55 + rnd() * 0.25]);
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); for (const [n, d] of cuts) v.addScaledVector(n, -Math.max(0, v.dot(n) - d)); P.setXYZ(i, v.x, v.y, v.z); }
  rockGeo.computeVertexNormals();
  if (SUMMER) { const N = rockGeo.attributes.normal, w = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); w.fromBufferAttribute(N, i).lerp(v, 0.4).normalize(); N.setXYZ(i, w.x, w.y, w.z); } } // worn edges
}
const rockMat = addDetail(matte({ roughness: 0.95 }), TEX.boulder, { scale: 0.5, strength: 0.6 });
if (SUMMER) { const detail = rockMat.onBeforeCompile; rockMat.onBeforeCompile = (sh, r) => { // the pale limestone of the cape: cracks, lichen, moss on top, grown over at the foot
  detail(sh, r); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFoot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFoot = position.y;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFoot; float gn(vec2 p){ return 0.; }\nfloat rk(vec2 p){ return gn(p); }' + STONE)
    .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 rn = normalize(vDN); vec2 fp = vec2(0.8*vDW.x + 0.6*vDW.z, vDW.y + 0.5*(0.6*vDW.x - 0.8*vDW.z))*1.5; diffuseColor.rgb = stone(mix(diffuseColor.rgb, vec3(0.80,0.75,0.62), 0.5), fp, rn.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13,0.25,0.05), 0.85*smoothstep(0.05, -0.4, vFoot + 0.5*(gn(fp*2.) - 0.5)));')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*vec3(0.42, 0.30, 0.16);'); storedNoise(sh, 'gn'); }; }
const rockCols = cols('#d8d2c4', '#c4c0b6', '#e2dac8', '#b7b6b0').map((c) => c.multiplyScalar(0.88));
scatter(scene, rockGeo, rockMat, SUMMER ? 170 : 300, (i) => {
  const r = i < 60 ? 0.05 + rnd() * 0.08 : 0.14 + rnd() * rnd() * 0.6, p = i < 60 ? edge(...(SUMMER ? [1.2, 0.8] : [0.3, 1])) : edge(1.5 + r * (SUMMER ? 1.6 : 0.6), 1.8); // only small stones on the path itself; in summer none within reach of the rails and sleepers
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
  { p: makePerson({ shirt: '#f0eee6', bottoms: '#33415a', hair: '#e6d4ae', long: true, summer: { model: 'bun', size: 0.97 } }), s: 36, lat: -0.3, v: 1.15 },
];
npcs.forEach((n) => scene.add(n.p.group));
if (SUMMER) { Object.assign(npcs[0], { job: 'pick', side: -1, spots: [17, 72, 134], from: 0 }); Object.assign(npcs[1], { job: 'photo', side: 1, spots: [29, 87, 121], from: 6 }); npcs[2].seat = true; } // each keeps to an own stretch of the line, 12 m and more from the next
/** Keeps a point (a dog, a piece of leash) r metres clear of everyone in summer; at most `most` metres in one go. */
function clear(p, r, most = 9) {
  if (SUMMER) for (const n of npcs) { const g = n.p.group.position, x = p.x - g.x, z = p.z - g.z, l = Math.hypot(x, z); if (l < r && l > 1e-3) { const k = Math.min(r - l, most) / l; p.x += x * k; p.z += z * k; } }
}
/** Summer people each do something: one picks flowers, one comes along and photographs the sea, one rests at the halt. When the pack is near they turn to the dogs and wave, then go on. */
function meet(n, dt) {
  const g = n.p.group, V3 = THREE.Vector3; n.met ??= 0; n.look ??= new V3();
  const dog = pack.reduce((a, d) => (d.dog.group.position.distanceToSquared(g.position) < a.dog.group.position.distanceToSquared(g.position) ? d : a)).dog.group.position, far = dog.distanceTo(g.position);
  const look = far < 13 ? n.look.lerp(tmpT.copy(dog).setY(dog.y + 0.45), 1 - Math.exp(-dt * 6)) : null;
  n.met = far < 9 ? n.met + dt : far > 14 ? 0 : n.met; const wave = n.met > 0.6 && n.met < 3.8;
  if (n.seat) { n.s = HALT[0] + 8; n.off = -3; g.position.copy(halt.seat.at); g.rotation.y = halt.seat.turn; n.p.update(dt, 0, false, { sit: 0.475, look, wave }); return; }
  const spot = n.spots.find((v) => v > s - 9) ?? n.spots.at(-1); if (spot !== n.spot) { n.spot = spot; n.s = spot + n.from; n.off = n.from ? 0.5 : 2.4 * n.side; n.on = false; n.met = 0; } // passed and out of sight: the next meeting is further on
  const v = n.s > spot && s > spot - 34 ? n.v : 0; n.s = Math.max(spot, n.s - v * dt); const move = (n.s < spot + 2.5 ? 2.4 * n.side : 0.5) - n.off; n.off += THREE.MathUtils.clamp(move, -0.9 * dt, 0.9 * dt);
  const c = onPath(n.s, 0).clone(); onPath(n.s, n.off, g.position); path.getTangentAt(n.s / PATH_LEN, tmpT);
  const still = n.s === spot && Math.abs(move) < 0.1, greet = far < 9 && n.met < 8, out = Math.atan2(g.position.x - c.x, g.position.z - c.z);
  const want = !still ? Math.atan2(-tmpT.x, -tmpT.z) : greet ? Math.atan2(dog.x - g.position.x, dog.z - g.position.z) : out + (n.job === 'pick' ? 0.9 : 0.25) * n.side;
  const left = Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y)); g.rotation.y += n.on ? THREE.MathUtils.clamp(left, -2.6 * dt, 2.6 * dt) : left; n.on = true;
  n.p.update(dt, still ? 0 : Math.max(v, 0.5), false, { look: n.met < 8 ? look : null, wave: still && wave, [n.job]: still && !greet });
}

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
    if (it % 6 === 5) for (let k = 1; k < pts.length - 1; k++) clear(pts[k], 0.36);
  }
  if (SUMMER && !L.laid) { L.laid = true; pts.forEach((p, k) => prev[k].copy(p.lerpVectors(hand, collar, k / LINKS))); } // starts slack in the hand, not whipped up from the ground
  L.mesh.geometry.dispose();
  L.mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, SUMMER ? 0.006 : 0.011, 5);
}

// ---------- input ----------
const keys = {};
let thirdPerson = false, bob = 0, callAt = -9;
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyV') thirdPerson = !thirdPerson;
  if (e.code === 'F3') { e.preventDefault(); hud.style.display = hud.style.display === 'block' ? 'none' : 'block'; }
  if (e.code === 'Space' && pack.some((d) => d.sniffing > 0)) recalls++;
  if (e.code === 'Space') pack.forEach((d) => { d.sniffing = 0; d.dog.sniff(false); }), callAt = t, sound && sound.play('call');
  if (e.code === 'Digit1') location.search = '';
  if (e.code === 'KeyL') location.search = '?level=bluff';
});
touchButtons([['Call', 'Space'], ['Brisk', 'ShiftLeft', true], ['View', 'KeyV']]);
addEventListener('keyup', (e) => (keys[e.code] = false));
let drag = null;
canvas.addEventListener('pointerdown', (e) => (drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }));
addEventListener('pointermove', (e) => { if (drag) { drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y; } });
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => (drag = null)); // iOS cancels a drag it takes over

// ---------- what stands beside the line and answers the pack ----------
const sound = SUMMER ? createSound(true) : null, beside = SUMMER ? trackside(scene, { onPath, groundH, halt: { s: (HALT[0] + HALT[1]) / 2, y: 2.3 * GRADE + 0.12 }, lamp: new THREE.Vector3(CAPE.x, CAPE.y + 13.5, CAPE.z), land: capeH, sea: HEAD.sea, play: (cue) => sound.play(cue) }) : null;

// ---------- goals, hints, menu ----------
let recalls = 0, sat = false, walked = 0, brisk = 0;
const guide = createGuide({
  id: 'trail', hud: () => `🏁 ${Math.max(0, Math.round(PATH_LEN - 12 - s))} m`,
  goals: [
    { icon: '🏁', text: 'Walk the pack to the end of the line', done: () => s > PATH_LEN - 12.5, count: () => `${Math.round(Math.min(1, (s - 6) / (PATH_LEN - 18.5)) * 100)}%` },
    ...(signal ? [{ icon: '🚦', text: 'Stop at the signal and call: all four sit', done: () => sat }] : []),
    { icon: '📣', text: 'Call the pack off a sniff', done: () => recalls >= 3, count: () => `${Math.min(3, recalls)}/3` },
    ...(beside ? [{ icon: '🔔', text: 'Wake the line: washing, bell, doves, cat, signal, lighthouse', done: () => beside.found.size >= 6, count: () => `${beside.found.size}/6` }] : []),
  ],
  hints: [
    { id: 'line', text: phone ? 'Drag up to walk the pack down the line' : 'W to walk the pack down the line', done: () => walked > 5 },
    { id: 'recall', text: `A sniffing dog slows you. ${phone ? 'Tap Call' : 'Press Space'} to move on`, when: () => pack.some((d) => d.sniffing > 0), done: () => recalls > 0 },
    { id: 'signal', text: `Stop at the signal and ${phone ? 'tap Call' : 'press Space'}: the pack sits`, when: () => signal && Math.abs(signal.s - s) < 12, done: () => sat },
    { id: 'lookout', text: 'Stop at the lookout and watch the lighthouse', when: () => beside && Math.abs(SITES.viewpoint - 2 - s) < 6, done: () => !!beside && beside.found.has('lighthouse') },
    { id: 'brisk', text: phone ? 'Drag further up to walk faster' : 'Hold Shift to walk faster', when: () => walked > 25, done: () => brisk > 1 },
  ],
});

// ---------- loop ----------
R.setup(scene, camera);
if (SUMMER && R.painterly.ao) R.painterly.ao.configuration.color.set('#1c2560');
const air = SUMMER ? makeAir(scene, true) : null;
if (SUMMER && R.painterly.ao) R.painterly.ao.configuration.transparencyAware = false; // only motes and drops are see-through here: no two extra full-screen passes to keep creases off them
const clock = new THREE.Clock();
let s = 6, lateral = 0, speed = 0, t = 0;
const wp = new THREE.Vector3(), tan = new THREE.Vector3(), hand = new THREE.Vector3(), collar = new THREE.Vector3(), tgt = new THREE.Vector3(), look = new THREE.Vector3();

let odd = false;
if (SUMMER) for (const m of scene.children) if (m.material === groundMat || m.name === 'track') m.renderOrder = 1; // after the plants and dogs, so hidden ground is never painted
const paws = underPaws(scene);
function tick() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (guide.open) { R.render(dt); requestAnimationFrame(tick); return; } // the menu holds the level still
  t += dt;

  // walker
  let fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  let side = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  if (drag) { fwd = THREE.MathUtils.clamp(-drag.dy / 100 + 0.5, -1, 1); side = steer(drag.dx, 100); }
  const top = keys.ShiftLeft || keys.ShiftRight || farUp(drag) ? 2.4 : 1.4;
  speed = THREE.MathUtils.lerp(speed, fwd * top, 1 - Math.exp(-dt * 3));
  // dogs that are sniffing hold you back a little
  const holding = pack.filter((d) => d.sniffing > 0).length;
  s = THREE.MathUtils.clamp(s + speed * dt * (1 - holding * 0.12), 0, PATH_LEN - 12);
  lateral = THREE.MathUtils.clamp(lateral + side * dt * 1.2, -1.1, SUMMER ? 1.1 - 0.9 * within([103, 107], s, 4) : 1.1); // summer: the cabinet and the signal never fill the lens
  onPath(s, lateral, wp);
  path.getTangentAt(s / PATH_LEN, tan);
  const yaw = Math.atan2(tan.x, tan.z);
  walker.group.position.copy(wp); walker.group.rotation.y = yaw;
  walker.update(dt, Math.abs(speed), true, SUMMER ? { look: tgt.copy(pack[1].dog.group.position) } : undefined);

  if (SUMMER) setOff(s - 6); // the view it starts with (s = 6) keeps its flowers at the lens

  // NPC walkers ahead, looping
  if (SUMMER) npcs.forEach((n) => meet(n, dt));
  else npcs.forEach((n) => {
    n.s = Math.min(n.s + n.v * dt, PATH_LEN); if (n.s > s + 60) n.s = s + 14 + rnd() * 6;
    if (n.s < s + 8) n.s = s + 8;
    onPath(n.s, n.lat, n.p.group.position);
    path.getTangentAt(n.s / PATH_LEN, tmpT); n.p.group.rotation.y = Math.atan2(tmpT.x, tmpT.z);
    n.p.update(dt, n.s < PATH_LEN ? n.v : 0); // stop at the trail's end
  });

  walked += Math.abs(speed) * dt; if (speed > 1.7) brisk += dt; guide.update(dt);

  // camera: POV holding leashes, or 3rd-person behind
  if (thirdPerson) {
    camera.position.lerp(tgt.copy(wp).addScaledVector(tan, -4.2).setY(wp.y + 2.6), 1 - Math.exp(-dt * 4));
    look.copy(wp).addScaledVector(tan, 3).setY(wp.y + 0.6);
  } else {
    // walking head bob: a little rise on each step and a slight side sway, scaled by speed
    bob += dt * Math.abs(speed) * 2.4; const bobK = Math.min(1, Math.abs(speed) / 1.5);
    camera.position.copy(wp).addScaledVector(tan, -0.05).setY(wp.y + 1.62 + Math.abs(Math.sin(bob)) * 0.03 * bobK)
      .add(tmpT.set(-tan.z, 0, tan.x).multiplyScalar(Math.sin(bob * 0.5) * 0.02 * bobK));
    look.copy(wp).addScaledVector(tan, 7); const up = upright();
    look.setY(SUMMER ? wp.y - 0.65 + 1.22 * up : groundH(wp.x + tan.x * 7, wp.z + tan.z * 7) + 0.25);
    if (SUMMER) look.addScaledVector(tmpT.set(-tan.z, 0, tan.x), 0.6 * up); // and a little to the right: the pack walks left of the buttons
    // a phone held upright: step back and up, so the dogs do not hide the path
    camera.position.addScaledVector(tan, (SUMMER ? -1.7 : -1.3) * up); camera.position.y += (SUMMER ? 1.15 : 0.8) * up;
    camera.fov = (CINEMA ? 58 : 70) + (CINEMA ? 16 : 6) * up; camera.updateProjectionMatrix();
  }
  camera.lookAt(look);
  walker.group.visible = thirdPerson;

  // at the halt: stand by the signal and call the dogs; when all four sit, it clears
  const near = signal && Math.abs(signal.s - s) < 12 && Math.abs(speed) < 0.4, sit = near && t - callAt < 5;
  if (signal) { if (sit && t - callAt > 1.2) signal.clear = sat = true; else if (Math.abs(signal.s - s) > 25) signal.clear = false; signal.tick(dt); }

  // dogs
  pack.forEach((d, i) => {
    const dog = d.dog, p = dog.group.position;
    // hand: in POV the leashes gather just below the camera; in 3rd person, the walker's hands
    if (thirdPerson) walker.hand(i < 2 ? -1 : 1, hand);
    else hand.copy(camera.position).addScaledVector(tan, 0.42).add(tmpT.set(-tan.z, 0, tan.x).multiplyScalar((i - 1.5) * (SUMMER ? 0.16 : 0.04))).setY(camera.position.y - (SUMMER ? 0.7 : 0.55));
    d.handle.position.copy(hand); d.handle.rotation.set(0.4, yaw, 0);

    if (SUMMER) dog.setPose(sit ? 'sit' : 'auto');
    // sniff breaks
    d.sniffT -= dt;
    if (d.sniffT < 0 && d.sniffing <= 0) { d.sniffing = 1.5 + rnd() * 2.5; d.sniffT = 6 + rnd() * 10; d.wander = rnd() * 10; }
    if (d.sniffing > 0) d.sniffing -= dt;
    dog.sniff(d.sniffing > 0);

    // target slot ahead on the path, with a little weave
    let lat = d.slot + Math.sin(t * 0.4 + d.wander) * 0.35 + (d.sniffing > 0 ? Math.sign(d.slot) * 0.6 : 0);
    if (SUMMER) { const up = upright(), w = 2.2 - 1.4 * up; lat = THREE.MathUtils.clamp(lat, -w, w) + lateral * up; } // on a phone the four stay close and in front of you, clear of the buttons at the right edge; one that sniffs does so on the move (maxV)
    if (SUMMER) for (const n of npcs) if (!n.seat && n.off * lat > 0 && Math.abs(n.s - s - d.ahead) < 6) lat = Math.sign(lat) * Math.min(Math.abs(lat), Math.max(0, Math.abs(n.off) - 1.3)); // pass on the near side of a person
    onPath(s + d.ahead + Math.sin(t * 0.3 + i) * 0.4, lat, tgt);
    const want = tgt.sub(p).setY(0);
    const dist = want.length();
    if (sit) d.sniffing = 0; const maxV = sit ? 0 : d.sniffing > 0 ? (SUMMER ? Math.abs(speed) * upright() : 0) : Math.max(0.2, Math.abs(speed) * 1.15 + dist * 0.8);
    d.vel.lerp(want.normalize().multiplyScalar(Math.min(maxV, dist * 2.2)), 1 - Math.exp(-dt * 3));
    // personal space
    pack.forEach((o) => { if (o !== d) { const away = p.clone().sub(o.dog.group.position).setY(0); const l = away.length(); if (l < 0.7) d.vel.addScaledVector(away.normalize(), (0.7 - l) * 3 * dt * 20); } });
    p.x += d.vel.x * dt; p.z += d.vel.z * dt;
    // leash keeps them within reach
    const fromHand = p.clone().sub(hand).setY(0), reach = LEASH_LEN * 0.9;
    if (fromHand.length() > reach) { fromHand.setLength(reach); p.x = hand.x + fromHand.x; p.z = hand.z + fromHand.z; } // never up: a taut leash must not lift the dog
    clear(p, 0.95, 2.5 * dt);

    const v = Math.hypot(d.vel.x, d.vel.z);
    if (v > 0.15) {
      const to = Math.atan2(d.vel.x, d.vel.z), left = Math.atan2(Math.sin(to - d.heading), Math.cos(to - d.heading)); // the short way round
      d.heading += SUMMER ? THREE.MathUtils.clamp(left * (1 - Math.exp(-dt * 8)), -4.5 * dt, 4.5 * dt) : left; // no flip in one frame
    } else if (d.sniffing <= 0) d.heading = THREE.MathUtils.lerp(d.heading, yaw, dt);
    dog.group.rotation.y = d.heading;
    dog.update(dt, v, false, groundH(p.x, p.z, 0.5));
    dog.setFurDetail(camera.position.distanceTo(p) < 6 ? 24 : 12);

    stepLeash(d, hand, dog.collarWorld(collar), dt);
  });

  // shadows follow the walker
  if (SUMMER) { sunBox(sun, wp, yaw, 22); R.renderer.shadowMap.autoUpdate = false; R.renderer.shadowMap.needsUpdate = (odd = !odd); /* every second frame */ } else { sun.position.copy(wp).add(tgt.set(...TO_SUN)); sun.target.position.copy(wp); }

  if (beside) beside.tick(t, dt, { s, speed, dogs: pack.map((d) => d.dog.group.position), callAt, sat: !!signal && signal.clear }); if (signs.lamps) signs.lamps(t, wp); // the crossing blinks when you come near
  updateTrees(t); if (SUMMER) updateBrush(pack.map((d) => d.dog), dt), paws(); if (air) air(t, camera, wp);
  R.render(dt);
  if (hud.style.display === 'block') hud.textContent = `${(1 / dt).toFixed(0)} fps · ${s.toFixed(0)}/${PATH_LEN.toFixed(0)} m`;
  requestAnimationFrame(tick);
}
tick();
window.__game = { scene, camera, R, pack, guide, beside, sound, PATH_LEN, walker, npcs, get s() { return s; }, get signal() { return signal; }, go: (v) => { s = v; pack.forEach((d) => { onPath(s + d.ahead, d.slot, d.dog.group.position); d.laid = false; }); }, setThirdPerson: (v) => (thirdPerson = v), walk: (v) => (keys.KeyW = v) };
