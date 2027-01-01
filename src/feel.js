// Game feel: sounds made in code (Web Audio, no files) and a small pool of splash / dust / sparkle specks.
import * as THREE from 'three';

/** Every cue as (ctx, out, noise, t, k): schedules nodes at time t; k = strength 0..1. */
const tone = (c, out, t, { f0, f1 = f0, dur, gain, type = 'sine' }) => {
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
};
const hiss = (c, out, noise, t, { f0, f1 = f0, q = 1, dur, gain, type = 'bandpass', attack = 0.008 }) => {
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noise; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 1.5, dur + 0.02);
};
export const CUES = {
  bell: (c, o, n, t) => { for (let i = 0; i < 3; i++) for (const [f, g] of [[1240, 0.16], [2480, 0.07], [3330, 0.04]]) tone(c, o, t + i * 0.42, { f0: f, dur: 0.9 - i * 0.1, gain: g * (1 - i * 0.2) }); },
  meow: (c, o, n, t) => { tone(c, o, t, { f0: 620, f1: 980, dur: 0.14, gain: 0.12, type: 'triangle' }); tone(c, o, t + 0.13, { f0: 980, f1: 480, dur: 0.3, gain: 0.14, type: 'triangle' }); },
  toot: (c, o, n, t) => { for (const [d, l] of [[0, 0.25], [0.4, 0.9]]) for (const f of [466, 587, 698]) tone(c, o, t + d, { f0: f, dur: l, gain: 0.06, type: 'triangle' }); },
  horn: (c, o, n, t) => { tone(c, o, t, { f0: 131, dur: 1.5, gain: 0.22, type: 'triangle' }); tone(c, o, t, { f0: 196, dur: 1.5, gain: 0.1, type: 'triangle' }); },
  flap: (c, o, n, t) => { for (let i = 0; i < 11; i++) hiss(c, o, n, t + i * 0.075, { f0: 1500, f1: 700, q: 0.8, dur: 0.05, gain: 0.3 * (1 - i / 13) }); },
  call: (c, o, n, t) => { tone(c, o, t, { f0: 1500, f1: 2300, dur: 0.16, gain: 0.12 }); tone(c, o, t + 0.2, { f0: 2300, f1: 1700, dur: 0.22, gain: 0.12 }); },
  step: (c, o, n, t, k) => { hiss(c, o, n, t, { f0: 420, f1: 180, dur: 0.07, gain: 0.2 + 0.4 * k }); },
  wade: (c, o, n, t, k) => { hiss(c, o, n, t, { f0: 1500 + Math.random() * 500, f1: 500, dur: 0.14, gain: 0.15 + 0.3 * k }); },
  paddle: (c, o, n, t, k) => { hiss(c, o, n, t, { f0: 700, f1: 280, dur: 0.32, gain: 0.25 + 0.25 * k, attack: 0.09 }); },
  throw: (c, o, n, t) => { hiss(c, o, n, t, { f0: 500, f1: 2200, q: 2, dur: 0.28, gain: 0.8, attack: 0.1 }); },
  splash: (c, o, n, t) => { hiss(c, o, n, t, { f0: 2600, f1: 500, q: 0.6, dur: 0.5, gain: 0.4 }); tone(c, o, t, { f0: 260, f1: 90, dur: 0.18, gain: 0.25 }); },
  thud: (c, o, n, t) => { tone(c, o, t, { f0: 170, f1: 70, dur: 0.14, gain: 0.35 }); hiss(c, o, n, t, { f0: 600, f1: 200, dur: 0.1, gain: 0.12 }); },
  catch: (c, o, n, t) => { tone(c, o, t, { f0: 220, f1: 110, dur: 0.1, gain: 0.4, type: 'triangle' }); tone(c, o, t + 0.05, { f0: 520, f1: 880, dur: 0.16, gain: 0.25 }); },
  treat: (c, o, n, t) => { tone(c, o, t, { f0: 784, dur: 0.16, gain: 0.2 }); tone(c, o, t + 0.08, { f0: 1175, dur: 0.28, gain: 0.2 }); },
  win: (c, o, n, t) => { [523, 659, 784, 1047].forEach((f, i) => tone(c, o, t + i * 0.12, { f0: f, dur: 0.5, gain: 0.2, type: 'triangle' })); },
  pee: (c, o, n, t) => { hiss(c, o, n, t + 0.5, { f0: 3400, f1: 2600, q: 1.5, dur: 1.1, gain: 0.12, attack: 0.15 }); },
  munch: (c, o, n, t) => { for (let i = 0; i < 3; i++) hiss(c, o, n, t + i * 0.16, { f0: 900, f1: 350, q: 1.5, dur: 0.1, gain: 0.4 }); },
  sniff: (c, o, n, t) => { for (const d of [0, 0.17, 0.34, 0.6]) hiss(c, o, n, t + d, { f0: 1300, f1: 2600, q: 1.5, dur: 0.11, gain: 0.45, attack: 0.05 }); },
  bark: (c, o, n, t, k) => { for (const d of k > 0.8 ? [0, 0.2] : [0]) { tone(c, o, t + d, { f0: 520, f1: 190, dur: 0.13, gain: 0.45 * k, type: 'sawtooth' }); hiss(c, o, n, t + d, { f0: 1100, f1: 500, q: 0.8, dur: 0.12, gain: 0.7 * k }); } },
  leap: (c, o, n, t) => { hiss(c, o, n, t, { f0: 500, f1: 1700, q: 1.5, dur: 0.2, gain: 0.45, attack: 0.06 }); },
  hit: (c, o, n, t, k) => { tone(c, o, t, { f0: 210, f1: 60, dur: 0.16, gain: 0.35 + 0.3 * k, type: 'triangle' }); hiss(c, o, n, t, { f0: 2400, f1: 700, q: 0.7, dur: 0.09, gain: 0.3 + 0.35 * k }); if (k > 0.8) tone(c, o, t + 0.03, { f0: 1320, f1: 1980, dur: 0.22, gain: 0.16 }); },
  hurt: (c, o, n, t) => { tone(c, o, t, { f0: 330, f1: 130, dur: 0.24, gain: 0.35, type: 'triangle' }); hiss(c, o, n, t, { f0: 700, f1: 200, dur: 0.12, gain: 0.35 }); },
  chitter: (c, o, n, t, k) => { for (let i = 0; i < 5; i++) tone(c, o, t + i * 0.06, { f0: 900 + (i % 2) * 380, f1: 640, dur: 0.05, gain: 0.07 + 0.08 * k, type: 'square' }); },
  roar: (c, o, n, t) => { tone(c, o, t, { f0: 150, f1: 70, dur: 0.6, gain: 0.4, type: 'sawtooth' }); hiss(c, o, n, t, { f0: 500, f1: 180, q: 0.6, dur: 0.6, gain: 0.5, attack: 0.08 }); },
  spray: (c, o, n, t) => { hiss(c, o, n, t, { f0: 4200, f1: 1800, q: 0.6, dur: 0.6, gain: 0.35, attack: 0.05 }); },
  slam: (c, o, n, t) => { tone(c, o, t, { f0: 110, f1: 36, dur: 0.4, gain: 0.7 }); hiss(c, o, n, t, { f0: 500, f1: 120, q: 0.5, dur: 0.35, gain: 0.6 }); },
  pack: (c, o, n, t) => { for (let i = 0; i < 6; i++) CUES.bark(c, o, n, t + i * 0.13 + Math.random() * 0.05, 0.55); },
  dig: (c, o, n, t) => { hiss(c, o, n, t, { f0: 700, f1: 240, q: 0.8, dur: 0.1, gain: 0.45 }); },
  rustle: (c, o, n, t, k) => { for (let i = 0; i < 2 + k * 4; i++) hiss(c, o, n, t + i * 0.055, { f0: 3800 + Math.random() * 1800, f1: 2200, q: 0.7, dur: 0.1, gain: 0.14 + 0.2 * k }); },
  peep: (c, o, n, t, k) => { for (const d of [0, 0.13]) tone(c, o, t + d, { f0: 2100, f1: 2900, dur: 0.08, gain: 0.05 + 0.09 * k }); },
  flap: (c, o, n, t, k) => { for (let i = 0; i < 9; i++) hiss(c, o, n, t + i * 0.065, { f0: 1300 - i * 60, f1: 500, q: 0.8, dur: 0.05, gain: (0.24 - i * 0.02) * k }); },
  quack: (c, o, n, t) => { for (const d of [0, 0.19]) tone(c, o, t + d, { f0: 430, f1: 270, dur: 0.14, gain: 0.16, type: 'sawtooth' }); },
  gate: (c, o, n, t, k) => { tone(c, o, t, { f0: 660 + 520 * k, dur: 0.18, gain: 0.2, type: 'triangle' }); },
  late: (c, o, n, t) => { [523, 440, 392].forEach((f, i) => tone(c, o, t + i * 0.16, { f0: f, dur: 0.3, gain: 0.16, type: 'triangle' })); },
  place: (c, o, n, t) => { [659, 988].forEach((f, i) => tone(c, o, t + i * 0.1, { f0: f, dur: 0.4, gain: 0.16, type: 'triangle' })); },
  shake: (c, o, n, t) => { for (let i = 0; i < 9; i++) hiss(c, o, n, t + i * 0.1, { f0: 1800, f1: 900, dur: 0.09, gain: 0.4 * Math.sin((i + 1) / 10 * Math.PI) }); },
};
export function makeNoise(c) {
  const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

/** Sound for a level. Browsers block audio until the first key or tap, so the context starts there. M or the button mutes. */
export function createSound(breeze = false) {
  let c = null, master, noise, muted = false;
  try { muted = localStorage.getItem('dog-muted') === '1'; } catch { /* storage blocked: start unmuted */ }
  const btn = Object.assign(document.createElement('button'), { type: 'button', id: 'sound', style: 'position:fixed;right:14px;bottom:12px;width:44px;height:44px;border:0;border-radius:22px;background:#0006;color:#fff;font-size:20px;cursor:pointer' });
  document.body.appendChild(btn);
  const show = () => { btn.textContent = muted ? '🔇' : '🔊'; btn.title = muted ? 'Sound off (M)' : 'Sound on (M)'; btn.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off'); };
  const setMuted = (m) => {
    muted = m; show();
    if (c) master.gain.setTargetAtTime(m ? 0 : 0.8, c.currentTime, 0.02);
    try { localStorage.setItem('dog-muted', m ? '1' : '0'); } catch { /* not saved */ }
  };
  const start = () => {
    if (c) { if (c.state === 'suspended' && !document.hidden) c.resume(); return; } // Shift or Esc alone does not unlock audio
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    c = new AC(); noise = makeNoise(c);
    master = c.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(c.destination);
    // under everything: a stream, or on dry levels wind; quiet looping noise whose level breathes slowly
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.value = breeze ? 320 : 650; g.gain.value = breeze ? 0.05 : 0.045;
    lfo.frequency.value = breeze ? 0.07 : 0.13; lg.gain.value = breeze ? 0.03 : 0.015; lfo.connect(lg).connect(g.gain);
    s.connect(f).connect(g).connect(master); s.start(); lfo.start();
  };
  addEventListener('keydown', (e) => { start(); if (e.code === 'KeyM' && !e.repeat) setMuted(!muted); });
  addEventListener('pointerdown', start);
  btn.addEventListener('click', () => { setMuted(!muted); btn.blur(); });
  document.addEventListener('visibilitychange', () => c && (document.hidden ? c.suspend() : c.resume()));
  show();
  const played = {}; // cue counts, read by tests
  return {
    played, get muted() { return muted; }, get state() { return c ? c.state : 'waiting'; },
    play(name, k = 0.5) { if (!c || c.state !== 'running') return; played[name] = (played[name] || 0) + 1; CUES[name](c, master, noise, c.currentTime, k); },
  };
}

/** Fixed pool of specks: burst(x, y, z, {n, color, speed, up, life}). */
export function createSpecks(scene, max = 240, size = 0.06) {
  const pos = new Float32Array(max * 3).fill(-999), col = new Float32Array(max * 3), vel = new Float32Array(max * 3), life = new Float32Array(max), floor = new Float32Array(max), fall = new Float32Array(max).fill(9.8);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const cv = document.createElement('canvas'); cv.width = cv.height = 32; // round drops, not GL's square points
  const g2 = cv.getContext('2d'); g2.fillStyle = '#fff'; g2.beginPath(); g2.arc(16, 16, 14, 0, 6.28); g2.fill();
  const dot = new THREE.CanvasTexture(cv);
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: dot, alphaTest: 0.3, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false }));
  pts.frustumCulled = false; scene.add(pts);
  const cTmp = new THREE.Color(); let next = 0;
  return {
    burst(x, y, z, { n = 8, color = '#eef8ff', speed = 1, up = 1.5, life: L = 0.6 } = {}) {
      cTmp.set(color);
      for (let k = 0; k < n; k++) {
        const i = next++ % max, a = Math.random() * 6.28, s = speed * (0.4 + Math.random() * 0.8);
        pos.set([x + Math.cos(a) * 0.05, y + 0.03, z + Math.sin(a) * 0.05], i * 3); vel.set([Math.cos(a) * s, up * (0.5 + Math.random()), Math.sin(a) * s], i * 3);
        col.set([cTmp.r, cTmp.g, cTmp.b], i * 3); life[i] = L * (0.7 + Math.random() * 0.6); floor[i] = y; fall[i] = 9.8;
      }
      geo.attributes.color.needsUpdate = true;
    },
    /** one speck with its own speed; fall = gravity, negative rises */
    shoot(x, y, z, vx, vy, vz, { color = '#eef8ff', life: L = 0.6, fall: g = 9.8 } = {}) {
      const i = next++ % max; cTmp.set(color);
      pos.set([x, y, z], i * 3); vel.set([vx, vy, vz], i * 3); col.set([cTmp.r, cTmp.g, cTmp.b], i * 3); life[i] = L; floor[i] = -1e3; fall[i] = g;
      geo.attributes.color.needsUpdate = true;
    },
    update(dt) {
      pts.visible = false; // no draw call while nothing flies
      for (let i = 0; i < max; i++) {
        if (life[i] <= 0) continue;
        pts.visible = true;
        const j = i * 3; life[i] -= dt; vel[j + 1] -= fall[i] * dt;
        pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt;
        if (life[i] <= 0 || pos[j + 1] < floor[i]) { life[i] = 0; pos[j + 1] = -999; }
      }
      geo.attributes.position.needsUpdate = true;
    },
    get live() { return life.reduce((a, l) => a + (l > 0), 0); },
  };
}
