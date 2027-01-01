// Level 1 prototype: spring-fed swimming hole, painted look, one swimmable husky.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createPainterlyRenderer, makeRiverbedMaterial } from '../painterly.js';
import { createDog } from '../dog.js';
import { BREED_ORDER } from '../breeds.js';
import { updateTrees } from '../trees.js';
import { makeSky, makeGrass, updateBrush } from '../scenery.js';
import { CINEMA, LENS, SUMMER, SUN } from '../cinema.js';
import { makeAir } from '../air.js';
import { keepIn, openSight, follow, rest, steady, stepAside, updateSight, veiled } from '../sight.js';
import { createSpecks } from '../feel.js';
import { sunBox } from './anime.js';
import { LOW, buildPool, canGo, crowded, footing, groundHeight as poolBed, pastRails, reefWater, sliding } from './pool.js';
import { WET } from '../textures.js';
import { addDetail, matte, TEX, terrain, scatter, makeBone, makeForest, makeWater, seeded, upright } from '../world.js';
import { createGuide, phone } from '../guide.js';
import { createScent, SCENT } from '../scent.js';
import { touchButtons, steer, farUp, BREED_KEYS } from '../touch.js';

const canvas = document.getElementById('game');
const hud = document.getElementById('hud');
const R = createPainterlyRenderer(canvas);
const scene = new THREE.Scene();
scene.fog = SUMMER ? new THREE.Fog('#8cc0f2', 40, 480) : new THREE.Fog('#c4dce4', 60, 240);

const camera = new THREE.PerspectiveCamera(CINEMA ? LENS : 70, innerWidth / innerHeight, 0.1, 400);
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

// ---------- Light ----------
scene.add(SUMMER ? new THREE.HemisphereLight('#a6c3ff', '#a8b090', 2.2) : new THREE.HemisphereLight('#cfe8ff', '#7a7a45', 0.95));
const sun = new THREE.DirectionalLight('#fff1d0', 3);
sun.position.set(-32, 52, 32);
const GLOW = SUMMER ? SUN.offset : [-34, 15, -18]; // golden look: shafts and glitter come from ahead and left; the light itself grazes the wall so the graffiti stays lit
if (CINEMA) { sun.color.set('#ffdcae'); sun.intensity = 3; sun.position.set(-54, 32, 20); R.painterly.toSun = GLOW; }
WET.value = 0;
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, far: 160 });
sun.shadow.bias = -0.0005;
if (SUMMER) { sun.color.set(SUN.color); sun.intensity = SUN.power; Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, far: 110 }); sun.shadow.normalBias = 0.04; scene.add(sun.target); }
scene.add(sun);

makeSky(scene);

// ---------- Terrain: gold shelves by the start, deep teal at the wall, banks on every side ----------
const rnd = seeded(5), sm = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp;
const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x, z) => {
  const i = Math.floor(x), j = Math.floor(z), u = sm(x - i, 0, 1), v = sm(z - j, 0, 1);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v);
};
const CORNER = 7, wallZ = (x) => (x < CORNER ? -20 : -23); // water face of the graffiti wall, stepped back right of the corner
// limestone ledge 0..1: broad slabs with cracks between them
const ledge = (x, z) => sm(noise(x * 0.17 + 3, z * 0.24 + 8), 0.46, 0.54) * (0.75 + 0.25 * noise(x * 0.9, z * 0.9));
function groundHeight(x, z) {
  if (SUMMER) return footing(x, z);
  const far = sm(3 - z + Math.abs(x + 6) * 0.25, 0, 13);
  let h = lerp(-1.75, -2.5, far) + ledge(x, z) * lerp(1.1, 0.5, far) + noise(x * 0.5, z * 0.5) * 0.12;
  h = lerp(h, 4.2 + noise(x * 0.4, z * 0.4) * 0.4, sm(x, 13, 38));   // rocky right bank
  h = lerp(h, 3, sm(-x, 30, 46));                                    // left shelf
  h = lerp(h, 2.6, sm(z, 20, 36));                                   // grassy bank behind the start
  const behind = wallZ(x) - 0.6 - z;                                 // terrace and hill behind the wall
  return behind > 0 ? Math.max(h, 2.1 + sm(behind, x < CORNER ? 7 : 1, 24) * 5) : h;
}
const C = (h) => new THREE.Color(h);
let splash = null; // summer: ring and drops at (x, z)
let water, tickScene; // tickScene(t, dt): what moves in the scenery
if (SUMMER) { // everything you see is in pool.js
  water = makeWater(scene, { w: 64, d: 46.95, cz: 2.525, area: { x0: -62, x1: 62, z0: -20.95, z1: 47.95 }, ground: poolBed, maxDepth: 3.2, mirror: true, wake: true });
  const scenery = buildPool(scene, rnd), specks = createSpecks(scene); reefWater(water);
  splash = (x, z, n = 10) => { spawnRipple(x, z, 1.4); specks.burst(x, 0.05, z, { n, speed: 1.6, up: 2.6 }); };
  tickScene = (t, dt) => { scenery(t, dt, [dog, ...buddies], splash, camera); specks.update(dt); };
} else { // the older looks, down to the grass
const [gold, moss, deepBed, pale, grass, litter] = ['#c4841a', '#3f5a22', '#1f5a45', '#e6d3a6', '#93ad43', '#b39a62'].map(C);
const bedMat = makeRiverbedMaterial(C('#ffffff'));
const groundTone = (x, z, y = groundHeight(x, z)) => {
  const n = noise(x * 0.8, z * 0.8);
  if (y < 0) return moss.clone().lerp(gold, sm(ledge(x, z), 0.15, 0.7) * (0.65 + 0.35 * n)).lerp(deepBed, sm(-y, 1.0, 1.9) * 0.85).lerp(pale, sm(y, -0.35, 0));
  if (z < wallZ(x) && x > CORNER) return litter.clone().lerp(grass, n * 0.5);
  return pale.clone().multiplyScalar(0.62 + 0.45 * noise(x * 1.7, z * 1.7)).lerp(grass, x > 12 && z < 20 ? sm(x + n * 6, 34, 42) : sm(y + n, 0.7, 1.5));
};
terrain(scene, { w: 124, d: 100, cx: 0, cz: -4, seg: 2, height: groundHeight, material: bedMat, detail: TEX.boulder, color: groundTone });

// rounded boulders under the water, one mesh
const rockMat = addDetail(makeRiverbedMaterial(C('#c4841a')), TEX.boulder, { scale: 0.5 });
{
  const spots = [[-3, -2.5, 1.5], [-10.5, -3, 1.9], [2.5, -5, 1.6]];
  for (let i = 0; i < 26; i++) spots.push([-28 + rnd() * 42, -16 + rnd() * 34, 0.8 + rnd() * 1.6]);
  const rocks = new THREE.Mesh(mergeGeometries(spots.map(([x, z, r]) => new THREE.IcosahedronGeometry(1, 2).scale(r * 1.3, 0.55, r).rotateY(rnd() * 6)
    .translate(x, Math.min(groundHeight(x, z) + 0.1, -1.0), z))), rockMat);
  rocks.castShadow = rocks.receiveShadow = true; scene.add(rocks);
}

// ---------- Water ----------
water = makeWater(scene, { w: 124, d: 100, cz: -4, ground: groundHeight, color: '#0a6b42', deep: '#043c40', clear: 0.46, trees: '#2f6420', toSun: GLOW });
water.mesh.name = 'water';

// ---------- Graffiti wall, walkway, rail, dam ----------
const std = (color, o) => matte({ color, roughness: 0.9, ...o });
const boxes = new Map(); // by material: one mesh each
function box(w, h, d, x, y, z, mat) { boxes.set(mat, [...(boxes.get(mat) || []), new THREE.BoxGeometry(w, h, d).translate(x, y, z)]); }
// canvas texture drawn in metres, L long and H high
function paint(L, H, pxL, pxH, draw) {
  const c = document.createElement('canvas'); c.width = pxL; c.height = pxH;
  const g = c.getContext('2d'); g.scale(pxL / L, pxH / H); g.lineJoin = g.lineCap = 'round'; draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const WALL_H = 2.7;
// bubble-letter tags shoulder to shoulder over loose sprayed color
const graffiti = (L, words, wash, inks) => paint(L, WALL_H, 4096, 256, (g) => {
  g.fillStyle = '#b9b2a2'; g.fillRect(0, 0, L, WALL_H);
  for (let i = 0; i < L * 9; i++) {
    g.globalAlpha = 0.55; g.strokeStyle = wash[i % wash.length]; g.lineWidth = 0.1 + rnd() * 0.3;
    const x = rnd() * L, y = 0.2 + rnd() * 2.2; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + rnd() * 2, y - 1, x - rnd(), y + 1, x + rnd() * 2 - 0.5, y + rnd() - 0.5); g.stroke();
  }
  g.globalAlpha = 1; g.font = '900 2.3px "Arial Black", Impact, sans-serif'; g.textBaseline = 'middle';
  const GAP = 0.7, fit = (L - 2 - GAP * words.length) / g.measureText(words.join('')).width; // squeeze the tags to fill the wall once
  let x = 1.5;
  words.forEach((word, i) => {
    const [fill, line] = inks[i % inks.length];
    for (const ch of word) {
      const w = g.measureText(ch).width, sq = fit * (0.92 + rnd() * 0.16);
      g.save(); g.translate(x + w * sq / 2, 1.25 + (rnd() - 0.5) * 0.2); g.rotate((rnd() - 0.5) * 0.36); g.scale(sq, 1); g.textAlign = 'center';
      for (const [c, lw] of [['#f7f0df', 0.5], [line, 0.24]]) { g.strokeStyle = c; g.lineWidth = lw; g.strokeText(ch, 0, 0); }
      const grd = g.createLinearGradient(0, -0.9, 0, 0.9); grd.addColorStop(0, '#fbe9c8'); grd.addColorStop(0.45, fill); grd.addColorStop(1, inks[(i + 2) % inks.length][0]);
      g.fillStyle = grd; g.fillText(ch, 0, 0); g.restore(); x += w * sq;
    }
    x += GAP;
  });
  g.fillStyle = '#5a6b3a'; g.globalAlpha = 0.5; g.fillRect(0, WALL_H - 0.3, L, 0.3); // algae at the waterline
});
const DAM = [-30, -21];
const concrete = std('#d9ceb4');
const artL = graffiti(CORNER - DAM[1], ['SPLASH', 'MOSS', 'WOOF', 'ATX', 'SWIM'], ['#f07aa8', '#58c9b9', '#f2c94c', '#8f7fd6', '#f08a5d'], [['#f0609a', '#7a2458'], ['#6cc06a', '#1f5a48'], ['#e4573f', '#6b2030'], ['#43bfc0', '#1c4a68'], ['#f0a24a', '#7d3a2a']]);
const artR = graffiti(20, ['OSO', 'SPRING', 'WAVE'], ['#3f7f9c', '#54a3b0', '#6c6aa8', '#c9604e'], [['#e2604c', '#5b2234'], ['#9fc3d4', '#24405c'], ['#58aebc', '#223a5a']]);
const wallW = CORNER - DAM[1];
for (const [w, x, z, map] of [[wallW, DAM[1] + wallW / 2, -20.6, artL], [20, CORNER + 10, -23.6, artR]]) {
  const art = std('#ffffff', { map });
  box(w, WALL_H, 1.2, x, 0.85, z, art);
}
box(1, 3, 3.6, CORNER, 0.8, -22, concrete);
box(62, 0.3, 5.5, CORNER - 30.5, 2.32, -22.6, concrete);            // pale walkway
box(20.4, 0.2, 1.5, CORNER + 10, 2.25, -23.6, concrete);
box(14, 3, 1.2, DAM[0] - 7, 0.7, -20.6, concrete);
box(DAM[1] - DAM[0], 2.6, 0.6, (DAM[0] + DAM[1]) / 2, 0.3, -21.4, std('#56645c'));
for (let i = 0; i <= 3; i++) box(0.5, 3, 1.4, lerp(DAM[0], DAM[1], i / 3), 0.7, -20.5, concrete);

const dark = new THREE.MeshStandardMaterial({ color: '#2b2f33', metalness: 0.3, roughness: 0.6 }), RAIL = [-54, CORNER];
const railL = RAIL[1] - RAIL[0], railX = (RAIL[0] + RAIL[1]) / 2;
for (const y of [3.05, 3.7]) box(railL, 0.06, 0.06, railX, y, -20.2, dark);
scatter(scene, new THREE.BoxGeometry(0.08, 1.3, 0.08), dark, 26, (i) => ({ p: new THREE.Vector3(lerp(...RAIL, i / 25), 3.07, -20.2), rot: new THREE.Euler() }), { cast: true });
const linkTex = paint(1, 1, 64, 64, (g) => { g.strokeStyle = '#4a5054'; g.lineWidth = 0.07; g.beginPath(); for (const k of [-1, 0, 1]) { g.moveTo(k, 0); g.lineTo(k + 1, 1); g.moveTo(k + 1, 0); g.lineTo(k, 1); } g.stroke(); });
linkTex.wrapS = linkTex.wrapT = THREE.RepeatWrapping; linkTex.repeat.set(railL / 0.3, 4);
const link = new THREE.Mesh(new THREE.PlaneGeometry(railL, 1.2), std('#ffffff', { map: linkTex, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
link.position.set(railX, 3.05, -20.2); scene.add(link);

// light poles with twin lamps
for (const [x, z, h] of [[-9, -24.5, 11], [-7.6, -27, 9], [-40, -26, 9]]) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, h, 8), dark); pole.position.set(x, 2.1 + h / 2, z); pole.castShadow = true; scene.add(pole);
  for (const s of [-0.4, 0.4]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), std('#8d9294')); l.position.set(x + s, 2.2 + h, z); scene.add(l); }
}
// limestone terrace and the picnic pavilion
const post = std('#7a6850'), stone = addDetail(std('#dcc391'), TEX.pebbles, { scale: 0.5 });
box(17, 2.2, 0.8, -3.5, 3.1, -29, stone);
box(11, 0.25, 6, 0, 6.8, -33, std('#cfc6b2'));
for (const x of [-5, 0, 5]) for (const z of [-30.4, -35.6]) box(0.22, 3.4, 0.22, x, 5.1, z, post);
for (const [mat, geos] of boxes) { const m = new THREE.Mesh(mergeGeometries(geos), mat); m.castShadow = m.receiveShadow = true; scene.add(m); }

// dam waterfall: falling sheets and the churn at their foot
const fallMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#8fb4bc', emissiveIntensity: 0.6, transparent: true, opacity: 0.95, roughness: 0.4, depthWrite: false });
fallMat.defines = { USE_UV: '' };
fallMat.onBeforeCompile = (sh) => {
  sh.uniforms.uTime = water.uniforms.uTime;
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float uTime;')
    .replace('#include <opaque_fragment>', `
      float streak = 0.5 + 0.5*sin(vUv.x*95. + sin(vUv.x*31.)*4. + sin(vUv.y*5. + uTime*7.)*0.9);
      diffuseColor.a *= (0.45 + 0.55*streak) * smoothstep(0., 0.25, vUv.y);
      outgoingLight *= mix(vec3(0.62,0.80,0.84), vec3(1.), streak);
      #include <opaque_fragment>`);
};
for (const [h, y, z, rx] of [[2.3, 1.0, -20.0, -0.12], [3, 0.05, -19.1, Math.PI / 2 + Math.PI]]) {
  const f = new THREE.Mesh(new THREE.PlaneGeometry(DAM[1] - DAM[0], h), fallMat); f.position.set((DAM[0] + DAM[1]) / 2, y, z); f.rotation.x = rx; f.renderOrder = 3; scene.add(f);
}

// ---------- Trees: oak masses right and behind, lower tree lines closing every horizon ----------
const forest = makeForest(scene, rnd);
const at = (x, z) => new THREE.Vector3(x, groundHeight(x, z), z);
const oaks = [[10, -27, 12], [16, -26.5, 11], [22, -26, 12], [28, -23, 11], [13, -33, 15], [21, -33, 16], [31, -30, 15], [38, -20, 13], [41, -4, 12], [42, 16, 12], [-36, -28, 11], [-38, 2, 11], [-24, 31, 10], [10, 32, 11]];
for (const [x, z, h] of oaks) forest.tree(at(x, z), h);
for (const [ax, az, bx, bz, n, h] of [[-62, -44, 4, -44, 22, [7, 12]], [2, -40, 46, -38, 14, [13, 18]], [46, -34, 52, 30, 16, [9, 14]], [-52, -30, -52, 36, 16, [7, 12]], [-50, 40, 50, 40, 22, [8, 13]]]) {
  const a = at(ax, az).setY(groundHeight(ax, az) - 1.5), b = at(bx, bz).setY(groundHeight(bx, bz) - 1.5); // sunk a little so no sky shows under the crowns
  forest.treeline(a, b, { n, h });
}

// pale stones on the right bank and left shelf, tufts above them
const bankSpot = () => { const l = rnd() < 0.25; return l ? [-35 - rnd() * 6, -17 + rnd() * 34] : [20 + rnd() * rnd() * 16, -21 + rnd() * 40]; };
scatter(scene, new THREE.DodecahedronGeometry(1, 0), addDetail(std('#ffffff'), TEX.boulder, { scale: 0.5 }), 1400, () => {
  const [x, z] = bankSpot(), r = 0.12 + rnd() * rnd() * (x > 0 && z > -14 ? 0.2 : 0.8); // only small ones where the dogs walk
  return { p: at(x, z), s: new THREE.Vector3(r * 1.4, r * 0.6, r), c: C(['#f0e2c0', '#d9c090', '#b99f70'][(rnd() * 3) | 0]) };
}, { cast: true });
makeGrass(scene, 1400, () => {
  const near = rnd() < 0.5, x = near ? -40 + rnd() * 80 : 34 + rnd() * 10, z = near ? 27 + rnd() * 9 : -16 + rnd() * 44;
  return { p: at(x, z), h: 0.3 + rnd() * 0.35, c: C(['#a9bf4e', '#8fb04a', '#c2c552'][(rnd() * 3) | 0]) };
});

tickScene = (t) => { bedMat.userData.uniforms.uTime.value = rockMat.userData.uniforms.uTime.value = t; };
}

// ---------- Dog ----------
let dog = createDog('golden'); dog.setGround(groundHeight);
dog.group.position.set(-6, 0, 2);
scene.add(dog.group, dog.drops);

// number keys 1-0 swap the player's breed
function swapBreed(key) {
  const old = dog; dog = createDog(key); dog.setGround(groundHeight);
  dog.group.position.copy(old.group.position);
  scene.remove(old.group); old.dispose(); scene.add(dog.group, dog.drops);
  document.getElementById('help').textContent = `${dog.name} · WASD / drag · Shift run · Space splash · E shake · 1-0 breeds`;
}

// a couple of AI swimmers (doodle + lab) for life
const buddies = [
  createDog('doodle'),
  createDog('lab'),
];
buddies.forEach((b, i) => { b.group.position.set(-10 + i * 12, 0, -8 - i * 5); b.phase = i * 2; scene.add(b.group, b.drops); });

// ---------- Ripples ----------
const ripples = [];
const rippleGeo = new THREE.RingGeometry(0.965, 1.0, 64).rotateX(-Math.PI / 2);
function spawnRipple(x, z, strength = 1) {
  if (water.ring) return water.ring(x, z, strength);
  const m = new THREE.Mesh(rippleGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5 * strength, depthWrite: false }));
  m.position.set(x, 0.06, z); m.renderOrder = 3; scene.add(m);
  ripples.push({ m, t: 0, s: strength });
}

// ---------- Input ----------
const keys = {};
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'F3') { e.preventDefault(); hud.style.display = hud.style.display === 'block' ? 'none' : 'block'; }
  if (e.code === 'Space' && dog.mode === 'swim') { for (let i = 0; i < 3; i++) spawnRipple(dog.group.position.x, dog.group.position.z, 1.6); dog.splash(); splash?.(dog.group.position.x, dog.group.position.z, 26); }
  if (e.code === 'KeyE') dog.shake();
  if (e.code === 'KeyQ' && !e.repeat) sniffOut();
  if (e.code === 'KeyC') dog.setPose(dog.pose === 'sit' ? 'lie' : dog.pose === 'lie' ? 'auto' : 'sit');
  if (e.code === 'KeyT') location.search = '?level=trail';
  if (e.code === 'KeyL') location.search = '?level=trail';
  const dn = e.code.match(/^Digit(\d+)$/); if (dn) swapBreed(BREED_ORDER[(+dn[1] || 10) - 1]);
});
touchButtons([['Sniff', 'KeyQ'], ['Splash', 'Space'], ['Run', 'ShiftLeft', true], ['Sit', 'KeyC'], ['Shake', 'KeyE'], ['Dog', BREED_KEYS]]);
addEventListener('keyup', (e) => (keys[e.code] = false));
let drag = null;
canvas.addEventListener('pointerdown', (e) => (drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }));
addEventListener('pointermove', (e) => { if (drag) { drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y; } });
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => (drag = null)); // iOS cancels a drag it takes over

// ---------- Treats, goals, hints, menu ----------
const TREATS = 8, treats = [], spot = seeded(23), scent = createScent(scene, (x, z) => Math.max(0, groundHeight(x, z)));
let got = 0, sniffs = 0, noseT = 0, walked = 0, ran = 0, leapt = false, swam = false, shook = false;
while (treats.length < TREATS) {
  const [x, z] = treats.length || !SUMMER ? [-19 + spot() * 46, -16 + spot() * 35] : [-7.4, 14.1]; // the first one waits on the jumping stone
  if ((treats.length || !SUMMER) && (!walkable(x, z) || groundHeight(x, z) > 0.9 || Math.hypot(x + 6, z - 2) < 4 || treats.some((q) => Math.hypot(q.position.x - x, q.position.z - z) < 5))) continue;
  const b = makeBone(), gy = groundHeight(x, z); b.position.set(x, gy < 0 ? 0.08 : gy + 0.25, z); b.userData.y = b.position.y; scene.add(b); treats.push(b);
}
function sniffOut() {
  const p = dog.group.position, d = (b) => Math.hypot(b.position.x - p.x, b.position.z - p.z), next = treats.filter((b) => b.visible).sort((a, b) => d(a) - d(b))[0];
  if (noseT > 0 || !next) return;
  noseT = SCENT.nose; sniffs++; scent.start(p, next, heading);
}
const guide = createGuide({
  id: 'swimhole', hud: () => [`🦴 ${got}/${TREATS}`, scent.say(dog.group.position, heading)].filter(Boolean).join('\n'),
  goals: [
    { icon: '🦴', text: 'Find every treat', done: () => got === TREATS, count: () => `${got}/${TREATS}` },
    ...(SUMMER ? [{ icon: '💦', text: 'Leap off the jumping stone', done: () => leapt }] : []),
    { icon: '🐕', text: 'Climb out and shake dry', done: () => shook },
  ],
  hints: [
    { id: 'walk', text: phone ? 'Drag up to go, sideways to turn' : 'W to go, A and D to turn', done: () => walked > 4 },
    { id: 'sniff', text: `Find all ${TREATS} treats. ${phone ? 'Tap Sniff' : 'Press Q'} to smell the nearest`, done: () => sniffs > 0 },
    { id: 'run', text: phone ? 'Drag further up to run' : 'Hold Shift to run', when: () => got > 0 && dog.mode === 'land', done: () => ran > 1 },
  ],
});

// ---------- Showroom (?showroom): every breed lined up on the beach ----------
const SHOWROOM = new URLSearchParams(location.search).has('showroom');
const SOLO = new URLSearchParams(location.search).get('showroom'); // ?showroom=husky for a close-up
const FACE = new URLSearchParams(location.search).has('face');     // add &face for a portrait
const lineup = [];
if (SHOWROOM) {
  (BREED_ORDER.includes(SOLO) ? [SOLO] : BREED_ORDER).forEach((k, i) => {
    const d = createDog(k); d.setGround(groundHeight);
    const x = 30 + (i % 5) * 2.2, z = 6 + Math.floor(i / 5) * 3;
    d.group.position.set(x, groundHeight(x, z) + 0.6, z); d.group.rotation.y = -Math.PI / 2 + 0.5;
    const pz = new URLSearchParams(location.search).get('pose'); if (pz) d.setPose(pz); // &pose=sit|lie
    scene.add(d.group, d.drops); lineup.push(d);
  });
  dog.group.visible = false;
}

// ---------- Loop ----------
R.setup(scene, camera);
if (SUMMER && R.painterly.ao) { R.painterly.ao.configuration.color.set('#1c2560'); R.painterly.ao.configuration.transparencyAware = false; } // the bed under the water is flat: no second drawing of the water to keep creases off it
const air = SUMMER ? makeAir(scene, true) : null;
const clock = new THREE.Clock();
let turnV = 0, heading = Math.PI, speed = 0, rippleTimer = 0, t = 0, leap = null; // leap: in the air, { y, v }
if (SUMMER) R.painterly.uniforms.pool.value = -0.02; // no drawn lines round what is under water
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(); let aside = 0, side = 0, swing = 0;

// walkable area: the pool up to 4 m from the wall (room for the camera), plus the right-hand bank (dog climbs out where ground rises above the water)
function walkable(x, z) { return SUMMER ? canGo(x, z) : x > -31 && x < 34 && z > (x > 19 ? -14 : wallZ(x) + 4) && z < 20; }
const WATERLINE = -0.35; // ground below this = swimming

function tick() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (guide.open) { R.render(dt); requestAnimationFrame(tick); return; } // the menu holds the level still
  t += dt;
  water.uniforms.uTime.value = t; water.follow([dog, ...buddies], dt);
  tickScene(t, dt);

  // control
  let turn = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
  let thrust = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 0.5 : 0);
  if (drag) { turn = -steer(drag.dx, 120); thrust = THREE.MathUtils.clamp(-drag.dy / 120 + 0.6, -0.5, 1); }
  turnV = SUMMER ? turnV + (turn - turnV) * (1 - Math.exp(-dt * 14)) : turn; dog.alive?.steer(turn); heading += turnV * dt * 1.8;
  const onLand = dog.mode === 'land';
  const top = (onLand ? (keys.ShiftLeft || keys.ShiftRight || farUp(drag) ? 7 : 3.2) : 4.5) * (noseT > 0 ? 0.4 : 1);
  speed = THREE.MathUtils.lerp(speed, thrust * top, dt * (onLand ? 4 : 2));
  const p = dog.group.position;
  if (SUMMER && sliding(p.x, p.z)) { speed = Math.min(Math.max(speed, 1) + dt * 14, 6.5); heading += Math.atan2(Math.sin(Math.PI - heading), Math.cos(Math.PI - heading)) * (1 - Math.exp(-dt * 8)); } // down the wet rock
  const nx = p.x + Math.sin(heading) * speed * dt, nz = p.z + Math.cos(heading) * speed * dt;
  const free = (x, z) => walkable(x, z) && !(SUMMER && groundHeight(x, z) - groundHeight(p.x, p.z) > 0.6); // the side of the jumping stone is a wall from below
  if (free(nx, nz)) { p.x = nx; p.z = nz; } else { // summer: slide along what is in the way
    const side = SUMMER && [0.5, -0.5, 1, -1, 1.4, -1.4].find((a) => free(p.x + Math.sin(heading + a) * speed * dt, p.z + Math.cos(heading + a) * speed * dt));
    if (side) { const k = speed * dt * Math.cos(side); p.x += Math.sin(heading + side) * k; p.z += Math.cos(heading + side) * k; } else speed *= 0.5; }
  dog.group.rotation.y = heading;
  const gy = groundHeight(p.x, p.z);
  const inWater = gy < WATERLINE;
  const was = dog.mode; const high0 = p.y; dog.update(dt, speed, inWater, gy);
  if (SUMMER && !leap && was === 'land' && dog.mode === 'swim' && high0 > 0.8) { leap = { y: high0, v: 2.8 }; leapt = true; speed = Math.max(speed, 5); } // off the jumping stone
  else if (was === 'land' && dog.mode === 'swim') splash?.(p.x, p.z, 26); // in it goes
  if (leap) { leap.v -= 9.8 * dt; leap.y += leap.v * dt; speed = Math.max(speed, 4.5); if (leap.y > 0) p.y = leap.y; else { leap = null; p.y = -0.25; for (const [a, b] of [[0, 0], [0.5, 0.2], [-0.4, 0.4]]) splash(p.x + a, p.z + b, 40); } } dog.group.rotation.x = leap ? -leap.v * 0.10 : 0;

  if (dog.mode === 'swim') swam = true; else if (swam && dog.shaking) shook = true; // a wet dog shakes by itself on land
  walked += Math.abs(speed) * dt; if (dog.mode === 'land' && speed > 3.6) ran += dt; scent.update(dt); if (noseT > 0) { noseT -= dt; dog.sniff(noseT > 0); }
  for (const b of treats) if (b.visible) { b.rotation.y += dt * 1.5; b.position.y = b.userData.y + Math.sin(t * 2 + b.position.x) * 0.05; if (b.position.distanceTo(p) < 1.1) { b.visible = false; got++; splash?.(p.x, p.z, 26); } }
  if (!SHOWROOM) guide.update(dt);

  rippleTimer += dt * (0.6 + Math.abs(speed) * 0.5);
  if (inWater && rippleTimer > 0.5) { rippleTimer = 0; spawnRipple(p.x, p.z, 0.6 + Math.abs(speed) * 0.1); }

  buddies.forEach((b, i) => {
    b.phase += dt * 0.25;
    const r = 7 + i * 3;
    b.group.position.set((SUMMER ? -4 : -8) + i * 10 + Math.cos(b.phase) * r, 0, (SUMMER ? -6.5 : -6) - i * (SUMMER ? 4 : 5) + Math.sin(b.phase) * r * 0.6);
    b.group.rotation.y = -b.phase + (i ? 0 : Math.PI);
    if (SUMMER) b.watch(b.group.position.distanceTo(p) < 8 ? p : null); b.update(dt, 2.5, true);
    if (Math.random() < dt * 1.5) spawnRipple(b.group.position.x, b.group.position.z, 0.6);
  });

  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i]; r.t += dt;
    const s = 0.4 + r.t * 2.2 * r.s; r.m.scale.set(s, 1, s);
    r.m.material.opacity = Math.max(0, 0.28 * r.s * (1 - r.t / 2));
    if (r.t > 2) { scene.remove(r.m); r.m.material.dispose(); ripples.splice(i, 1); }
  }

  // low, dog's-eye chase camera
  const camBase = Math.max(0, p.y), to = SUMMER ? follow(heading, t > dt ? dt : 9) : heading;
  const up = SUMMER ? upright() : 0; let back = 5 + up * 1.4; // a phone held upright: step back and up
  if (SUMMER) { // a boat between lens and dog: look past it from the side
    const shut = (a, more) => veiled(LOW, p, to + a, back, camBase + 1.6 + up * 0.7, more) || (a !== 0 && crowded(p.x - Math.sin(to + a) * back, p.z - Math.cos(to + a) * back));
    side = stepAside(side, shut); const goal = side || rest((a) => shut(a, 0.1) || p.z - Math.cos(to + a) * back < -18.6); // straight behind it where the wall holds the lens close
    swing += Math.min(Math.abs(goal - swing) * (1 - Math.exp(-dt * 4)), dt) * Math.sign(goal - swing);
  }
  const view = to + swing;
  if (SUMMER) while (back > 3.2 && crowded(p.x - Math.sin(view) * back, p.z - Math.cos(view) * back, 0.47)) back -= 0.3; // closer, before the lens is in the leaves; what is left of them melts (sight.js)
  camPos.set(p.x - Math.sin(view) * back, camBase + 1.6 * Math.min(1, 0.45 + back / 9) + up * 0.7, p.z - Math.cos(view) * back);
  camPos.z = Math.max(camPos.z, SUMMER ? -18.6 - 6 * THREE.MathUtils.smoothstep(camPos.x, -2, 0.5) * THREE.MathUtils.smoothstep(-camPos.x, -14, -11.5) : wallZ(camPos.x - 1) + 0.6); // never inside the wall or a bank; out over the lip, where there is only air
  if (SUMMER) aside += (pastRails(p, camPos) - aside) * (1 - Math.exp(-dt * 4));
  camPos.y = Math.max(camPos.y, groundHeight(camPos.x, camPos.z) + 0.7);
  const ahead = 8 - 7.4 * aside; camLook.set(p.x + Math.sin(view) * ahead, camBase + (SUMMER ? 1.1 : 0.2), p.z + Math.cos(view) * ahead);

  // fur LOD: fewer shells further from camera
  for (const d of [dog, ...buddies]) {
    const dist = d.group.position.distanceTo(camera.position);
    d.setFurDetail(dist < 12 ? 24 : dist < 30 ? 12 : 6);
  }
  camera.position.lerp(camPos, SUMMER && t <= dt ? 1 : 1 - Math.exp(-dt * 4)); // summer: start behind the dog
  if (SUMMER) { camera.fov = LENS + up * 14; camera.updateProjectionMatrix(); sunBox(sun, p, heading, 22); }
  if (SUMMER) steady(camLook, camera, p), keepIn(camLook, camera, p);
  camera.lookAt(camLook);

  if (SHOWROOM) {
    lineup.forEach((d) => { d.update(dt, 0, false, groundHeight(d.group.position.x, d.group.position.z)); d.setFurDetail(24); });
    if (lineup.length === 1) {
      const g = lineup[0].group, d = g.position, ry = g.rotation.y;
      if (FACE) { // 3/4 portrait of the face, like the close-up paintings
        const hp = new THREE.Vector3(), parts = g.children[0].children; (parts.find((c) => c.position.z > 0.6) ?? parts[0].children[0]).getWorldPosition(hp); // a modelled dog's neck hangs on its neck base, the first part; its place comes with the model
        camera.position.set(hp.x + Math.sin(ry + 0.55) * 0.95, hp.y + 0.08, hp.z + Math.cos(ry + 0.55) * 0.95);
        camera.lookAt(hp.x, hp.y - 0.02, hp.z);
      } else {
        camera.position.set(d.x - 1.2, d.y + 0.35, d.z + 2.0);
        camera.lookAt(d.x, d.y - 0.05, d.z);
      }
    } else {
      camera.position.set(34.4, groundHeight(34, 13) + 1.6, 13.5);
      camera.lookAt(34.4, groundHeight(34, 7) + 0.3, 6.8);
    }
  }
  if (SUMMER && !SHOWROOM) { openSight(scene, [dog, ...buddies]); updateSight(camera, p); }
  updateTrees(t); if (SUMMER) updateBrush([dog, ...buddies], dt); if (air) air(t, camera, p);
  water.render?.(R.renderer, camera, dt);
  R.render(dt);
  if (hud.style.display === 'block') {
    hud.textContent = `${(1 / dt).toFixed(0)} fps · drawn at ${R.size().join('×')} · ${dog.mode} · wet ${dog.wet.toFixed(2)}`;
  }
  requestAnimationFrame(tick);
}
window.__more = { get dog() { return dog; }, keys, buddies, groundH: groundHeight, setHeading: (h) => { heading = h; } }; // for tools/step_check.cjs
tick();
window.__game = { scene, camera, get dog() { return dog; }, R, treats, guide, scent, sniffOut, keys, walkable, groundHeight, go: (x, z, h) => { dog.group.position.set(x, Math.max(0, groundHeight(x, z)), z); heading = h; speed = 0; } }; // go: tests put the dog down at (x, z), facing h
