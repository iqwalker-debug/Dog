// What makes a dog look alive, on top of its gait (summer look, skinned dogs only):
// makeAlive - one dog: weight in starts and stops, the head that turns first, breath and panting, small things a waiting dog does, tail and mood, play bow
// makePals  - the buddies of a level: they greet, bow, chase each other, wait at the water's edge and rest when you rest
import * as THREE from 'three';

const { clamp, lerp } = THREE.MathUtils, rnd = (a, b) => a + Math.random() * (b - a), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const spring = (s, goal, dt, w, soft = 2) => { s.v += (w * w * (goal - s.x) - soft * w * s.v) * dt; return (s.x += s.v * dt); }; // soft 2: no overshoot
const hump = (x) => Math.sin(Math.PI * clamp(x, 0, 1)) ** 2; // 0 -> 1 -> 0, soft at both ends

export function makeAlive({ gait, group, legH, neck, head, jaw, ears, tail }) {
  const body = gait.body, sp = gait.spine, st = () => ({ x: 0, v: 0 });
  const push = st(), lead = st(), nod = st(), side = st(), cock = st(), rump = st(), sway = tail.map(() => 0);
  let soon = 0, noseB = 0, still = 0, sitAt = rnd(5, 11), lieAt = sitAt + rnd(7, 16), heat = 0.55, pant = 1, pantT = rnd(6, 14), breath = rnd(0, 9), was = 0, yaw0 = null, want = null, mood = 0.5, bowB = 0, bowing = false;
  let chest = null, act = null, actT = 0, actLen = 1, nextT = rnd(0.8, 3), way = 1, earT = rnd(1, 5), earI = 0, last = '';
  // what a dog does while it waits, and how often: [weight standing, sitting, lying], seconds
  const ACTS = { look: [4, 4, 3, 1.6, 3.6], tilt: [1, 2, 0, 1.2, 2.2], shift: [3, 0, 0, 2, 4], nose: [3, 0.7, 0, 1.8, 4], air: [1.5, 1.5, 1, 1.4, 2.4], yawn: [0.4, 0.8, 1, 1.5, 1.9], rest: [0, 0, 5, 7, 14] };
  const api = {
    /** a fight, a race: nothing of its own now */
    busy: false,
    /** the key the player holds, -1..1: the head goes there before the body does; call each frame, or leave it out */
    steer(turn) { want = turn; },
    /** fore paws out, chest down, rump up */
    bow(on) { bowing = on; },
    /** how glad it is, 0..1: the tail shows it */
    glad(k) { mood = Math.max(mood, k); },
    /** nose to the grass, 0..1 */
    get nose() { return noseB; },
    get bowed() { return bowB; },
    /** once a frame before the gait: how the body leans, and how long the dog has been still (the seconds that dog.js counts) */
    before(dt, speed, swim, pose, wading, held) { // held: it sniffs, digs, marks or barks now, or a level says how it stands
      const yaw = group.rotation.y, h = Math.min(dt, 0.033), rate = clamp(wrap(yaw - (yaw0 ?? yaw)) / Math.max(dt, 1e-3), -4, 4), v = Math.abs(speed); yaw0 = yaw;
      const a = clamp((v - was) / Math.max(dt, 1e-3) / 9, -1, 1); was = v; // + it sets off, - it brakes
      const turning = want === null ? rate / 2 : want; want = null;
      if (v > 0.2 || Math.abs(turning) > 0.15 || swim || held || api.busy) { if (still > 0) { sitAt = rnd(5, 11); lieAt = sitAt + rnd(7, 16); act = null; nextT = rnd(0.8, 3); } still = 0; } else still = wading ? Math.min(still + dt, sitAt - 0.1) : still + dt; // nobody lies down in the water
      soon += (a - soon) * (1 - Math.exp(-dt * 16)); spring(push, soon, h, 10, 1.4); spring(lead, clamp(turning, -1, 1), h, 15, 1.7);
      bowB += ((bowing && v < 0.6 && !swim && !held && !api.busy ? 1 : 0) - bowB) * (1 - Math.exp(-dt * (bowing ? 9 : 7)));
      const go = Math.max(0, push.x), stop = Math.max(0, -push.x) * (1 - 0.8 * sp.run), shift = act === 'shift' ? way * hump(actT / actLen) : 0;
      body.y = -0.07 * go - 0.03 * stop - 0.17 * bowB; body.pitch = 0.08 * go - 0.21 * stop + 0.42 * bowB; body.z = 0.06 * go - 0.16 * stop - 0.20 * bowB; // legs' lengths
      body.reach = 0.42 * bowB; body.bow = bowB; body.x = 0.07 * spring(rump, shift, h, 7); body.flex = -0.12 * go - 0.24 * stop; body.roll = -0.05 * rump.x;
      heat = clamp(heat + dt * (v > 4 ? 0.07 : v > 2 ? 0.012 : -0.022), 0.15, 1); mood = lerp(mood, 0.35, 1 - Math.exp(-dt * 0.25));
      if ((pantT -= dt) < 0) { pant = pant > 0.5 && heat < 0.75 && still > 0 ? 0 : 1; pantT = pant ? rnd(5, 13) : rnd(3, 8); } if (still === 0) pant = 1;
      // the next small thing: its own clock for every dog, so no two do the same at the same time
      const row = pose === 'lie' ? 2 : pose === 'sit' ? 1 : 0;
      if (still > 0.6 && !act && (nextT -= dt) < 0) {
        let sum = 0; for (const n in ACTS) if (n !== last) sum += ACTS[n][row]; let r = Math.random() * sum;
        for (const n in ACTS) if (n !== last && (r -= ACTS[n][row]) < 0) { act = last = n; break; }
        actT = 0; actLen = act ? rnd(ACTS[act][3], ACTS[act][4]) : 1; way = Math.random() < 0.5 ? -1 : 1;
      }
      if (act && (actT += dt) > actLen) { act = null; nextT = rnd(0.5, 3.5) * (row === 2 ? 1.8 : 1); }
      noseB += clamp((act === 'nose' ? 1 : 0) - noseB, -5 * dt, 3 * dt);
      if ((earT -= dt) < -0.32) { earT = rnd(1.2, 7); earI = Math.random() < 0.5 ? 0 : 1; }
      return still;
    },
    /** the pose for a dog that nobody told to sit or lie */
    pose: () => (still > lieAt ? 'lie' : still > sitAt ? 'sit' : 'stand'),
    /** the mouth: open and quick when hot, shut for a while when it has cooled down */
    mouth: (t, run) => (act === 'yawn' ? 0.06 + 0.62 * hump(actT / actLen) : 0.04 + (0.1 + 0.16 * heat + run * 0.1 + Math.sin(t * (8 + 7 * heat)) * (0.02 + 0.03 * heat)) * (act === 'nose' ? 0 : pant)),
    /** tail: [beats, width]: slow and wide when it strolls, quick when it is glad, nearly quiet at rest */
    wag: (run, posed) => [3.5 + run * 5 + mood * 9 + bowB * 5, (0.10 + 0.42 * mood + 0.2 * bowB) * (1 - 0.35 * run) * (1 - 0.35 * posed)],
    /** last, on the joints that the skin has set this frame */
    after(dt, sit, lie, swim, mesh) {
      chest ??= mesh.skeleton.getBoneByName('chest');
      const h = Math.min(dt, 0.033), land = 1 - swim, k = act ? hump(actT / actLen) : 0, hold = act ? clamp(Math.min(actT, actLen - actT) * 3, 0, 1) : 0, rest = act === 'rest' ? hold * lie : 0;
      const turnTo = act === 'look' ? way * 0.8 * hold : act === 'air' ? way * 0.2 * hold : 0, up = act === 'air' ? -0.26 * hold : act === 'yawn' ? -0.22 * k : 0;
      spring(side, turnTo, h, 6); spring(cock, act === 'tilt' ? way * 0.32 * hold : 0, h, 9, 1.5); spring(nod, up + rest * 0.55 + Math.max(0, push.x) * 0.14 - Math.max(0, -push.x) * 0.10 - bowB * 0.45, h, 9, 1.6);
      const y = lead.x * 0.42 * land + side.x;
      neck.rotation.y += y * 0.5; head.rotation.y += y * 0.5; neck.rotation.x += nod.x * 0.7; head.rotation.x += nod.x * 0.3 + (act === 'air' ? Math.sin(actT * 14) * 0.02 * hold : 0) + rest * -0.25;
      head.rotation.z += cock.x - lead.x * 0.06 * land; neck.rotation.z += lead.x * -0.05 * land;
      const f = earT < 0 ? Math.sin((-earT / 0.32) * Math.PI * 3) * (1 + earT / 0.32) : 0; ears[earI].pivot.rotation.z += f * 0.35 * (earI ? 1 : -1); ears[earI].pivot.rotation.x -= Math.abs(f) * 0.2; // a fly, or a sound
      breath += dt * lerp(2.1, 9, heat * pant * (act === 'nose' ? 0 : 1)) * (act === 'rest' ? 0.7 : 1); chest.scale.set(1 + 0.022 * Math.sin(breath), 1 + 0.014 * Math.sin(breath), 1);
      let to = sp.yaw * 2.4 * land; tail.forEach((s, i) => { sway[i] += (to - sway[i]) * (1 - Math.exp(-dt * 9)); to = sway[i]; s.rotation.y -= sway[i] * (i ? 0.7 : 1); }); // the hips throw it, each piece a moment after the one before
    },
  };
  return api;
}

/** The buddies' own mind, called for each buddy that has nothing else to do. `target` is where it means to go; returns how fast it may go there, or null for its usual pace. Sets b.dog.eye: what it looks at. */
export function makePals(player, buddies, { groundH, waterY, inBounds }) {
  const at = new THREE.Vector3(), minds = new Map(), me = () => player().group.position;
  let calm = 0, seen = 0;
  const mind = (b) => minds.get(b) ?? minds.set(b, { act: null, t: 0, next: rnd(2, 6), side: 1, mate: null, wait: null, dip: 0 }).get(b);
  const set = (b, act, t, more) => Object.assign(mind(b), { act, t }, more), end = (b, m, next) => { m.act = null; m.mate = null; m.next = next; b.dog.alive?.bow(false); };
  const face = (b, q, dt) => { const p = b.dog.group.position, a = wrap(Math.atan2(q.x - p.x, q.z - p.z) - b.heading); if (Math.hypot(b.vel.x, b.vel.z) < 0.2 && Math.abs(a) > 0.15) b.heading += clamp(a * 5, -2.6, 2.6) * dt; return Math.abs(a); };
  const by = (out, h, side, ahead) => out.set(me().x + Math.cos(h) * side + Math.sin(h) * ahead, me().y, me().z - Math.sin(h) * side + Math.cos(h) * ahead); // beside and ahead of the player
  const dry = (q) => waterY === null || waterY - groundH(q.x, q.z) < 0.05;
  const place = (h, side) => [[1.7, 1.5], [-1.7, 1.5], [2, 0.4], [-2, 0.4], [1.2, 2.6], [-1.2, 2.6]].some(([s, a]) => { by(at, h, s * side, a); return dry(at) && inBounds(at.x, at.z); }); // a dry spot at your side, out of the lens' way -> at
  return {
    /** once a frame: how long the player has been at rest */
    tick(dt, speed) { calm = Math.abs(speed) < 0.3 ? calm + dt : 0; seen += dt; },
    /** it stands against something: round it, first to the side it took last time; want: the way it would go, in m/s */
    round(b, dt, want, can) {
      const p = b.dog.group.position, m = mind(b), s = m.turn ?? 1, l = want.length(); if (l < 0.3) return false;
      for (const a of [0.5, 1, 1.5, 2.1, -0.5, -1, -1.5, -2.1]) { const c = Math.cos(a * s), n = Math.sin(a * s), k = Math.min(l, 2.5) / l, x = (want.x * c + want.z * n) * k, z = (want.z * c - want.x * n) * k; // far enough to be past the corner
        if (can(p.x + x * dt, p.z + z * dt) && can(p.x + x * 0.15, p.z + z * 0.15)) { p.x += x * dt; p.z += z * dt; b.vel.set(x, 0, z); m.turn = Math.sign(a) * s; return true; } }
      return false;
    },
    /** called off: the ball is out, or a level wants the dogs */
    /** what a buddy is up to, for checks */
    doing: (b) => (mind(b).wait !== null ? 'edge' : mind(b).act),
    off(b) { const m = minds.get(b); if (m?.act) end(b, m, rnd(2, 5)); b.dog.eye = null; },
    move(b, dt, target, heading, inLane) {
      const m = mind(b), p = b.dog.group.position, dog = b.dog, you = me(), near = Math.hypot(p.x - you.x, p.z - you.z), swim = dog.mode === 'swim';
      m.t -= dt; m.next -= dt; dog.eye = near < 9 && (m.act || Math.sin(seen * 0.31 + p.x) > 0) ? player().group.position : null; // now and then it checks on you
      if (dog.shaking) return 0;
      // at the water's edge it stops and looks before it goes in after you
      if (waterY !== null && !swim) {
        const l = Math.hypot(target.x - p.x, target.z - p.z) || 1, deep = (d) => waterY - groundH(p.x + (target.x - p.x) / l * d, p.z + (target.z - p.z) / l * d) > 0.3;
        if (l > 1 && near < 5 && deep(0.9) && !m.act && calm > 0 && player().mode !== 'swim') { m.wait = null; b.wanderT = 0; return 0; } // you rest on land: somewhere else, then
        if (l > 1 && deep(0.9) && !(m.dip > seen)) { if (m.wait === null) m.wait = rnd(1, 6); m.wait -= dt; if (m.wait < 0) { m.wait = null; m.dip = seen + 12; dog.alive?.bow(false); } else { dog.eye = you; face(b, target, dt); dog.alive?.bow(m.wait < 1.1 && m.wait > 0.35); return 0; } } else m.wait = null;
      }
      if (swim && calm > 1.5 && player().mode !== 'swim' && place(heading, m.side)) { target.copy(at); dog.eye = you; return 3; } // you rest on the bank: it comes out too, and shakes
      if (swim || near > 11 || (calm === 0 && m.act !== 'chase') || !dog.alive) { if (m.act) end(b, m, rnd(2, 6)); return null; }
      if (!m.act) {
        if (m.next > 0) return null;
        const free = buddies.filter((o) => o !== b && !o.via && !minds.get(o)?.act && o.dog.mode !== 'swim' && o.dog.alive && o.dog.group.position.distanceTo(p) < 8), h = heading, side = (p.x - you.x) * Math.cos(h) - (p.z - you.z) * Math.sin(h) < 0 ? -1 : 1, r = Math.random();
        if (calm < 1.2) return null;
        if (!m.met) set(b, 'greet', rnd(3.5, 6), { side, slow: 0, met: true }); // it comes to you first
        else if (r < 0.45 && free.length) { const o = free[(Math.random() * free.length) | 0]; set(b, 'invite', rnd(1.6, 2.4), { mate: o }); set(o, 'look', 3, { mate: b }); } // asks another to play
        else if (r < 0.62) set(b, 'greet', rnd(3, 6), { side, slow: 0 }); else set(b, 'settle', rnd(9, 16) + Math.min(calm, 60) * 0.35); // stays where it is; alive.js lets it sit and lie down
      }
      if (m.act !== 'chase' && inLane(p, 1.4)) { if (m.act !== 'greet') end(b, m, 1); return null; }
      const mate = m.mate?.dog.group.position;
      if (m.t < 0) {
        if (m.act === 'invite') { const run = rnd(3, 5); set(b, 'chase', run, { lead: true, way: Math.random() < 0.5 ? -1 : 1, ang: null }); set(m.mate, 'chase', run, { lead: false, mate: b }); b.dog.alive.bow(false); }
        else { end(b, m, m.act === 'settle' ? rnd(0.5, 3) : rnd(1, 5)); return null; }
      }
      if (m.act === 'settle') { target.copy(p); return 0; }
      if (m.act === 'look') { dog.eye = mate; target.copy(p); face(b, mate, dt); return 0; }
      if (m.act === 'invite') { dog.eye = mate; target.copy(p); dog.alive.glad(0.95); const off = face(b, mate, dt); dog.alive.bow(off < 0.7 && m.t > 0.25); return 0; }
      if (m.act === 'greet') { if (!place(heading, m.side)) { end(b, m, 4); return null; } target.copy(at); dog.eye = you; dog.alive.glad(0.9); const l = Math.hypot(at.x - p.x, at.z - p.z); m.slow = b.vel.length() > 0.4 ? 0 : m.slow + dt; if (l < 0.75 || m.slow > 1.2) { face(b, you, dt); dog.alive.bow(m.t < 2 && m.t > 0.5 && m.side * Math.sin(seen) > -0.4); return 0; } if (m.slow === 0) m.t += dt * 0.7; return Math.min(3.4, 0.8 + l * 1.4); } // trots up to one side of your nose
      if (m.act === 'chase') {
        dog.alive.glad(0.9);
        if (!m.lead) { target.copy(mate).addScaledVector(m.mate.vel, -0.18); dog.eye = mate; return Math.min(5, Math.hypot(target.x - p.x, target.z - p.z) * 1.6); }
        const cx = you.x + Math.sin(heading) * 6.5, cz = you.z + Math.cos(heading) * 6.5; m.ang ??= Math.atan2(p.x - cx, p.z - cz); m.ang += m.way * dt * 1.25; // rounds ahead of you, clear of the lens
        const w = 2.9 + 0.8 * Math.sin(m.ang * 2.3); target.set(cx + Math.sin(m.ang + m.way * 0.5) * w, p.y, cz + Math.cos(m.ang + m.way * 0.5) * w); dog.eye = null; if (!inBounds(target.x, target.z)) { m.way = -m.way; m.ang += m.way; } return 4.6;
      }
      return null;
    },
  };
}
