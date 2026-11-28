// Game shell: title screen, level select, pause menu, level intro card, HUD, toasts, level-complete
// banner, iris transitions between levels, and saved progress. Levels talk to it through `shell`.
import { audio, ambience, startMusic, musicLevel, sound } from './audio.js';

export const LEVELS = [
  { id: 'swimstation', name: 'The Swimming Hole', sub: 'Cold spring water, a painted wall, a long summer afternoon', amb: { water: 1, cicadas: 0.7, birds: 0.5 } },
  { id: 'greenbelt', name: 'Greenbelt Creek', sub: 'Wade the shallows with the swimmers and the skyline', amb: { water: 1, cicadas: 0.6, birds: 0.7 } },
  { id: 'station', name: 'Hill Country Creek', sub: 'Live oaks, prickly pear, and a path down to the water', amb: { water: 0.6, cicadas: 0.8, birds: 0.9 } },
  { id: 'swimhole', name: 'Spring Pool', sub: 'Swim laps, splash, shake it off', amb: { water: 1, cicadas: 0.5, birds: 0.4 } },
  { id: 'trail', name: 'Oak Shade Trail', sub: 'Four dogs, four leashes, one walker', amb: { water: 0, cicadas: 0.9, birds: 1, wind: 0.6 } },
  { id: 'bluff', name: 'Limestone Bluff', sub: 'A dry creek bed under layered stone. Hop the boulders', amb: { water: 0, cicadas: 1, birds: 0.5, wind: 0.7 } },
  { id: 'creek', name: 'Stepping Slabs', sub: 'Slab to slab across the creek, susans on the banks', amb: { water: 0.8, cicadas: 0.7, birds: 0.8 } },
  { id: 'river', name: 'Golden Shallows', sub: 'Wade the sparkling river with the whole pack', amb: { water: 1, cicadas: 0.5, birds: 0.6, wind: 0.5 } },
  { id: 'foundry', name: 'The Ninth Bell', sub: 'Carry the post across a flooded bell foundry', amb: { water: 1.2, cicadas: 0, birds: 0.7, wind: 0.3 } },
];
export const LEVEL_ORDER = LEVELS.map((l) => l.id);
const byId = (id) => LEVELS.find((l) => l.id === id) || LEVELS[0];

// ---------------- save ----------------
const KEY = 'dogdays.v1';
const save = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
save.best ||= {}; save.total ||= {}; save.visited ||= {};
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
if (save.muted) audio.setMuted(true);

// ---------------- DOM + style ----------------
const params = new URLSearchParams(location.search);
const CAPTURE = params.has('capture') || params.has('showroom');
const css = `
@font-face { font-family: Fredoka; src: url(/fonts/fredoka-latin-500-normal.woff2) format('woff2'); font-weight: 500; }
@font-face { font-family: Fredoka; src: url(/fonts/fredoka-latin-600-normal.woff2) format('woff2'); font-weight: 600; }
:root { --ink: #3b2a1a; --paper: #f7ecd4; --paper2: #efdcb4; --gold: #e8a93a; --teal: #1f8f88; --shadow: 0 6px 0 #0000001f, 0 10px 30px #0000002e; }
.ui, .ui * { box-sizing: border-box; font-family: Fredoka, ui-rounded, 'Nunito', system-ui, sans-serif; }
.ui { position: fixed; inset: 0; pointer-events: none; z-index: 10; color: var(--ink); }
.ui .layer { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; opacity: 0; visibility: hidden; transition: opacity .45s ease, visibility 0s .45s; }
.ui .layer.on { opacity: 1; visibility: visible; transition: opacity .45s ease; pointer-events: auto; }
.paper { background: var(--paper); background-image: radial-gradient(#00000008 1px, transparent 1.4px), linear-gradient(#ffffff40, #0000000a); background-size: 5px 5px, 100% 100%;
  border-radius: 22px; box-shadow: var(--shadow); border: 3px solid #fff8; }
.btn { pointer-events: auto; cursor: pointer; border: 0; font-weight: 600; font-size: 22px; color: var(--ink); background: var(--paper);
  padding: 12px 30px; border-radius: 999px; box-shadow: 0 4px 0 #c79a52, 0 8px 18px #0003; transition: transform .12s ease, box-shadow .12s ease, background .12s; min-width: 240px; }
.btn:hover, .btn:focus-visible { transform: translateY(-2px) scale(1.03); background: #fff6e2; outline: none; box-shadow: 0 6px 0 #c79a52, 0 12px 22px #0003; }
.btn:active { transform: translateY(2px); box-shadow: 0 1px 0 #c79a52, 0 4px 10px #0003; }
.btn.primary { background: var(--gold); color: #fff; text-shadow: 0 2px 0 #b06f12; box-shadow: 0 4px 0 #b06f12, 0 8px 18px #0003; }
.btn.primary:hover { background: #f0b548; box-shadow: 0 6px 0 #b06f12, 0 12px 22px #0003; }
.btn.small { font-size: 17px; padding: 8px 20px; min-width: 0; }

/* title */
#title { flex-direction: column; justify-content: flex-start; padding-top: 9vh; background: linear-gradient(180deg, #0000 40%, #2a1c0e55 100%); }
#title h1 { margin: 0; font-size: min(15vw, 148px); font-weight: 600; letter-spacing: 1px; color: #fff7e6; line-height: .95;
  text-shadow: 0 5px 0 #c98a2a, 0 9px 0 #8f5a17, 0 18px 30px #0006; transform: rotate(-2deg); animation: bob 4s ease-in-out infinite; }
#title .tag { margin-top: 18px; font-size: min(5vw, 26px); color: #fff; font-weight: 500; text-shadow: 0 2px 6px #0008; }
#title .menu { margin-top: auto; margin-bottom: 11vh; display: flex; flex-direction: column; gap: 14px; align-items: center; }
#title .press { font-size: 22px; color: #fff; text-shadow: 0 2px 6px #000a; animation: pulse 1.6s ease-in-out infinite; }
@keyframes bob { 50% { transform: rotate(-1deg) translateY(-6px); } }
@keyframes pulse { 50% { opacity: .45; } }

/* level select */
#levels { background: #1d150c99; backdrop-filter: blur(6px); }
#levels .panel { width: min(1100px, 94vw); max-height: 92vh; overflow: auto; padding: 26px 28px 24px; }
#levels h2, #pause h2 { margin: 0 0 16px; font-size: 38px; font-weight: 600; text-align: center; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 18px; }
.card { pointer-events: auto; cursor: pointer; border: 0; padding: 0; text-align: left; background: #fffaf0; border-radius: 16px; overflow: hidden;
  box-shadow: 0 4px 0 #d9b77a, 0 8px 16px #0002; transition: transform .15s ease, box-shadow .15s ease; color: var(--ink); }
.card:hover, .card:focus-visible { transform: translateY(-4px) rotate(-.6deg); box-shadow: 0 8px 0 #d9b77a, 0 16px 26px #0003; outline: none; }
.card .img { aspect-ratio: 16/9; background: #cfe0c0 center/cover; position: relative; }
.card .num { position: absolute; top: 8px; left: 8px; background: var(--paper); border-radius: 999px; padding: 2px 11px; font-weight: 600; font-size: 15px; }
.card .body { padding: 10px 14px 12px; }
.card .name { font-weight: 600; font-size: 20px; }
.card .sub { font-size: 14px; opacity: .72; margin-top: 2px; line-height: 1.25; min-height: 2.5em; }
.stars { margin-top: 6px; font-size: 18px; letter-spacing: 2px; color: #d7c3a0; }
.stars b { color: var(--gold); font-weight: 600; }
.row { display: flex; gap: 12px; justify-content: center; margin-top: 18px; flex-wrap: wrap; }

/* pause */
#pause { background: #1d150c88; backdrop-filter: blur(5px); }
#pause .panel { padding: 28px 40px 30px; display: flex; flex-direction: column; gap: 14px; align-items: center; min-width: 340px; }
#pause .keys { font-size: 14px; opacity: .7; text-align: center; line-height: 1.6; max-width: 360px; }

/* intro card */
#intro { pointer-events: none !important; align-items: flex-start; padding-top: 16vh; flex-direction: column; text-align: center; }
#intro .num { font-size: 18px; letter-spacing: 6px; color: #fff; text-shadow: 0 2px 8px #000a; text-transform: uppercase; width: 100%; }
#intro .name { font-size: min(10vw, 76px); font-weight: 600; color: #fff7e6; text-shadow: 0 4px 0 #b37722, 0 10px 26px #0008; width: 100%; line-height: 1.05; }
#intro .sub { margin-top: 8px; font-size: 22px; color: #fff; text-shadow: 0 2px 8px #000a; width: 100%; }
#intro > div:last-child { width: 100%; }
#intro .goal { margin: 14px auto 0; display: inline-block; font-size: 18px; font-weight: 600; background: #f7ecd4e8; padding: 6px 18px; border-radius: 999px; }
#intro.on .name { animation: rise .7s cubic-bezier(.2,1.4,.4,1) both; }
#intro.on .sub, #intro.on .goal { animation: rise .7s .15s cubic-bezier(.2,1.4,.4,1) both; }
@keyframes rise { from { transform: translateY(24px) scale(.96); opacity: 0; } }

/* HUD */
#hudbar { position: absolute; top: 14px; left: 14px; display: flex; gap: 10px; transition: opacity .4s; }
.chip { display: flex; align-items: center; gap: 8px; background: #f7ecd4ee; border-radius: 999px; padding: 6px 16px 6px 10px; font-weight: 600; font-size: 22px; box-shadow: 0 3px 0 #c79a52aa, 0 6px 14px #0002; }
.chip svg { width: 30px; height: 30px; }
.chip.pop { animation: pop .45s cubic-bezier(.2,2,.4,1); }
@keyframes pop { 30% { transform: scale(1.28) rotate(-4deg); background: #fff3c4; } }
#pausebtn { position: absolute; top: 14px; right: 14px; pointer-events: auto; width: 48px; height: 48px; min-width: 0; padding: 0; font-size: 20px; border-radius: 50%; }
#toast { position: absolute; bottom: 64px; left: 50%; transform: translate(-50%, 20px); opacity: 0; transition: all .35s cubic-bezier(.2,1.4,.4,1);
  background: #f7ecd4f2; padding: 9px 24px; border-radius: 999px; font-weight: 600; font-size: 20px; box-shadow: 0 4px 0 #c79a52aa, 0 8px 18px #0003; white-space: nowrap; }
#toast.on { transform: translate(-50%, 0); opacity: 1; }
#hint { position: absolute; bottom: 14px; left: 50%; transform: translateX(-50%); font-size: 15px; color: #fff; text-shadow: 0 1px 4px #000c; white-space: nowrap; opacity: .9; transition: opacity 1s; }

/* messenger: objective card, dialogue box, waypoint edge arrow */
#objective { position: absolute; top: 66px; left: 14px; max-width: min(360px, 70vw); background: #f7ecd4ee; border-radius: 14px; padding: 8px 14px 9px;
  box-shadow: 0 3px 0 #c79a52aa, 0 6px 14px #0002; font-size: 16px; line-height: 1.3; display: none; }
#objective .lbl { font-size: 12px; letter-spacing: 2px; text-transform: uppercase; opacity: .6; font-weight: 600; }
#objective .txt { font-weight: 600; }
#objective .carry { margin-top: 4px; font-size: 14px; opacity: .8; }
#objective.flash { animation: pop .5s cubic-bezier(.2,2,.4,1); }
#dialog { position: absolute; left: 50%; bottom: 26px; transform: translate(-50%, 30px); opacity: 0; transition: all .3s cubic-bezier(.2,1.3,.4,1);
  width: min(720px, 92vw); background: #f7ecd4f5; border-radius: 18px; padding: 16px 22px 14px; box-shadow: 0 5px 0 #c79a52, 0 12px 30px #0004; pointer-events: auto; cursor: pointer; }
#dialog.on { transform: translate(-50%, 0); opacity: 1; }
#dialog .who { position: absolute; top: -16px; left: 18px; background: var(--gold); color: #fff; font-weight: 600; font-size: 17px; padding: 3px 14px; border-radius: 999px;
  text-shadow: 0 1px 0 #b06f12; box-shadow: 0 3px 0 #b06f12; }
#dialog .who.misty { background: #d63b22; text-shadow: 0 1px 0 #8a1f10; box-shadow: 0 3px 0 #8a1f10; }
#dialog .line { font-size: 19px; line-height: 1.4; min-height: 1.4em; }
#dialog .more { position: absolute; right: 16px; bottom: 8px; font-size: 13px; opacity: .55; }
#wp { position: absolute; width: 44px; height: 44px; margin: -22px 0 0 -22px; display: none; pointer-events: none; filter: drop-shadow(0 2px 4px #0006); }
#wp svg { width: 100%; height: 100%; }
#hint { bottom: 8px !important; }

/* complete */
#done { background: radial-gradient(#0000 30%, #1d150c88); }
#done .panel { padding: 26px 44px 28px; text-align: center; animation: none; }
#done.on .panel { animation: rise .6s cubic-bezier(.2,1.5,.4,1) both; }
#done h2 { margin: 0; font-size: 46px; font-weight: 600; color: var(--gold); text-shadow: 0 3px 0 #b06f12; }
#done p { margin: 6px 0 0; font-size: 19px; }
#done .big { font-size: 54px; letter-spacing: 6px; margin-top: 6px; color: var(--gold); }

/* iris transition */
#iris { position: absolute; inset: 0; background: #2a1c0e; pointer-events: none; z-index: 20;
  -webkit-mask: radial-gradient(circle at 50% 55%, transparent var(--r), #000 calc(var(--r) + 2px)); mask: radial-gradient(circle at 50% 55%, transparent var(--r), #000 calc(var(--r) + 2px)); --r: 0px; }
#loading { position: absolute; left: 50%; top: 55%; transform: translate(-50%, -50%); z-index: 21; font-size: 28px; display: flex; gap: 18px; transition: opacity .3s; filter: sepia(1) saturate(3) hue-rotate(-10deg); }
#loading span { animation: paw 1.2s ease-in-out infinite; opacity: .2; }
#loading span:nth-child(2) { animation-delay: .2s; } #loading span:nth-child(3) { animation-delay: .4s; }
@keyframes paw { 30% { opacity: 1; transform: translateY(-6px); } }
@media (max-width: 640px) { .btn { font-size: 19px; min-width: 200px; } #hint { display: none; } }
`;
const BONE = `<svg viewBox="0 0 32 32"><g fill="#f6e7c3" stroke="#8a5a20" stroke-width="2"><path d="M9 12.5 L22.5 25.5 a3.6 3.6 0 1 0 4.5-4.5 a3.6 3.6 0 1 0-4.5-4.5 L9.5 4 a3.6 3.6 0 1 0-4.5 4.5 a3.6 3.6 0 1 0 4 4z"/></g></svg>`;
const BELL = `<svg viewBox="0 0 32 32"><path d="M16 4c-5 0-8 4-8 10v6l-3 4h22l-3-4v-6c0-6-3-10-8-10z" fill="#e2b54a" stroke="#8a5a20" stroke-width="2" stroke-linejoin="round"/><circle cx="16" cy="26.5" r="2.6" fill="#8a5a20"/></svg>`;
const BALL = `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="11" fill="#d4ef3a" stroke="#7d8f10" stroke-width="2"/><path d="M6 11c6 2 6 8 0 10M26 11c-6 2-6 8 0 10" fill="none" stroke="#fff" stroke-width="2"/></svg>`;

const root = document.createElement('div'); root.className = 'ui';
root.innerHTML = `
  <div id="hudbar"><div class="chip" id="chipTreat">${BONE}<span id="nTreat">0 / 12</span></div><div class="chip" id="chipBall">${BALL}<span id="nBall">0</span></div></div>
  <button class="btn" id="pausebtn" aria-label="Pause">❚❚</button>
  <div id="objective"><div class="lbl">Errand</div><div class="txt"></div><div class="carry"></div></div>
  <div id="wp"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" fill="#f7ecd4" stroke="#b06f12" stroke-width="3"/><path d="M22 9 L31 26 L22 21 L13 26 Z" fill="#e8a93a"/></svg></div>
  <div id="dialog"><div class="who"></div><div class="line"></div><div class="more">Enter ▸</div></div>
  <div id="toast"></div><div id="hint"></div>
  <div class="layer" id="intro"><div class="num"></div><div class="name"></div><div class="sub"></div><div><span class="goal"></span></div></div>
  <div class="layer" id="title"><h1>Dog Days</h1><div class="tag">Misty the messenger dog · a painted summer</div>
    <div class="menu"><div class="press">Press any key</div></div></div>
  <div class="layer" id="levels"><div class="paper panel"><h2>Where to today?</h2><div class="grid"></div>
    <div class="row"><button class="btn small" data-act="back">Back</button></div></div></div>
  <div class="layer" id="pause"><div class="paper panel"><h2>Paused</h2>
    <button class="btn primary" data-act="resume">Resume</button><button class="btn" data-act="levels">Choose level</button>
    <button class="btn" data-act="sound">Sound: on</button><button class="btn" data-act="title">Title screen</button>
    <div class="keys">WASD / arrows or drag to move · Shift run · F fetch · B bark · E shake · C sit / lie · 1–0 change breed · M mute</div></div></div>
  <div class="layer" id="done"><div class="paper panel"><h2>All treats found!</h2><div class="big">★★★</div><p class="msg"></p>
    <div class="row"><button class="btn small" data-act="stay">Keep exploring</button><button class="btn primary small" data-act="next">Next stop</button></div></div></div>
  <div id="iris"></div><div id="loading"><span>🐾</span><span>🐾</span><span>🐾</span></div>`;
const style = document.createElement('style'); style.textContent = css;
document.head.appendChild(style); document.body.appendChild(root);
const $ = (s) => root.querySelector(s);
const layer = (id) => $('#' + id);
const show = (id, on = true) => layer(id).classList.toggle('on', on);
const isOn = (id) => layer(id).classList.contains('on');

// ---------------- state ----------------
let goal = { noun: 'treats' };
let current = null, paused = false, menu = null, toastTimer = 0, total = 0, got = 0;
const blockingMenus = () => ['title', 'levels', 'pause', 'done'].some(isOn);

// swallow game input while a menu is open (capture phase runs before the level's listeners)
addEventListener('keydown', (e) => {
  audio.unlock();
  if (e.code === 'KeyM' && !e.repeat) { toggleMute(); return; }
  if (isOn('title') && !isOn('levels')) { e.stopImmediatePropagation(); e.preventDefault(); if (!e.repeat) titleAdvance(); return; }
  if (e.code === 'Escape') { e.stopImmediatePropagation(); if (isOn('levels')) closeLevels(); else if (isOn('done')) closeDone(); else togglePause(); return; }
  if (blockingMenus()) { e.stopImmediatePropagation(); return; }
  if (e.code === 'KeyL') { e.stopImmediatePropagation(); shell.go(shell.next()); }
  if ((e.code === 'Enter' || e.code === 'NumpadEnter') && dlg.on) { e.stopImmediatePropagation(); advanceDialog(); }
}, true);
addEventListener('pointerdown', () => audio.unlock(), true);
root.addEventListener('pointerdown', (e) => e.stopPropagation()); // clicks on UI are not drags in the game
root.addEventListener('mouseover', (e) => { if (e.target.closest?.('.btn,.card') && e.target !== root._lastHover) { root._lastHover = e.target; sound.hover(); } });
root.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act],[data-level]'); if (!b) return;
  audio.unlock(); sound.click();
  if (b.dataset.level) return shell.go(b.dataset.level);
  ({
    play: () => shell.go(save.last || current, true),
    levels: openLevels, back: closeLevels, resume: () => togglePause(false), sound: toggleMute,
    title: () => (location.search = ''), stay: closeDone, next: () => shell.go(shell.next()),
  })[b.dataset.act]?.();
});
$('#pausebtn').addEventListener('click', () => togglePause());
$('#dialog').addEventListener('click', () => advanceDialog());

// ---- dialogue: a queue of lines, typed out; non-blocking (Misty can keep moving), Enter/click skips ahead ----
const dlg = { q: [], on: false, typing: null, timer: 0, done: null };
function showLine() {
  const item = dlg.q.shift();
  if (!item) { dlg.on = false; $('#dialog').classList.remove('on'); const d = dlg.done; dlg.done = null; d?.(); return; }
  dlg.on = true; $('#dialog').classList.add('on');
  const who = $('#dialog .who'); who.textContent = item.who; who.classList.toggle('misty', item.who === 'Misty');
  const el = $('#dialog .line'); el.textContent = ''; let i = 0;
  clearInterval(dlg.typing); clearTimeout(dlg.timer);
  item.onShow?.();
  if (item.who !== 'Misty') sound.hover();
  dlg.typing = setInterval(() => {
    el.textContent = item.text.slice(0, ++i);
    if (i % 3 === 0 && item.who !== 'Misty') sound.hover();
    if (i >= item.text.length) { clearInterval(dlg.typing); dlg.typing = null; dlg.timer = setTimeout(showLine, 1600 + item.text.length * 28); }
  }, 24);
  dlg.cur = item;
}
function advanceDialog() {
  if (!dlg.on) return;
  if (dlg.typing) { clearInterval(dlg.typing); dlg.typing = null; $('#dialog .line').textContent = dlg.cur.text; clearTimeout(dlg.timer); dlg.timer = setTimeout(showLine, 1400 + dlg.cur.text.length * 28); return; }
  clearTimeout(dlg.timer); showLine();
}

function toggleMute() {
  audio.setMuted(!audio.muted); save.muted = audio.muted; persist();
  root.querySelectorAll('[data-act=sound]').forEach((b) => (b.textContent = `Sound: ${audio.muted ? 'off' : 'on'}`));
  shell.toast(audio.muted ? 'Sound off' : 'Sound on');
}
function togglePause(on = !paused) {
  if (isOn('title')) return;
  paused = on; show('pause', on); on ? sound.open() : sound.close(); musicLevel(on ? 0.12 : 0.32);
  document.getElementById('game').style.filter = on ? 'saturate(.7) brightness(.9)' : '';
  if (on) setTimeout(() => $('#pause [data-act=resume]').focus(), 50);
}
function titleAdvance() {
  audio.unlock(); sound.open(); startMusic();
  const m = $('#title .menu');
  if (m.dataset.ready) return;
  m.dataset.ready = 1;
  const cont = save.last && save.last !== 'swimstation';
  m.innerHTML = `<button class="btn primary" data-act="play">${cont ? 'Continue' : 'Play'}</button><button class="btn" data-act="levels">Choose level</button><button class="btn" data-act="sound">Sound: ${audio.muted ? 'off' : 'on'}</button>`;
  setTimeout(() => m.querySelector('.btn').focus(), 30);
}
function stars(id) {
  const t = save.total[id], b = save.best[id] || 0;
  const n = !save.visited[id] ? 0 : !t ? 3 : b >= t ? 3 : b >= t / 2 ? 2 : 1;
  return `<b>${'★'.repeat(n)}</b>${'★'.repeat(3 - n)}` + (t ? ` <span style="font-size:14px;color:var(--ink);opacity:.6;letter-spacing:0">${b}/${t} treats</span>` : '');
}
function openLevels() {
  $('#levels .grid').innerHTML = LEVELS.map((l, i) => `<button class="card" data-level="${l.id}"><div class="img" style="background-image:url(/thumbs/${l.id}.jpg)"><span class="num">${i + 1}</span></div>
    <div class="body"><div class="name">${l.name}</div><div class="sub">${l.sub}</div><div class="stars">${stars(l.id)}</div></div></button>`).join('');
  show('levels'); sound.open(); setTimeout(() => $('#levels .card').focus(), 50);
}
function closeLevels() { show('levels', false); sound.close(); (isOn('title') ? $('#title .btn') : $('#pause .btn'))?.focus(); }
function closeDone() { show('done', false); }

// iris wipe: r animates between 0 (closed) and the screen diagonal (open)
function iris(open, ms = 650) {
  const el = $('#iris'), max = Math.hypot(innerWidth, innerHeight) * 0.62;
  return new Promise((res) => {
    const t0 = performance.now();
    const f = (now) => {
      const k = Math.min(1, (now - t0) / ms), e = open ? 1 - Math.pow(1 - k, 3) : k * k * k;
      el.style.setProperty('--r', `${(open ? e : 1 - e) * max}px`);
      if (k < 1) requestAnimationFrame(f); else { if (open) el.style.display = 'none'; res(); }
    };
    el.style.display = 'block'; requestAnimationFrame(f);
  });
}

// ---------------- public API ----------------
export const shell = {
  get paused() { return paused; },
  get captured() { return CAPTURE; },
  next: () => LEVEL_ORDER[(LEVEL_ORDER.indexOf(current) + 1) % LEVEL_ORDER.length],
  async go(id, fromTitle = false) {
    if (id === current && !fromTitle) { show('levels', false); togglePause(false); return; }
    sound.whoosh(); musicLevel(0.1);
    await iris(false, 550); $('#loading').style.opacity = 1;
    location.search = '?level=' + id;
  },
  /** Called by main.js with the level being loaded. title: show the title screen over it. */
  boot(id, { title = false } = {}) {
    current = id; const L = byId(id);
    document.title = title ? 'Dog Days' : `${L.name} · Dog Days`;
    if (CAPTURE) { root.style.display = 'none'; return; }
    ambience(L.amb);
    if (title) { show('title'); $('#hudbar').style.opacity = 0; $('#pausebtn').style.display = 'none'; $('#hint').style.display = 'none'; }
    else {
      startMusic(); save.last = id; save.visited[id] = 1; persist();
      const n = LEVEL_ORDER.indexOf(id) + 1;
      $('#intro .num').textContent = `Stop ${n} of ${LEVELS.length}`; $('#intro .name').textContent = L.name; $('#intro .sub').textContent = L.sub;
    }
    // wait until the level has built its scene and drawn a frame, then open the iris and show the intro card
    const ready = () => window.__game ? requestAnimationFrame(() => requestAnimationFrame(() => {
      $('#loading').style.opacity = 0; iris(true, 900);
      if (!title) setTimeout(() => { show('intro'); setTimeout(() => show('intro', false), 3600); }, 350);
    })) : setTimeout(ready, 100);
    ready();
  },
  /** Level renames its collectibles: { noun: 'bells', icon: 'bell', doneTitle, doneMsg } */
  setGoal(g) {
    goal = { ...goal, ...g };
    if (g.icon === 'bell') $('#chipTreat svg').outerHTML = BELL;
    if (g.doneTitle) $('#done h2').textContent = g.doneTitle;
  },
  /** Level reports its collectibles. total 0 hides the treat chip. */
  setTreats(n, t) {
    const pop = n > got; got = n; total = t;
    $('#chipTreat').style.display = t ? '' : 'none'; $('#nTreat').textContent = `${n} / ${t}`;
    if (t) $('#intro .goal').textContent = goal.goalText || `Find all ${t} ${goal.noun}`; else $('#intro .goal').style.display = 'none';
    if (pop) { const c = $('#chipTreat'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
    if (t && n > (save.best[current] || 0)) { save.best[current] = n; save.total[current] = t; persist(); }
    if (t && !save.total[current]) { save.total[current] = t; persist(); }
    if (t && n === t && pop && goal.optional) { setTimeout(() => shell.toast(goal.allText || `All ${t} found!`, 3000), 600); return; }
    if (t && n === t && pop) setTimeout(() => {
      sound.fanfare();
      $('#done .msg').textContent = goal.doneMsg || `${byId(current).name} complete. Next stop: ${byId(shell.next()).name}.`;
      show('done'); setTimeout(() => $('#done .primary').focus(), 50);
    }, 700);
  },
  setFetch(n) {
    $('#chipBall').style.display = n == null ? 'none' : '';
    if (n == null) return;
    const c = $('#chipBall'); if (+$('#nBall').textContent !== n) { $('#nBall').textContent = n; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
  },
  /** say([{ who, text, onShow }], onDone): queue dialogue lines */
  say(lines, onDone) {
    if (CAPTURE) { lines.forEach((l) => l.onShow?.()); onDone?.(); return; }
    dlg.q.push(...lines); if (onDone) { const prev = dlg.done; dlg.done = () => { prev?.(); onDone(); }; }
    if (!dlg.on) showLine();
  },
  get talking() { return dlg.on; },
  /** objective card: text, and what Misty carries (null = nothing) */
  setObjective(text, carry = null, label = 'Errand') {
    const o = $('#objective'); o.style.display = text ? 'block' : 'none'; $('#objective .lbl').textContent = label;
    $('#objective .txt').textContent = text || ''; $('#objective .carry').textContent = carry ? `In the saddlebag: ${carry}` : '';
    o.classList.remove('flash'); void o.offsetWidth; o.classList.add('flash');
    if (text) sound.open();
  },
  /** countdown line on the errand card (seconds, or null to hide); no flash or sound, it updates every second */
  setTimer(sec) {
    let el = $('#objective .timer');
    if (!el) { el = document.createElement('div'); el.className = 'timer'; el.style.cssText = 'margin-top:4px;font-weight:600;font-size:18px;color:#b0451f'; $('#objective').appendChild(el); }
    el.style.display = sec == null ? 'none' : 'block';
    if (sec != null) el.textContent = `⏱ 0:${String(Math.max(0, Math.ceil(sec))).padStart(2, '0')}`;
  },
  /** waypoint arrow: screen position in px; inside = on screen (arrow hidden, the world marker shows) */
  waypoint(x, y, inside, angle = 0) {
    const w = $('#wp');
    if (x === null || inside) { w.style.display = 'none'; return; }
    w.style.display = 'block'; w.style.left = `${x}px`; w.style.top = `${y}px`; w.firstElementChild.style.transform = `rotate(${angle}rad)`;
  },
  /** level complete: big banner with custom title + message */
  complete(title, msg) {
    if (CAPTURE) return;
    sound.fanfare(); $('#done h2').textContent = title; $('#done .msg').textContent = msg;
    show('done'); setTimeout(() => $('#done .primary').focus(), 50);
  },
  toast(msg, ms = 2200) {
    const el = $('#toast'); el.textContent = msg; el.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), ms);
  },
  hint(text) { $('#hint').textContent = text; },
};
// levels write their control help into #help; show it in the styled hint line instead, then let it fade
const helpEl = document.getElementById('help');
if (helpEl) {
  helpEl.style.display = 'none';
  const copy = () => shell.hint(helpEl.textContent.replace(/ · L next level/, '').replace(/ · \?hour=.*$/, '') + ' · Esc pause');
  new MutationObserver(copy).observe(helpEl, { childList: true, characterData: true, subtree: true }); copy();
  setTimeout(() => ($('#hint').style.opacity = 0), 16000);
}
window.__shell = shell;
