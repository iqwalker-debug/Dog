// The Ninth Bell — flooded bell foundry (reference/ninth-bell.png, gameplay art reference).
// A stone causeway with rope rails runs through a flooded brick foundry under an iron-and-glass vault: waterwheels
// and falls in the arches on the left, a giant cracked verdigris bell in a timber frame and a lit workshop on the
// right, an aqueduct and a hill town beyond.
// Misty's errands (one obstacle each): Ada's letter to Old Tam (swim), Tam's gear pin to Bo (jump the broken causeway),
// Bo's oiled pin to Wren (bark for the gangway), and the news back to Ada before the bell falls silent. Bells are optional.
// Camera per the brief: 2.1 m chase, 65° horizontal lens. The black lab canters (gait.js canter, 0.67 s cycle).
import { runLevel, THREE, seeded, softTexture, makeRiverbedMaterial, addDetail, TEX, grassTuftGeometry, swayMaterial, mergeStatic } from '../world.js';
import { sound } from '../audio.js';
import { shell } from '../shell.js';
import { makeVillager } from '../npc.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const rnd = seeded(9);
const DECK = 0.35, BED = -1.3;
const WALL_X = 9.2;                     // inner face of the brick arcade (left of the causeway)
const Z0 = -12, Z1 = 74;
const FRAME = { x: -6.5, z: 32 };       // the great bell's timber frame (on the dock, right)
const GAP = [25.8, 28.2];               // the broken stretch of causeway: jump it (Space) or swim round
const DOCK_X = -3.6;                     // the dock starts here; a water channel separates it from the causeway
const GANG = { z0: 35.8, z1: 37.4 };     // gangway across the channel, raised until Wren lowers it
let gangwayDown = false;

// ramps (stone steps) where a swimming dog can climb back out
const RAMPS = [[13, 16], [43, 46], [60, 63]];
function bedH(x, z) { return BED + 0.12 * Math.sin(x * 0.7) * Math.cos(z * 0.5) + 0.9 * Math.exp(-((Math.abs(x) - 1.7) ** 2) / 0.6); }
function groundH(x, z) {
  const ax = Math.abs(x);
  if (z > Z0 && z < Z1) {
    if (ax < 1.6 && !(z > GAP[0] && z < GAP[1])) return DECK;                  // causeway (broken at GAP)
    if (x < DOCK_X && x > -15 && z > 24 && z < 49) return DECK;                 // dock (bell frame + workshop)
    if (gangwayDown && x <= -1.55 && x >= DOCK_X - 0.1 && z > GANG.z0 && z < GANG.z1) return DECK; // gangway
    if (x > 5.6 && x < WALL_X - 1.7 && z > 2.5 && z < 5.5) return THREE.MathUtils.lerp(-0.9, 0.25, (x - 5.6) / (WALL_X - 1.7 - 5.6)); // steps up to Tam's ledge
    if (ax < 7 && z > 64) return DECK;                                          // far landing under the aqueduct
    if (x > WALL_X - 1.7 && x < WALL_X) return 0.25;                            // ledge along the wall
    for (const [a, b] of RAMPS) if (z > a && z < b && ax < 3.4) return THREE.MathUtils.lerp(DECK, -0.9, (ax - 1.6) / 1.8);
  }
  return bedH(x, z);
}

// ---------------- painted canvas textures ----------------
const tex = (draw, size = 512, repeat = null) => {
  const t = softTexture(draw, size); t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
};
const R = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];

const brickTex = (tint = 1) => tex((g, s) => {
  g.fillStyle = '#d9b48f'; g.fillRect(0, 0, s, s); // mortar
  const bh = s / 16, bw = s / 6;
  for (let r = 0; r < 16; r++) for (let c = -1; c < 7; c++) {
    const x = c * bw + (r % 2 ? bw / 2 : 0);
    g.fillStyle = pick(['#d9845c', '#cf7a52', '#e0946a', '#c46e4a', '#e6a27a', '#d88a62', '#b8704f', '#c9a088']);
    g.globalAlpha = tint; g.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4); g.globalAlpha = 1;
    g.fillStyle = `rgba(255,220,180,${R(0, 0.18)})`; g.fillRect(x + 3, r * bh + 3, bw - 8, bh * 0.3);
  }
  for (let i = 0; i < 40; i++) { // soot + damp streaks
    g.fillStyle = `rgba(60,50,40,${R(0.03, 0.08)})`; g.fillRect(R(0, s), R(0, s), R(4, 30), R(30, 160));
  }
}, 512);

const flagTex = tex((g, s) => {
  g.fillStyle = '#8a7258'; g.fillRect(0, 0, s, s);
  let y = 0;
  while (y < s) {
    const h = R(s * 0.12, s * 0.2); let x = 0;
    while (x < s) {
      const w = Math.min(R(s * 0.18, s * 0.34), s - x);
      g.fillStyle = pick(['#d6b08a', '#c9a07a', '#dfbe96', '#bd946e', '#cfa984', '#bc9c7e', '#cba47a']);
      g.beginPath(); g.moveTo(x + 4 + R(0, 4), y + 4 + R(0, 4)); g.lineTo(x + w - 4 - R(0, 4), y + 4 + R(0, 4)); g.lineTo(x + w - 4 - R(0, 4), y + h - 4 - R(0, 4)); g.lineTo(x + 4 + R(0, 4), y + h - 4 - R(0, 4)); g.closePath(); g.fill();
      for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(${pick(['120,100,80', '255,235,200', '150,130,100'])},${R(0.05, 0.15)})`; g.beginPath(); g.ellipse(x + R(0, w), y + R(0, h), R(4, 14), R(3, 8), 0, 0, 6.28); g.fill(); }
      g.fillStyle = `rgba(255,240,215,${R(0.05, 0.2)})`; g.beginPath(); g.roundRect(x + 6, y + 6, w * 0.6, h * 0.35, 6); g.fill();
      if (Math.random() < 0.3) { g.fillStyle = 'rgba(110,130,60,0.35)'; g.beginPath(); g.ellipse(x + R(0, w), y + h - 5, R(6, 20), 4, 0, 0, 6.28); g.fill(); } // moss in joints
      x += w;
    }
    y += h;
  }
}, 512, [1, 24]);

const stoneTex = tex((g, s) => {
  g.fillStyle = '#9d8f78'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 300; i++) { g.fillStyle = pick(['#b3a385', '#8f8570', '#a89a7e', '#c2b393', '#7f8a5c']); g.globalAlpha = R(0.15, 0.5); g.beginPath(); g.ellipse(R(0, s), R(0, s), R(4, 30), R(3, 16), R(0, 3), 0, 6.28); g.fill(); }
  g.globalAlpha = 1;
  for (let y = 0; y < s; y += s / 4) { g.fillStyle = 'rgba(60,50,40,0.35)'; g.fillRect(0, y, s, 3); }
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(120,150,60,${R(0.25, 0.5)})`; g.beginPath(); g.ellipse(R(0, s), R(0, s * 0.3), R(10, 40), R(6, 18), 0, 0, 6.28); g.fill(); } // moss toward the top
}, 256, [2, 1]);

const windowTex = tex((g, s) => { // arched greenhouse windows seen through the arcade: pale light behind iron glazing
  const grd = g.createLinearGradient(0, 0, 0, s); grd.addColorStop(0, '#d9eef0'); grd.addColorStop(0.6, '#b9dccf'); grd.addColorStop(1, '#93bfa6');
  g.fillStyle = grd; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(120,170,110,${R(0.15, 0.35)})`; g.beginPath(); g.ellipse(R(0, s), R(s * 0.55, s), R(20, 60), R(15, 40), 0, 0, 6.28); g.fill(); } // trees outside
  g.strokeStyle = '#3f4c44'; g.lineWidth = 5;
  for (let x = 0; x <= s; x += s / 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, s); g.stroke(); }
  for (let y = 0; y <= s; y += s / 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke(); }
}, 256);

const bellTex = tex((g, s) => { // verdigris patina, gold engraved bands, swallows, and the crack
  g.fillStyle = '#5c9c88'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 500; i++) { g.fillStyle = pick(['#6fb19a', '#4c8775', '#82c0a6', '#3f7464', '#79a88a', '#9ccdb1']); g.globalAlpha = R(0.1, 0.35); g.beginPath(); g.ellipse(R(0, s), R(0, s), R(4, 26), R(3, 14), R(0, 3), 0, 6.28); g.fill(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(40,70,60,${R(0.08, 0.2)})`; g.fillRect(R(0, s), R(0, s), R(2, 5), R(30, 120)); } // drip streaks
  // v runs top (0) -> mouth (1) on the lathe; bands near the shoulder and the lip
  const band = (v, w) => { g.fillStyle = 'rgba(214,174,82,0.85)'; g.fillRect(0, v * s, s, w); };
  band(0.18, 4); band(0.215, 2); band(0.78, 5); band(0.82, 2); band(0.86, 3);
  g.fillStyle = 'rgba(214,174,82,0.85)'; // swallows around the waist
  for (let i = 0; i < 7; i++) {
    const x = (i / 7) * s + R(-10, 10), y = s * R(0.38, 0.6), k = R(10, 18);
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - k, y - k * 0.6, x - k * 2, y - k * 0.2); g.quadraticCurveTo(x - k, y - k * 0.1, x, y + k * 0.15);
    g.quadraticCurveTo(x + k, y - k * 0.1, x + k * 2, y - k * 0.2); g.quadraticCurveTo(x + k, y - k * 0.6, x, y); g.fill();
    g.beginPath(); g.moveTo(x, y + k * 0.1); g.lineTo(x - k * 0.3, y + k * 0.9); g.lineTo(x, y + k * 0.5); g.lineTo(x + k * 0.3, y + k * 0.9); g.fill();
  }
  for (let i = 0; i < 24; i++) { g.strokeStyle = 'rgba(214,174,82,0.6)'; g.lineWidth = 2; g.beginPath(); const x = R(0, s), y = s * R(0.62, 0.74); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 20, x + 3, y - 34); g.stroke(); } // grass engravings
}, 512);
const crackTex = tex((g, s) => { // emissive: the gold-lit crack plus faint engraving glow
  g.fillStyle = '#000'; g.fillRect(0, 0, s, s);
  g.strokeStyle = '#ffcf5a'; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath();
  let x = s * 0.62, y = s * 0.3; g.moveTo(x, y);
  while (y < s * 0.95) { x += R(-14, 14); y += R(10, 24); g.lineTo(x, y); }
  g.stroke(); g.lineWidth = 2; g.strokeStyle = '#ffe9a8'; g.stroke();
}, 512);

const streakTex = tex((g, s) => { // falling water
  g.clearRect(0, 0, s, s);
  for (let i = 0; i < 90; i++) {
    const x = R(0, s), w = R(2, 9);
    const grd = g.createLinearGradient(0, 0, 0, s); grd.addColorStop(0, 'rgba(255,255,255,0)'); grd.addColorStop(R(0.2, 0.6), `rgba(240,252,255,${R(0.4, 0.95)})`); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(x, 0, w, s);
  }
}, 256, [1, 1]);

// ---------------- builders ----------------
function ropeBetween(a, b, sag, mat, r = 0.028) {
  const pts = []; for (let i = 0; i <= 10; i++) { const k = i / 10; pts.push(new THREE.Vector3().lerpVectors(a, b, k).add(new THREE.Vector3(0, -Math.sin(k * Math.PI) * sag, 0))); }
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, r, 5), mat); m.castShadow = true; return m;
}

function wheel({ radius = 3, width = 1.1, spokes = 12, paddles = true, wood, iron }) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.12, 6, 40), wood); rim.position.x = s * width / 2; rim.rotation.y = Math.PI / 2; g.add(rim);
    const band = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.97, 0.05, 4, 40), iron); band.position.x = s * (width / 2 + 0.08); band.rotation.y = Math.PI / 2; g.add(band);
    for (let i = 0; i < spokes; i++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.12, radius * 2, 0.16), wood); sp.position.x = s * width / 2; sp.rotation.x = (i / spokes) * Math.PI; g.add(sp);
    }
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, width + 0.5, 12).rotateZ(Math.PI / 2), iron); g.add(hub);
  if (paddles) for (let i = 0; i < spokes * 2; i++) {
    const a = (i / (spokes * 2)) * Math.PI * 2, p = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, 0.7), wood);
    p.position.set(0, Math.cos(a) * radius, Math.sin(a) * radius); p.rotation.x = -a; g.add(p);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return g;
}

function smallBell(brass) {
  const pts = [[0, 0.3], [0.05, 0.3], [0.07, 0.27], [0.1, 0.18], [0.14, 0.06], [0.17, 0.01], [0.17, 0], [0, 0]].map(([x, y]) => new THREE.Vector2(x, y));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts.reverse(), 20), brass); m.castShadow = true; return m; // bottom->top = outward normals
}

// ---------------- level ----------------
// shared between build and the collect hooks (declared before runLevel, which builds synchronously)
let brassMat, ninth = null;
const bellPosts = [];
const BELL_SPOTS = [[1.25, 9], [-1.25, 21], [-5.5, 27.5], [-12, 33], [-12.5, 45], [-4.6, 46.5], [1.25, 56], [-4.5, 68]];
runLevel({
  id: 'foundry', name: 'The Ninth Bell', seed: 9,
  helpExtra: 'Enter = next line',
  fog: ['#bcd9df', 35, 270], sky: ['#a9d4ee', '#2f7fd0'], skyTint: '#d7ecff', groundTint: '#8a6a48', hemi: 0.55,
  sunColor: '#ffdca6', sunIntensity: 3.9, sunDir: [16, 30, 6],
  groundH, waterY: 0,
  waterOpts: { w: 60, d: 110, cx: -2, cz: 30, color: '#279c97', clear: 0.42, opacity: 0.55 },
  bounds: { x0: -15.5, x1: WALL_X - 0.2, z0: Z0 + 0.5, z1: Z1 - 0.5 },
  start: { x: 0.55, z: -6, heading: 0 },
  player: 'lab', playerGear: { type: 'scarf', color: '#d63b22', bag: '#a8672f' }, buddies: [],
  speeds: { walk: 4.4, run: 6.6 },                       // W canters (the brief's gait), Shift gallops
  chase: { ground: true, dist: 3.0, height: 0.72, orbit: 12, side: 0.3, ahead: 8, lookH: 0.72, hfov: 65 }, // 2.1 m from the camera to the dog's hindquarters, swung 22° right
  treats: 8,
  treatSpot: (r, i) => ({ x: BELL_SPOTS[i][0], z: BELL_SPOTS[i][1] }),
  collect: {
    noun: 'bells', icon: 'bell', keep: true, radius: 1.25, goalText: 'Deliver the post', optional: true, allText: 'All eight bells rung!',
    make(i, { x, z }) { return makeBellPost(i, x, z); },
    sound: (n) => sound.bell(n),
    onCollect(post) { post.userData.ring(); },
  },
  build(ctx) { return buildFoundry(ctx); },
});

function makeBellPost(i, x, z) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#7a5634', roughness: 0.9 });
  const side = x > 0 ? -1 : 1; // arm reaches over the path
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.7, 0.14), wood); post.position.y = 0.85; g.add(post);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.1), wood); arm.position.set(side * 0.25, 1.65, 0); g.add(arm);
  const pivot = new THREE.Group(); pivot.position.set(side * 0.45, 1.6, 0); g.add(pivot);
  const bell = smallBell(brassMat || (brassMat = new THREE.MeshStandardMaterial({ color: '#d4a23e', metalness: 0.75, roughness: 0.32, emissive: '#2a1a00' })));
  bell.position.y = -0.34; pivot.add(bell);
  const glow = new THREE.PointLight('#ffc860', 0, 4); glow.position.set(side * 0.45, 1.3, 0); g.add(glow);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.position.set(x, groundH(x, z), z);
  let swing = 0, t0 = -1;
  g.userData.ring = () => { swing = 1; t0 = performance.now(); };
  g.userData.tick = (t, dt) => {
    if (swing > 0) { swing = Math.max(0, swing - dt * 0.35); pivot.rotation.x = Math.sin(t * 7) * 0.6 * swing; glow.intensity = 3 * swing; }
    bell.material.emissiveIntensity = 1;
  };
  bellPosts.push(g);
  return g;
}
function ringNinth() { ninth?.(); }

function buildFoundry({ scene, terrain, scatter, forest, rnd: Rn, R: renderer, camera, game }) {
  const anim = [], before = new Set(scene.children), blockers = [];
  // metals need something to reflect: a soft room environment at low strength (bells, brass, iron)
  const pm = new THREE.PMREMGenerator(renderer.renderer || renderer.gl || renderer);
  let envMap = null; try { envMap = pm.fromScene(new RoomEnvironment(), 0.04).texture; } catch (e) { console.warn('env', e); }
  const metal = (m, k = 0.6) => { if (envMap) { m.envMap = envMap; m.envMapIntensity = k; } return m; };
  // warm bounce light from the right so the arcade's inner face reads sunlit like the painting
  const fill = new THREE.DirectionalLight('#ffd9b0', 0.45); fill.position.set(-20, 12, -6); scene.add(fill);
  const wood = addDetail(new THREE.MeshStandardMaterial({ color: '#8a6440', roughness: 0.95 }), TEX.boulder, { scale: 0.8, strength: 0.5 });
  const darkWood = new THREE.MeshStandardMaterial({ color: '#5d4630', roughness: 0.95 });
  const iron = metal(new THREE.MeshStandardMaterial({ color: '#5b6b5f', roughness: 0.55, metalness: 0.5 }), 0.5);
  const rope = new THREE.MeshStandardMaterial({ color: '#9a7a4c', roughness: 1 });
  const stone = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 1 }); stoneTex.repeat.set(1, 1);
  const brick = new THREE.MeshStandardMaterial({ map: brickTex(), roughness: 0.95 });
  brick.map.wrapS = brick.map.wrapT = THREE.RepeatWrapping; brick.map.repeat.set(0.55, 0.55);

  // riverbed with gold caustics under clear turquoise water
  const bed = terrain({
    w: 70, d: 120, cx: -3, cz: 30, seg: 1, height: (x, z) => Math.min(groundH(x, z), 0.2), material: makeRiverbedMaterial(new THREE.Color('#ffffff')), detail: TEX.riverbed,
    color: (x, z, y) => new THREE.Color(y > -0.6 ? '#b59a6a' : '#6f7f5e').lerp(new THREE.Color('#9b8a62'), 0.5 + 0.5 * Math.sin(x * 1.3 + z * 0.8) * 0.5),
  });
  anim.push((t) => (bed.material.userData.uniforms.uTime.value = t));

  // ---- causeway deck (flagstones) with block sides ----
  const deckLen = Z1 - Z0;
  const deckMat = addDetail(new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.95 }), TEX.boulder, { scale: 0.7, strength: 0.35 });
  const sideMat = new THREE.MeshStandardMaterial({ map: stoneTex.clone(), roughness: 1 }); sideMat.map.repeat.set(1, deckLen / 2); sideMat.map.needsUpdate = true;
  for (const [a, b] of [[Z0, GAP[0]], [GAP[1], Z1]]) { // two stretches either side of the break
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(3.2, b - a).rotateX(-Math.PI / 2), deckMat);
    deck.position.set(0, DECK + 0.002, (a + b) / 2); deck.receiveShadow = true; scene.add(deck);
    for (const s of [-1, 1]) { const side = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2, b - a), sideMat); side.position.set(s * 1.6, DECK - 1, (a + b) / 2); side.receiveShadow = true; scene.add(side); }
    const end = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2, 0.4), sideMat); end.position.set(0, DECK - 1, a === Z0 ? b - 0.2 : a + 0.2); scene.add(end); // broken face
  }
  for (let i = 0; i < 5; i++) { // fallen slabs in the water below the break
    const sl = new THREE.Mesh(new THREE.BoxGeometry(0.9 + Math.random() * 0.6, 0.25, 0.7 + Math.random() * 0.4), stone);
    sl.position.set((Math.random() - 0.5) * 2.4, -0.9 + Math.random() * 0.5, GAP[0] + 0.4 + Math.random() * 2.2); sl.rotation.set(Math.random() - 0.5, Math.random() * 3, Math.random() - 0.5); sl.castShadow = true; scene.add(sl);
  }
  // dock + far landing
  const dock = new THREE.Mesh(new THREE.BoxGeometry(15 + DOCK_X, 2, 25), new THREE.MeshStandardMaterial({ map: flagTex.clone(), roughness: 0.95 }));
  dock.material.map.repeat.set(4, 7); dock.material.map.needsUpdate = true; dock.position.set((DOCK_X - 15) / 2, DECK - 1, 36.5); dock.receiveShadow = true; scene.add(dock);
  const landing = new THREE.Mesh(new THREE.BoxGeometry(14, 2, 10), dock.material); landing.position.set(0, DECK - 1, 69); landing.receiveShadow = true; scene.add(landing);
  // stone steps into the water
  for (const [a, b] of RAMPS) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.3, b - a), stone); const ax = 1.6 + 0.225 + k * 0.45;
    st.position.set(s * ax, groundH(s * ax, (a + b) / 2) - 0.15, (a + b) / 2); st.receiveShadow = true; scene.add(st);
  }

  // ---- bollards + sagging ropes ----
  const bollardGeo = new THREE.BoxGeometry(0.36, 1.0, 0.36, 1, 3, 1);
  { const P = bollardGeo.attributes.position; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) * (1 + (Math.random() - 0.5) * 0.12), P.getY(i), P.getZ(i) * (1 + (Math.random() - 0.5) * 0.12)); bollardGeo.computeVertexNormals(); }
  const posts = [];
  for (const s of [-1, 1]) for (let z = Z0 + 2; z < 64; z += 3.6) {
    if (z > GAP[0] - 1.2 && z < GAP[1] + 1.2) continue;  // no posts at the break
    if (s < 0 && z > GANG.z0 - 1.2 && z < GANG.z1 + 1.2) continue; // gangway opening
    if (RAMPS.some(([a, b]) => z > a - 1 && z < b + 1)) continue;
    posts.push(new THREE.Vector3(s * 1.45, DECK + 0.5, z));
  }
  scatter(bollardGeo, stone, posts.length, (i) => ({ p: posts[i], rot: new THREE.Euler(0, (Math.random() - 0.5) * 0.2, 0) }), { cast: true });
  scatter(new THREE.TorusGeometry(0.055, 0.016, 6, 12), new THREE.MeshStandardMaterial({ color: '#6a4a32', roughness: 0.7, metalness: 0.3 }), posts.length * 2, (i) => {
    const p = posts[i >> 1], d = i & 1 ? 1 : -1; return { p: p.clone().add(new THREE.Vector3(0, 0.25, d * 0.19)), rot: new THREE.Euler(0, 0, 0) };
  });
  for (let i = 0; i < posts.length - 1; i++) {
    const a = posts[i], b = posts[i + 1];
    if (Math.sign(a.x) !== Math.sign(b.x) || b.z - a.z > 4) continue;
    scene.add(ropeBetween(a.clone().add(new THREE.Vector3(0, 0.25, 0.19)), b.clone().add(new THREE.Vector3(0, 0.25, -0.19)), 0.32, rope));
  }

  // ---- grass, poppies and small white flowers along the causeway edges and dock ----
  const edge = () => { const s = Math.random() < 0.5 ? -1 : 1, z = Z0 + Math.random() * (64 - Z0); return new THREE.Vector3(s * (1.05 + Math.random() * 0.5), DECK, z); };
  scatter(grassTuftGeometry({ blades: 14, width: 0.05, spread: 0.7, seed: 9 }), swayMaterial({ strength: 0.1 }), 700, () => {
    const k = 0.22 + Math.random() * 0.3; return { p: edge(), s: new THREE.Vector3(k * 1.5, k, k * 1.5), c: new THREE.Color(pick(['#a3a154', '#93a04a', '#b8b062', '#7f9440'])) };
  });
  const flowers = []; for (let i = 0; i < 520; i++) { const p = edge(); flowers.push({ p: p.setY(DECK + 0.1 + Math.random() * 0.22), poppy: Math.random() < 0.6 }); }
  scatter(new THREE.CylinderGeometry(0.006, 0.008, 1, 4).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: '#5f7d2e' }), flowers.length, (i) => ({ p: flowers[i].p, s: new THREE.Vector3(1, flowers[i].p.y - DECK, 1) }));
  scatter(new THREE.SphereGeometry(1, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1), new THREE.MeshStandardMaterial({ roughness: 0.7, emissive: '#3a1400', side: THREE.DoubleSide }), flowers.length,
    (i) => ({ p: flowers[i].p, s: flowers[i].poppy ? 0.065 : 0.035, rot: new THREE.Euler(Math.PI, Math.random() * 6, 0), c: new THREE.Color(flowers[i].poppy ? pick(['#f2622a', '#f47a2e', '#e8501f']) : '#f7f2e6') }));

  // ---- brick arcade on the left: bays with arches, glazing behind, waterwheels + falls in two bays ----
  const BAY = 7, H = 12;
  for (let z = Z0; z < Z1; z += BAY) {
    const sh = new THREE.Shape(); sh.moveTo(-BAY / 2, 0); sh.lineTo(BAY / 2, 0); sh.lineTo(BAY / 2, H); sh.lineTo(-BAY / 2, H); sh.lineTo(-BAY / 2, 0);
    const hole = new THREE.Path(), aw = 2.55, ah = 6.2; hole.moveTo(-aw, 0.3); hole.lineTo(aw, 0.3); hole.lineTo(aw, ah); hole.absarc(0, ah, aw, 0, Math.PI, false); hole.lineTo(-aw, 0.3);
    sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 1.4, bevelEnabled: false }); g.rotateY(-Math.PI / 2);
    const m = new THREE.Mesh(g, brick); m.position.set(WALL_X + 1.4, -1.2, z + BAY / 2); m.castShadow = m.receiveShadow = true; scene.add(m); blockers.push(m);
    // stone imposts + keystone
    const imp = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 0.5), stone); imp.position.set(WALL_X + 0.35, ah - 1.2, z + BAY / 2 - aw); scene.add(imp);
    const imp2 = imp.clone(); imp2.position.z = z + BAY / 2 + aw; scene.add(imp2);
    const key = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.8, 0.55), stone); key.position.set(WALL_X + 0.4, ah + aw - 1.0, z + BAY / 2); scene.add(key);
    // glazing behind the arch
    const win = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 9).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: windowTex, fog: true }));
    win.position.set(WALL_X + 3.2, 3.3, z + BAY / 2); scene.add(win);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2f8f8a', roughness: 0.2 }));
    floor.position.set(WALL_X + 1.7, -0.02, z + BAY / 2); scene.add(floor);
  }
  // stone plinth / ledge along the wall base
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.6, deckLen), stone); plinth.position.set(WALL_X - 0.9, -0.55, (Z0 + Z1) / 2); plinth.receiveShadow = true; scene.add(plinth);

  // waterwheels in two bays + falls from flumes above them
  const wheels = [];
  for (const [z, r] of [[Z0 + BAY * 2.5, 2.4], [Z0 + BAY * 4.5, 2.2]]) {
    const w = wheel({ radius: r, width: 1.2, wood, iron }); w.userData.dynamic = true; w.position.set(WALL_X + 0.75, r - 0.6, z); scene.add(w); wheels.push(w);
    const flume = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 2.4), darkWood); flume.position.set(WALL_X + 0.75, 2 * r - 0.1, z - 1.1); scene.add(flume);
    const fallMat = new THREE.MeshBasicMaterial({ map: streakTex.clone(), transparent: true, depthWrite: false, opacity: 0.9, side: THREE.DoubleSide });
    fallMat.map.wrapS = fallMat.map.wrapT = THREE.RepeatWrapping; fallMat.map.needsUpdate = true;
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 2 * r - 0.3).rotateY(Math.PI / 2), fallMat);
    fall.userData.dynamic = true; fall.position.set(WALL_X + 0.75, r - 0.25, z - 2.25); fall.renderOrder = 4; scene.add(fall);
    const foam = new THREE.Mesh(new THREE.CircleGeometry(1.3, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }));
    foam.userData.dynamic = true; foam.position.set(WALL_X + 0.4, 0.03, z - 2.2); foam.renderOrder = 4; scene.add(foam);
    const mist = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture((g, s) => { const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); grd.addColorStop(0, 'rgba(255,255,255,0.5)'); grd.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = grd; g.fillRect(0, 0, s, s); }, 64), transparent: true, depthWrite: false }));
    mist.position.set(WALL_X - 0.2, 0.6, z - 2.2); mist.scale.set(3, 1.8, 1); scene.add(mist);
    anim.push((t, dt) => { w.rotation.x -= dt * 0.35; fallMat.map.offset.y = (t * 1.6) % 1; foam.material.opacity = 0.42 + Math.sin(t * 9) * 0.08; foam.scale.setScalar(1 + Math.sin(t * 6) * 0.04); });
  }

  // ---- iron + glass vault over everything: ribs, purlins, glazing. Mullions cast the gridded light on the path ----
  const vault = new THREE.Group(); scene.add(vault);
  const arc = (k) => { const a = Math.PI * k; return new THREE.Vector3(THREE.MathUtils.lerp(WALL_X - 0.5, -17, (1 - Math.cos(a)) / 2), H - 1.2 + Math.sin(a) * 8, 0); };
  const ribPts = []; for (let i = 0; i <= 24; i++) ribPts.push(arc(i / 24));
  const ribGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 40, 0.14, 5);
  for (let z = Z0; z <= Z1; z += 3.5) { const r = new THREE.Mesh(ribGeo, iron); r.position.z = z; r.castShadow = true; vault.add(r); }
  for (let k = 0.04; k < 1; k += 0.08) { // purlins along z
    const p = arc(k), pur = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, deckLen, 4).rotateX(Math.PI / 2), iron);
    pur.position.set(p.x, p.y, (Z0 + Z1) / 2); pur.castShadow = false; vault.add(pur); // long purlins would stripe the whole causeway
  }
  // glazing: a faint glass skin (no shadow)
  const skinPts = []; for (let i = 0; i <= 24; i++) { const p = arc(i / 24); skinPts.push(new THREE.Vector2(p.x, p.y)); }
  const skin = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 24, 1), new THREE.MeshStandardMaterial({ color: '#d8f0f2', transparent: true, opacity: 0.12, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
  { const P = skin.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const c = i % 25, row = Math.floor(i / 25), p = skinPts[c]; P.setXYZ(i, p.x, p.y + 0.15, row ? Z1 : Z0); } skin.geometry.computeVertexNormals(); }
  vault.add(skin);
  // fine glazing bars: alpha-tested so only the bars draw and cast (the gridded light on the causeway)
  const mullTex = tex((g, sz) => { g.clearRect(0, 0, sz, sz); g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { g.fillRect(i * sz / 4, 0, 5, sz); g.fillRect(0, i * sz / 4, sz, 4); } }, 256);
  mullTex.wrapS = mullTex.wrapT = THREE.RepeatWrapping; mullTex.repeat.set(10, deckLen / 3.5);
  const bars = new THREE.Mesh(skin.geometry.clone(), new THREE.MeshStandardMaterial({ color: '#4e5d52', alphaMap: mullTex, alphaTest: 0.5, side: THREE.DoubleSide, metalness: 0.4, roughness: 0.6 }));
  { const uv = bars.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (i % 25) / 24, Math.floor(i / 25)); }
  bars.castShadow = true; vault.add(bars);
  // shadow pass: honour the alpha map so only the bars cast (otherwise the whole vault is one solid shadow)
  bars.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: mullTex, alphaTest: 0.5, side: THREE.DoubleSide });
  // vine canopy growing over the glass: alpha-cut leaf clusters, seen from below and casting the leafy dapple
  const vineTex = tex((g, sz) => {
    g.clearRect(0, 0, sz, sz);
    for (let c = 0; c < 15; c++) { // clusters of leaves, denser in some patches than others
      const cx = Math.random() * sz, cy = Math.random() * sz, r = sz * (0.04 + Math.random() * 0.1);
      for (let i = 0; i < 40; i++) {
        const a = Math.random() * 6.28, d = Math.random() * r, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, k = sz * (0.012 + Math.random() * 0.016);
        g.fillStyle = pick(['#6f9a32', '#8db83c', '#5a8a2a', '#a9c94a', '#4c7a26']);
        g.beginPath(); g.ellipse(x, y, k, k * 0.65, Math.random() * 3, 0, 6.28); g.fill();
      }
    }
  }, 512);
  vineTex.wrapS = vineTex.wrapT = THREE.RepeatWrapping; vineTex.repeat.set(3, deckLen / 9);
  const vines = new THREE.Mesh(skin.geometry.clone(), new THREE.MeshStandardMaterial({ map: vineTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }));
  { const uv = vines.geometry.attributes.uv, P = vines.geometry.attributes.position; for (let i = 0; i < uv.count; i++) { uv.setXY(i, (i % 25) / 24, Math.floor(i / 25)); P.setY(i, P.getY(i) - 0.35); } }
  vines.castShadow = true; vines.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: vineTex, alphaTest: 0.5, side: THREE.DoubleSide });
  vault.add(vines);

  // ivy along the ribs and the arcade top, wisteria hanging from the arches (their leaves add to the dapple)
  const leafGeo = new THREE.PlaneGeometry(0.16, 0.13);
  const ivy = [];
  for (let z = Z0; z <= Z1; z += 3.5) for (let i = 0; i < 26; i++) { const k = Math.random() * 0.55; if (Math.random() < 0.55) ivy.push(arc(k).add(new THREE.Vector3((Math.random() - 0.5) * 0.6, -0.2 - Math.random() * 0.5, z + (Math.random() - 0.5) * 0.8))); }
  for (let i = 0; i < 2600; i++) { // clumps over the arch crowns + strands trailing down the piers
    const bay = Z0 + Math.floor(Math.random() * (deckLen / BAY)) * BAY, strand = Math.random() < 0.35;
    const z = strand ? bay + (Math.random() < 0.5 ? 0.2 : BAY - 0.2) + (Math.random() - 0.5) * 0.5 : bay + BAY / 2 + (Math.random() - 0.5) * 6.5;
    const y = strand ? 2 + Math.random() * 9 : 7.6 + Math.random() * 3.2 - Math.abs(z - bay - BAY / 2) * 0.25;
    ivy.push(new THREE.Vector3(WALL_X - 0.08 - Math.random() * 0.25, y, z));
  }
  const ivyMesh = scatter(leafGeo, swayMaterial({ strength: 0.04 }), ivy.length, (i) => ({ p: ivy[i], s: 0.8 + Math.random() * 0.9, rot: new THREE.Euler(Math.random() * 3, Math.random() * 3, Math.random() * 3), c: new THREE.Color(pick(['#7aa232', '#9dbd3f', '#5f8a2c', '#b5c94f', '#4f7a28'])) }), { cast: true });
  ivyMesh.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Array(leafGeo.attributes.position.count * 3).fill(1), 3));
  const wis = [];
  for (let z = Z0; z < Z1; z += BAY) for (let i = 0; i < 16; i++) if (z < 30 || Math.random() < 0.4) { const dz = (Math.random() - 0.5) * 5; wis.push(new THREE.Vector3(WALL_X - 0.15 - Math.random() * 0.3, 8.2 + Math.random() * 1.2 - Math.abs(dz) * 0.35, z + BAY / 2 + dz)); }
  const wisGeo = new THREE.ConeGeometry(0.16, 0.9, 6, 3).rotateX(Math.PI).translate(0, -0.45, 0);
  { const P = wisGeo.attributes.position, col = []; for (let i = 0; i < P.count; i++) { const k = -P.getY(i) / 0.9; col.push(0.75 + 0.25 * k, 0.65 + 0.3 * k, 1); } wisGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); }
  scatter(wisGeo, swayMaterial({ strength: -0.15 }), wis.length, (i) => ({ p: wis[i], s: new THREE.Vector3(0.8, 0.6 + Math.random() * 0.7, 0.8), c: new THREE.Color(pick(['#c9a6f0', '#d8b8f5', '#b693e3'])) }), { cast: true });

  // ---- the great bell in its timber frame (dock, right) ----
  const fx = FRAME.x, fz = FRAME.z, top = 14.5;
  for (const dz of [-3.6, 3.6]) {
    for (const sx of [-1, 1]) { // bases at ±2.6, tops at ±1.0
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.7, top + 0.6, 0.7), wood);
      leg.position.set(fx + sx * 1.8, top / 2 + DECK, fz + dz); leg.rotation.z = sx * 0.106; leg.castShadow = leg.receiveShadow = true; scene.add(leg); blockers.push(leg);
    }
    const brace = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.45, 0.45), wood); brace.position.set(fx, 4.2, fz + dz); brace.castShadow = true; scene.add(brace);
    if (dz > 0) for (const s of [-1, 1]) { const x = new THREE.Mesh(new THREE.BoxGeometry(0.3, 6.8, 0.3), darkWood); x.position.set(fx, 7.5, fz + dz); x.rotation.z = s * 0.6; x.castShadow = true; scene.add(x); }
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.1, 8.8), wood); beam.position.set(fx, top + DECK, fz); beam.castShadow = true; scene.add(beam);
  for (const dz of [-3.6, -1.2, 1.2, 3.6]) { const br = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.5, 0.18), iron); br.position.set(fx, top + DECK, fz + dz); scene.add(br); }
  const pivot = new THREE.Group(); pivot.userData.dynamic = true; pivot.position.set(fx, top + DECK - 0.5, fz); scene.add(pivot);
  for (let i = 0; i < 5; i++) { const link = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 6, 12), iron); link.position.y = -0.3 - i * 0.36; link.rotation.y = i % 2 ? Math.PI / 2 : 0; link.castShadow = true; pivot.add(link); }
  const prof = [[0, 0], [0.55, 0], [0.75, -0.15], [0.95, -0.6], [1.05, -1.4], [1.2, -2.4], [1.55, -3.3], [2.2, -4.1], [2.75, -4.55], [2.85, -4.75], [2.7, -4.78], [2.5, -4.6], [0, -4.6]];
  const bellGeo = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 48); // bottom->top = outward normals
  const bellMat = metal(new THREE.MeshStandardMaterial({ map: bellTex, emissiveMap: crackTex, emissive: '#ffb640', emissiveIntensity: 0.5, metalness: 0.15, roughness: 0.4 }), 0.55);
  const great = new THREE.Mesh(bellGeo, bellMat); great.position.y = -2.0; great.scale.setScalar(1.25); great.castShadow = great.receiveShadow = true; pivot.add(great);
  const inner = new THREE.Mesh(new THREE.LatheGeometry(prof.slice(0, 10).map(([x, y]) => new THREE.Vector2(x * 0.92, y)).reverse(), 40), new THREE.MeshStandardMaterial({ color: '#253430', side: THREE.BackSide })); inner.position.y = -2.0; inner.scale.setScalar(1.25); pivot.add(inner);
  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.14, 8, 16), bellMat); crown.position.y = -2.05; crown.rotation.y = Math.PI / 2; pivot.add(crown);
  // winch wheel + rope at the frame foot
  const winch = wheel({ radius: 1.3, width: 0.5, spokes: 8, paddles: false, wood, iron }); winch.userData.dynamic = true; winch.position.set(fx + 3.2, DECK + 1.35, fz - 5.5); winch.rotation.y = 0.3; scene.add(winch);
  scene.add(ropeBetween(new THREE.Vector3(fx + 3.0, DECK + 2.2, fz - 5.3), new THREE.Vector3(fx, top - 1, fz - 3), -0.1, rope, 0.045));
  // a row of cast bells on stands by the workshop
  for (let i = 0; i < 5; i++) { const b = smallBell(new THREE.MeshStandardMaterial({ color: pick(['#a37b3d', '#6d9a84', '#b88a42']), metalness: 0.6, roughness: 0.4 })); b.scale.setScalar(2 + i * 0.5); b.position.set(-3.4 - i * 1.4, DECK, 38 + i * 0.4); scene.add(b); }

  const bellLight = new THREE.SpotLight('#ffe8c0', 10, 30, 0.45, 0.6, 1.2); bellLight.position.set(fx + 6, 7, fz - 12); bellLight.target.position.set(fx, top - 6, fz); scene.add(bellLight, bellLight.target);
  let toll = -1;
  ninth = () => { toll = 0; sound.greatBell(); };
  anim.push((t, dt) => {
    let a = Math.sin(t * 0.35) * 0.012; // breathes even at rest
    if (toll >= 0) { toll += dt; a += Math.sin(toll * 2.0) * 0.09 * Math.exp(-toll * 0.18); bellMat.emissiveIntensity = 0.35 + 1.6 * Math.exp(-toll * 0.25) * (0.6 + 0.4 * Math.sin(toll * 6)); }
    pivot.rotation.x = a;
    winch.rotation.x = toll >= 0 ? -toll * 0.8 : 0;
  });

  // ---- workshop: timber-framed, lit from inside ----
  const ws = new THREE.Group(); ws.position.set(-10.5, DECK, 43.5); scene.add(ws);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(6, 3.6, 7), new THREE.MeshStandardMaterial({ color: '#a27a52', roughness: 0.95 })); wall.position.y = 1.8; ws.add(wall); blockers.push(wall);
  const roofG = new THREE.CylinderGeometry(0.01, 4.6, 2.6, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 1.6);
  const roof = new THREE.Mesh(roofG, new THREE.MeshStandardMaterial({ color: '#6b4a33', roughness: 0.9 })); roof.position.y = 4.9; ws.add(roof);
  for (const x of [-3.02, 3.02]) for (const z of [-3.52, -1.2, 1.2, 3.52]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.7, 0.22), darkWood); b.position.set(x, 1.85, z); ws.add(b); }
  const glowMat = new THREE.MeshBasicMaterial({ map: tex((g, s) => { const grd = g.createLinearGradient(0, s, 0, 0); grd.addColorStop(0, '#ffcf7a'); grd.addColorStop(1, '#ff9d3e'); g.fillStyle = grd; g.fillRect(0, 0, s, s); g.strokeStyle = '#4a3020'; g.lineWidth = 8; for (let x = 0; x <= s; x += s / 4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, s); g.stroke(); } for (let y = 0; y <= s; y += s / 3) { g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke(); } }, 128), toneMapped: false });
  for (const z of [-2.3, 0, 2.3]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.7).rotateY(Math.PI / 2), glowMat); w.position.set(3.03, 1.9, z); ws.add(w); }
  const door = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.8), glowMat); door.position.set(0, 1.4, -3.52); door.rotation.y = Math.PI; ws.add(door);
  const lamp = new THREE.PointLight('#ffb35a', 6, 12, 1.6); lamp.position.set(3.8, 2.2, 0); ws.add(lamp);
  ws.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });

  // ---- beyond: aqueduct across the far end, hills and a hill town ----
  const aq = new THREE.MeshStandardMaterial({ map: brickTex(0.55), color: '#c9d6cf', roughness: 1 });
  aq.map.wrapS = aq.map.wrapT = THREE.RepeatWrapping; aq.map.repeat.set(0.2, 0.2);
  for (let x = -60; x < 60; x += 6) {
    const sh = new THREE.Shape(); sh.moveTo(-3, 0); sh.lineTo(3, 0); sh.lineTo(3, 11); sh.lineTo(-3, 11); sh.lineTo(-3, 0);
    const hole = new THREE.Path(); hole.moveTo(-2.1, 0.4); hole.lineTo(2.1, 0.4); hole.lineTo(2.1, 6); hole.absarc(0, 6, 2.1, 0, Math.PI, false); hole.lineTo(-2.1, 0.4); sh.holes.push(hole);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 2, bevelEnabled: false }), aq); m.position.set(x + 3, -1, 86); scene.add(m);
  }
  for (let i = 0; i < 160; i++) {
    const a = -0.9 + Math.random() * 1.8, r = 150 + Math.random() * 40;
    forest.blob(Math.sin(a) * r, 6 + Math.random() * 14 + Math.cos(a * 2.5) * 10, Math.cos(a) * r + 20, 8 + Math.random() * 8, new THREE.Color(pick(['#7fa88a', '#8fb28e', '#6e9a82', '#a3c09a'])));
  }
  const townMat = new THREE.MeshStandardMaterial({ color: '#d9d2bd', roughness: 1 }), roofMat = new THREE.MeshStandardMaterial({ color: '#b98f74', roughness: 1 });
  for (let i = 0; i < 16; i++) { const x = -20 + Math.random() * 30, y = 30 + Math.random() * 4, h = 3 + Math.random() * 3; const b = new THREE.Mesh(new THREE.BoxGeometry(3, h, 3), townMat); b.position.set(x, y + h / 2, 178); scene.add(b); const r = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.6, 4).rotateY(Math.PI / 4), roofMat); r.position.set(x, y + h + 0.8, 178); scene.add(r); }
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 16, 10), townMat); tower.position.set(-6, 40, 180); scene.add(tower);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.8, 4, 10), roofMat); spire.position.set(-6, 50, 180); scene.add(spire);

  // bell posts animate; painterly tuning for this sunny, saturated scene
  if (brassMat) metal(brassMat, 1.0);
  anim.push((t, dt) => bellPosts.forEach((b) => b.userData.tick(t, dt)));
  scene.updateMatrixWorld(true); game.blockCamera(...blockers); // keep refs: they still raycast after merging
  buildErrand({ scene, game, stone, wood, darkWood, iron, anim });
  const merged = mergeStatic(scene, before); console.info('foundry: merged static meshes into', merged);
  const u = renderer.painterly.uniforms; if (u.saturation) u.saturation.value = 1.22; if (u.glint) u.glint.value = 1.6;
  return anim;
}

// ---------------- Misty's errand ----------------
function buildErrand({ scene, game, stone, wood, darkWood, iron, anim }) {
  const V = (x, z, y = DECK) => new THREE.Vector3(x, y, z);
  // villagers
  const ada = makeVillager({ name: 'Ada', top: '#3f5e86', apron: '#efe6d2', bottoms: '#2d3346', skirt: true, hair: '#7a4a2a', hat: 'cap', hatColor: '#2d3346', long: true });
  ada.group.position.copy(V(-1.2, -1.4)); ada.group.rotation.y = Math.PI * 0.7; // at the causeway edge, not in the way scene.add(ada.group);
  const tam = makeVillager({ name: 'Old Tam', top: '#8a5a3a', apron: '#5a4332', bottoms: '#4a4038', hair: '#d8d2c4', beard: true, hat: 'cap', hatColor: '#5d4630', height: 0.96 });
  tam.group.position.copy(V(8.3, 8.6, 0.25)); tam.group.rotation.y = -Math.PI / 2; scene.add(tam.group);
  const wren = makeVillager({ name: 'Wren', top: '#a8c09a', apron: '#7a5634', bottoms: '#6b4a33', skirt: true, hair: '#2a1d14', hat: 'kerchief', hatColor: '#d63b22', long: true });
  wren.group.position.copy(V(-4.6, 38.4)); wren.group.rotation.y = Math.PI / 2; scene.add(wren.group);
  [ada, tam, wren].forEach((v) => (v.group.userData.dynamic = true));

  // Ada's red post pillar
  const pillar = new THREE.Group(); pillar.position.copy(V(-1.3, -0.4)); pillar.userData.dynamic = true; scene.add(pillar);
  const red = new THREE.MeshStandardMaterial({ color: '#c8321e', roughness: 0.5 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 1.1, 18), red); body.position.y = 0.55; pillar.add(body);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), red); cap.position.y = 1.1; pillar.add(cap);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.05), new THREE.MeshStandardMaterial({ color: '#1a1410' })); slot.position.set(0, 0.85, -0.25); pillar.add(slot);
  pillar.traverse((o) => o.isMesh && (o.castShadow = true));

  // gangway: a plank deck hinged at the dock edge, raised until Wren lowers it
  const hinge = new THREE.Group(); hinge.position.copy(V(DOCK_X, (GANG.z0 + GANG.z1) / 2, DECK)); hinge.userData.dynamic = true; scene.add(hinge);
  for (let i = 0; i < 6; i++) { const pl = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, 0.25), wood); pl.position.set(1.07, -0.02, -0.66 + i * 0.265); pl.castShadow = pl.receiveShadow = true; hinge.add(pl); }
  for (const z of [-0.78, 0.78]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.1, 0.08), darkWood); rail.position.set(1.07, 0.04, z); hinge.add(rail); }
  let gangA = 1.35, gangTarget = 1.35; // radians up
  // chains from the raised gangway to a post on the dock
  const gpost = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.6, 0.25), darkWood); gpost.position.copy(V(DOCK_X - 0.6, GANG.z0 - 1.1, DECK + 1.3)); scene.add(gpost); game.blockCamera(gpost);

  // signal bell on the causeway by the gangway, with a painted sign
  const sig = V(-1.3, 34.0);
  const spost = new THREE.Group(); spost.position.copy(sig); spost.userData.dynamic = true; scene.add(spost);
  const sp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.16), darkWood); sp.position.y = 1.1; spost.add(sp);
  const sarm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.12), darkWood); sarm.position.set(0.28, 2.1, 0); spost.add(sarm);
  const spiv = new THREE.Group(); spiv.position.set(0.55, 2.04, 0); spost.add(spiv);
  const sbell = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.24, 0], [0.22, 0.05], [0.16, 0.2], [0.1, 0.36], [0.06, 0.42], [0, 0.42]].map(([x, y]) => new THREE.Vector2(x, y)), 20),
    new THREE.MeshStandardMaterial({ color: '#5f9e8a', metalness: 0.3, roughness: 0.45 }));
  sbell.position.y = -0.45; sbell.castShadow = true; spiv.add(sbell);
  const signTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#e9d7b0'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#6b4a33'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 118);
    g.fillStyle = '#5a3a22'; g.font = 'bold 34px serif'; g.textAlign = 'center'; g.fillText('RING FOR', 128, 56); g.fillText('KEEPER', 128, 98);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.3), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.9 })); sign.position.set(0, 1.25, -0.09); sign.rotation.y = Math.PI; spost.add(sign);
  let sigSwing = 0;

  // Bo the ferryman waits at the far landing
  const bo = makeVillager({ name: 'Bo', top: '#2f5d6e', apron: null, bottoms: '#3b3328', hair: '#b07a4a', beard: true, hat: 'straw', hatColor: '#d9b46a', height: 1.04 });
  bo.group.position.copy(V(-3.0, 69.5)); bo.group.rotation.y = Math.PI; bo.group.userData.dynamic = true; scene.add(bo.group);
  const people = [ada, tam, wren, bo];

  // ---- the errands: each recipient's lines hand Misty the next message (one obstacle per errand) ----
  const ERRANDS = [
    { to: tam, item: 'a letter for Old Tam', obj: "Deliver Ada's letter to Old Tam at the waterwheel (swim across)",
      lines: [{ who: 'Old Tam', text: "A letter from Ada? Hah! She says the ninth bell's winch has seized." },
        { who: 'Old Tam', text: "This gear pin needs Bo's oil first. Bo keeps the ferry at the far landing. The causeway's broken past the second bell post, so jump it with Space." }] },
    { to: bo, item: 'a brass gear pin', obj: 'Take the gear pin to Bo the ferryman at the far landing (jump the broken causeway)',
      lines: [{ who: 'Bo', text: 'From Tam? A drop of oil… there. Good as new.' },
        { who: 'Bo', text: "Now get it to Wren at the great bell. Her gangway's up, so you'll have to make some noise." }] },
    { to: wren, item: 'the oiled gear pin', obj: 'Bring the oiled pin to Wren at the great bell',
      lines: [{ who: 'Wren', text: "The pin, oiled and all! Good girl, Misty." },
        { who: 'Wren', text: 'Stand back… there she goes! Quick, run and tell Ada before the ninth bell falls silent!' }] },
    { to: ada, item: 'news: the ninth bell is fixed', obj: 'Run and tell Ada the bell is fixed',
      lines: [{ who: 'Ada', text: 'The ninth bell! I heard it from here. You did it, Misty.' }] },
  ];
  let errand = -1, busy = false, jumpHinted = -1, called = false; const born = performance.now();
  // errand 4 is a race: reach Ada before the ninth bell falls silent (game time, so it is fair at any frame rate)
  const RACE = 25; let race = null, retry = false, retryWait = 0, tollT = 0;
  function startRace() { race = RACE; tollT = 0; ringNinth(); shell.setTimer(race); }
  const near = (v, r) => { const p = game.dog.group.position; return Math.hypot(p.x - v.x, p.z - v.z) < r; };
  const label = () => `Errand ${errand + 1} of ${ERRANDS.length}`;
  function startErrand(i) {
    errand = i; const E = ERRANDS[i];
    shell.setObjective(E.obj, E.item, label()); game.waypoint(E.to.group.position); E.to.setMarker('mail');
  }
  function gangwayHint() { shell.setObjective('The gangway is up. Bark (B) at the signal bell so Wren hears you', ERRANDS[2].item, label()); game.waypoint(sig); }
  shell.setObjective('Collect the post from Ada', null, 'Errand 1 of 4'); game.waypoint(ada.group.position); ada.setMarker('!');

  game.onBark((p) => {
    if (Math.hypot(p.x - sig.x, p.z - sig.z) > 4) return;
    sigSwing = 1; sound.bell(1, 1.6);
    if (gangwayDown) return;
    if (errand === 2) {
      wren.wave(); wren.talk(3); called = true;
      shell.say([{ who: 'Wren', text: "Who's that barking over there?… Misty! Hold on, I'll drop the gangway." }]);
      setTimeout(() => { gangTarget = 0; sound.thud(); }, 1200);
      startErrand(2);
    } else shell.say([{ who: 'Wren', text: 'Nothing for me yet, pup? Off you go, then!' }]);
  });

  game.onTick((dt, t) => {
    const dp = game.dog.group.position;
    people.forEach((v) => v.update(dt, t, dp));
    // gangway animation; it becomes walkable once it is flat
    gangA = THREE.MathUtils.lerp(gangA, gangTarget, 1 - Math.exp(-dt * 2.2)); hinge.rotation.z = gangA;
    if (!gangwayDown && gangTarget === 0 && gangA < 0.05) { gangwayDown = true; sound.thud(); }
    sigSwing = Math.max(0, sigSwing - dt * 0.5); spiv.rotation.x = Math.sin(t * 8) * 0.5 * sigSwing;
    if (busy || errand >= ERRANDS.length) return;
    if (errand === -1) { // Ada hands over the first letter
      if (performance.now() - born > 4200 || near(ada.group.position, 2.2)) {
        busy = true; ada.talk(6); ada.setMarker(null); game.waypoint(null);
        shell.say([
          { who: 'Ada', text: "Misty! Thank goodness you're here. This letter must reach Old Tam at the waterwheel today." },
          { who: 'Ada', text: 'His ledge is across the water. Swim over and climb the stone steps by the wheel.' },
          { who: 'Misty', text: 'Woof!' },
        ], () => { busy = false; startErrand(0); });
      }
      return;
    }
    const E = ERRANDS[errand];
    if (errand === 2 && !gangwayDown && !called && dp.x > -1.7 && dp.z > 31 && dp.z < 40 && dp.y > 0) { called = true; gangwayHint(); }
    if (race !== null) {
      race -= dt; tollT += dt; shell.setTimer(race);
      if (tollT > 9.6) { tollT = 0; ringNinth(); }   // keep tolling while the clock runs
      if (race <= 0) {                                 // too slow: the bell falls silent; back to Wren to try again
        race = null; retry = true; retryWait = 2.5; shell.setTimer(null); // let the failure read before a retry can start
        shell.say([{ who: 'Wren', text: "She's gone quiet! Come back, Misty, and I'll ring her again." }]);
        shell.setObjective('Too slow! Go back to Wren and try again', ERRANDS[3].item, label()); game.waypoint(wren.group.position); ada.setMarker(null);
      }
    }
    if (retry) retryWait = Math.max(0, retryWait - dt);
    if (retry && retryWait === 0 && near(wren.group.position, 1.9)) {
      retry = false; wren.talk(2); shell.say([{ who: 'Wren', text: 'Here goes… run!' }]);
      startErrand(3); startRace();
    }
    if (retry) return;
    // jump hint as Misty nears the break, from either side
    if ((errand === 1 || errand === 3) && jumpHinted !== errand && Math.abs(dp.x) < 1.6
      && (errand === 1 ? dp.z > GAP[0] - 5 && dp.z < GAP[0] : dp.z < GAP[1] + 5 && dp.z > GAP[1])) {
      jumpHinted = errand; shell.toast('The causeway is broken. Press Space to jump!', 3200);
    }
    if (near(E.to.group.position, 1.9)) {
      busy = true; E.to.talk(6); E.to.setMarker(null); sound.click(); game.waypoint(null);
      shell.say(E.lines, () => {
        busy = false;
        if (errand === 2) { startErrand(3); startRace(); return; }
        if (errand === ERRANDS.length - 1) {
          race = null; shell.setTimer(null);
          shell.setObjective(null); errand = ERRANDS.length; busy = true;
          shell.complete('Message delivered!', 'Four errands, one good dog. The ninth bell rings across the foundry again.');
          return;
        }
        startErrand(errand + 1);
      });
    }
  });
}
