// Pee checkpoints (fire hydrants and hazard cones), poop power-ups and the stamina they change.
// A level opts in with `marks: [{ kind: 'hydrant' | 'cone', x, z }]` and `poops: [{ x, z }]` in its runLevel config.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createSpecks } from './feel.js';

/** The numbers to tune. Seconds, metres, and multipliers of the normal dog. */
export const RULES = {
  runFor: 12,       // seconds of running on a full bar
  restFor: 8,       // seconds to refill an empty bar
  peeFor: 1.8,      // seconds at a checkpoint before it saves
  strength: 1.35,   // after eating poop: speed, push-off, swimming and climbing
  strongStamina: 0.5, // after eating poop: share of the bar that is left to use
  strongFor: 30,    // seconds the poop lasts
};
const REACH = 1.7, STAND = 0.95, BODY = 0.75; // stop within REACH to pee; the dog steps to STAND; nobody walks closer than BODY

const V = (x, y, z) => new THREE.Vector3(x, y, z), C = (c) => new THREE.Color(c), UP = V(0, 1, 0);
/** One color for a part, or a function of height. */
export function paint(geo, color) {
  const P = geo.attributes.position, a = new Float32Array(P.count * 3), fixed = typeof color === 'string' && C(color);
  for (let i = 0; i < P.count; i++) (fixed || color(P.getY(i))).toArray(a, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
}
export const lathe = (rows, n = 24) => new THREE.LatheGeometry(rows.map(([r, y]) => new THREE.Vector2(r, y)), n);
const MODELS = {
  hydrant() {
    const red = '#e8331f', cap = '#f6f1e4', parts = [
      paint(lathe([[0, 0], [0.19, 0], [0.19, 0.05], [0.13, 0.06], [0.125, 0.12], [0.12, 0.5], [0.165, 0.51], [0.165, 0.555], [0.14, 0.56]]), red),
      paint(lathe([[0.15, 0.555], [0.148, 0.6], [0.125, 0.67], [0.08, 0.715], [0.035, 0.73], [0.035, 0.79], [0, 0.79]]), cap)];
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; parts.push(paint(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6).translate(Math.cos(a) * 0.162, 0.06, Math.sin(a) * 0.162), cap)); }
    for (const [turn, r, y] of [[0, 0.075, 0.36], [Math.PI / 2, 0.052, 0.4], [-Math.PI / 2, 0.052, 0.4]]) { // one wide outlet in front, two at the sides
      parts.push(paint(new THREE.CylinderGeometry(r, r, 0.1, 16).rotateX(Math.PI / 2).translate(0, y, 0.15).rotateY(turn), red), paint(new THREE.CylinderGeometry(r * 1.2, r * 1.2, 0.04, 8).rotateX(Math.PI / 2).translate(0, y, 0.21).rotateY(turn), cap), paint(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 5).rotateX(Math.PI / 2).translate(0, y, 0.245).rotateY(turn), cap));
    }
    return parts;
  },
  cone() {
    const side = (y) => 0.165 - (y - 0.04) * 0.2, band = (y0, y1, c) => paint(lathe([[side(y0), y0], [side(y1), y1]]), c), orange = '#ff6a13', white = '#ffffff';
    return [paint(new THREE.BoxGeometry(0.42, 0.045, 0.42).translate(0, 0.0225, 0), orange), band(0.04, 0.24, orange), band(0.24, 0.36, white), band(0.36, 0.48, orange), band(0.48, 0.57, white), band(0.57, 0.72, orange), paint(lathe([[side(0.72), 0.72], [0.022, 0.735], [0, 0.735]]), orange)];
  },
  poop() {
    const brown = (y) => C('#5a3218').lerp(C('#a4642f'), THREE.MathUtils.clamp(y / 0.24, 0, 1));
    return [[0.1, 0.055, 0.05], [0.068, 0.048, 0.115], [0.036, 0.04, 0.17]].map(([R, r, y]) => paint(new THREE.TorusGeometry(R, r, 10, 20).rotateX(Math.PI / 2 + 0.12).translate(0, y, 0), brown))
      .concat(paint(new THREE.SphereGeometry(0.07, 10, 8).translate(0, 0.07, 0), brown), paint(new THREE.ConeGeometry(0.036, 0.09, 10).rotateZ(-0.35).translate(0.012, 0.225, 0), brown));
  },
};
function place(scene, kind, spots, material) { // one draw call for each kind
  const m = new THREE.InstancedMesh(mergeGeometries(MODELS[kind]()), material, spots.length), M = new THREE.Matrix4();
  spots.forEach((s, i) => m.setMatrixAt(i, M.makeRotationY(s.turn ?? i * 2.1).setPosition(s.x, s.y, s.z)));
  m.castShadow = m.receiveShadow = true; m.name = kind; scene.add(m); return m;
}
function badge(draw) { // a drawn sign that floats over a checkpoint
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  g.lineWidth = 9; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#fff'; draw(g);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({ map, alphaTest: 0.5, transparent: false, fog: false });
}
const drop = (g) => { g.fillStyle = '#ffc400'; g.beginPath(); g.moveTo(64, 14); g.bezierCurveTo(72, 40, 100, 56, 100, 82); g.arc(64, 82, 36, 0, Math.PI); g.bezierCurveTo(28, 56, 56, 40, 64, 14); g.closePath(); g.fill(); g.stroke(); };
const tick = (fill) => (g) => { g.fillStyle = fill; g.beginPath(); g.arc(64, 64, 46, 0, 6.3); g.fill(); g.stroke(); g.lineWidth = 13; g.beginPath(); g.moveTo(43, 66); g.lineTo(58, 82); g.lineTo(87, 48); g.stroke(); };

/**
 * snapshot() -> plain progress of the level; restore(progress | null) puts it back, null = the level's start.
 * cue, toast: the level's sound and message functions. Every frame: read power and canRun, then call update().
 */
export function createMarks(scene, { id, marks, poops = [], groundH, snapshot, restore, cue, toast }) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), key = 'dog-save-' + id;
  const at = (s) => ({ ...s, y: groundH(s.x, s.z) }), spots = marks.map(at), piles = poops.map((s) => ({ ...at(s), eaten: false }));
  for (const kind of ['hydrant', 'cone']) { const list = spots.filter((s) => s.kind === kind); if (list.length) place(scene, kind, list, mat); }
  const heap = piles.length ? place(scene, 'poop', piles, mat) : null;
  const signs = { fresh: badge(drop), used: badge(tick('#7f9aa8')), saved: badge(tick('#22b455')) }; // yellow drop = not used, green tick = you restart here, gray tick = used
  spots.forEach((s) => { s.sign = new THREE.Sprite(signs.fresh); scene.add(s.sign); });
  const wet = createSpecks(scene, 90, 0.05), puffs = createSpecks(scene, 60, 0.2);

  let used = new Set(), saved = -1, stamina = 1, tired = false, strongT = 0;
  let near = -1, armed = true, peeT = 0, side = 1, yaw = 0, eatT = 0, puffT = 0, sweatT = 0;
  const M4 = new THREE.Matrix4(), from = V(0, 0, 0);
  const showSigns = () => spots.forEach((s, i) => (s.sign.material = i === saved ? signs.saved : used.has(i) ? signs.used : signs.fresh));
  const showPile = (i) => { heap.setMatrixAt(i, piles[i].eaten ? M4.makeScale(0, 0, 0) : M4.makeRotationY(i).setPosition(piles[i].x, piles[i].y, piles[i].z)); heap.instanceMatrix.needsUpdate = true; };

  // ---- save ----
  const read = () => { try { const s = JSON.parse(localStorage.getItem(key)); return s && spots[s.saved] ? s : null; } catch { return null; } };
  let won = false, last = read(); // last is also kept here, so a restart works where storage is blocked
  const write = (s) => { last = s; try { s ? localStorage.setItem(key, JSON.stringify(s)) : localStorage.removeItem(key); } catch { /* storage blocked: the save lasts until the page closes */ } backBtn.hidden = !s; };
  function load() {
    won = false; restore(last && last.level); used = new Set(last ? last.used.filter((i) => spots[i]) : []); saved = last ? last.saved : -1;
    stamina = 1; tired = false; strongT = peeT = yaw = 0; armed = false; near = saved;
    piles.forEach((p, i) => { p.eaten = false; showPile(i); }); showSigns();
  }

  // ---- on screen: stamina bar with the strength sign, and two buttons ----
  const css = document.head.appendChild(document.createElement('style'));
  css.textContent = `#stamina{position:fixed;left:14px;top:14px;display:flex;align-items:center;gap:6px;font:700 15px system-ui;color:#fff;text-shadow:0 1px 3px #0009;pointer-events:none}
    #stamina>div{width:104px;height:16px;border:2px solid #fff;border-radius:10px;background:#0005;overflow:hidden;position:relative}
    #stamina i{position:absolute;inset:0;transform-origin:left;background:#3fd05f} #stamina b{position:absolute;inset:0 0 0 50%;background:repeating-linear-gradient(45deg,#4a2a14 0 5px,#7a4a22 5px 10px);display:none}
    #stamina.strong i{background:#a6e02c} #stamina.strong b{display:block} #stamina.tired i{background:#ff5a3c}
    #marks{display:flex;flex-wrap:wrap;gap:8px;flex:1 1 100%}
    #hud{top:44px!important}`;
  const bar = Object.assign(document.createElement('div'), { id: 'stamina', innerHTML: '<span>⚡</span><div role="meter" aria-label="Stamina" aria-valuemin="0" aria-valuemax="100"><i></i><b></b></div><span></span>' });
  const [, meter, power] = bar.children, fill = meter.firstChild;
  const box = Object.assign(document.createElement('div'), { id: 'marks' }), button = (text, title, fn) => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: text, title }); b.addEventListener('click', () => fn(b)); box.appendChild(b); return b; };
  const back = () => { if (last) { load(); toast('Back at your checkpoint'); } };
  const backBtn = button('↺ Checkpoint', 'Back to the last checkpoint (R)', back); backBtn.hidden = !last;
  let sure = 0;
  button('⏮ Start over', 'Forget the checkpoint and start this level again', (b) => { // two taps, because it deletes the save
    if (sure) { clearTimeout(sure); sure = 0; b.textContent = '⏮ Start over'; write(null); load(); }
    else { b.textContent = 'Tap again to start over'; sure = setTimeout(() => { sure = 0; b.textContent = '⏮ Start over'; }, 3000); }
  });
  document.body.append(bar);
  addEventListener('keydown', (e) => { if (e.code === 'KeyR' && !e.repeat && !e.metaKey && !e.ctrlKey) back(); });

  const api = {
    get power() { return strongT > 0 ? RULES.strength : 1; },
    get canRun() { return !tired; },
    get yaw() { return yaw; }, // turn of the dog's body toward the checkpoint; the camera stays with the player's heading
    get count() { return `💧 ${used.size}/${spots.length}`; },
    get state() { return { used: [...used], saved, stamina, tired, strongT, peeing: peeT > 0 }; }, // read by tests
    spots, piles, box, // box: the two buttons, for the menu
    /** Push a dog out of the props, so it slides around them. */
    keepOut(p) { for (const s of spots) { const x = p.x - s.x, z = p.z - s.z, d = Math.hypot(x, z); if (d < BODY && d > 1e-4) { p.x = s.x + x / d * BODY; p.z = s.z + z / d * BODY; } } },
    refill() { stamina = strongT > 0 ? RULES.strongStamina : 1; tired = false; },
    finish() { write(null); won = true; }, // the level is won: the next visit starts fresh
    update(dt, t, { dog, speed, heading, running, steering }) {
      const p = dog.group.position, dry = dog.mode === 'land';
      // stamina
      const max = strongT > 0 ? RULES.strongStamina : 1;
      stamina = Math.min(max, Math.max(0, stamina + (running ? -dt / RULES.runFor : dt / RULES.restFor)));
      if (stamina <= 0) tired = true; else if (stamina > max * 0.35) tired = false;
      strongT = Math.max(0, strongT - dt);
      // a pile is eaten by touching it
      piles.forEach((q, i) => { if (!q.eaten && Math.hypot(q.x - p.x, q.z - p.z) < 0.7) { q.eaten = true; showPile(i); strongT = RULES.strongFor; stamina = Math.min(stamina, RULES.strongStamina); eatT = 0.7; cue('munch'); toast('Yuck! Strong 💪 but tires fast'); } });
      if (eatT > 0 && (eatT -= dt) <= 0) dog.sniff(false); else if (eatT > 0) dog.sniff(true);

      // checkpoint: stop beside one and the dog pees
      const here = spots.findIndex((s) => Math.hypot(s.x - p.x, s.z - p.z) < REACH);
      if (here !== near) { near = here; armed = true; }
      if (peeT <= 0 && armed && near >= 0 && dry && !steering && Math.abs(speed) < 0.5) {
        const s = spots[near], a = Math.atan2(s.x - p.x, s.z - p.z), turn = (y) => Math.atan2(Math.sin(y - heading), Math.cos(y - heading));
        side = Math.abs(turn(a - Math.PI / 2)) < Math.abs(turn(a + Math.PI / 2)) ? 1 : -1; // the leg that is nearer to its side of the prop
        peeT = 1e-6; api.goal = turn(a - side * Math.PI / 2); cue('pee');
      }
      if (peeT > 0) {
        const s = spots[near];
        if (steering || !s) peeT = 0; // the player is always in control: moving stops it, and nothing is saved
        else {
          peeT += dt;
          const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz) || 1, step = (STAND - d) * (1 - Math.exp(-dt * 6)); p.x += dx / d * step; p.z += dz / d * step;
          if (peeT > 0.55 && peeT < RULES.peeFor - 0.2) { // an arc that lands on the prop: drops all along it, so it is whole at any frame rate
            dog.group.localToWorld(from.set(side * 0.12, -0.12, -0.2)); const T = 0.27, r = 0.15, vx = (s.x + dx / d * r - from.x) / T, vy = (s.y + 0.25 - from.y) / T + 4.9 * T, vz = (s.z + dz / d * r - from.z) / T;
            for (let n = 0; n < 16; n++) { const q = (n + Math.random()) / 16 * T; wet.shoot(from.x + vx * q, from.y + vy * q - 4.9 * q * q, from.z + vz * q, vx, vy - 9.8 * q, vz, { color: '#ffe14a', life: Math.min(0.066, T - q + 0.01) }); }
          }
          if (peeT > RULES.peeFor) {
            peeT = 0; armed = false; used.add(near); saved = near; api.refill();
            if (!won) write({ saved, used: [...used], level: snapshot() }); // a finished level is not saved: it would open finished
            showSigns(); cue('treat'); toast(won ? 'Marked!' : 'Checkpoint saved');
            for (let n = 0; n < 16; n++) { const a = n / 16 * 6.283; puffs.shoot(s.x, s.y + 0.8, s.z, Math.cos(a) * 1.6, 1.8, Math.sin(a) * 1.6, { color: n % 2 ? '#ffe14a' : '#5be37f', life: 0.7 }); }
          }
        }
      }
      yaw += ((peeT > 0 ? api.goal : 0) - yaw) * (1 - Math.exp(-dt * 9));
      dog.pee(peeT > 0.3 ? side : 0);

      // what the dog looks like: a green stink cloud while strong, blue sweat while out of breath
      if ((puffT -= dt) < 0) {
        puffT = 0.08; const stink = (x, y, z, r) => puffs.shoot(x + (Math.random() - 0.5) * r, y, z + (Math.random() - 0.5) * r, (Math.random() - 0.5) * 0.3, 0.3, (Math.random() - 0.5) * 0.3, { color: Math.random() < 0.5 ? '#8fe03a' : '#5fae2c', life: 0.8, fall: -0.5 });
        if (strongT > 0) for (let n = 0; n < 2; n++) stink(p.x, p.y + 0.1 + Math.random() * 0.25, p.z, 0.9);
        const q = piles[(Math.random() * piles.length) | 0]; if (q && !q.eaten) stink(q.x, q.y + 0.25, q.z, 0.15);
      }
      if (tired && (sweatT -= dt) < 0) { sweatT = 0.12; dog.mouthWorld(from); wet.shoot(from.x, from.y + 0.3, from.z, (Math.random() - 0.5) * 3, 2.2, (Math.random() - 0.5) * 3, { color: '#7fd4ff', life: 0.6 }); }
      wet.update(dt); puffs.update(dt);

      spots.forEach((s, i) => { const k = i === near && peeT > 0 ? 1 + 0.5 * Math.min(1, peeT / RULES.peeFor) : 1; s.sign.position.set(s.x, s.y + 1.2 + (used.has(i) ? 0 : Math.sin(t * 2.5 + i) * 0.07), s.z); s.sign.scale.setScalar(0.42 * k); s.sign.visible = Math.hypot(s.x - p.x, s.z - p.z) < 50; });
      fill.style.transform = `scaleX(${stamina.toFixed(3)})`; meter.setAttribute('aria-valuenow', Math.round(stamina * 100));
      bar.className = tired ? 'tired' + (strongT > 0 ? ' strong' : '') : strongT > 0 ? 'strong' : '';
      power.textContent = strongT > 0 ? `💪 ${Math.ceil(strongT)}` : '';
    },
  };
  if (last) load();
  return api;
}
