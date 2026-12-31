// Bandits and the fight: raccoons that lunge and steal treats, a skunk that sprays, and the Bandit King.
// Two actions: Pounce (jump at the nearest bandit; at one that shows "!" it is a counter) and Bark (stuns all near; a full pack meter makes it a pack attack).
// Nobody is hurt for good: a beaten bandit runs off, and a dog without hearts wakes up at its last checkpoint and keeps its treats.
// A level opts in with `camps: [{ x, z, foes: ['raccoon', 'skunk', 'king'] }]` in its runLevel config.
import * as THREE from 'three';
import { createDog } from './dog.js';
import { createSpecks } from './feel.js';
import { phone } from './guide.js';

/** The numbers to tune. Seconds, metres, hearts. */
export const FIGHT = {
  hearts: 5, safe: 1.2,        // seconds without harm after a hit
  heal: 7,                     // seconds for one heart outside a fight
  see: 9, near: 4.5, leave: 24,           // a camp wakes inside `see` and goes back to rest beyond `leave`; right after a checkpoint only inside `near`
  pounce: 0.34, rest: 0.2, tired: 0.6, reach: 4.6, hop: 0.62, // time in the air, pause after it and after the third hit in a row, how far the aim helps, height
  combo: 1.6,                  // seconds in which the next hit still counts as the same combo; every third hit is a heavy one
  bark: 5, barkRest: 6, stun: 1.7,
  pack: 6, packReach: 10, packHurt: 3, // meter: a hit gives 1, a counter 2, a buddy's nip 0.5
  gap: [0.7, 1.3],             // pause between two attacks: only one bandit attacks at a time
};
const FOES = {
  raccoon: { hp: 4, pace: 3.6, near: 2.7, wind: 0.75, name: 'Bandit' },
  skunk: { hp: 3, pace: 3.0, near: 4.4, wind: 0.95, name: 'Skunk' },
  king: { hp: 16, pace: 3.2, near: 3.4, wind: 0.85, name: 'Bandit King' },
};
const KEY = 'dog-bandits', { clamp, lerp } = THREE.MathUtils;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), rand = ([a, b]) => a + Math.random() * (b - a);

// ---- small pictures over the heads ----
function picture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'));
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false });
}
const alarm = () => picture(64, 96, (g) => { g.lineJoin = 'round'; g.font = '900 92px system-ui'; g.textAlign = 'center'; g.lineWidth = 14; g.strokeStyle = '#1b1220'; g.strokeText('!', 32, 82); g.fillStyle = '#ff3b2f'; g.fillText('!', 32, 82); });
const pips = (hp, of) => picture(of * 24 + 8, 32, (g) => { for (let i = 0; i < of; i++) { g.beginPath(); g.arc(16 + i * 24, 16, 9, 0, 6.3); g.fillStyle = i < hp ? '#ff5a4a' : '#0006'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); } });

/** A flat ring that lies on the ground, whatever its shape. */
function groundRing(scene, groundH, color) {
  const N = 48, M = 6, pos = new Float32Array((N + 1) * M * 3), idx = []; for (let i = 0; i < N; i++) for (let j = 0; j < M - 1; j++) { const a = i * M + j, b = a + M; idx.push(a, a + 1, b, b, a + 1, b + 1); } // M points across, so that it follows bumps
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = 4; scene.add(m);
  return { mesh: m, hide() { m.visible = false; },
    show(x, z, r, wide, opacity) {
      for (let i = 0; i <= N; i++) { const a = i / N * 6.2832, s = Math.sin(a), c = Math.cos(a); for (let j = 0; j < M; j++) { const q = Math.max(0, r - wide) + (r - Math.max(0, r - wide)) * j / (M - 1), px = x + s * q, pz = z + c * q, k = (i * M + j) * 3; pos[k] = px; pos[k + 1] = groundH(px, pz) + 0.15; pos[k + 2] = pz; } }
      geo.attributes.position.needsUpdate = true; m.material.opacity = opacity; m.visible = true;
    } };
}

function crown() {
  const pts = [], n = 7; for (let i = 0; i <= n * 2; i++) pts.push([i / (n * 2) * 6.2832, i % 2 ? 0.115 : 0.05]);
  const pos = [], idx = []; pts.forEach(([a, h], i) => { const s = Math.sin(a), c = Math.cos(a); pos.push(s * 0.088, 0, c * 0.088, s * 0.105, h, c * 0.105); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#ffc62e', emissive: '#a35a00', emissiveIntensity: 0.55, roughness: 0.3, side: THREE.DoubleSide })); m.castShadow = true; return m;
}

const CSS = `#hearts{position:fixed;left:14px;top:37px;font:700 17px/1 system-ui;letter-spacing:1px;color:#ff4b4b;-webkit-text-stroke:.6px #fff;text-shadow:0 1px 3px #0009;pointer-events:none;transition:transform .12s} #hearts{transform-origin:left} #hearts.hit{transform:scale(1.8)} body.fight #touch-actions{display:none!important} body.more:not(.fight) :is(#pounce,#bark){display:none} #hearts s{text-decoration:none;color:#0006}
#hud{top:64px!important}
#boss{position:fixed;left:50%;top:max(58px,8vh);transform:translateX(-50%);width:min(58vw,340px);font:800 13px system-ui;letter-spacing:2px;color:#fff;text-align:center;text-shadow:0 0 4px #000,0 0 8px #000,0 1px 3px #000;pointer-events:none} #boss[hidden]{display:none} #boss div{height:11px;margin-top:3px;border:2px solid #fff;background:#0007;transform:skewX(-18deg);overflow:hidden} #boss i{display:block;height:100%;background:linear-gradient(90deg,#ff2d3d,#ff8a2b);transform-origin:left;transition:transform .2s}
#call{position:fixed;left:50%;top:36vh;padding:5px 30px 7px;background:#14101a;color:#ffe14a;font:italic 900 clamp(24px,7.6vw,46px)/1.1 system-ui;white-space:nowrap;letter-spacing:1px;pointer-events:none;opacity:0;clip-path:polygon(4% 0,100% 6%,96% 100%,0 92%)}
#call.go{animation:call .85s cubic-bezier(.2,1.4,.4,1)} @keyframes call{0%{opacity:0;transform:translateX(-50%) rotate(-7deg) scale(1.9)}14%{opacity:1;transform:translateX(-50%) rotate(-5deg) scale(1)}72%{opacity:1;transform:translateX(-50%) rotate(-5deg) scale(1.03)}100%{opacity:0;transform:translateX(-46%) rotate(-5deg) scale(1.03)}}
#boss:not([hidden])~#hint{top:max(112px,20vh)}
#ouch{position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,#ff2d3d00 45%,#ff2d3d99);transition:opacity .25s}
@media (prefers-reduced-motion:reduce){#call.go{animation:callstill .85s} @keyframes callstill{0%,80%{opacity:1;transform:translateX(-50%)}100%{opacity:0;transform:translateX(-50%)}}}
#pounce,#bark{position:fixed;bottom:26px;border:0;border-radius:50%;background:#0b2e3a8c;box-shadow:inset 0 0 0 2px #fffc;color:#fff;font:700 14px system-ui;text-shadow:0 0 4px #0b2e3a;touch-action:none;-webkit-user-select:none;user-select:none}
#pounce{right:14px;width:80px;height:80px} #bark{right:104px;width:64px;height:64px;font-size:13px;background:conic-gradient(#0b8fae8c var(--k,100%),#0b2e3a8c 0)} #bark.full{background:#ffb700;color:#241500;text-shadow:none;box-shadow:inset 0 0 0 2px #fff,0 0 18px #ffb700}
#meter{position:fixed;left:14px;top:60px;width:104px;height:7px;border:1.5px solid #fff;border-radius:5px;background:#0005;overflow:hidden;pointer-events:none} #meter i{display:block;height:100%;background:#ffb700;transform-origin:left} #meter.full{box-shadow:0 0 10px #ffb700}`;

/**
 * me: { dog, heading, speed, steering, busy, place(spot), say(text) } of the player, read and written; canGo(x, z, fromX, fromZ) -> bool for a bandit's step;
 * wakeAt() -> { x, z, heading }, where a dog without hearts wakes up; treats: the level's bones; freeze(s): hit pause; strong() -> bool.
 * Every frame: drive(dt) before the player moves, update(dt, t) after the dogs have moved.
 */
export function createCombat(scene, { camps: places, me, buddies, treats, groundH, canGo, wakeAt, cue, freeze, strong, cleared = [] }) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const el = (id, html = '') => document.body.appendChild(Object.assign(document.createElement('div'), { id, innerHTML: html }));
  const heartsEl = el('hearts'), meterEl = el('meter', '<i></i>'), bossEl = el('boss', 'BANDIT KING<div><i></i></div>'), callEl = el('call'), ouch = el('ouch');
  heartsEl.setAttribute('role', 'img'); callEl.setAttribute('role', 'status'); bossEl.hidden = true;
  const puffs = createSpecks(scene, 90, 0.24), stars = createSpecks(scene, 120, 0.13), ring = groundRing(scene, groundH, '#ff4433'), wave = groundRing(scene, groundH, '#fff2c0'), barkRing = groundRing(scene, groundH, '#9ff0ff');
  const bang = alarm(), pipMats = {};
  const read = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };

  let on = read(), calmStart = true, still = matchMedia('(prefers-reduced-motion: reduce)'), hearts = FIGHT.hearts, safeT = 0, healT = 0, meter = 0, barkT = 0, barkWave = 0, hop = null, restT = 0, combo = 0, comboT = 0, camp = null, gapT = 1, down = 0, hits = 0, barks = 0, counters = 0, slam = null, stink = null, aimed = null;
  const v = new THREE.Vector3(), camps = places.map((c, i) => ({ ...c, i, clear: cleared.includes(i) }));
  const call = (text) => { callEl.textContent = text; callEl.classList.remove('go'); void callEl.offsetWidth; callEl.classList.add('go'); };
  const puff = (p, n = 10, color = '#fff6e2', spread = 1.6, up = 1.4) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = spread * (0.3 + Math.random()); puffs.shoot(p.x + Math.sin(a) * 0.2, p.y + 0.1 + Math.random() * 0.3, p.z + Math.cos(a) * 0.2, Math.sin(a) * s, up * Math.random(), Math.cos(a) * s, { color, life: 0.5, fall: 0.6 }); } };
  const spark = (p, n = 14, color = '#ffe14a') => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 2 + Math.random() * 3; stars.shoot(p.x, p.y + 0.25, p.z, Math.sin(a) * s, 1 + Math.random() * 3, Math.cos(a) * s, { color: i % 3 ? color : '#ffffff', life: 0.45 }); } };

  // ---- the cast: one of each that any camp needs at the same time, made once and moved from camp to camp ----
  const cast = {}; for (const kind in FOES) { const n = Math.max(0, ...places.map((c) => c.foes.filter((k) => k === kind).length)); cast[kind] = Array.from({ length: n }, () => make(kind)); }
  const all = Object.values(cast).flat();
  function make(kind) {
    const dog = createDog(kind); dog.setGround(groundH); dog.setPose('stand'); dog.group.visible = false; dog.drops.visible = false; scene.add(dog.group); if (kind === 'king') dog.hat(crown());
    const sign = new THREE.Sprite(bang), life = new THREE.Sprite(); sign.visible = life.visible = false; sign.scale.set(0.6, 0.9, 1); scene.add(sign, life);
    return { kind, F: FOES[kind], dog, p: dog.group.position, sign, life, hp: 0, state: 'off', T: 0, yaw: 0, v: 0, push: new THREE.Vector3(), side: Math.random() < 0.5 ? 1 : -1, hopY: 0, tip: 0, loot: null, aim: 0, sore: 0 };
  }
  const alive = () => (camp ? camp.crew.filter((f) => f.state !== 'off' && f.state !== 'flee') : []);
  const set = (f, state) => { f.state = state; f.T = 0; f.sign.visible = false; };
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  /** Put a camp's bandits at rest round its middle. */
  function settle(c) {
    const used = {}; c.crew = c.foes.map((kind, i) => {
      const f = cast[kind][used[kind] = (used[kind] ?? -1) + 1], a = c.i * 2 + i / c.foes.length * 6.28; let r = c.foes.length > 1 ? 1.3 : 0, x, z;
      do { x = c.x + Math.sin(a) * r; z = c.z + Math.cos(a) * r; r -= 0.4; } while (r > 0 && !canGo(x, z, c.x, c.z));
      f.p.set(x, groundH(x, z) + 0.34, z); f.dog.gait.reset(); f.yaw = f.dog.group.rotation.y = a + Math.PI; f.home = { x, z }; f.hp = f.F.hp; f.push.set(0, 0, 0); f.v = f.hopY = f.tip = f.sore = 0; f.angry = f.packed = false; drop(f, true); f.dog.group.visible = true; set(f, 'rest'); return f;
    });
    c.bone && (c.bone.position.copy(c.boneAt), c.bone.userData.y = c.boneAt.y);
  }
  function sleep(c) { if (!c) return; for (const f of c.crew || []) { drop(f, true); f.dog.group.visible = f.life.visible = false; set(f, 'off'); } bossEl.hidden = true; slam = stink = null; ring.hide(); wave.hide(); }
  // each camp guards one treat, the last ones of the level's list
  camps.forEach((c, i) => { const b = treats[treats.length - 1 - i]; if (!b || !on) return; c.bone = b; const y = groundH(c.x, c.z) + 0.25; b.position.set(c.x, y, c.z); b.userData.y = y; c.boneAt = b.position.clone(); });
  function drop(f, home = false) { const b = f.loot; f.loot = null; if (!b || !b.visible) return; const at = home && camp?.boneAt ? camp.boneAt : f.p; b.position.set(at.x, groundH(at.x, at.z) + 0.25, at.z); b.userData.y = b.position.y; }

  // ---- harm ----
  function hurtFoe(f, n, from, push = 5) {
    if (f.state === 'off' || f.state === 'flee' || f.sore > 0) return false;
    f.hp -= n; f.sore = 0.18; const d = Math.max(0.01, far(f.p, from)); const k = push * (f.kind === 'king' ? 0.35 : 1) / d; f.push.set((f.p.x - from.x) * k, 0, (f.p.z - from.z) * k);
    if (f.loot) { drop(f); call('TREAT DROPPED!'); }
    puff(f.p, 7); spark(f.p);
    if (f.hp <= 0) { set(f, 'flee'); f.life.visible = false; cue('chitter', 1); if (f.kind === 'king') call('KING DOWN!'); if (!alive().length) win(); } else if (f.kind !== 'king' || n > 1) set(f, 'hurt');
    if (f.kind === 'king' && f.hp > 0 && f.hp <= f.F.hp / 2 && !f.angry) { f.angry = true; call('HE’S FURIOUS!'); cue('roar'); }
    return true;
  }
  function win() {
    const c = camp; c.clear = true; camp = null; bossEl.hidden = true; slam = stink = null; ring.hide(); wave.hide(); hearts = Math.min(FIGHT.hearts, hearts + 1); healT = 0; cue('win'); c.fled = c.crew;
    setTimeout(() => call(camps.every((q) => q.clear) ? 'ALL BANDITS GONE!' : 'CAMP CLEARED!'), 700);
  }
  function hurtMe(from, n = 1) {
    if (safeT > 0 || down > 0 || (hop && hop.t < FIGHT.pounce)) return false; // in the air a dog cannot be hit: a pounce is also the dodge
    hearts -= n; safeT = FIGHT.safe; healT = 0; combo = 0; hop = null; cue('hurt'); freeze(0.06); if (!still.matches) ouch.style.opacity = 1; setTimeout(() => (ouch.style.opacity = 0), 130); heartsEl.className = 'hit'; setTimeout(() => (heartsEl.className = ''), 160);
    const p = me.dog.group.position, d = Math.max(0.01, far(p, from)); shove.set((p.x - from.x) / d * 4.5, 0, (p.z - from.z) / d * 4.5); puff(p, 6);
    if (hearts <= 0) { down = 2.1; me.dog.setPose('lie'); call('KNOCKED OUT'); }
    return true;
  }
  const shove = new THREE.Vector3();

  // ---- the two actions ----
  const target = (p, yaw) => { let best = null, least = 1e9; for (const f of alive()) { const d = far(f.p, p), off = Math.abs(wrap(Math.atan2(f.p.x - p.x, f.p.z - p.z) - yaw)); if (d > FIGHT.reach || (off > 1.9 && d > 1.6)) continue; const s = d + off * 1.1 - (f.state === 'wind' ? 1.2 : 0); if (s < least) { least = s; best = f; } } return best; };
  function pounce() {
    if (hop || restT > 0 || down > 0 || me.dog.mode !== 'land') return;
    const p = me.dog.group.position, f = on ? target(p, me.heading) : null; me.dog.setPose('auto');
    const len = f ? clamp(far(f.p, p) - 0.55, 0.3, FIGHT.reach) : Math.max(2.1, me.speed * FIGHT.pounce + 0.9);
    hop = { t: 0, v: len / FIGHT.pounce, f, yaw: f ? Math.atan2(f.p.x - p.x, f.p.z - p.z) : me.heading, counter: !!f && f.state === 'wind', hit: false }; cue('leap');
  }
  function bark() {
    if (down > 0) return; me.dog.bark();
    if (on && meter >= FIGHT.pack && alive().length) return packAttack();
    if (barkT > 0) return cue('bark', 0.3);
    barkT = FIGHT.barkRest; barkWave = 1e-6; barks++; cue('bark', 1); const p = me.dog.group.position;
    for (const f of alive()) if (far(f.p, p) < FIGHT.bark) { if (f.loot) { drop(f); call('TREAT DROPPED!'); } if (f.kind === 'king' && f.state !== 'wind') { f.push.set(0, 0, 0); continue; } endAttack(f); set(f, 'stun'); }
  }
  let pack = 0;
  function packAttack() { // everybody jumps in: a cloud of dust, then all near bandits take the hit
    meter = 0; pack = 1.25; call('PACK ATTACK!'); cue('pack'); freeze(0.25);
    for (const f of alive()) if (far(f.p, me.dog.group.position) < FIGHT.packReach) { endAttack(f); set(f, 'stun'); f.packed = true; }
  }
  const endAttack = (f) => { if (slam?.f === f) { slam = null; ring.hide(); } f.sign.visible = false; f.hopY = 0; };

  function land() { // the pounce arrives
    const p = me.dog.group.position; let any = false, tired = false;
    for (const f of alive()) {
      if (far(f.p, p) > (f === hop.f ? 1.35 : 0.95) + (f.kind === 'king' ? 0.4 : 0)) continue;
      const counter = f === hop.f && hop.counter, heavy = combo % 3 === 2, power = 1 + (counter ? 2 : 0) + (heavy ? 1 : 0) + (strong() ? 1 : 0); if (f.kind !== 'king' || power > 1) endAttack(f); // a light hit does not stop the King, so his warning stays
      if (!hurtFoe(f, power, p, heavy || counter ? 8 : 5)) continue;
      any = true; hits++; combo++; comboT = FIGHT.combo; meter = Math.min(FIGHT.pack, meter + (counter ? 2 : 1)); cue('hit', heavy || counter ? 1 : 0.5); freeze(counter ? 0.32 : heavy ? 0.1 : 0.05); if (heavy) tired = true;
      if (counter) { counters++; barkT = 0; if (f.hp > 0) set(f, 'stun'); call('COUNTER!'); } else if (heavy) call(`COMBO ×${combo}`);
    }
    hop.hit = any; restT = tired ? FIGHT.tired : FIGHT.rest; me.speed *= any ? 0.15 : 0.45; if (!any) puff(p, 4, '#e8dcc0', 0.9, 0.5);
  }

  // ---- a bandit's mind ----
  function think(f, dt) {
    const p = me.dog.group.position, d = far(f.p, p), to = Math.atan2(p.x - f.p.x, p.z - f.p.z), F = f.F, quick = f.angry ? 1.35 : 1; let want = 0, face = to; f.T += dt; f.sore -= dt;
    switch (f.state) {
      case 'rest': want = 0; face = f.yaw + Math.sin(f.T * 0.7) * 0.004; f.dog.sniff(Math.sin(f.T * 0.9 + f.home.x) > 0.2); break;
      case 'alert': f.hopY = Math.max(0, Math.sin(Math.min(1, f.T / 0.35) * Math.PI)) * 0.3; if (f.T > 0.55) { f.hopY = 0; const thief = f.kind === 'raccoon' && camp.i > 0 && f === camp.crew.find((q) => q.kind === 'raccoon') && camp.bone?.visible; set(f, thief ? 'steal' : 'circle'); } break;
      case 'circle': { // keep a ring round the dog, move sideways, wait for the turn to attack
        const off = d - F.near; face = to + f.side * clamp(1.45 - off * 0.55, 0, 2.6); want = Math.abs(off) < 0.3 ? F.pace * 0.55 : F.pace * clamp(0.6 + Math.abs(off) * 0.3, 0, 1.15);
        if (f.stuck > 0.4) { f.side *= -1; f.stuck = 0; }
        if (gapT <= 0 && d < F.near + 2.6 && down <= 0 && !camp.crew.some((q) => q.state === 'wind' || q.state === 'lunge')) { set(f, 'wind'); f.move = f.kind === 'king' && (f.moves = (f.moves || 0) + 1) % 2 ? 'slam' : f.kind === 'skunk' ? 'spray' : 'lunge'; cue('chitter', 0.6); f.sign.visible = true;
          if (f.move === 'slam') slam = { f, x: f.p.x, z: f.p.z, r: 0 }; if (f.move === 'spray') slam = { f, x: p.x, z: p.z, r: 1.6, spray: true }; }
        break; }
      case 'wind': { // the tell: crouch and tremble; this is the moment for a counter
        const T = F.wind / quick; face = f.move === 'spray' ? to + Math.PI : to; f.tip = f.move === 'slam' ? -0.35 * Math.min(1, f.T / T * 2) : 0.16 * Math.min(1, f.T / T * 3); f.hopY = -0.05 + Math.sin(f.T * 70) * 0.012; f.aim = to;
        if (f.move !== 'lunge' && slam) { const k = Math.min(1, f.T / T); ring.show(slam.x, slam.z, slam.spray ? 1.6 : 3.2, slam.spray ? 1.6 * k : 3.2 * k, 0.45); }
        if (f.T > T) { set(f, 'lunge'); if (f.move === 'spray') { stink = { x: slam.x, z: slam.z, t: 3.6, hurt: 0 }; cue('spray'); } } break; }
      case 'lunge': {
        face = f.move === 'spray' ? f.yaw : f.aim; const T = f.move === 'slam' ? 0.42 : 0.38;
        if (f.move === 'lunge') { want = (f.kind === 'king' ? 9 : 8) * quick; f.hopY = Math.sin(Math.min(1, f.T / T) * Math.PI) * 0.3; f.tip = 0.25 * Math.cos(Math.min(1, f.T / T) * Math.PI); if (d < (f.kind === 'king' ? 1.15 : 0.85)) hurtMe(f.p); }
        if (f.move === 'slam') { f.hopY = Math.sin(Math.min(1, f.T / T) * Math.PI) * 1.1; }
        if (f.T > T) { if (f.move === 'slam') { cue('slam'); freeze(0.06); ring.hide(); puff(f.p, 22, '#f3e6c8', 4, 1); slam = { f: null, x: f.p.x, z: f.p.z, r: 0.6, wave: true }; } else if (f.move === 'spray') { ring.hide(); slam = null; } f.hopY = f.tip = 0; set(f, 'recover'); gapT = rand(FIGHT.gap) / quick; }
        break; }
      case 'recover': want = 0; f.tip = 0.08; if (f.T > (f.kind === 'king' ? 1.0 : 0.8) / quick) { f.tip = 0; f.side = Math.random() < 0.5 ? 1 : -1; set(f, 'circle'); } break;
      case 'hurt': want = 0; f.tip = -0.3 * Math.max(0, 1 - f.T / 0.35); f.hopY = Math.sin(Math.min(1, f.T / 0.3) * Math.PI) * 0.22; if (f.T > 0.45) { f.tip = f.hopY = 0; set(f, 'circle'); gapT = Math.max(gapT, 0.35); } break;
      case 'stun': want = 0; face = f.yaw + dt * 1.5 * f.side; f.tip = Math.sin(f.T * 6) * 0.08; if ((f.dizzy = (f.dizzy || 0) - dt) < 0) { f.dizzy = 0.07; const a = f.T * 7, h = f.F === FOES.king ? 0.75 : 0.45; stars.shoot(f.p.x + Math.sin(a) * 0.3, f.p.y + h, f.p.z + Math.cos(a) * 0.3, 0, 0.1, 0, { color: '#ffe14a', life: 0.35, fall: 0 }); }
        if (f.T > FIGHT.stun * (f.kind === 'king' ? 0.7 : 1) && !f.packed) { f.tip = 0; set(f, 'circle'); } break;
      case 'steal': { // to the camp's treat, then away with it
        const b = camp.bone; if (!b?.visible) { f.loot = null; set(f, 'circle'); break; }
        if (!f.loot) { face = Math.atan2(b.position.x - f.p.x, b.position.z - f.p.z); want = 4.6; if (far(f.p, b.position) < 0.5) { f.loot = b; f.T = 0; call('IT STOLE A TREAT!'); } else if (f.T > 4) set(f, 'circle'); } else {
          const home = Math.atan2(camp.x - f.p.x, camp.z - f.p.z), out = far(f.p, camp); face = d < 7 ? to + Math.PI + f.side * clamp(out - 5, 0, 5) * 0.28 : home + f.side; want = d < 7 ? 4.7 : 2; if (f.stuck > 0.25) { f.side *= -1; f.yaw += f.side * 1.4; f.stuck = 0; }
          f.dog.mouthWorld(b.position); b.userData.y = b.position.y; if (f.T > 14) { drop(f); set(f, 'circle'); } }
        break; }
      case 'flee': want = 7; face = to + Math.PI + f.side * 0.3; if (f.T > 1.1 || f.stuck > 0.3) { puff(f.p, 14); f.dog.group.visible = false; set(f, 'off'); } break;
      default: return;
    }
    // turn, move, stay on the ground a bandit may use
    f.dog.sniff(f.state === 'rest' && Math.sin(f.T * 0.9 + f.home.x) > 0.2);
    const turn = f.state === 'lunge' ? 30 : f.state === 'wind' ? 9 : 6; f.yaw += clamp(wrap(face - f.yaw), -turn * dt, turn * dt); f.v = lerp(f.v, want, 1 - Math.exp(-dt * (f.state === 'lunge' ? 30 : 7)));
    let mx = Math.sin(f.yaw) * f.v * dt + f.push.x * dt, mz = Math.cos(f.yaw) * f.v * dt + f.push.z * dt; f.push.multiplyScalar(Math.exp(-dt * 6));
    for (const o of [me.dog.group.position, ...alive().filter((q) => q !== f).map((q) => q.p), ...buddies.map((b) => b.dog.group.position)]) { const l = far(f.p, o), min = f.kind === 'king' ? 1.0 : 0.72; if (l < min && l > 1e-3 && f.state !== 'lunge') { const k = (min - l) * Math.min(1, dt * 8) / l; mx += (f.p.x - o.x) * k; mz += (f.p.z - o.z) * k; } }
    const x = f.p.x, z = f.p.z; if (canGo(x + mx, z + mz, x, z)) { f.p.x += mx; f.p.z += mz; } else if (canGo(x + mx, z, x, z)) f.p.x += mx; else if (canGo(x, z + mz, x, z)) f.p.z += mz;
    const went = Math.hypot(f.p.x - x, f.p.z - z); f.stuck = want > 1 && went < want * dt * 0.25 ? (f.stuck || 0) + dt : 0;
    f.dog.group.rotation.y = f.yaw; f.dog.watch(f.state === 'rest' ? null : v.copy(p).setY(p.y + 0.3).clone()); f.dog.update(dt, went > 1e-4 ? f.v : 0, false, groundH(f.p.x, f.p.z), 0);
    pose(f.dog, f.hopY, f.tip);
    const top = f.p.y + (f.kind === 'king' ? 1.15 : 0.72); f.sign.position.set(f.p.x, top + 0.6 + Math.sin(f.T * 18) * 0.05, f.p.z);
    const show = f.kind !== 'king' && f.hp > 0 && !['rest', 'off', 'flee'].includes(f.state); f.life.visible = show; if (show) { const k = f.hp + '/' + F.hp; f.life.material = pipMats[k] ??= pips(f.hp, F.hp); f.life.scale.set(0.13 * F.hp + 0.04, 0.17, 1); f.life.position.set(f.p.x, top, f.p.z); }
  }
  const pose = (dog, y, tip) => { const rig = dog.group.children[0]; rig.position.y += y; rig.rotation.x += tip; }; // dog.update sets both afresh every frame

  // ---- buttons and keys ----
  addEventListener('keydown', (e) => { if (e.code === 'Space') { if (e.target.closest?.('button,summary,a')) return; e.preventDefault(); if (!e.repeat) pounce(); } if (e.repeat) return; if (e.code === 'KeyB') bark(); });
  let barkBtn = null;
  if (phone) for (const [id, text, fn] of [['pounce', 'Pounce', pounce], ['bark', 'Bark', bark]]) {
    const b = document.body.appendChild(Object.assign(document.createElement('button'), { id, type: 'button', textContent: text })); if (id === 'bark') barkBtn = b;
    b.addEventListener('pointerdown', fn); b.addEventListener('click', (e) => { if (!e.detail) fn(); }); for (const e of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) b.addEventListener(e, (ev) => ev.stopPropagation()); // the other thumb keeps steering
  }
  const toggle = Object.assign(document.createElement('button'), { type: 'button' }), label = () => { toggle.textContent = on ? '🦝 Bandits: on' : '🦝 Bandits: off'; toggle.setAttribute('aria-pressed', on); };
  toggle.addEventListener('click', () => { try { localStorage.setItem(KEY, on ? 'off' : 'on'); } catch { /* storage blocked: it lasts until the page closes */ } on = !on; if (!on) { camps.forEach((c) => { if (c.crew) sleep(c); c.crew = c.fled = null; }); camp = null; pack = 0; } label(); draw(); api.onToggle?.(on); }); label();

  let drawn = '', barkLook = null, meterDrawn = -1, fought = false;
  function draw() {
    if (fought !== !!camp) { fought = !!camp; document.body.classList.toggle('fight', fought); } // the buttons a fight does not need leave the view
    const now = [hearts, on].join(); if (now !== drawn) { drawn = now; const n = Math.max(0, hearts); heartsEl.innerHTML = '♥'.repeat(n) + '<s>♥</s>'.repeat(FIGHT.hearts - n); heartsEl.setAttribute('aria-label', `${n} of ${FIGHT.hearts} hearts`); heartsEl.hidden = meterEl.hidden = !on; heartsEl.style.display = meterEl.style.display = on ? '' : 'none'; }
    const full = meter >= FIGHT.pack; if (meter !== meterDrawn) { meterDrawn = meter; meterEl.firstChild.style.transform = `scaleX(${meter / FIGHT.pack})`; meterEl.className = full ? 'full' : ''; }
    const k = Math.round((1 - barkT / FIGHT.barkRest) * 100), look = full && camp ? 'full' : k; if (barkBtn && look !== barkLook) { barkLook = look; barkBtn.className = look === 'full' ? look : ''; const text = look === 'full' ? 'PACK!' : 'Bark'; if (barkBtn.textContent !== text) barkBtn.textContent = text; barkBtn.style.setProperty('--k', `${k}%`); }
    const king = camp?.crew.find((f) => f.kind === 'king' && f.hp > 0); bossEl.hidden = !king; if (king) bossEl.querySelector('i').style.transform = `scaleX(${king.hp / king.F.hp})`;
  }

  const api = {
    camps, toggle, pounce, bark, all,
    get on() { return on; }, get hearts() { return hearts; }, get fighting() { return !!camp; }, get airborne() { return !!hop && hop.t < FIGHT.pounce; }, get down() { return down > 0; }, get danger() { return !!(stink || (slam && !slam.wave)); }, get full() { return meter >= FIGHT.pack; },
    /** The middle of the bandits that still fight, or null: the camera looks a little toward it. */
    middle(out) { const a = alive(); if (!a.length || down > 0) return null; out.set(0, 0, 0); for (const f of a) out.add(f.p); return out.divideScalar(a.length); },
    get done() { return camps.filter((c) => c.clear).length; },
    get state() { return { on, hearts, meter, barkT, hits, barks, counters, combo, down, camp: camp ? camp.i : -1, pack, foes: camp ? camp.crew.map((f) => ({ kind: f.kind, state: f.state, hp: f.hp, loot: !!f.loot, x: f.p.x, z: f.p.z })) : [] }; }, // read by tests
    get dogs() { return all.filter((f) => f.dog.group.visible).map((f) => f.dog); },
    /** Hearts from a treat, or all of them at a checkpoint. */
    heal(n) { hearts = Math.min(FIGHT.hearts, hearts + n); },
    /** The level went back to a save, or to its start. */
    reset(list = []) { camps.forEach((c) => { if (c.crew) sleep(c); c.crew = c.fled = null; c.clear = list.includes(c.i); }); calmStart = true; safeT = 2; shove.set(0, 0, 0); restT = combo = 0; camp = null; hearts = FIGHT.hearts; meter = barkT = down = pack = 0; hop = null; ouch.style.opacity = 0; me.dog.setPose('auto'); },
    /** Where a buddy should run to help, or null. */
    help(b) {
      if (!camp || down > 0) return null; const bp = b.dog.group.position, p = me.dog.group.position; let f = null, least = 12; for (const q of alive()) { const d = far(q.p, bp); if (d < least) { least = d; f = q; } } if (!f) return null;
      b.nip = (b.nip ?? 2) - api.dt;
      if (least < 1.35 && b.nip <= 0 && f.state === 'circle') { b.nip = 3.5 + Math.random() * 2; b.dog.bark(); cue('bark', 0.25); set(f, 'hurt'); puff(f.p, 4); meter = Math.min(FIGHT.pack, meter + 0.5); }
      const d = Math.max(0.01, far(f.p, p)); return v.set(f.p.x + (f.p.x - p.x) / d * 1.0, f.p.y, f.p.z + (f.p.z - p.z) / d * 1.0);
    },
    dt: 0,
    /** Before the player moves: the pounce, the push of a hit, and a gentle turn toward the nearest bandit. */
    drive(dt) {
      api.dt = dt; restT -= dt; safeT -= dt; barkT = Math.max(0, barkT - dt); if ((comboT -= dt) < 0) combo = 0; const p = me.dog.group.position;
      if (down > 0) {
        me.speed = 0; if ((down -= dt) <= 0) { const w = wakeAt(); if (camp) { const c = camp; sleep(c); c.crew = null; camp = null; } hearts = FIGHT.hearts; meter = 0; safeT = 2; calmStart = true; me.dog.setPose('auto'); me.place(w); me.say('The bandits are back at their camp. You keep your treats'); }
        return true;
      }
      if (hop) {
        if (hop.f && hop.t < FIGHT.pounce * 0.6 && hop.f.state !== 'off') hop.yaw = Math.atan2(hop.f.p.x - p.x, hop.f.p.z - p.z); // it stays on its target for the first part
        me.heading += wrap(hop.yaw - me.heading) * (1 - Math.exp(-dt * 26)); me.speed = hop.v; hop.t += dt;
        if (hop.t >= FIGHT.pounce) { land(); hop = null; return true; }
        return true;
      }
      if (shove.lengthSq() > 0.01) { const x = p.x + shove.x * dt, z = p.z + shove.z * dt; if (canGo(x, z, p.x, p.z)) { p.x = x; p.z = z; } shove.multiplyScalar(Math.exp(-dt * 7)); }
      if (camp && !me.steering && !me.busy) { // only while the player does not steer
        const f = alive().sort((a, b) => far(a.p, p) - far(b.p, p))[0]; if (f && far(f.p, p) < 9) { const off = wrap(Math.atan2(f.p.x - p.x, f.p.z - p.z) - me.heading); if (Math.abs(off) > 0.12) me.heading += clamp(off, -1, 1) * dt * 2.6; }
      }
      return false;
    },
    update(dt, t) {
      const p = me.dog.group.position;
      if (hop) { const k = Math.min(1, hop.t / FIGHT.pounce); pose(me.dog, Math.sin(k * Math.PI) * FIGHT.hop, -0.42 * Math.cos(k * Math.PI)); }
      if (on && !camp) { // the nearest camp comes to life near the player; the others wait, because they share the same bandits
        const c = camps.filter((q) => !q.clear).sort((q, w) => far(q, p) - far(w, p))[0], d = c ? far(c, p) : 1e9;
        for (const q of camps) if (q.crew && !q.fled && (q !== c || d > 48)) { sleep(q); q.crew = null; }
        if (c && !c.crew && d < 42 && !camps.some((q) => q.fled)) settle(c);
        if (d > FIGHT.see) calmStart = false;
        if (c?.crew && d < (calmStart ? FIGHT.near : FIGHT.see) && down <= 0) { camp = c; gapT = 1.3; c.crew.forEach((f) => { set(f, 'alert'); f.sign.visible = true; f.dog.sniff(false); }); cue('chitter', 1); call(c.foes.includes('king') ? 'THE BANDIT KING!' : 'BANDITS!'); }
      }
      if (camp && far(camp, p) > FIGHT.leave) { const c = camp; sleep(c); c.crew = null; camp = null; } // it got away: the camp starts again
      gapT -= dt;
      for (const c of camps) if (c.crew) { for (const f of c.crew) if (f.state !== 'off') think(f, dt); if (c.fled && c.crew.every((f) => f.state === 'off')) { c.crew = null; c.fled = null; } }

      if (pack > 0) { // the cloud of the pack attack
        const near = alive().filter((f) => f.packed); pack -= dt;
        for (const f of near) if (Math.random() < dt * 40) { puff(f.p, 3, Math.random() < 0.5 ? '#fff6e2' : '#ffe9b0', 2.4, 2); spark(f.p, 2); }
        if (Math.random() < dt * 9) cue('hit', 0.3);
        if (pack <= 0) { for (const f of near) { f.packed = false; f.sore = 0; hurtFoe(f, FIGHT.packHurt, p, 8); } cue('hit', 1); freeze(0.12); }
      }
      if (slam?.wave) { slam.r += dt * 9; wave.show(slam.x, slam.z, slam.r, 0.55, 0.9 * (1 - slam.r / 5)); if (Math.abs(far(p, slam) - slam.r) < 0.45) hurtMe(slam); if (slam.r > 4.8) { slam = null; wave.hide(); } }
      if (stink) { stink.t -= dt; stink.hurt -= dt; if (Math.random() < dt * 26) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 1.5; puffs.shoot(stink.x + Math.sin(a) * r, groundH(stink.x, stink.z) + 0.15 + Math.random() * 0.4, stink.z + Math.cos(a) * r, 0, 0.35, 0, { color: Math.random() < 0.5 ? '#b7e34a' : '#8fc832', life: 0.8, fall: -0.2 }); } if (far(p, stink) < 1.5 && stink.t > 0) hurtMe(stink); if (stink.t <= 0) stink = null; }
      if (barkWave > 0) { barkWave += dt * 16; barkRing.show(p.x, p.z, barkWave, 0.35, 0.8 * (1 - barkWave / (FIGHT.bark + 0.5))); if (barkWave > FIGHT.bark) { barkWave = 0; barkRing.hide(); } }
      if (!camp && hearts < FIGHT.hearts && down <= 0 && (healT += dt) > FIGHT.heal) { healT = 0; hearts++; }
      puffs.update(dt); stars.update(dt); draw();
    },
  };
  draw(); return api;
}
