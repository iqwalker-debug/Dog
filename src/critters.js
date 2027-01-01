// Small animals that answer the dog and come back: birds that fly up when it runs in, rabbits to chase and tag.
// things.js makes them from `things: { birds: [{ x, z }], rabbits: [{ x, z }] }`.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint } from './marks.js';
import { matte } from './textures.js';
import { arrow } from './scent.js';

/** The numbers to tune. Seconds, metres, metres a second. */
export const WILD = {
  flock: 5, scare: 4.2, calm: 1.6, aloft: 3.2,           // birds at a spot; how near a running and a walking dog may come; how long they fly
  bolt: 5, run: 5.2, time: 8, tag: 0.95, turn: 0.5,      // a rabbit runs off at `bolt`, hides after `time`, is tagged within `tag`, looks for a new way every `turn`
  jink: 2.3, again: 1.7,                                 // with the dog this near it darts to the side, at most once in `again`
  rest: 25, away: 16, see: 45,                           // both come back after `rest`, and only when the dog is further than `away`
};
const TAU = 6.283, ball = (r, n = 10) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
const COATS = ['#ffffff', '#58b4ff', '#ff8a5c', '#ffd84a']; // one colour for each flock

// feet on 0, both look along +z
const bird = () => [paint(ball(0.1, 12).scale(0.85, 0.8, 1.35).translate(0, 0.14, 0), '#ffffff'), paint(ball(0.065, 10).translate(0, 0.235, 0.1), '#ffffff'), paint(new THREE.ConeGeometry(0.022, 0.07, 6).rotateX(Math.PI / 2).translate(0, 0.23, 0.185), '#ff9a2e'),
  paint(new THREE.ConeGeometry(0.06, 0.17, 4).scale(1, 1, 0.35).rotateX(-Math.PI / 2 - 0.25).translate(0, 0.16, -0.19), '#e4e8f2'), ...[-1, 1].flatMap((s) => [paint(ball(0.011, 6).translate(s * 0.045, 0.255, 0.142), '#1b1a22'), paint(new THREE.CylinderGeometry(0.007, 0.007, 0.08, 4).translate(s * 0.035, 0.035, 0), '#ff9a2e')])];
const wing = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.09, 0.17, 0, 0.07, 0, 0, -0.08, 0.17, 0, 0.07, 0.34, 0, -0.07, 0, 0, -0.08], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); g.computeVertexNormals(); return [paint(g, '#f2f4fa')]; };
const rabbit = () => { const fur = '#fffaf2', pale = '#ffffff'; return [paint(ball(0.15, 14).scale(0.85, 0.9, 1.25).translate(0, 0.17, -0.03), fur), paint(ball(0.105, 14).translate(0, 0.32, 0.15), fur), paint(ball(0.055, 8).translate(0, 0.19, -0.23), '#ffffff'), paint(ball(0.05, 8).scale(1.1, 0.8, 0.8).translate(0, 0.295, 0.235), pale), paint(ball(0.014, 6).translate(0, 0.315, 0.278), '#e0637a'),
  ...[-1, 1].flatMap((s) => [paint(ball(0.1, 8).scale(0.34, 1.35, 0.2).rotateZ(-s * 0.14).translate(s * 0.05, 0.5, 0.11), fur), paint(ball(0.08, 8).scale(0.24, 1.25, 0.16).rotateZ(-s * 0.14).translate(s * 0.05, 0.5, 0.124), '#f3b0a6'), paint(ball(0.018, 6).translate(s * 0.07, 0.35, 0.225), '#1b1a22'), paint(ball(0.075, 8).scale(0.6, 0.9, 1.3).translate(s * 0.11, 0.09, -0.08), fur), paint(ball(0.04, 8).scale(0.9, 0.55, 1.6).translate(s * 0.06, 0.025, 0.12), pale)])]; };

/** tagged(n): the player has touched a rabbit. The rest is what things.js has. */
export function createCritters(scene, { birds = [], rabbits = [], groundH, waterY, inBounds, me, combat, burst, cue, toast, calm, tagged }) {
  const mat = matte({ vertexColors: true, side: THREE.DoubleSide }), M = new THREE.Matrix4(), W = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), dry = (x, z) => inBounds(x, z) && (waterY === null || groundH(x, z) > waterY + 0.03);
  const mesh = (parts, n) => { const m = new THREE.InstancedMesh(mergeGeometries(parts), mat, n); m.count = 0; m.visible = false; m.frustumCulled = false; m.setColorAt(0, C.set('#fff')); scene.add(m); return m; };
  const flocks = birds.map((s, i) => ({ x: s.x, z: s.z, up: -1, T: 0, yaw: 0, list: Array.from({ length: WILD.flock }, (_, k) => { const a = k * 2.4 + i, r = 0.35 + 0.28 * k; let x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r; if (!dry(x, z)) { x = s.x; z = s.z; } return { x, z, y: groundH(x, z), yaw: a * 3, late: k * 0.07, side: (k / (WILD.flock - 1) - 0.5) * 1.5, rise: 1.7 + (k * 0.37 % 0.8) }; }) }));
  const hares = rabbits.map((s) => ({ home: s, x: s.x, z: s.z, y: groundH(s.x, s.z), yaw: s.x, st: 'sit', T: 0, look: 0, hop: 0, tag: false }));
  const bodyM = flocks.length && mesh(bird(), flocks.length * WILD.flock), wingM = flocks.length && mesh(wing(), 2 * flocks.length * WILD.flock), hareM = hares.length && mesh(rabbit(), hares.length);
  let tags = 0, chased = 0, flushed = 0;

  // ---- birds ----
  function drawBirds(dt, t, p) {
    let n = 0, w = 0;
    flocks.forEach((f, i) => {
      const l = far(f, p);
      if (f.up >= 0) { f.up += dt; if (f.up > WILD.rest && l > WILD.away) { f.up = -1; f.T = 1; } }
      else if (l < (Math.abs(me.speed) > 3.4 ? WILD.scare : WILD.calm) + 0.5) { f.up = 0; flushed++; f.yaw = l > 0.3 ? Math.atan2(f.x - p.x, f.z - p.z) : me.heading; cue('flap', 1); burst({ x: f.x, y: f.list[0].y, z: f.z }, { n: 8, color: COATS[i % 4], speed: 1, up: 1.8 }); }
      f.T = Math.max(0, f.T - dt / 1.2); // after a flight they drop in from above
      if (l > WILD.see || f.up > WILD.aloft) return;
      C.set(COATS[i % COATS.length]);
      f.list.forEach((b, k) => {
        const a = Math.max(0, f.up - b.late), air = a > 0 || f.T > 0, yaw = a > 0 ? f.yaw + b.side : b.yaw, v = a * (2.2 + a * 1.3), peck = !air && !calm.matches ? Math.max(0, Math.sin(t * 2.1 + k * 1.9 + i)) ** 8 : 0;
        P.set(b.x + Math.sin(yaw) * v, b.y + a * b.rise + f.T * f.T * 5, b.z + Math.cos(yaw) * v); S.setScalar(1.5 * (a > 0 ? Math.min(1, (WILD.aloft - f.up) * 2) : 1));
        M.compose(P, Q.setFromEuler(E.set(peck * 0.9 - (a > 0 ? 0.25 : 0), yaw, 0)), S); bodyM.setMatrixAt(n, M); bodyM.setColorAt(n++, C);
        for (const s of [-1, 1]) { const flap = air ? Math.sin(t * (calm.matches ? 9 : 26) + k) * 0.95 + 0.15 : -1.25; W.compose(P.set(s * 0.055, 0.19, 0), Q.setFromEuler(E.set(0, 0, s * flap)), S.set(s * (air ? 1 : 0.55), 1, 1)); wingM.setMatrixAt(w, W.premultiply(M)); wingM.setColorAt(w++, C); }
      });
    });
    for (const [m, c] of [[bodyM, n], [wingM, w]]) { m.count = c; m.visible = c > 0; if (c) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
  }

  // ---- rabbits ----
  /** The best of 11 ways on: open for the next 2.4 m, away from the dog, and not straight for long. */
  function choose(h, p, side = 0) { // side: 1 or -1 = dart that way first
    const off = Math.atan2(h.x - p.x, h.z - p.z) + side * 1.5; let best = -9, yaw = h.yaw;
    for (let k = 0; k < 11; k++) {
      const a = off + (k - 5) * 0.55, sn = Math.sin(a), cs = Math.cos(a); let d = 0.4, y = h.y;
      for (; d <= 2.8; d += 0.4) { const u = h.x + sn * d, v = h.z + cs * d, g = dry(u, v) ? groundH(u, v) : 99; if (Math.abs(g - y) > 0.35) break; y = g; }
      const score = Math.min(d, 2.8) + Math.cos(a - off) * 1.1 + Math.random() * 0.9; if (score > best) { best = score; yaw = a; }
    }
    return yaw;
  }
  const hide = (h) => { h.st = 'gone'; h.T = 0; burst(h, { n: 12, color: '#a8713f', speed: 0.9, up: 1.8 }); cue('dig'); };
  function moveHare(h, dt, t, p) {
    const l = far(h, p); h.T += dt; h.hop = 0;
    if (h.st === 'gone') { if (h.T > WILD.rest && far(h.home, p) > WILD.away) { h.x = h.home.x; h.z = h.home.z; h.y = groundH(h.x, h.z); h.st = 'sit'; } return; }
    if (h.st === 'sit') {
      if (l < 16) { h.yaw = Math.atan2(p.x - h.x, p.z - h.z); if (!calm.matches) h.hop = Math.max(0, Math.sin(t * 4.2)) * 0.55; } // it hops on the spot, so it shows above the flowers
      if (l < WILD.bolt && !combat?.fighting) { h.st = 'run'; h.T = h.look = h.jink = h.dust = 0; chased++; cue('peep', 0.8); }
      return;
    }
    if (h.st === 'tag') { h.hop = Math.sin(Math.min(1, h.T / 0.6) * Math.PI) * 0.7; h.yaw += dt * 10; if (h.T > 0.6) hide(h); return; }
    if (l < WILD.tag) { h.st = 'tag'; h.T = 0; tags++; cue('treat'); burst(h, { n: 18, color: '#ffe14a', speed: 1.3, up: 2.6 }); tagged(tags); return; }
    if (h.T > WILD.time || l > 22 || combat?.fighting) { hide(h); if (l < 12 && !combat?.fighting) toast('It got away! 🐇'); return; }
    if ((h.jink -= dt) < 0 && l < WILD.jink) { h.jink = WILD.again; h.look = WILD.turn; h.to = choose(h, p, Math.random() < 0.5 ? 1 : -1); }
    if ((h.look -= dt) < 0) { h.look = WILD.turn; h.to = choose(h, p); }
    h.yaw += Math.atan2(Math.sin(h.to - h.yaw), Math.cos(h.to - h.yaw)) * Math.min(1, dt * 14);
    const x = h.x + Math.sin(h.yaw) * WILD.run * dt, z = h.z + Math.cos(h.yaw) * WILD.run * dt;
    if (dry(x, z) && Math.abs(groundH(x, z) - h.y) < 0.3) { h.x = x; h.z = z; h.y = groundH(x, z); } else h.look = 0;
    h.hop = Math.abs(Math.sin(h.T * 9)) * 0.5; if ((h.dust -= dt) < 0) { h.dust = 0.12; burst(h, { n: 2, color: '#e9d3a4', speed: 0.5, up: 1 }); }
  }
  const near = (list, r, fits) => { const p = me.dog.group.position; return list.some((s) => far(s, p) < r && fits(s)); };
  const run = () => hares.find((h) => h.st === 'run' && far(h, me.dog.group.position) < 14);
  return {
    birds: flocks, rabbits: hares, get tags() { return tags; }, set tags(n) { tags = n; }, get state() { return { tags, chased, flushed, calls: [bodyM, wingM, hareM].filter((m) => m?.visible).length }; },
    hints: [
      { id: 'rabbit', text: 'Chase the rabbit! Touch it before it hides', when: () => near(hares, 13, (h) => h.st === 'sit' || h.st === 'run'), done: () => chased > 0 && !run() },
      { id: 'birds', text: 'Run at the birds', when: () => near(flocks, 9, (f) => f.up < 0), done: () => flushed > 0 },
    ],
    now() { const h = run(); return h ? `🐇 ${arrow(me.dog.group.position, h, me.heading)} ${Math.max(0, Math.ceil(WILD.time - h.T))} s` : ''; },
    reset() { for (const f of flocks) { f.up = -1; f.T = 0; } for (const h of hares) { h.st = 'sit'; h.x = h.home.x; h.z = h.home.z; h.y = groundH(h.x, h.z); h.T = 0; } },
    update(dt, t) {
      const p = me.dog.group.position; if (bodyM) drawBirds(dt, t, p);
      if (!hareM) return; let n = 0;
      for (const h of hares) { moveHare(h, dt, t, p); if (h.st === 'gone' || far(h, p) > WILD.see) continue; hareM.setMatrixAt(n, M.compose(P.set(h.x, h.y + h.hop, h.z), Q.setFromEuler(E.set(h.st === 'run' ? Math.cos(h.T * 18) * 0.3 : 0, h.yaw, 0)), S.setScalar(1.7))); hareM.setColorAt(n++, C.setRGB(1.9, 1.75, 1.55)); } // brighter than white: it stays white in the shade
      hareM.count = n; hareM.visible = n > 0; if (n) hareM.instanceMatrix.needsUpdate = hareM.instanceColor.needsUpdate = true;
    },
  };
}
