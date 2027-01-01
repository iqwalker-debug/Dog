// More to do in a level: named places, treasures to dig up, leaf piles, a flag race and five ducklings to bring home.
// Birds and rabbits (critters.js) come back, so there is something to do after the rest is finished.
// A level opts in with `places: [{ name, x, z, r }]` and `things: { digs, piles, race: { gates, time }, flock: { home, at }, birds, rabbits }`, spots as { x, z }.
// What is finished stays finished (its own save, not rolled back by a checkpoint); only Start over clears it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint, lathe } from './marks.js';
import { matte } from './textures.js';
import { FIGHT } from './combat.js';
import { arrow } from './scent.js';
import { createCritters } from './critters.js';

/** The numbers to tune. Seconds and metres. */
export const THINGS = {
  see: 45,                          // nothing is drawn further away
  dig: 1.2, digAt: 1.1, hold: 1.6,  // time to stand still, how near, how long the find is held up
  scatter: 2.5, back: 30,           // speed that scatters a pile, how far away the dog must go before it is whole again
  gate: 2, lost: 22,                // a gate counts within `gate`; further than `lost` from the course ends the race
  touch: 1.7, home: 4.5, row: 0.9, gap: 0.5, // a duckling follows after a touch; near the mother they go to her; first one behind the dog, then each next one
};
const N = 256, STEP = 0.15; // the dog's own way, N points STEP apart: ducklings walk only there, so they never stand where a dog cannot
const { lerp } = THREE.MathUtils, ball = (r, n = 12) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));

// ---- models: vertex colors, one material ----
const FINDS = [
  ['Golden bone', () => [new THREE.CylinderGeometry(0.04, 0.04, 0.24, 10).rotateZ(Math.PI / 2), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => ball(0.055).translate(a * 0.12, b * 0.042, 0)))].map((g) => paint(g, '#ffc21a'))],
  ['Old boot', () => [paint(lathe([[0, 0.05], [0.085, 0.05], [0.08, 0.2], [0.095, 0.3], [0.1, 0.32], [0.08, 0.32], [0.06, 0.2]], 14), '#9a5a2c'), paint(ball(0.09).scale(0.95, 0.75, 1.5).translate(0, 0.09, 0.1), '#8a4d25'), paint(new THREE.BoxGeometry(0.17, 0.035, 0.32).translate(0, 0.02, 0.07), '#3b2a22'), paint(new THREE.TorusGeometry(0.095, 0.014, 6, 16).rotateX(Math.PI / 2).translate(0, 0.3, 0), '#e9d3a4')]],
  ['Tennis ball', () => [paint(ball(0.12, 18), '#d4ef3a'), ...[-1, 1].map((s) => paint(new THREE.TorusGeometry(0.095, 0.009, 6, 24).rotateY(Math.PI / 2).translate(s * 0.075, 0, 0), '#ffffff'))]],
  ['Blue bottle', () => [paint(lathe([[0, 0], [0.08, 0], [0.085, 0.02], [0.085, 0.2], [0.03, 0.28], [0.03, 0.36], [0, 0.36]], 16), '#2f9be8'), paint(new THREE.CylinderGeometry(0.026, 0.026, 0.05, 10).translate(0, 0.375, 0), '#c98d4e'), paint(new THREE.CylinderGeometry(0.087, 0.087, 0.08, 16, 1, true).translate(0, 0.11, 0), '#fff4d6')]],
  ['Toy duck', () => duck('#ffd21f')],
  ['Shiny coin', () => [paint(new THREE.CylinderGeometry(0.13, 0.13, 0.025, 28).rotateX(Math.PI / 2), '#ffcf33'), paint(new THREE.TorusGeometry(0.13, 0.017, 8, 28), '#f2a51a'), paint(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 5).rotateX(Math.PI / 2), '#fff0a0')]],
  ['Red frisbee', () => [paint(lathe([[0, 0.03], [0.12, 0.03], [0.17, 0], [0.18, 0.01], [0.13, 0.045], [0, 0.045]], 28).rotateX(1.1), '#ff3b3b'), paint(new THREE.TorusGeometry(0.08, 0.01, 6, 24).rotateX(Math.PI / 2).translate(0, 0.045, 0).rotateX(1.1), '#ffffff')]],
  ['Lost key', () => [new THREE.TorusGeometry(0.065, 0.02, 8, 20).translate(0, 0.13, 0), new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8).translate(0, -0.03, 0), new THREE.BoxGeometry(0.07, 0.025, 0.02).translate(0.035, -0.12, 0), new THREE.BoxGeometry(0.05, 0.025, 0.02).translate(0.03, -0.075, 0)].map((g) => paint(g, '#cfd9e6'))],
];
function duck(body) { // feet on 0, looks along +z
  const bill = '#ff8a1e', out = [paint(ball(0.13, 14).scale(0.82, 0.7, 1.12).translate(0, 0.13, 0), body), paint(ball(0.085, 14).translate(0, 0.27, 0.09), body), paint(new THREE.ConeGeometry(0.05, 0.12, 8).rotateX(-1.05).translate(0, 0.175, -0.15), body), paint(ball(0.04, 10).scale(1, 0.4, 1.3).translate(0, 0.255, 0.185), bill)];
  for (const s of [-1, 1]) out.push(paint(ball(0.07, 10).scale(0.35, 0.65, 1.2).translate(s * 0.105, 0.145, -0.02), body), paint(ball(0.013, 8).translate(s * 0.05, 0.295, 0.158), '#1b1a22'), paint(new THREE.CylinderGeometry(0.01, 0.01, 0.07, 5).translate(s * 0.045, 0.035, 0), bill), paint(ball(0.032, 8).scale(1, 0.25, 1.4).translate(s * 0.045, 0.008, 0.02), bill));
  return out;
}
function mound(r) {
  const out = [paint(lathe([[0.66, -0.06], [0.56, 0.03], [0.4, 0.13], [0.2, 0.2], [0, 0.215]].reverse(), 18), (y) => new THREE.Color('#6b3f20').lerp(new THREE.Color('#b9783f'), Math.max(0, y) * 4.6))];
  for (let i = 0; i < 16; i++) { const a = r() * 6.28, q = 0.15 + r() * 0.5; out.push(paint(ball(0.03 + r() * 0.04, 6).translate(Math.sin(a) * q, 0.2 * (1 - q / 0.66) + 0.01, Math.cos(a) * q), i % 3 ? '#8a5228' : '#d09a5e')); }
  return out;
}
const LEAF = ['#ffc83d', '#ff9a3c', '#f2643d', '#a9c93a', '#ffb02e', '#6fae35'];
const leaf = () => new THREE.CircleGeometry(0.1, 5).scale(0.62, 1, 1);
function heap(r) {
  const out = [paint(lathe([[0, 0.3], [0.25, 0.26], [0.5, 0.12], [0.68, -0.05]], 14), (y) => new THREE.Color('#b0601f').lerp(new THREE.Color('#f0a030'), Math.max(0, y) * 3))];
  for (let i = 0; i < 110; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 0.82; out.push(paint(leaf().rotateX(-1.57 + (r() - 0.5) * 1.3).rotateZ((r() - 0.5) * 1.1).rotateY(r() * 6.28).translate(Math.sin(a) * q, 0.03 + 0.31 * Math.max(0, 1 - (q / 0.72) ** 2) + r() * 0.05, Math.cos(a) * q), LEAF[(r() * LEAF.length) | 0])); }
  return out;
}
function flags() { // two poles with a pennant each; the way between them stays open, also for the lens
  const out = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) out.push(paint(new THREE.CylinderGeometry(0.035, 0.035, 0.4, 8).translate(s * 1.3, -0.2 + i * 0.4, 0), i % 2 ? '#ff4f5e' : '#ffffff'));
    out.push(paint(ball(0.06, 8).translate(s * 1.3, 1.63, 0), '#ffc21a'), paint(new THREE.CircleGeometry(0.3, 3).scale(1, 0.62, 1).translate(s * 1.3 + 0.17, 1.38, 0), '#ff4f5e'));
  }
  return out;
}
function star() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 12 : 27; g[i ? 'lineTo' : 'moveTo'](32 + Math.sin(a) * r, 32 - Math.cos(a) * r); } g.closePath();
  g.lineJoin = 'round'; for (const [w, c] of [[9, '#12305c'], [4, '#fff']]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(); } g.fillStyle = '#ffc400'; g.fill();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; return map;
}

const CSS = `#place{position:fixed;left:50%;top:25vh;transform:translateX(-50%);padding:7px 34px 9px;max-width:84vw;box-sizing:border-box;background:#fffaf0;color:#17323c;font:900 clamp(21px,6.4vw,34px)/1.1 system-ui;text-align:center;text-wrap:balance;pointer-events:none;opacity:0;clip-path:polygon(0 0,100% 0,calc(100% - 14px) 50%,100% 100%,0 100%,14px 50%)}
#place small{display:block;margin-top:2px;font:700 13px system-ui;color:#0d6e8a} #place.go{animation:place 2.4s cubic-bezier(.2,1.2,.4,1)} body.fight #place{visibility:hidden} body.sign #hint{opacity:0}
@keyframes place{0%{opacity:0;transform:translateX(-50%) scaleX(.3)}12%,82%{opacity:1;transform:translateX(-50%)}100%{opacity:0;transform:translate(-50%,-14px)}}
@media (max-height:500px){#place{top:52vh}}
@media (prefers-reduced-motion:reduce){#place.go{animation:placestill 2.4s} @keyframes placestill{0%,90%{opacity:1}100%{opacity:0}}}`;

/**
 * me: { dog, heading, speed, steering, busy } of the player; inBounds(x, z); marks, combat: may be null; burst(p, o), cue(name, k), toast(text): the level's own.
 * Every frame: update(dt, t) after the dogs have moved. reset(fresh): the dog was put somewhere else; fresh = Start over, everything is to do again.
 */
export function createThings(scene, { id, places = [], digs = [], piles = [], race = null, flock = null, birds = [], rabbits = [], groundH, waterY = null, inBounds, me, buddies, marks, combat, burst, cue, toast, calm, rnd }) {
  const mat = matte({ vertexColors: true, side: THREE.DoubleSide }), key = 'dog-things-' + id, bestKey = 'dog-race-' + id;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), way = { x: 0, z: 0 };
  const floor = (x, z) => Math.max(groundH(x, z), waterY === null ? -1e9 : waterY - 0.03), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), at = (s) => ({ ...s, y: groundH(s.x, s.z), near: false });
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked: it lasts until the page closes */ } };
  const spots = places.map(at), dirt = digs.map(at), leaves = piles.map((s) => ({ ...at(s), full: true, wob: 0 })), gates = (race?.gates || []).map((s) => ({ ...at(s), wob: 0 }));
  gates.forEach((g, i) => { const a = gates[Math.max(0, i - 1)], b = gates[Math.min(gates.length - 1, i + 1)]; g.turn = Math.atan2(b.x - a.x, b.z - a.z); }); // it stands across the way
  const home = flock && at(flock.home), ducks = (flock?.at || []).map((s, i) => { const a = i / flock.at.length * 6.28, x = home.x + Math.sin(a) * 0.85, z = home.z + Math.cos(a) * 0.85, ok = inBounds(x, z); return { at: s, x: s.x, z: s.z, y: 0, yaw: i * 2, st: 'wait', T: 0, long: 1, a: 0, goal: 0, fx: 0, fz: 0, near: false, sx: ok ? x : home.x, sz: ok ? z : home.z }; });

  const wild = createCritters(scene, { birds, rabbits, groundH, waterY, inBounds, me, combat, burst, cue, toast, calm, tagged(n) {
    done.tags = n; save(); const hurt = combat?.on && combat.hearts < FIGHT.hearts; if (hurt) combat.heal(1); else marks?.refill();
    toast(`Tag! 🐇 ${n} ${hurt ? '♥' : '⚡'}`);
  } });
  const flockAll = home ? [home, ...ducks] : []; // the mother first

  // ---- drawing: one call for each kind, only what is near ----
  const mesh = (parts, n, cast = false) => { const m = new THREE.InstancedMesh(mergeGeometries(parts), mat, n); m.castShadow = cast; m.receiveShadow = true; m.count = 0; m.visible = false; m.setColorAt(0, C.set('#fff')); scene.add(m); return m; };
  const dirtM = dirt.length && mesh(mound(rnd), dirt.length), heapM = leaves.length && mesh(heap(rnd), leaves.length), gateM = gates.length && mesh(flags(), gates.length), duckM = home && mesh(duck('#ffffff'), ducks.length + 1, true);
  const FLY = 60, fly = leaves.length ? new THREE.InstancedMesh(leaf(), matte({ side: THREE.DoubleSide }), FLY) : null, bits = Array.from({ length: fly ? FLY : 0 }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, spin: 0 })); let nextBit = 0;
  if (fly) { fly.frustumCulled = false; fly.visible = false; for (let i = 0; i < FLY; i++) fly.setColorAt(i, C.set(LEAF[i % LEAF.length])); scene.add(fly); }
  const hoop = gates.length ? new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.075, 10, 48), new THREE.MeshBasicMaterial({ vertexColors: true })) : null;
  if (hoop) { const pos = hoop.geometry.attributes.position, col = new Float32Array(pos.count * 3); for (let i = 0; i < pos.count; i++) C.set(Math.floor((Math.atan2(pos.getY(i), pos.getX(i)) / 6.283 + 1) * 12) % 2 ? '#ffc21a' : '#fff6d8').toArray(col, i * 3); hoop.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)); hoop.visible = false; scene.add(hoop); }
  const finds = dirt.map((d, i) => { const m = new THREE.Mesh(mergeGeometries(FINDS[i % FINDS.length][1]()), mat); m.visible = false; m.castShadow = true; m.scale.setScalar(1.5); scene.add(m); return m; });
  const signs = dirt.length + flockAll.length, signAt = new Float32Array(signs * 3).fill(-999), sign = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(signAt, 3)), new THREE.PointsMaterial({ size: 0.6, map: signs ? star() : null, alphaTest: 0.5, fog: false })); // a star over everything that is still to find
  sign.frustumCulled = false; sign.visible = false; if (signs) scene.add(sign);
  /** Put the near ones of a list in the mesh. put(item, i) sets P, Q, S and C. */
  function draw(m, list, put) {
    if (!m) return; const p = me.dog.group.position; let n = 0;
    for (let i = 0; i < list.length; i++) if (far(list[i], p) < THINGS.see) { S.setScalar(1); C.setRGB(1, 1, 1); put(list[i], i); m.setMatrixAt(n, M.compose(P, Q, S)); m.setColorAt(n++, C); }
    m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); }
  }
  const putDirt = (d, i) => { P.set(d.x, d.y, d.z); Q.setFromEuler(E.set(0, i * 2.1, 0)); if (done.digs.includes(i)) { S.set(1.1, 0.25, 1.1); C.setRGB(0.6, 0.55, 0.55); } };
  const putHeap = (h, i) => { P.set(h.x, h.y, h.z); Q.setFromEuler(E.set(0, i * 1.7, 0)); if (!h.full) S.set(1.25, 0.12, 1.25); };
  const putGate = (g, i) => { P.set(g.x, g.y, g.z); Q.setFromEuler(E.set(0, g.turn, Math.sin(g.wob * 26) * g.wob * 0.25)); if (!i) S.set(1.15, 1.25, 1.15); if (i !== next) C.setRGB(0.62, 0.66, 0.74); };
  const putDuck = (d, i) => {
    if (!i) { P.set(d.x, floor(d.x, d.z) + Math.max(0, mumHop) * 0.25, d.z); Q.setFromEuler(E.set(0, mumYaw, 0)); S.setScalar(2.4); return; }
    P.set(d.x, d.y, d.z); Q.setFromEuler(E.set(0, d.yaw, d.st === 'wait' || d.st === 'home' ? 0 : Math.sin(clock * 16 + i) * 0.13)); S.setScalar(1.15); C.setRGB(1, 0.78, 0.12);
  };

  // ---- state ----
  let done = { places: [], digs: [], race: false, row: [], home: [], tags: 0 }, best = +read(bestKey) || 0;
  let clock = 0, slow = 0, digT = 0, digSpot = -1, pawT = 0, held = -1, holdT = 0, bannerT = 0, next = 0, raceT = 0, armed = false, head = 0, lx = 0, lz = 0, mumYaw = 0, mumHop = 0, peepT = 0, raced = 0, paw = 0, rowT = 0;
  const tx = new Float32Array(N), tz = new Float32Array(N), back = new Float32Array(52);
  const save = () => store(key, done), racing = () => next > 0;
  const bannerEl = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'place' })), nameEl = document.createTextNode(''), smallEl = document.createElement('small'); bannerEl.append(nameEl, smallEl); bannerEl.setAttribute('role', 'status');
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const signsUp = [], banner = (a, b) => { signsUp.push([a, b]); }; // shown in update, one after the other: not over a fight
  const showBanner = () => { [nameEl.data, smallEl.textContent] = signsUp.shift(); bannerT = 2.4; bannerEl.classList.remove('go'); void bannerEl.offsetWidth; bannerEl.classList.add('go'); };

  // ---- the row of ducklings ----
  const push = (x, z) => { tx[head % N] = x; tz[head % N] = z; head++; lx = x; lz = z; };
  function along(a) { const i = Math.max(Math.max(0, head - N), Math.min(head - 1, Math.floor(a))), j = Math.min(head - 1, i + 1), k = Math.max(0, Math.min(1, a - i)); way.x = lerp(tx[i % N], tx[j % N], k); way.z = lerp(tz[i % N], tz[j % N], k); return way; }
  /** The dog stands somewhere new: a short way behind it, over ground a dog can use, and the row on it. */
  function seed() {
    const p = me.dog.group.position, sn = Math.sin(me.heading), cs = Math.cos(me.heading); let n = 0, x = p.x, z = p.z;
    for (; n < 25; n++) { const u = x - sn * STEP, w = z - cs * STEP; if (!inBounds(u, w) || Math.abs(groundH(u, w) - groundH(x, z)) > STEP * 1.2) break; back[n * 2] = x = u; back[n * 2 + 1] = z = w; }
    for (const d of ducks) if (d.st === 'go' || d.st === 'in') { d.st = 'home'; d.x = d.sx; d.z = d.sz; } // the way they were on is gone
    head = 0; while (n-- > 0) push(back[n * 2], back[n * 2 + 1]); push(p.x, p.z);
    done.row.forEach((i, k) => { const d = ducks[i]; d.st = 'row'; d.a = Math.max(0, head - 1 - (THINGS.row + k * THINGS.gap) / STEP); });
  }
  function goIn(d) { d.st = 'in'; d.T = 0; d.fx = d.x; d.fz = d.z; d.long = Math.max(0.3, Math.hypot(d.sx - d.x, d.sz - d.z) / 2.4); }
  function moveDuck(d, i, dt, p) {
    const ox = d.x, oz = d.z; let hop = 0;
    if ((d.st === 'wait' || d.st === 'home') && far(d, p) > 12 && d.gx === ox && d.gz === oz) return;
    if (d.st === 'wait') {
      const l = far(d, p); if (l < 8) d.yaw = Math.atan2(p.x - d.x, p.z - d.z);
      if (l < 8 && !calm.matches) hop = Math.max(0, Math.sin(clock * 5 + i)) * 0.05;
      if (l < THINGS.touch) { done.row.push(i); save(); d.st = 'join'; d.T = 0; d.fx = d.x; d.fz = d.z; d.a = Math.max(0, head - 1 - (THINGS.row + (done.row.length - 1) * THINGS.gap) / STEP); cue('peep', 1); burst(d, { n: 8, color: '#ffe14a', speed: 0.8, up: 2 }); toast(done.row.length === 1 ? 'It follows you! 🐥' : `${done.row.length} ducklings follow you`); }
    }
    if (d.st === 'join') { d.T += dt / 0.45; const k = Math.min(1, d.T), w = along(d.a); d.x = lerp(d.fx, w.x, k); d.z = lerp(d.fz, w.z, k); hop = Math.sin(k * Math.PI) * 0.45; if (k >= 1) d.st = 'row'; }
    else if (d.st === 'row' || d.st === 'go') {
      const to = d.st === 'go' ? d.goal : head - 1 - (THINGS.row + done.row.indexOf(i) * THINGS.gap) / STEP; if (to > d.a) d.a = Math.max(d.a + Math.min(to - d.a, 10 * dt / STEP), head - N);
      const w = along(d.a); d.x = w.x; d.z = w.z;
      if (d.st === 'go' && d.a >= d.goal - 0.01) goIn(d);
    } else if (d.st === 'in') { // the last steps, to its place beside the mother
      d.T += dt / d.long; const k = Math.min(1, d.T); d.x = lerp(d.fx, d.sx, k); d.z = lerp(d.fz, d.sz, k);
      if (k >= 1) { d.st = 'home'; const n = count(), all = n === ducks.length; mumHop = 1; cue(all ? 'win' : 'peep', 1); burst(d, { n: 12, color: '#ffe14a', speed: 1, up: 2.2 }); toast(all ? 'All ducklings are home! 🐥' : `Home! ${n}/${ducks.length}`); }
    } else if (d.st === 'home') { d.yaw += Math.atan2(Math.sin(mumYaw - d.yaw), Math.cos(mumYaw - d.yaw)) * Math.min(1, dt * 3); if (far(d, p) < 2.5 && !calm.matches) hop = Math.max(0, Math.sin(clock * 9 + i * 2)) * 0.07; }
    const mx = d.x - ox, mz = d.z - oz, went = Math.hypot(mx, mz);
    if (went > 1e-4) { d.yaw = Math.atan2(mx, mz); if (!hop && !calm.matches) hop = Math.abs(Math.sin(clock * 16 + i)) * 0.04; }
    if (d.gx !== d.x || d.gz !== d.z) { d.gx = d.x; d.gz = d.z; d.low = floor(d.x, d.z); } // the creek's ground is slow to ask
    d.y = d.low + hop;
  }
  const count = () => { let n = 0; for (const d of ducks) if (d.st === 'home') n++; return n; };

  // ---- leaf piles ----
  function scatter(h, i, yaw, mine) {
    h.full = false; heapDirty = true; cue('rustle', 1); toss(h, calm.matches ? 10 : 34, yaw);
    if (!mine) return;
    if (i % 2) return; // every second pile hides something
    if (combat?.on && combat.hearts < FIGHT.hearts) { combat.heal(1); cue('treat'); toast('A heart in the leaves! ♥'); burst(h, { n: 12, color: '#ff4b4b', speed: 1, up: 2.6 }); }
    else if (marks && marks.state.stamina < 0.5) { marks.refill(); cue('treat'); toast('Full of energy! ⚡'); burst(h, { n: 12, color: '#3fd05f', speed: 1, up: 2.6 }); }
  }
  let heapDirty = false;
  function toss(h, n, yaw) { for (let k = 0; k < n; k++) { const b = bits[nextBit++ % FLY], a = yaw + (Math.random() - 0.5) * 2.6, v = 0.6 + Math.random() * 2.2; b.x = h.x + (Math.random() - 0.5) * 0.9; b.z = h.z + (Math.random() - 0.5) * 0.9; b.low = h.y + 0.03; b.y = h.y + 0.1 + Math.random() * 0.3; b.vx = Math.sin(a) * v; b.vz = Math.cos(a) * v; b.vy = 1.4 + Math.random() * 2.4; b.spin = Math.random() * 6; b.life = 1.3 + Math.random() * 0.8; } }
  function flying(dt) {
    let any = false;
    for (let i = 0; i < bits.length; i++) {
      const b = bits[i]; if (b.life > 0) { any = true; b.life -= dt; const drag = Math.exp(-dt * 1.6); b.vx *= drag; b.vz *= drag; b.vy = Math.max(-0.9, b.vy - 6 * dt); b.x += b.vx * dt; b.z += b.vz * dt; b.y = Math.max(b.low, b.y + b.vy * dt); }
      Q.setFromEuler(E.set(b.spin + b.life * 5, b.spin * 2, b.life * 3)); fly.setMatrixAt(i, M.compose(P.set(b.x, b.y, b.z), Q, S.setScalar(b.life > 0 ? Math.min(1, b.life * 3) : 0)));
    }
    if ((fly.visible = any)) fly.instanceMatrix.needsUpdate = true;
  }

  // ---- race ----
  const stop = (text) => { next = 0; armed = false; slow = 0; if (text) toast(text); };
  function runRace(dt, p) {
    const g = gates[next], d = far(g, p);
    if (!next) { if (d > THINGS.gate + 0.8) armed = true; else if (armed && d < THINGS.gate && !combat?.fighting) { next = 1; raceT = 0; raced++; slow = 0; cue('gate', 0.4); toast('Go! Follow the hoops 🏁'); } return; }
    raceT += dt;
    if (combat?.fighting) stop('Race stopped 🏁');
    else if (raceT > race.time) { cue('late'); stop('Good run! Try again 🏁'); }
    else if (d < THINGS.gate) {
      burst(g, { n: 14, color: '#ffc21a', speed: 1.6, up: 3 }); slow = 0;
      if (++next < gates.length) return cue('gate', next / gates.length);
      const record = !best || raceT < best; if (record) { best = raceT; store(bestKey, +raceT.toFixed(2)); } done.race = true; save(); cue('win'); stop(); banner(`${raceT.toFixed(1)} s!`, record ? 'Your best race' : `Your best is ${best.toFixed(1)} s`);
    } else if (d > THINGS.lost && far(gates[next - 1], p) > THINGS.lost) stop('Race over 🏁');
  }

  // ---- digging ----
  const quit = () => { if (digSpot >= 0) me.dog.sniff(false); digT = 0; digSpot = -1; };
  function dig(dt, p) {
    let here = -1; for (let i = 0; i < dirt.length; i++) if (!done.digs.includes(i) && far(dirt[i], p) < THINGS.digAt) here = i;
    if (here < 0 || held >= 0 || me.steering || me.busy || Math.abs(me.speed) > 0.5 || me.dog.mode !== 'land' || combat?.fighting || combat?.airborne || combat?.down) return quit();
    if (digSpot !== here) { quit(); digSpot = here; pawT = 0; me.dog.setPose('auto'); }
    const d = dirt[here]; me.dog.sniff(true); digT += Math.min(dt, 0.1);
    if ((pawT -= dt) < 0) { // one forepaw after the other, and dirt flies out behind
      pawT = 0.15; const leg = me.dog.gait.state[paw++ % 2]; if (leg.planted && !leg.swing) leg.swing = { from: leg.planted.clone(), t: 0 };
      cue('dig'); burst(d, { n: 7, color: paw % 2 ? '#8a5228' : '#c08a50', speed: 1.3, up: 2.6, life: 0.7 });
    }
    if (digT < THINGS.dig) return;
    quit(); held = here; holdT = THINGS.hold; done.digs.push(here); save(); slow = 0; cue('treat'); burst(d, { n: 16, color: '#ffe14a', speed: 1.2, up: 3 });
    banner(FINDS[here % FINDS.length][0] + '!', `Treasures ${done.digs.length}/${dirt.length}`); bannerT = 0;
  }

  // ---- whatever the dog touches answers ----
  function touch(list, r, p, fn) { for (let i = 0; i < list.length; i++) { const s = list[i], n = far(s, p) < r; if (n && !s.near) fn(s, i); s.near = n; } }
  const onDirt = (d, i) => { if (done.digs.includes(i)) { cue('dig'); burst(d, { n: 5, color: '#8a5228', speed: 0.8, up: 1.4 }); } };
  const onHeap = (h) => { cue('rustle', 0.3); toss(h, 4, me.heading); };
  const onGate = (g) => { g.wob = 0.6; if (!racing()) cue('gate', 0); };
  const mum = home ? [home] : [], onMum = () => { mumHop = 1; cue('quack'); if (!done.row.length && count() < ducks.length) toast(`Where are my ducklings? ${count()}/${ducks.length}`); };

  /** Read the save, or forget it, and put everything where it says. */
  function load() {
    const s = read(key) || {}, list = (a, of) => (Array.isArray(a) ? [...new Set(a)].filter((i) => of[i]) : []); // a level may have changed since
    done = { places: list(s.places, spots), digs: list(s.digs, dirt), race: !!s.race && gates.length > 0, row: list(s.row, ducks), home: list(s.home, ducks), tags: Math.max(0, Math.floor(+s.tags || 0)) }; wild.tags = done.tags; done.row = done.row.filter((i) => !done.home.includes(i));
    ducks.forEach((d, i) => { const h = done.home.includes(i); d.st = h ? 'home' : 'wait'; d.x = h ? d.sx : d.at.x; d.z = h ? d.sz : d.at.z; d.y = floor(d.x, d.z); });
  }
  const api = {
    get state() { return { done: { ...done, homeNow: count() }, next, raceT, best, armed, digT, digSpot, held, raced, piles: leaves.map((h) => h.full), ducks: ducks.map((d) => ({ st: d.st, x: d.x, z: d.z })), banner: nameEl.data, calls: [dirtM, heapM, gateM, duckM, fly, hoop, signs ? sign : null, ...finds].filter((m) => m?.visible).length }; }, // read by tests
    birds: wild.birds, rabbits: wild.rabbits, get wild() { return wild.state; }, spots, dirt, leaves, gates, ducks, home, time: race?.time, late() { raceT = race.time; }, // read by tests
    /** Goals of the menu, one paw each. */
    goals: [
      ...(spots.length ? [{ icon: '🧭', text: 'Discover every place', done: () => done.places.length === spots.length, count: () => `${done.places.length}/${spots.length}` }] : []),
      ...(dirt.length ? [{ icon: '✨', text: 'Dig up every treasure', done: () => done.digs.length === dirt.length, count: () => `${done.digs.length}/${dirt.length}` }] : []),
      ...(ducks.length ? [{ icon: '🐥', text: 'Bring the ducklings home', done: () => count() === ducks.length, count: () => `${count()}/${ducks.length}` }] : []),
      ...(gates.length ? [{ icon: '🏁', text: 'Win the flag race', done: () => done.race, count: () => (best ? `${done.race ? '' : 'best '}${best.toFixed(1)} s` : '') }] : []),
    ],
    hints: [
      { id: 'dig', text: 'Stand still on the dirt to dig', when: () => nearest(dirt, 7, open), done: () => done.digs.length > 0 },
      { id: 'duck', text: 'Touch a duckling and it follows you', when: () => nearest(ducks, 9, waits), done: () => done.row.length + done.home.length > 0 },
      { id: 'mother', text: 'Lead them to their mother: follow the arrow', when: () => done.row.length > 0 && !racing(), done: () => count() > 0 || rowT > 8 },
      { id: 'race', text: 'Run through the hoop to start the race', when: () => !racing() && nearest(gates, 9, start), done: () => raced > 0 },
      { id: 'pile', text: 'Run through the leaves', when: () => nearest(leaves, 7, whole), done: () => leaves.some((h) => !h.full) },
      ...wild.hints,
    ],
    get racing() { return racing(); }, get busy() { return racing() || digT > 0 || done.row.length > 0; }, // hints about other things wait
    /** What the player is doing now, for the line at the top. */
    now() {
      const p = me.dog.group.position;
      if (racing()) return `🏁 ${next}/${gates.length} ${arrow(p, gates[next], me.heading)} ${Math.ceil(race.time - raceT)} s`;
      if (wild.now()) return wild.now();
      if (done.row.length) return `🐥 ${done.row.length} ${arrow(p, home, me.heading)} ${Math.round(far(home, p))} m`;
      if (nearest(dirt, 7, open)) return `✨ ${done.digs.length}/${dirt.length}`;
      return nearest(ducks, 9, waits) ? `🐥 ${count()}/${ducks.length}` : '';
    },
    reset(fresh) {
      wild.reset(); if (fresh) { done = { places: [], digs: [], race: false, row: [], home: [], tags: 0 }; save(); load(); }
      quit(); next = raceT = holdT = bannerT = slow = mumHop = 0; armed = false; signsUp.length = 0; bannerEl.classList.remove('go'); document.body.classList.remove('sign'); if (held >= 0) finds[held].visible = false; held = -1;
      for (const h of leaves) h.full = true; for (const b of bits) b.life = 0; for (const g of gates) g.wob = 0; seed();
    },
    update(dt, t) {
      const p = me.dog.group.position; clock = t;
      const jump = Math.hypot(p.x - lx, p.z - lz);
      if (jump > 2.5) { quit(); if (racing()) stop(); seed(); } // carried back by a knock-out
      else for (let n = Math.floor(jump / STEP), i = 1, x = lx, z = lz; i <= n; i++) push(lerp(x, p.x, i * STEP / jump), lerp(z, p.z, i * STEP / jump));

      for (let i = 0; i < spots.length; i++) if (!done.places.includes(i) && far(spots[i], p) < (spots[i].r || 6)) { done.places.push(i); save(); cue('place'); banner(spots[i].name, `Places ${done.places.length}/${spots.length}`); }
      bannerT -= dt; if (signsUp.length && bannerT <= 0 && !combat?.fighting) showBanner(); document.body.classList.toggle('sign', bannerT > 0 && !combat?.fighting);

      touch(dirt, 0.9, p, onDirt); touch(gates, 1.7, p, onGate); touch(mum, 2.2, p, onMum); dig(dt, p);
      if (held >= 0) { const m = finds[held]; holdT -= dt; m.visible = holdT > 0; const k = Math.min(1, (THINGS.hold - holdT) * 4); m.position.set(p.x, p.y + 0.35 + 0.65 * k, p.z); m.rotation.y = calm.matches ? me.heading + 2.6 : t * 2.4; if (holdT <= 0) held = -1; }

      for (let i = 0; i < leaves.length; i++) {
        const h = leaves[i], l = far(h, p);
        if (!h.full) { if (l > THINGS.back) { h.full = true; heapDirty = true; } const n = l < 0.8; if (n && !h.near) onHeap(h); h.near = n; continue; }
        if (l < 0.95 && Math.abs(me.speed) > THINGS.scatter) { h.near = true; scatter(h, i, me.heading, true); continue; }
        const n = l < 0.8; if (n && !h.near) onHeap(h); h.near = n;
        for (let j = 0; j < buddies.length; j++) { const b = buddies[j]; if (far(h, b.dog.group.position) < 0.8 && Math.hypot(b.vel.x, b.vel.z) > 2) { scatter(h, i, b.heading, false); break; } }
      }
      if (gates.length) runRace(dt, p);

      if (home) {
        if (done.row.length && !racing()) rowT += dt; // the hint has been read by then
        if (done.row.length && far(home, p) < THINGS.home) { for (const i of done.row) { const d = ducks[i]; if (d.st === 'join') goIn(d); else { d.st = 'go'; d.goal = head - 1; } done.home.push(i); } done.row.length = 0; save(); cue('quack'); }
        for (let i = 0; i < ducks.length; i++) moveDuck(ducks[i], i, dt, p);
        mumHop = Math.max(0, mumHop - dt * 3); if (far(home, p) < 12) mumYaw = Math.atan2(p.x - home.x, p.z - home.z);
        if ((peepT -= dt) < 0) { peepT = 2.2; if (nearest(ducks, 12, waits)) cue('peep', 0.3); }
        draw(duckM, flockAll, putDuck);
      }

      wild.update(dt, t);
      // ---- pictures ----
      let sway = false; for (const g of gates) if (g.wob > 0) { g.wob = Math.max(0, g.wob - dt); sway = !calm.matches; }
      if ((slow -= dt) <= 0) { slow = 0.4; draw(dirtM, dirt, putDirt); heapDirty = true; sway = true; }
      if (sway) draw(gateM, gates, putGate); if (heapDirty) { heapDirty = false; draw(heapM, leaves, putHeap); }
      if (fly) flying(dt);
      if (hoop) { const g = gates[next], k = calm.matches ? 1 : 1 + Math.sin(t * 5) * 0.05; hoop.visible = far(g, p) < THINGS.see; hoop.position.set(g.x, g.y + 0.8, g.z); hoop.rotation.y = g.turn; hoop.scale.setScalar(k); }
      let any = false;
      for (let i = 0; i < signs; i++) {
        const n = i - dirt.length, s = n < 0 ? dirt[i] : flockAll[n], show = (n < 0 ? !done.digs.includes(i) : n ? s.st === 'wait' : done.home.length < ducks.length) && far(s, p) < THINGS.see; any ||= show;
        signAt[i * 3] = s.x; signAt[i * 3 + 1] = show ? s.y + (n ? 0.85 : 1.5) + (calm.matches ? 0 : Math.sin(t * 3 + i) * 0.07) : -999; signAt[i * 3 + 2] = s.z;
      }
      if ((sign.visible = any)) sign.geometry.attributes.position.needsUpdate = true;
    },
  };
  const open = (i) => !done.digs.includes(i), waits = (i) => ducks[i].st === 'wait', start = (i) => !i, whole = (i) => leaves[i].full;
  function nearest(list, r, fits) { const p = me.dog.group.position; for (let i = 0; i < list.length; i++) if (far(list[i], p) < r && fits(i)) return true; return false; }
  load(); seed(); return api;
}
