// Procedural audio: everything is synthesized with WebAudio, so there are no sound files to ship.
// Ambience (creek water, cicadas, birds, wind), a generative music bed, and gameplay sounds
// (footsteps, paddling, splash, bark, shake, treat chime, fanfare, UI). The context starts on the
// first user gesture (browsers require it); calls before that are ignored.
let ctx = null, master, music, sfx, amb, verb, noiseBuf, brownBuf;
let muted = false;
const listeners = [];

export const audio = {
  get ready() { return !!ctx; },
  get muted() { return muted; },
  setMuted(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.1); },
  onReady(fn) { ctx ? fn() : listeners.push(fn); },
  unlock() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 1;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
    master.connect(comp).connect(ctx.destination);
    verb = ctx.createConvolver(); verb.buffer = impulse(2.6, 2.2);
    const verbGain = ctx.createGain(); verbGain.gain.value = 0.35; verb.connect(verbGain).connect(master);
    music = bus(0.32); sfx = bus(0.75); amb = bus(0.5);
    noiseBuf = makeNoise(false); brownBuf = makeNoise(true);
    listeners.splice(0).forEach((f) => f());
  },
};

function bus(v) { const g = ctx.createGain(); g.gain.value = v; g.connect(master); return g; }
function send(node, wet = 0.3) { const g = ctx.createGain(); g.gain.value = wet; node.connect(g).connect(verb); }
function impulse(sec, decay) {
  const n = ctx.sampleRate * sec, b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
  return b;
}
function makeNoise(brown) {
  const n = ctx.sampleRate * 3, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
  return b;
}
function noise(brown = false) { const s = ctx.createBufferSource(); s.buffer = brown ? brownBuf : noiseBuf; s.loop = true; s.start(ctx.currentTime, Math.random() * 2); return s; }
function filt(type, freq, Q = 1) { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = Q; return f; }
function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function pan(x) { const p = ctx.createStereoPanner(); p.pan.value = x; return p; }
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// ---------------- ambience ----------------
let ambNodes = [], birdTimer = null;
export function ambience({ water = 0, cicadas = 0.6, birds = 0.6, wind = 0.4 } = {}) {
  audio.onReady(() => {
    ambNodes.forEach((n) => { try { n.stop(); } catch {} }); ambNodes = []; clearTimeout(birdTimer);
    const t = ctx.currentTime;
    if (water > 0) { // creek: brown noise for the body, band-passed white noise wobbling for the burble
      const body = noise(true), lp = filt('lowpass', 700), g = ctx.createGain(); g.gain.value = 0.5 * water;
      body.connect(lp).connect(g).connect(amb); ambNodes.push(body);
      const bub = noise(), bp = filt('bandpass', 1400, 2.5), bg = ctx.createGain(); bg.gain.value = 0.12 * water;
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.7; lg.gain.value = 600;
      lfo.connect(lg).connect(bp.frequency); lfo.start();
      bub.connect(bp).connect(bg).connect(amb); ambNodes.push(bub, lfo);
    }
    if (wind > 0) { // leaves in the wind: slow swells of low-passed noise
      const n = noise(), lp = filt('lowpass', 500, 0.7), g = ctx.createGain(); g.gain.value = 0.18 * wind;
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.08; lg.gain.value = 0.12 * wind;
      lfo.connect(lg).connect(g.gain); lfo.start();
      n.connect(lp).connect(g).connect(amb); ambNodes.push(n, lfo);
    }
    if (cicadas > 0) { // Texas summer: a high buzzing band, pulsed fast, swelling in and out over ~10 s
      const n = noise(), bp = filt('bandpass', 5200, 9), g = ctx.createGain(); g.gain.value = 0;
      const am = ctx.createOscillator(), ag = ctx.createGain(); am.type = 'square'; am.frequency.value = 44; ag.gain.value = 0.5;
      const amOut = ctx.createGain(); amOut.gain.value = 0.5; am.connect(ag).connect(amOut.gain); am.start();
      const swell = ctx.createOscillator(), sg = ctx.createGain(); swell.frequency.value = 0.09; sg.gain.value = 0.05 * cicadas;
      swell.connect(sg).connect(g.gain); swell.start();
      const base = ctx.createConstantSource(); base.offset.value = 0.04 * cicadas; base.connect(g.gain); base.start();
      n.connect(bp).connect(amOut).connect(g).connect(pan(0.4)).connect(amb); ambNodes.push(n, am, swell, base);
    }
    if (birds > 0) {
      const chirp = () => {
        const t0 = ctx.currentTime, p = pan(Math.random() * 1.6 - 0.8), out = ctx.createGain(); out.gain.value = 0.07 * birds;
        out.connect(p).connect(amb); send(out, 0.4);
        const kind = Math.random(), notes = 2 + ((Math.random() * 4) | 0), f0 = 2200 + Math.random() * 1800;
        for (let i = 0; i < notes; i++) {
          const o = ctx.createOscillator(), g = ctx.createGain(), s = t0 + i * (kind < 0.5 ? 0.11 : 0.16);
          o.type = 'sine';
          o.frequency.setValueAtTime(f0 * (kind < 0.5 ? 1 : 1.3), s);
          o.frequency.exponentialRampToValueAtTime(f0 * (kind < 0.5 ? 1.5 : 0.8), s + 0.08);
          env(g, s, 0.01, 1, 0.09); o.connect(g).connect(out); o.start(s); o.stop(s + 0.15);
        }
        birdTimer = setTimeout(chirp, 1500 + Math.random() * 5000);
      };
      birdTimer = setTimeout(chirp, 800);
    }
    amb.gain.setValueAtTime(0, t); amb.gain.linearRampToValueAtTime(0.5, t + 2.5);
  });
}

// ---------------- music: a warm, slow generative bed (pad chords + pentatonic plucks) ----------------
let musicOn = false, nextBar = 0, bar = 0, musicTimer = null;
const PROG = [[50, 57, 61, 66], [47, 54, 57, 62], [43, 50, 54, 59], [45, 52, 57, 61]]; // Dmaj7 Bm7 Gmaj7 A
const PENTA = [74, 76, 78, 81, 83, 86, 88, 90];
const BEAT = 60 / 72;
export function startMusic(level = 0.32) {
  audio.onReady(() => {
    music.gain.setTargetAtTime(level, ctx.currentTime, 1.5);
    if (musicOn) return; musicOn = true; nextBar = ctx.currentTime + 0.3;
    const sched = () => {
      while (nextBar < ctx.currentTime + 1.5) { playBar(nextBar, PROG[bar % 4], bar); nextBar += BEAT * 4; bar++; }
      musicTimer = setTimeout(sched, 300);
    };
    sched();
  });
}
export function musicLevel(v) { audio.onReady(() => music.gain.setTargetAtTime(v, ctx.currentTime, 0.6)); }
function playBar(t, chord, n) {
  chord.forEach((m, i) => { // pad: detuned triangles, slow swell
    for (const det of [-6, 6]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), lp = filt('lowpass', 900);
      o.type = 'triangle'; o.frequency.value = hz(m); o.detune.value = det;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.028, t + 1.2); g.gain.linearRampToValueAtTime(0.0001, t + BEAT * 4 + 0.6);
      o.connect(lp).connect(g).connect(music); send(g, 0.5); o.start(t); o.stop(t + BEAT * 4 + 0.7);
    }
    if (i === 0) pluck(t, m - 12, 0.12, music, 1.6); // bass
  });
  for (let b = 0; b < 8; b++) { // eighth-note plucks, sparse, leaning on chord tones
    if (Math.random() > (n % 8 < 4 ? 0.32 : 0.45)) continue;
    const pool = Math.random() < 0.5 ? chord.map((m) => m + 24) : PENTA;
    pluck(t + b * BEAT / 2 + (Math.random() * 0.02), pool[(Math.random() * pool.length) | 0], 0.06, music, 0.9);
  }
}
function pluck(t, midi, vol, dest, dur = 1) {
  const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), lp = filt('lowpass', 2800);
  o.type = 'triangle'; o.frequency.value = hz(midi); o2.type = 'sine'; o2.frequency.value = hz(midi) * 2;
  const g2 = ctx.createGain(); g2.gain.value = 0.3;
  lp.frequency.setValueAtTime(4000, t); lp.frequency.exponentialRampToValueAtTime(700, t + dur * 0.6);
  env(g, t, 0.005, vol, dur);
  o.connect(lp); o2.connect(g2).connect(lp); lp.connect(g).connect(dest); send(g, 0.35);
  o.start(t); o2.start(t); o.stop(t + dur + 0.1); o2.stop(t + dur + 0.1);
}

// ---------------- sound effects ----------------
const live = (fn) => (...a) => { if (ctx && !muted) fn(ctx.currentTime, ...a); };
function burst(t, { type = 'bandpass', f = 1000, Q = 1, vol = 0.3, a = 0.005, d = 0.15, brown = false, sweep = null, dest = sfx, wet = 0.15, p = 0 }) {
  const n = noise(brown), fl = filt(type, f, Q), g = ctx.createGain();
  if (sweep) fl.frequency.exponentialRampToValueAtTime(sweep, t + a + d);
  env(g, t, a, vol, d); n.connect(fl).connect(g).connect(pan(p)).connect(dest); send(g, wet); n.stop(t + a + d + 0.05);
}
export const sound = {
  step: live((t, surface = 'dirt', k = 1) => {
    const f = surface === 'water' ? 900 : surface === 'rock' ? 2400 : 1500;
    burst(t, { f: f * (0.85 + Math.random() * 0.3), Q: surface === 'rock' ? 3 : 1.2, vol: 0.09 * k, d: surface === 'water' ? 0.12 : 0.05, wet: 0.05, p: Math.random() * 0.3 - 0.15 });
  }),
  paddle: live((t) => burst(t, { f: 700 + Math.random() * 300, Q: 1.5, vol: 0.12, a: 0.02, d: 0.25, sweep: 1500, wet: 0.2 })),
  splash: live((t, k = 1) => {
    burst(t, { f: 1800, Q: 0.6, vol: 0.4 * k, a: 0.005, d: 0.5, sweep: 500, wet: 0.3 });
    burst(t + 0.03, { type: 'lowpass', f: 400, vol: 0.35 * k, d: 0.35, brown: true });
    for (let i = 0; i < 5; i++) { const s = t + 0.1 + Math.random() * 0.4; burst(s, { f: 2500 + Math.random() * 2500, Q: 6, vol: 0.06 * k, d: 0.06, p: Math.random() - 0.5 }); }
  }),
  shake: live((t) => { for (let i = 0; i < 10; i++) burst(t + i * 0.055, { f: 1200 + Math.sin(i) * 300, Q: 0.8, vol: 0.14 * Math.sin((i / 10) * Math.PI) + 0.02, d: 0.06, wet: 0.1 }); }),
  bark: live((t, pitch = 1) => { // a short "wuf": sawtooth with a falling pitch through two formant filters
    for (let r = 0; r < (Math.random() < 0.5 ? 1 : 2); r++) {
      const s = t + r * 0.22, o = ctx.createOscillator(), g = ctx.createGain(), f1 = filt('bandpass', 700 * pitch, 4), f2 = filt('bandpass', 1500 * pitch, 5);
      o.type = 'sawtooth'; o.frequency.setValueAtTime(380 * pitch, s); o.frequency.exponentialRampToValueAtTime(180 * pitch, s + 0.16);
      env(g, s, 0.012, 0.5, 0.16); const mix = ctx.createGain(); o.connect(f1).connect(mix); o.connect(f2).connect(mix);
      mix.connect(g).connect(sfx); send(g, 0.25); o.start(s); o.stop(s + 0.25);
      burst(s, { f: 2000 * pitch, Q: 1, vol: 0.08, d: 0.08 });
    }
  }),
  treat: live((t, n = 0) => { // climbs the scale as you collect more, like coins
    const base = [76, 79, 81, 83, 86, 88, 91, 93, 95, 98, 100, 103][n % 12];
    pluck(t, base, 0.16, sfx, 0.7); pluck(t + 0.07, base + 7, 0.12, sfx, 0.9);
    burst(t, { f: 7000, Q: 2, vol: 0.05, d: 0.2 });
  }),
  fanfare: live((t) => { [74, 78, 81, 86, 90, 93].forEach((m, i) => pluck(t + i * 0.09, m, 0.16, sfx, 1.6)); [62, 66, 69].forEach((m) => pluck(t + 0.55, m, 0.14, sfx, 2.5)); }),
  // bells: inharmonic partials (hum, prime, tierce, quint, nominal, ...) with long, staggered decays
  bell: live((t, n = 0, size = 1) => {
    const scale = [72, 74, 76, 79, 81, 84, 86, 88, 91];
    const f0 = hz(scale[n % scale.length] - 12 * Math.log2(size)), dur = 2.2 * size;
    [[0.5, 0.5, 1.6], [1, 1, 1], [1.183, 0.45, 0.8], [1.506, 0.35, 0.6], [2, 0.6, 0.5], [2.514, 0.25, 0.35], [3.011, 0.2, 0.25], [4.166, 0.12, 0.15]]
      .forEach(([r, a, d]) => {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f0 * r * (1 + (Math.random() - 0.5) * 0.002);
        env(g, t, 0.003, 0.07 * a, dur * d); o.connect(g).connect(sfx); send(g, 0.5); o.start(t); o.stop(t + dur * d + 0.1);
      });
    burst(t, { f: 4000, Q: 3, vol: 0.06, d: 0.03 }); // clapper strike
  }),
  greatBell: live((t) => { // the ninth bell: very low, long, beating partials, tolled three times
    for (let k = 0; k < 3; k++) {
      const s0 = t + k * 3.2, f0 = hz(43);
      [[0.5, 0.7, 9], [1, 1, 7], [1.2, 0.55, 5], [1.5, 0.35, 4], [2, 0.5, 3.5], [2.52, 0.3, 2.2], [3.01, 0.22, 1.6], [4.17, 0.15, 1]].forEach(([r, a, d]) => {
        for (const det of [-0.6, 0.6]) {
          const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f0 * r + det;
          env(g, s0, 0.004, 0.09 * a, d); o.connect(g).connect(sfx); send(g, 0.7); o.start(s0); o.stop(s0 + d + 0.2);
        }
      });
      burst(s0, { type: 'lowpass', f: 300, vol: 0.4, d: 0.25, brown: true });
    }
  }),
  whoosh: live((t) => burst(t, { f: 600, Q: 0.7, vol: 0.18, a: 0.05, d: 0.25, sweep: 2600, wet: 0.1 })),
  thud: live((t) => burst(t, { type: 'lowpass', f: 300, vol: 0.3, d: 0.1, brown: true })),
  hover: live((t) => pluck(t, 88, 0.035, sfx, 0.15)),
  click: live((t) => { pluck(t, 81, 0.08, sfx, 0.3); pluck(t + 0.04, 88, 0.06, sfx, 0.4); }),
  open: live((t) => { pluck(t, 74, 0.07, sfx, 0.5); pluck(t + 0.06, 81, 0.06, sfx, 0.6); }),
  close: live((t) => { pluck(t, 81, 0.07, sfx, 0.4); pluck(t + 0.06, 74, 0.06, sfx, 0.5); }),
};
