// Grounded land gait (step 8): paws plant on the ground and stay put while the body moves over them.
// Stride is driven by distance travelled (not time), so paws don't slide at any speed.
// Walk, trot and gallop are separate footfall patterns; a change of gait eases over a few steps. Each leg is solved with 2-bone IK
// (hip + knee, sagittal plane) to reach its planted or swinging paw. Body height and pitch follow
// the ground under the front and hind legs through critically damped springs.
// Idea borrowed from NVIDIA MotionBricks: target poses (footfalls) + spring smoothing, done procedurally.
// `?gait=old` turns it off for side-by-side comparison.
import * as THREE from 'three';
import { SUMMER } from './cinema.js';

export const OLD_GAIT = typeof location !== 'undefined' && new URLSearchParams(location.search).get('gait') === 'old';
/** rolling cost of all gait solves per frame, in ms (shown in the F3 overlay) */
const gaitStats = { ms: 0, acc: 0 };
/** call once per frame from the HUD: smoothed ms spent in gait solves last frame */
export function gaitFrameMs() { gaitStats.ms += (gaitStats.acc - gaitStats.ms) * 0.05; gaitStats.acc = 0; return gaitStats.ms; }

// leg order matches dog.js: fore pair, then hind pair. A leg lands at phase (1 - off) and stands for `duty` of the stride.
// heave, pitch: rise and fall of the trunk; flex: the loin rounds and stretches; sway: hips swing; nod: neck
// narrow, hind: how far fore and hind paws land inwards of the hips; hips: the rump goes over the hind paw that carries it, the shoulders the other way
const GAITS = [
  { off: [0.75, 0.25, 0.0, 0.5], duty: 0.64, step: 0.15, heave: 0.012, pitch: 0.012, flex: 0, sway: 0.085, nod: SUMMER ? 0.075 : 0.045, narrow: SUMMER ? 0.08 : 0.25, hind: SUMMER ? 0.34 : 0.25, hips: 0.10 },   // walk: lateral sequence, 4 beats
  { off: [0.5, 0.0, 0.0, 0.5], duty: 0.42, step: 0.2, heave: 0.032, pitch: 0, flex: 0, sway: 0.06, nod: 0.02, narrow: SUMMER ? 0.15 : 0.4, hind: 0.4, hips: 0.06 },           // trot: diagonal pairs, a short float
  { off: [0.55, 0.45, 0.0, 0.9], duty: 0.27, step: 0.26, heave: 0.05, pitch: SUMMER ? 0.10 : 0.085, flex: SUMMER ? 0.4 : 0.3, sway: 0, nod: SUMMER ? 0.12 : 0.08, narrow: SUMMER ? 0.15 : 0.35, hind: SUMMER ? 0.2 : 0.35, hips: 0 },      // gallop: hinds, stretched float, fores, gathered float
];
const UP = [0.55, 2.6], DOWN = [0.4, 2.0];  // Froude number v²/(g·leg) where a dog changes gait, so short legs change sooner

const frac = (x) => x - Math.floor(x);
const TAU = Math.PI * 2, wrap = (x) => x - Math.round(x);
const ease = (s) => s * s * (3 - 2 * s);

// critically damped spring toward target (no overshoot, no jitter)
function spring(st, target, dt, w = 12) {
  const x = st.x - target, a = w * w * x + 2 * w * st.v;
  st.v -= a * dt; st.x += st.v * dt;
  return st.x;
}

export function createGait({ legs, rig, group, B, S, segLen, pawR }) {
  const L1 = segLen, L2 = segLen + pawR;               // rig units (hip->knee, knee->sole)
  const reach = (L1 + L2) * 0.97;                       // keep a little bend in the leg
  const whole = SUMMER && B.model;                      // one skin over all bones: it tears when a leg folds up over the back
  const CROUCH = whole ? 0.05 : 0.13;                   // body sits this fraction of leg length lower so planted paws stay in reach
  const state = legs.map(() => ({ planted: null, swing: null }));
  const lastPos = new THREE.Vector3(), tmp = new THREE.Vector3(), home = new THREE.Vector3(), to = new THREE.Vector3(), inv = new THREE.Matrix4();
  const cur = { ...GAITS[0], off: [...GAITS[0].off] };
  let phase = 0, init = false, lastYaw = 0, weight = 0, which = 0, go = 0, crab = 0, fresh = 1, clock = Math.random() * 9;
  const pitch = { x: 0, v: 0 }, lift = { x: 0, v: 0, at: null }, bank = { x: 0, v: 0 }, turn = { x: 0, v: 0 }, sink = { x: 0, v: 0 }; // sink: how far the body gives after a step down
  const ROOM = 0.48 * (L1 + L2), need = [0, 0]; // a paw stays at least this far below its hip; need: what is missing at the shoulders and at the hips
  const HOLD = 1.1 * (L1 + L2);                         // hip to paw: with more than that the drawn leg lifts the paw off
  legs.forEach((l) => { l.foot = new THREE.Vector3(); l.aim = new THREE.Vector3(); l.goal = new THREE.Vector3(); l.fk = new THREE.Vector3(); }); // where the paw belongs (world), and where the two-bone leg got it (rig)

  // point under a hip when the dog stands at (x, z) facing yaw; at speed the paws land closer to the midline
  function under(out, l, x, z, yaw) {
    const hx = l.hip.position.x * S * (1 - (l.front ? cur.narrow : cur.hind) * go), hz = (l.hip.position.z * Math.cos(pitch.x) + l.hip.position.y * Math.sin(pitch.x)) * S + (l.front ? api.body.reach * B.legH : 0);
    return out.set(x + Math.cos(yaw) * hx + Math.sin(yaw) * hz, 0, z - Math.sin(yaw) * hx + Math.cos(yaw) * hz);
  }

  function solve(l, foot, w, air) {
    // foot (world) -> rig local -> relative to hip, sagittal plane only
    tmp.copy(l.foot.copy(foot)).applyMatrix4(inv);
    if (whole) { // what the body could not make up for: too high under the hip, or too far out to the side
      const x = l.hip.position.x, most = 0.45 * (L1 + L2), y = l.hip.position.y - room(l);
      if (tmp.y > y || Math.abs(tmp.x - x) > most) l.foot.copy(tmp.set(THREE.MathUtils.clamp(tmp.x, x - most, x + most), Math.min(tmp.y, y), tmp.z)).applyMatrix4(rig.matrixWorld);
      const z = l.hip.position.z, far = Math.sqrt(Math.max(HOLD ** 2 - (tmp.y - l.hip.position.y) ** 2, 0)); // a paw in the air that the leg cannot reach (downhill, nose down) steps shorter; the skin would pull it up
      if (air && Math.abs(tmp.z - z) > far) { tmp.z = THREE.MathUtils.clamp(tmp.z, z - far, z + far); l.foot.copy(tmp).applyMatrix4(rig.matrixWorld); }
    }
    const dz = tmp.z - l.hip.position.z, dy = tmp.y - l.hip.position.y, far = Math.hypot(dy, dz);
    const d = THREE.MathUtils.clamp(far, Math.abs(L1 - L2) + 1e-3, reach); // keep the solve inside reach
    l.fk.copy(l.hip.position); l.fk.y += dy * d / far; l.fk.z += dz * d / far;
    const phi = Math.atan2(-dz, -dy);
    const alpha = Math.acos(THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    const beta = Math.PI - Math.acos(THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
    // fore legs bend at the elbow one way, hind legs at the hock the other (matches dog.js rest pose)
    const t1 = l.front ? phi - alpha : phi + alpha, t2 = l.front ? beta : -beta;
    l.hip.rotation.x = THREE.MathUtils.lerp(l.hip.rotation.x, t1, w);
    l.knee.rotation.x = THREE.MathUtils.lerp(l.knee.rotation.x, t2, w);
  }

  const room = (l) => ROOM * (l.front ? 1 - 0.5 * api.body.bow : 1); // in a play bow the elbows go down
  const api = {
    /** what alive.js adds: x, y, z and reach in leg lengths, the rest in radians, bow 0..1 */
    body: { x: 0, y: 0, z: 0, pitch: 0, roll: 0, flex: 0, reach: 0, bow: 0 },
    bank: 0, weight: 0, state, legs,
    /** what the trunk does this frame, for the bones of the skinned dogs (dogmesh.js) */
    spine: { flex: 0, yaw: 0, roll: 0, nod: 0, turn: 0, go: 0, run: 0 },
    /** call after dog.js has set the old sine pose; blends IK over it by `want` (0..1) */
    update(dt, speed, ground, want, posing, twist = 0) { // twist: how far a wet dog that shakes itself rolls now
      const t0 = performance.now(), { clamp, lerp } = THREE.MathUtils;
      weight = lerp(weight, OLD_GAIT ? 0 : want, 1 - Math.exp(-dt * 5)); api.weight = weight;
      const pos = group.position, yaw = group.rotation.y;
      if (!init) { lastPos.copy(pos); lastYaw = yaw; init = true; }
      const moved = Math.hypot(pos.x - lastPos.x, pos.z - lastPos.z);
      const yawRate = clamp((THREE.MathUtils.euclideanModulo(yaw - lastYaw + Math.PI, TAU) - Math.PI) / Math.max(dt, 1e-4), -4, 4);
      if (whole && moved > 1e-4) { const a = Math.atan2(pos.x - lastPos.x, pos.z - lastPos.z) - yaw - (speed < 0 ? Math.PI : 0); crab += (Math.atan2(Math.sin(a), Math.cos(a)) - crab) * (1 - Math.exp(-dt * 12)); } // a dog that slides along a wall does not go where it looks
      lastPos.copy(pos); lastYaw = yaw; clock += dt;
      const v = Math.abs(speed), sp = api.spine, moving = v > 0.15 && moved > 1e-4;
      go = lerp(go, moving ? 1 : 0, 1 - Math.exp(-dt * 6)); sp.go = go * weight;
      sp.run = lerp(sp.run, clamp(v / 5, 0, 1), 1 - Math.exp(-dt * 6));

      if (weight < 0.01) { state.forEach((s) => { s.planted = null; s.swing = null; }); lift.at = null; legs.forEach((l) => { l.near = false; }); api.bank = rig.position.x = rig.position.z = rig.rotation.y = sp.flex = sp.yaw = sp.roll = sp.nod = 0; sp.turn *= Math.exp(-dt * 6); record(t0); return; }

      // choose the gait, then ease toward it; stride length follows leg length and speed (Alexander: 2.3 Fr^0.3 legs)
      const Fr = v * v / (9.8 * B.legH);
      const gaitWas = which; if (which < 2 && Fr > UP[which]) which++; else if (which > 0 && Fr < DOWN[which - 1]) which--;
      if (which !== gaitWas) fresh = 0; fresh += dt;
      const G = GAITS[which], k = 1 - Math.exp(-dt * (whole ? 9 * ease(Math.min(1, fresh / 0.25)) : 7)); // the change begins softly, or the whole body jumps
      for (const n in G) if (n !== 'off') cur[n] += (G[n] - cur[n]) * k;
      G.off.forEach((o, i) => { cur.off[i] += wrap(o - cur.off[i]) * k; });
      const stride = B.legH * clamp(2.3 * Fr ** 0.3, 0.6, 4.4), cycleT = stride / Math.max(v, 0.05);
      const duty = Math.min(cur.duty, 1.05 * B.legH / stride); // a paw leaves the ground before the leg is overstretched
      const dPhase = moving ? moved / stride : 0; phase = frac(phase + dPhase);

      // body: pitch + height from fore/hind ground, and the rise and fall of the gait
      const span = Math.abs(legs[0].hip.position.z - legs[2].hip.position.z) * S, sy = Math.sin(yaw), cy = Math.cos(yaw), hs = span * 0.5; // span: from fore to hind paws; a model that has just loaded may move them
      const soon = whole ? clamp(speed * 0.14, -0.9, 0.9) : 0; // the springs below are this far behind, so they look ahead: a dog is up when its paws reach the step
      const gF = ground(pos.x + sy * (hs + soon), pos.z + cy * (hs + soon)), gH = ground(pos.x - sy * (hs - soon), pos.z - cy * (hs - soon)), gC = ground(pos.x, pos.z);
      const wave = (n, at) => Math.cos(TAU * n * (phase - at)) * go, gallop = cur.flex / GAITS[2].flex, mid = duty / 2; // mid: the first hind paw is halfway through its stance
      const rise = -cur.heave * lerp(wave(2, mid), wave(2, 0.17), gallop), tip = lerp(cur.pitch * wave(2, mid + 0.15), cur.pitch * wave(1, 0.62), gallop);
      sp.flex = -cur.flex * wave(1, 0.92) * weight;     // rounded in the gathered float, stretched in the other
      sp.yaw = cur.sway * wave(1, 0) * weight; sp.roll = -cur.sway * 0.8 * wave(1, mid) * weight;
      const lean = whole ? -cur.sway * 0.6 * wave(1, mid + cur.off[2] - cur.off[0]) : 0; sp.roll -= lean / 1.5 * weight; // the shoulders drop over the fore leg that swings, the hips over the hind leg: the trunk twists (dogmesh.js turns the hips by 1.5 times roll)
      sp.nod = (cur.nod * lerp(wave(2, 0.33), wave(1, 0.55), gallop) - tip * 0.7) * weight;
      sp.turn = spring(turn, clamp(0.6 * yawRate / Math.max(v, whole ? 1.8 : 1), -0.45, 0.45), dt, 7);
      const shift = Math.sin(clock * 0.55) * Math.sin(clock * 0.23) * 0.022 * (1 - go); // standing: weight goes from side to side
      const step = gF - gH, fold = whole ? Math.sign(step) * clamp(Math.abs(step) - span * 0.12, 0, 0.4 * B.legH) : 0; // on a step the legs above it fold, and the back stays nearly level
      rig.rotation.x = lerp(rig.rotation.x, spring(pitch, clamp(-Math.atan2(step - fold, span), -0.5, 0.5), dt, 10) + tip, weight);
      const fell = lift.v, high = (gF + gH - Math.abs(fold)) / 2; // skinned dogs: a height in the world, as dog.js eases pos.y on its own
      if (whole && (lift.at === null || Math.abs(pos.y - lift.at) > 1)) { lift.x = high; lift.v = 0; } lift.at = pos.y; // set down somewhere else
      rig.position.y = lerp(rig.position.y, spring(lift, whole ? high : high - gC, dt, 14) - (whole ? pos.y - B.legH : 0) - (L1 + L2) * S * CROUCH + rise * B.legH, weight);
      if (whole) { // landing: what stops the fall presses the body down, and it comes up again with one soft bounce; the chest gives most
        const h = Math.min(dt, 0.033); if (fell < -0.25) sink.v -= Math.max(0, lift.v - fell) * 1.3;
        sink.v += (-110 * sink.x - 9 * sink.v) * h; sink.x = Math.max(sink.x + sink.v * h, -0.16 * B.legH);
        rig.position.y += sink.x * weight; rig.rotation.x -= sink.x * 0.9 * weight; sp.nod -= sink.x * 1.2 * weight;
      }
      rig.rotation.z = api.bank = (spring(bank, clamp(-yawRate * v * 0.022, -0.2, 0.2), dt, 8) - shift + lean) * weight;
      rig.position.x = (-bank.x * 0.6 * B.legH + shift * S) * weight; // the lean pivots on the paws
      rig.rotation.z += twist * weight; rig.position.x -= (lean * 0.25 * S + twist * 0.15 * B.legH) * weight; // the trunk rolls and shifts over the paws, the legs give, the paws stay
      if (whole) { const b = api.body, w = weight; rig.position.y += b.y * B.legH * w; rig.position.z = b.z * B.legH * w; rig.position.x += b.x * B.legH * w; rig.rotation.x += b.pitch * w; api.bank += b.roll * w; rig.rotation.z += b.roll * w; sp.flex += b.flex * w;
        rig.rotation.y = -Math.sign(legs[2].hip.position.x) * cur.hips * wave(1, mid) * w; }
      rig.updateWorldMatrix(true, false); inv.copy(rig.matrixWorld).invert();

      let swinging = 0; for (const s of state) if (s.swing) swinging++;
      const stepH = B.legH * cur.step, dir = Math.sign(speed || 1), spin = whole && !moving && Math.abs(yawRate) > 0.3, quick = spin || (whole && api.body.bow > 0.05); // turning on the spot, or going down to play: two paws at a time, and they step ahead of the turn
      legs.forEach((l, i) => {
        const s = state[i], p = frac(phase + cur.off[i]), due = moving && p >= duty;
        under(home, l, pos.x, pos.z, yaw);
        if (!s.planted) s.planted = home.clone().setY(ground(home.x, home.z));
        const hx = home.x, hz = home.z, drift = Math.hypot(s.planted.x - home.x, s.planted.z - home.z);
        // a paw far away (teleport) starts over
        if (!s.swing && drift > B.legH * 3) s.planted.copy(home).setY(ground(home.x, home.z));
        // swing when the stride says so, when the leg is overstretched, or (standing) when the paw is not under the dog
        if (!s.swing && (due || drift > B.legH || (!moving && !posing && drift > B.legH * 0.16 && (swinging === 0 || (quick && swinging === 1 && !state[i ^ (spin ? 2 : 3)].swing && !state[i ^ (spin ? 1 : 2)].swing))))) { s.swing = { from: s.planted.clone(), t: 0 }; swinging++; }
        let foot = s.planted;
        if (s.swing) {
          const sw = s.swing, left = due ? (1 - p) * cycleT : spin ? (1 - sw.t) * 0.15 + 0.09 : 0; // seconds until this paw is due on the ground
          sw.t = Math.min(1, sw.t + (due ? (1 - sw.t) * dPhase / (1 - p + dPhase) : dt / (moving ? (whole ? 0.12 : 0.08) : quick ? 0.15 : 0.22)));
          // land where the hip will be, ahead by half a stance, so the paw passes under the hip mid-stance
          const y1 = yaw + yawRate * left, y2 = yaw + yawRate * left * 0.5, go1 = v * left * dir, lead = moving ? stride * duty * 0.5 * dir : 0;
          under(to, l, pos.x + Math.sin(y2 + crab) * go1 + Math.sin(y1 + crab) * lead, pos.z + Math.cos(y2 + crab) * go1 + Math.cos(y1 + crab) * lead, y1);
          to.y = ground(to.x, to.z);
          foot = home.lerpVectors(sw.from, to, ease(sw.t)); foot.y += Math.sin(sw.t * Math.PI) * stepH;
          if (sw.t >= 1) { s.planted.copy(to); s.swing = null; swinging--; if (moving) api.onStep?.(s.planted); }
        }
        const far = Math.hypot(foot.x - hx, foot.z - hz) / (B.legH * 1.4); // a dog pulled away fast drags its paw: a leg never stretches
        if (far > 1) { foot.x = hx + (foot.x - hx) / far; foot.z = hz + (foot.z - hz) / far; }
        if (whole) { // when the dog runs into something, or the ground breaks off, the landing place jumps; the paw moves there
          const most = (s.swing ? Math.min(12, 18 * B.legH) : 12) * dt, was = l.aim, x = foot.x - hx, z = foot.z - hz, near = l.near && Math.hypot(x - was.x, foot.y - was.y, z - was.z) < B.legH * 3, to = (a, b) => (near ? a + clamp(b - a, -most, most) : b);
          was.set(to(was.x, x), to(was.y, foot.y), to(was.z, z)); l.near = true; foot = tmp.set(hx + was.x, was.y, hz + was.z);
          if (!s.swing && Math.hypot(foot.x - s.planted.x, foot.z - s.planted.z) > 0.02) s.planted.set(foot.x, ground(foot.x, foot.z), foot.z); // it lands where it got to
        }
        l.goal.copy(foot);
      });
      if (whole) { // paws higher than the legs can fold: the shoulders or the hips go up with them
        need[0] = need[1] = 0; legs.forEach((l, i) => { const k = i >> 1; need[k] = Math.max(need[k], tmp.copy(l.goal).applyMatrix4(inv).y - l.hip.position.y + room(l)); });
        rig.rotation.x = clamp(rig.rotation.x - Math.atan2((need[0] - need[1]) * S, span) * weight, -0.6, 0.6); rig.position.y += (need[0] + need[1]) / 2 * S * weight;
        rig.updateWorldMatrix(true, false); inv.copy(rig.matrixWorld).invert();
      }
      if (whole && moving) legs.forEach((l, i) => { // a planted paw that the leg can no longer hold steps off; it is not dragged
        const s = state[i]; if (s.swing) { s.held = false; return; }
        tmp.copy(l.goal).applyMatrix4(inv).sub(l.hip.position); const bent = tmp.y > 0.01 - room(l) || Math.abs(tmp.x) > 0.45 * (L1 + L2) + 0.01, free = !bent && Math.hypot(tmp.y, tmp.z) < HOLD;
        if (bent || (!free && s.held)) s.swing = { from: s.planted.clone(), t: 0 }; s.held = free;
      });
      legs.forEach((l, i) => solve(l, l.goal, weight, !!state[i].swing));
      record(t0);
    },
    reset() { state.forEach((s) => { s.planted = null; s.swing = null; }); init = false; },
  };
  return api;
}

function record(t0) { gaitStats.acc += performance.now() - t0; }
