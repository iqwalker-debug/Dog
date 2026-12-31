// Sculpted dog: one smooth body + head (blended shapes), breed markings in the fur,
// two-segment legs, breed ears/tails, collar or harness. Gaits: swim, walk/trot/gallop (planted paws, gait.js), shake.
import * as THREE from 'three';
import { makeFur, makeCurls, drawn } from './fur.js';
import { SUMMER } from './cinema.js';
import { sculpt, sdf, smoothUnion, smoothSubtract } from './sculpt.js';
import { BREEDS } from './breeds.js';
import { createGait } from './gait.js';
import { makeAlive } from './alive.js';
import { isBaked, loadBaked, wear, NECK_BASE } from './dogmesh.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

function colorize(geo, fn) {
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const c = fn(v.fromBufferAttribute(p, i)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

function withLen(geo, fn) { // per-vertex fur length
  const P = geo.attributes.position, a = new Float32Array(P.count), v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) a[i] = fn(v.fromBufferAttribute(P, i));
  geo.setAttribute('aLen', new THREE.BufferAttribute(a, 1)); return geo;
}

// a drawn eye: dark lash ring, iris lit from below, pupil and two highlights, seen flat from the front
const eyeMats = {};
function eyeMaterial(iris) {
  if (eyeMats[iris]) return eyeMats[iris];
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const dot = (x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); };
  g.fillStyle = '#140d0c'; g.fillRect(0, 0, 128, 128);
  const col = new THREE.Color(iris), grd = g.createLinearGradient(0, 14, 0, 116);
  grd.addColorStop(0, '#' + col.clone().multiplyScalar(0.22).getHexString()); grd.addColorStop(0.5, '#' + col.getHexString()); grd.addColorStop(1, '#' + col.clone().lerp(new THREE.Color('#ffe0a0'), 0.45).getHexString());
  dot(64, 64, 52, grd); dot(64, 60, 34, '#0a0606'); dot(44, 42, 15, '#ffffff'); dot(84, 88, 7, '#fff3dc');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (eyeMats[iris] = new THREE.MeshBasicMaterial({ map: t, color: '#d2d2d2' }));
}

export function createDog(opts = {}) {
  const key = typeof opts === 'string' ? opts : opts.breed || 'golden';
  const B = BREEDS[key];
  const W = B.width, S = B.size, D = B.depth ?? 0.82; // D = torso depth (vertical)
  const coat = new THREE.Color(B.coat), second = new THREE.Color(B.second);
  const tint = (part, p) => { const c = coat.clone().lerp(second, THREE.MathUtils.clamp(B.mark(p, part), 0, 1)); B.paint?.(p, part, c); return c; };

  const group = new THREE.Group();
  const rig = new THREE.Group(); rig.scale.setScalar(S); group.add(rig);
  const furs = [];
  // a dog with a Blender model wears that; its own parts are only built if the model cannot be loaded
  const baked = isBaked(key), late = [], build = (part) => (baked ? late.push(part) : part());
  let skin = null, gone = false;
  const skinMat = drawn(new THREE.MeshStandardMaterial({ color: SUMMER ? (B.curl > 0.5 ? '#d2c8cc' : '#ffffff') : '#b8b8b8', vertexColors: true, roughness: 0.9 }), B.sheen);
  const dark = drawn(new THREE.MeshStandardMaterial({ color: '#1a1412', roughness: 0.3 }));
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#a8622a', roughness: 0.05 });
  const tongueMat = new THREE.MeshStandardMaterial({ color: '#e46f7c', roughness: 0.3 });
  const layers = SUMMER ? Math.ceil(B.shells * 0.45) : B.shells; // the drawn look needs under half the fur layers
  const fl = B.furLen * (SUMMER && B.furLen < 0.04 ? 0.6 : 1); // short coats: a cleaner outline
  const wool = B.curl > 0.5; // doodles: fur columns for legs, long wavy ears, teddy head (reference/dog-doodle-*.png)

  function furred(geo, parent, furScale = 1, extra = {}) {
    const holder = new THREE.Group();
    const skin = new THREE.Mesh(geo, skinMat); skin.castShadow = true; holder.add(skin);
    const f = SUMMER && wool ? makeCurls(geo, { length: fl * furScale, sheen: B.sheen, ...extra }) : makeFur(geo, { length: fl * furScale, curl: B.curl, shells: layers, density: wool ? 40 : 58, sheen: B.sheen, ...(wool && { comb: [0, -0.25, 0] }), ...extra }); // finer strands: the paint pass softens them instead of blocking them
    holder.add(f); furs.push(f); parent.add(holder);
    return holder;
  }
  const plain = (geo, mat, pos, parent) => { const m = new THREE.Mesh(geo, mat); m.position.copy(pos); m.castShadow = true; parent.add(m); return m; };

  // ---- body: chest, ribs, hips, neck, shoulders, thighs blended like clay ----
  // summer: shorter back (the neck stays put, the rump comes forward), deeper chest, tucked-up belly
  const K = SUMMER && B.tail !== 'stub' ? 0.84 : 1, Z = (z) => (K === 1 ? z : 0.64 - (0.64 - z) * K), q = v3(0, 0, 0);
  const raw = (p) => (K === 1 ? p : q.set(p.x, p.y < 0 ? p.y * (0.93 + 0.5 * Math.exp(-(((p.z - Z(-0.17)) / 0.15) ** 2))) : p.y, 0.64 - (0.64 - p.z) / K));
  const form = smoothUnion([
    sdf.ellipsoid(v3(0, 0.0, 0.3), v3(0.23 * W, 0.29 * D, 0.28)),
    sdf.capsule(v3(0, 0.03, 0.3), v3(0, 0.06, -0.32), 0.24 * W * D, 0.205 * W * D),
    sdf.ellipsoid(v3(0, 0.06, -0.42), v3(0.2 * W, 0.21 * D, 0.23)),
    sdf.ellipsoid(v3(0, 0.05, -0.08), v3(0.235 * W, 0.2 * D, 0.34)), // ribs and loin: no pinched waist from behind
    sdf.capsule(v3(0, 0.12, 0.38), v3(0, 0.36, 0.6), 0.16 * W, 0.12 * W),
    sdf.ellipsoid(v3(0.15 * W, -0.04, 0.3), v3(0.09, 0.2, 0.13)),
    sdf.ellipsoid(v3(-0.15 * W, -0.04, 0.3), v3(0.09, 0.2, 0.13)),
    sdf.ellipsoid(v3(0.13 * W, -0.06, -0.42), v3(0.1, 0.21, 0.16)),
    sdf.ellipsoid(v3(-0.13 * W, -0.06, -0.42), v3(0.1, 0.21, 0.16)),
  ], 0.1), body = (p) => form(raw(p));
  // long coats: sleek back, feathered chest, belly and breeches
  const feathered = fl > 0.06 && !wool;
  const bodyLen = (p) => (feathered ? 0.6 + 0.8 * THREE.MathUtils.smoothstep(-p.y, -0.08, 0.14) + 0.3 * THREE.MathUtils.smoothstep(-p.z, 0.45, 0.6) : 1);
  build(() => furred(withLen(sculpt(body, v3(0, 0.08, 0.05), 0.85, 44, (p) => tint('body', raw(p))), (p) => bodyLen(raw(p))), rig));

  // ---- head: skull + upper muzzle + brows + cheeks + lips, eye sockets carved; separate opening jaw ----
  const neck = new THREE.Group(); neck.position.set(0, 0.4, 0.64); rig.add(neck);
  const neckBase = new THREE.Group(); if (baked) { neckBase.position.set(...NECK_BASE); rig.add(neckBase); neckBase.attach(neck); } // the whole neck bends, not just the head
  const sn = B.snout * (SUMMER ? 0.92 : 1), frenchie = key === 'frenchie';
  const head = new THREE.Group(); head.scale.setScalar((frenchie ? 1.25 : 1) * (SUMMER ? 1.08 : 1)); neck.add(head);
  const skullR = frenchie ? v3(0.165, 0.15, 0.145) : v3(0.13 * W, 0.13, 0.15);
  const muzzleR = frenchie ? 0.095 : 0.072;
  const muzzleEnd = 0.06 + sn;
  const eyeX = (frenchie ? 0.076 : 0.065) * W, eyeY = frenchie ? 0.035 : 0.05, eyeZ = frenchie ? 0.1 : 0.096;
  const parts = [
    sdf.ellipsoid(v3(0, 0.04, -0.02), skullR),
    sdf.capsule(v3(0, -0.02, 0.05), v3(0, -0.035, muzzleEnd), muzzleR, muzzleR * (SUMMER ? 0.9 : 0.82)),         // upper muzzle
    sdf.ellipsoid(v3(eyeX, eyeY + 0.03, eyeZ - 0.02), v3(0.035, 0.018, 0.03)),                // brows
    sdf.ellipsoid(v3(-eyeX, eyeY + 0.03, eyeZ - 0.02), v3(0.035, 0.018, 0.03)),
    sdf.ellipsoid(v3(0.075 * W, -0.03, 0.03), v3(0.065, 0.065, 0.075)),                         // cheeks
    sdf.ellipsoid(v3(-0.075 * W, -0.03, 0.03), v3(0.065, 0.065, 0.075)),
    sdf.ellipsoid(v3(0.045, -0.07, 0.04 + sn * 0.6), v3(0.03, 0.035, Math.max(0.05, sn * 0.5))),  // lips / flews
    sdf.ellipsoid(v3(-0.045, -0.07, 0.04 + sn * 0.6), v3(0.03, 0.035, Math.max(0.05, sn * 0.5))),
  ];
  if (frenchie) { // nose-roll and forehead wrinkles
    parts.push(sdf.capsule(v3(-0.06, 0.005, 0.15), v3(0.06, 0.005, 0.15), 0.022));
    parts.push(sdf.capsule(v3(-0.05, 0.11, 0.11), v3(0.05, 0.11, 0.11), 0.014));
    parts.push(sdf.capsule(v3(-0.04, 0.14, 0.09), v3(0.04, 0.14, 0.09), 0.012));
  }
  let headSdf = smoothUnion(parts, 0.04);
  const socket = SUMMER ? 0.037 : 0.03;
  headSdf = smoothSubtract(headSdf, sdf.sphere(v3(eyeX, eyeY, eyeZ + 0.015), socket), 0.02);
  headSdf = smoothSubtract(headSdf, sdf.sphere(v3(-eyeX, eyeY, eyeZ + 0.015), socket), 0.02);

  const eyeDist = (p) => Math.hypot(Math.abs(p.x) - eyeX, p.y - eyeY, p.z - eyeZ);
  const headTint = (p) => tint('head', p).multiplyScalar((SUMMER ? 0.7 : 0.25) + (SUMMER ? 0.3 : 0.75) * THREE.MathUtils.smoothstep(eyeDist(p), 0.026, frenchie ? 0.06 : 0.044)) // dark eye rims
    .multiplyScalar(SUMMER && !wool && p.z > 0.05 ? 0.3 + 0.7 * THREE.MathUtils.smoothstep(p.y, frenchie ? -0.12 : -0.098, frenchie ? -0.1 : -0.084) : 1); // and a dark lip line
  // fur is short on the muzzle and around the eyes, longer on skull and cheeks
  const faceLen = (p) => {
    const muzzle = THREE.MathUtils.smoothstep(p.z, 0.04, 0.1);
    const nearEye = Math.min(eyeDist(p), 0.1) / 0.1;
    return Math.max(0.12, (1 - 0.8 * muzzle) * (0.08 + 0.92 * nearEye * nearEye));
  };
  const headFur = wool ? 1.15 : 0.75;
  build(() => furred(withLen(sculpt(headSdf, v3(0, 0, 0.08), 0.34, 40, headTint), faceLen), head, headFur, SUMMER && wool ? { keep: (p) => eyeDist(p) > 0.05 && p.z < muzzleEnd + 0.035, size: 0.42, comb: [0, -0.7, -0.35] } : {}));

  // nose: wide leather pad with nostrils
  const noseZ = muzzleEnd + muzzleR * 0.82 - 0.012 + headFur * fl * 0.16; // clear of the muzzle fur
  const nose = new THREE.Group(); nose.position.set(0, -0.02, noseZ); head.add(nose);
  const noseW = frenchie ? 0.05 : 0.034;
  build(() => plain(new THREE.SphereGeometry(1, 18, 12), dark, v3(0, 0, 0), nose).scale.set(noseW, noseW * 0.72, noseW * 0.7));
  const nostril = new THREE.MeshBasicMaterial({ color: '#050404' });
  build(() => { for (const s of [-1, 1]) plain(new THREE.SphereGeometry(noseW * 0.28, 8, 6), nostril, v3(s * noseW * 0.42, -noseW * 0.2, noseW * 0.52), nose); });

  // eyes: brown iris, pupil, catch-light; lids = vertical squash
  const eyes = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(s * eyeX, eyeY, eyeZ + 0.004); head.add(g);
    const r = (frenchie ? 0.031 : 0.025) * (SUMMER ? (frenchie ? 1.2 : 1.42) : 1);
    const lid = new THREE.Group(); g.add(lid);
    if (SUMMER) { g.rotation.y = s * 0.42; g.scale.set(1, 1.08, 0.62); }
    build(() => {
    if (SUMMER) {
      const geo = new THREE.SphereGeometry(r, 20, 14), P = geo.attributes.position, U = geo.attributes.uv;
      for (let i = 0; i < P.count; i++) U.setXY(i, 0.5 + P.getX(i) / r * 0.5, 0.5 + P.getY(i) / r * 0.5);
      plain(geo, eyeMaterial(B.blueEye && s > 0 ? '#8fc4ea' : '#8a4a22'), v3(0, 0, 0), g);
      plain(new THREE.SphereGeometry(r * 1.17, 16, 10), new THREE.MeshBasicMaterial({ color: '#1a1012' }), v3(0, 0.002, -r * 0.42), g);
    } else {
    plain(new THREE.SphereGeometry(r, 16, 12), B.blueEye && s > 0 ? new THREE.MeshStandardMaterial({ color: '#a9cbe0', roughness: 0.05 }) : eyeMat, v3(0, 0, 0), g);
    plain(new THREE.SphereGeometry(r * 0.48, 12, 8), new THREE.MeshStandardMaterial({ color: '#050403', roughness: 0.05 }), v3(0, 0, r * 0.66), g);
    plain(new THREE.SphereGeometry(r * 0.22, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), v3(-s * r * 0.3, r * 0.35, r * 0.9), g);
    }
    plain(new THREE.SphereGeometry(r * 1.12, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), skinMat, v3(0, 0, 0), lid).material = drawn(new THREE.MeshStandardMaterial({ color: tint('head', v3(s * eyeX, eyeY + 0.03, eyeZ)).multiplyScalar(SUMMER ? 0.7 : 0.35), roughness: 0.9 }));
    });
    return { g, lid };
  });

  // jaw hinges open for panting; mouth interior + tongue ride on it
  const jaw = new THREE.Group(); jaw.position.set(0, -0.065, 0.02); head.add(jaw);
  const jr = SUMMER ? 0.8 : 1; // summer: a slimmer jaw, so the open mouth reads as a smile
  const jawSdf = smoothUnion([
    sdf.capsule(v3(0, -0.01, 0.0), v3(0, -0.012, sn * 0.85 + 0.03), (frenchie ? 0.06 : 0.045) * jr, (frenchie ? 0.055 : 0.04) * jr),
    sdf.ellipsoid(v3(0, -0.03, 0.0), v3(0.06, 0.04, 0.06)),
  ], 0.04);
  build(() => furred(withLen(sculpt(jawSdf, v3(0, -0.02, 0.07), 0.2, 28, (p) => tint('head', v3(p.x, p.y - 0.065, p.z + 0.04))), () => 0.35), jaw, headFur));
  const mouthMat = new THREE.MeshStandardMaterial({ color: '#5b2329', roughness: 0.5 });
  build(() => plain(new THREE.SphereGeometry(1, 14, 10), mouthMat, v3(0, 0.02, sn * 0.45 + 0.02), jaw).scale.set(0.05, 0.022, Math.max(0.06, sn * 0.5)));
  const tongue = new THREE.Group(); tongue.position.set(0, 0.012, sn * 0.5); jaw.add(tongue);
  const tg = new THREE.CapsuleGeometry(0.03, 0.11, 6, 10).rotateX(Math.PI / 2).translate(0, 0, 0.07);
  build(() => plain(tg, tongueMat, v3(0, 0, 0), tongue).scale.set(frenchie ? 1.7 : 1.4, 0.35, 1));

  // ---- ears ----
  const ears = [-1, 1].map((s) => {
    const pivot = new THREE.Group(); head.add(pivot);
    let geo;
    if (B.ears === 'flop') {
      pivot.position.set(s * (0.112 * W + fl * 0.3), 0.115, -0.03); // rooted on the skull, hanging against the cheek
      geo = wool
        ? new THREE.SphereGeometry(1, 14, 10).scale(0.026, 0.14, 0.075).rotateZ(s * 0.24).translate(s * 0.045, -0.11, 0)
        : new THREE.SphereGeometry(1, 14, 10).scale(0.024, 0.12, 0.066).rotateZ(s * 0.24).translate(s * 0.034, -0.09, 0);
    } else if (B.ears === 'erect') {
      pivot.position.set(s * 0.075, 0.15, -0.04);
      geo = new THREE.ConeGeometry(0.055, 0.13, 8).scale(1, 1, 0.45).rotateZ(-s * 0.25).translate(s * 0.015, 0.06, 0);
    } else { // bat
      pivot.position.set(s * 0.1, 0.14, -0.03);
      geo = new THREE.SphereGeometry(1, 14, 10).scale(0.052, 0.1, 0.022).rotateZ(-s * 0.3).translate(s * 0.03, 0.05, 0);
      build(() => plain(new THREE.SphereGeometry(1, 12, 8).scale(0.034, 0.075, 0.012).rotateZ(-s * 0.3).translate(s * 0.031, 0.052, 0.02), new THREE.MeshStandardMaterial({ color: '#c98f7e', roughness: 0.9 }), v3(0, 0, 0), pivot));
    }
    build(() => furred(withLen(colorize(geo, (p) => tint('ear', p).multiplyScalar(0.78)), (p) => (B.ears === 'flop' ? THREE.MathUtils.clamp(0.35 - p.y * 4, 0.35, 1) : 1)), pivot, B.ears === 'flop' ? (wool ? 0.9 : 0.7) : 0.25, { comb: B.ears === 'flop' ? [0, -1, 0] : [0, 0.5, 0], ...(SUMMER && wool && { size: 0.42 }) }));
    return { pivot, s, ang: 0, vel: 0 };
  });

  // ---- tail: chain of segments ----
  const T = {
    feather: { n: 5, len: 0.1, r0: 0.045, r1: 0.025, root: -0.55, bend: -0.12, fur: 2.0 },
    plume: { n: 5, len: 0.1, r0: 0.05, r1: 0.035, root: 0.9, bend: 0.5, fur: 1.8 },
    otter: { n: 4, len: 0.11, r0: 0.06, r1: 0.022, root: -0.35, bend: -0.06, fur: 1 },
    pom: { n: 4, len: 0.1, r0: 0.045, r1: 0.04, root: 0.6, bend: 0.22, fur: 1.1 },
    brush: { n: 5, len: 0.1, r0: 0.05, r1: 0.045, root: 0.62, bend: 0.13, fur: 2.0 }, // the bandits: held up
    stub: { n: 1, len: 0.05, r0: 0.04, r1: 0.03, root: 0.3, bend: 0, fur: 1 },
  }[B.tail];
  const tailRoot = new THREE.Group(); tailRoot.position.set(0, 0.14, Z(-0.6)); tailRoot.rotation.x = T.root; rig.add(tailRoot);
  const tailSegs = [];
  let parent = tailRoot;
  for (let i = 0; i < T.n; i++) {
    const seg = new THREE.Group(); if (i) { seg.position.z = -T.len; seg.rotation.x = T.bend; }
    parent.add(seg); tailSegs.push(seg);
    const r = THREE.MathUtils.lerp(T.r0, T.r1, i / Math.max(1, T.n - 1));
    const part = i >= T.n - 2 && T.n > 2 ? 'tailTip' : 'tail';
    const geo = new THREE.CapsuleGeometry(r, T.len, 4, 8).rotateX(Math.PI / 2).translate(0, 0, -T.len / 2);
    const P = geo.attributes.position, step = (T.r1 - T.r0) / Math.max(1, T.n - 1) / r; // taper into the next segment
    for (let j = 0; j < P.count; j++) { const k = 1 - step * P.getZ(j) / T.len; P.setXY(j, P.getX(j) * k, P.getY(j) * k); }
    build(() => furred(colorize(geo, (p) => tint(part, p)), seg, T.fur, { droop: 0.6, comb: [0, 0, -0.4], ...(!wool && { density: 80 }), ...(SUMMER && wool && { size: 0.44, keep: (p) => p.z > -T.len - r * 0.45 }) }));
    parent = seg;
  }

  // ---- legs: upper + lower + paw, pivots at shoulder/hip and elbow/knee ----
  const top = 0.12, pawR = 0.045;
  const segLen = (B.legH / S - top - pawR) / 2;
  // paw: a pad with four toes, creased between them, dark claws at the tips
  const pawSdf = smoothUnion([sdf.ellipsoid(v3(0, 0.004, -0.004), v3(0.046, pawR * 0.95, 0.056)),
    ...[-0.037, -0.0125, 0.0125, 0.037].map((x) => sdf.ellipsoid(v3(x, -0.012, Math.abs(x) > 0.02 ? 0.05 : 0.064), v3(0.0145, 0.03, 0.034)))], 0.012);
  let pawBase;
  const makePaw = () => sculpt(pawSdf, v3(0, 0, 0.025), 0.1, 30, (p) => { const c = tint('paw', p), crease = Math.min(...[-0.025, 0, 0.025].map((x) => Math.abs(p.x - x)));
    return p.z > 0.088 && p.y < -0.012 ? c.set('#1d1816') : p.z > 0.045 ? c.multiplyScalar(0.55 + 0.45 * THREE.MathUtils.smoothstep(crease, 0.001, 0.007)) : c; }).translate(0, -segLen, 0.022);
  const pawGeo = () => (pawBase ??= makePaw()).clone();
  const legs = [[-1, 0.3, true], [1, 0.3, true], [-1, -0.42, false], [1, -0.42, false]].map(([s, z, front], i) => {
    const hip = new THREE.Group(); hip.rotation.order = 'ZYX'; hip.position.set(s * 0.13 * W, -top, Z(z)); rig.add(hip);
    const comb = { comb: [0, wool ? -0.3 : -0.7, -0.2], ...(SUMMER && wool && { size: 0.48 }) };
    const knee = new THREE.Group(); knee.position.y = -segLen; hip.add(knee);
    const rU = (front ? 0.07 : 0.09) * (wool ? 1.1 : 1), rK = wool ? 0.066 : 0.048, rL = wool ? 0.06 : 0.034, rW = wool ? 0.06 : 0.04; // thigh, elbow, shin, wrist or hock
    const limb = (rows, deep) => { // [height, radius] rows, bottom to top: a tapered limb, deeper than it is wide
      const c = new THREE.SplineCurve(rows.map(([y, r]) => new THREE.Vector2(r, y)));
      return new THREE.LatheGeometry(c.getPoints(14), 14).scale(0.92, 1, deep);
    };
    const L = segLen;
    build(() => {
    furred(withLen(colorize(limb([[-L - rK, 0.004], [-L - rK * 0.5, rK * 0.85], [-L, rK], [-L * 0.55, (rK + rU) * 0.5], [0, rU], [rU * 0.8, rU * 0.7], [rU * 1.2, 0.004]], front ? 1.1 : 1.3), (p) => tint('leg', p)), (p) => 1 + 0.55 * Math.max(-1, p.y / segLen)), hip, wool ? 1 : 0.65, comb); // shorter toward the knee
    furred(colorize(limb([[-L - 0.02, 0.004], [-L, rL], [-L * 0.86, rL], [-L * 0.72, rW], [-L * 0.55, rL], [-L * 0.25, (rL + rK) * 0.52], [0, rK], [rK * 0.7, rK * 0.6], [rK, 0.004]], 1.15), (p) => tint('paw', p)), knee, wool ? 0.85 : 0.42, comb);
    furred(pawGeo(), knee, wool ? 0.45 : 0.22, { ...comb, shells: SUMMER ? 3 : Math.min(B.shells, 8) });
    });
    return {
      hip, knee, front, restU: front ? -0.04 : 0.32, restK: front ? 0.06 : -0.62,
      phase: [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5][i],
    };
  });

  const planted = createGait({ legs, rig, group, B, S, segLen, pawR });
  let groundFn = null; // set by levels via dog.setGround(fn); otherwise flat at groundY

  // ---- gear ----
  const clip = v3(0, 0.3, 0.55); // where the leash clips on
  if (B.gear) {
    const gm = drawn(new THREE.MeshStandardMaterial({ color: B.gear.color, roughness: 0.6 }));
    const off = 0.008 + fl * (wool ? 0.75 : 0.45);
    // walk out from c along d until clear of the body, so straps lie on the coat
    const reach = (c, d) => { let r = 0.05; const q = v3(0, 0, 0); for (let i = 0; i < 14; i++) r += (off - body(q.copy(c).addScaledVector(d, r))) * 0.8; return r; };
    const strap = (y, z, tilt, wide) => build(() => {
      const geo = new THREE.TorusGeometry(1, 0.5, 6, 40), P = geo.attributes.position, c = v3(0, y, z), d = v3(0, 0, 0), X = v3(1, 0, 0);
      for (let i = 0; i < P.count; i++) {
        const a = Math.atan2(P.getY(i), P.getX(i)), h = Math.hypot(P.getX(i), P.getY(i)) - 1, w = P.getZ(i) * 2;
        const r = reach(c, d.set(Math.cos(a), Math.sin(a), 0).applyAxisAngle(X, tilt)) + h * (SUMMER ? 0.011 : 0.02);
        P.setXYZ(i, Math.cos(a) * r, Math.sin(a) * r, w * wide);
      }
      geo.computeVertexNormals(); plain(geo, gm, c, rig).rotation.x = tilt;
    });
    strap(0.25, 0.5, -0.83, 0.02); // collar, square to the neck
    const nape = v3(0, 1, 0).applyAxisAngle(v3(1, 0, 0), -0.83); clip.set(0, 0.25, 0.5).addScaledVector(nape, reach(v3(0, 0.25, 0.5), nape)); // top of the collar
    if (B.gear.type === 'harness') {
      strap(0.03, Z(0.08), 0, 0.034); strap(0.05, Z(0.36), -0.5, 0.034);
      const up = v3(0, 1, 0);
      build(() => {
      const plate = new THREE.BoxGeometry(0.2 * W, 0.03, 0.24, 6, 1, 6).translate(0, 0, Z(0.18)), P = plate.attributes.position;
      for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + reach(v3(P.getX(i), 0, P.getZ(i)), up));
      plate.computeVertexNormals(); plain(plate, gm, v3(0, 0, 0), rig);
      });
      clip.set(0, reach(v3(0, 0, Z(0.18)), up) + 0.02, Z(0.18)); // the harness ring sits on the back
    }
  }

  if (baked) {
    const joints = { body: rig, neck: neckBase, head, jaw, tongue }, inv = {}, base = new THREE.Matrix4();
    [0, 1].forEach((i) => { joints['ear' + i] = ears[i].pivot; joints['lid' + i] = eyes[i].lid; }); tailSegs.forEach((s, i) => (joints['tail' + i] = s));
    group.updateMatrixWorld(true); base.copy(rig.matrixWorld);
    for (const n in joints) inv[n] = joints[n].matrixWorld.clone().invert().multiply(base); // the pose the model was made in
    loadBaked(key, (made) => { if (gone) return; skin = wear(made, { rig, group, joints, inv, legs, flop: B.ears === 'flop', gear: B.gear?.type, coat: wool ? 'wool' : fl > 0.06 ? 'long' : 'short', S, segLen, pawR, gait: planted }); if (skin.clip) clip.fromArray(skin.clip); }, () => gone || late.forEach((part) => part()));
  }

  // ---- droplets ----
  const DROPS = 160;
  const dropGeo = new THREE.BufferGeometry();
  const dPos = new Float32Array(DROPS * 3).fill(-999), dVel = new Float32Array(DROPS * 3), dLife = new Float32Array(DROPS);
  dropGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const drops = new THREE.Points(dropGeo, new THREE.PointsMaterial({ color: '#e8f6ff', size: 0.06, transparent: true, opacity: 0.85, depthWrite: false }));
  if (SUMMER) drops.material.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a *= smoothstep(0.5, 0.25, length(gl_PointCoord - 0.5));\n#include <opaque_fragment>'); }; // round and soft
  drops.frustumCulled = false;
  let dropIdx = 0;
  function emitDrops(count, spread) {
    const wp = new THREE.Vector3(); rig.getWorldPosition(wp);
    for (let k = 0; k < count; k++) {
      const i = dropIdx++ % DROPS, a = Math.random() * Math.PI * 2;
      dPos[i * 3] = wp.x + Math.cos(a) * 0.4 * S; dPos[i * 3 + 1] = wp.y + 0.1 + Math.random() * 0.3; dPos[i * 3 + 2] = wp.z + Math.sin(a) * 0.4 * S;
      dVel[i * 3] = Math.cos(a) * spread * (0.5 + Math.random()); dVel[i * 3 + 1] = 1 + Math.random() * 2.5; dVel[i * 3 + 2] = Math.sin(a) * spread * (0.5 + Math.random());
      dLife[i] = 1;
    }
  }

  const alive = baked ? makeAlive({ gait: planted, group, legH: B.legH, neck: neckBase, head, jaw, ears, tail: tailSegs }) : null;
  let barkT = 0, t = Math.random() * 10, gait = 0, splashT = 0, shakeT = 0, wet = 0, landTime = 0;
  let prevY = 0, prevVy = 0, mode = 'swim', mouthOpen = 0, idle = 0, blinkT = 2;
  let poseMode = 'auto', pose = 'stand', sitB = 0, lieB = 0, sniffing = false, sniffB = 0, swimB = 0, wag = 0, peeSide = 0, peeB = 0, peeing = false;
  const wagBase = tailRoot.rotation.x;

  const api = {
    gait: planted, group, drops, breed: key, name: B.name,
    get wet() { return wet; },
    get mode() { return mode; },
    splash() { splashT = 0.6; },
    /** one bark: the jaw snaps open and the head goes up */
    bark() { barkT = 0.28; },
    /** something to wear on the head */
    hat(mesh) { mesh.position.set(0, 0.125, -0.02); mesh.rotation.x = -0.12; head.add(mesh); },
    shake() { if (shakeT <= 0) shakeT = 1.1; },
    /** 'auto' (sits after 4s idle, lies down after 12s), 'stand', 'sit', 'lie' */
    setPose(p) { poseMode = p; },
    /** height function (x, z) -> y so paws land on rocks and slopes */
    setGround(fn) { groundFn = fn; },
    /** a point the dog keeps its eyes on, or null */
    watch(p) { if (skin) skin.watch = p; },
    get pose() { return pose; },
    /** steer(turn), bow(on), glad(k): see alive.js; null in the older looks */
    alive,
    /** called with the paw's world position each time a moving paw lands */
    set onStep(fn) { planted.onStep = fn; },
    get shaking() { return shakeT > 0; },
    sniff(on = true) { sniffing = on; },
    /** lift a hind leg: 1 = left (+x), -1 = right, 0 = down */
    pee(side) { peeSide = side || (peeB > 0.02 ? peeSide : 0); peeing = !!side; if (peeing) idle = 0; },
    wetten(amount) { wet = Math.min(1, wet + amount); landTime = 0; }, // wading
    mouthWorld(out = new THREE.Vector3()) { return jaw.localToWorld(out.set(0, 0.02, sn * 0.6 + 0.05)); },
    collarWorld(out = new THREE.Vector3()) { return rig.localToWorld(out.copy(clip)); },
    setFurDetail(k) { furs.forEach((f) => f.userData.fur.setShells(Math.ceil((k / 24) * (SUMMER ? f.userData.fur.shells : B.shells)))); },
    dispose() {
      gone = true; skin?.dispose();
      group.traverse((o) => { o.geometry?.dispose(); o.dispose?.(); });
      drops.geometry.dispose(); drops.removeFromParent();
    },
    update(dt, speed, inWater = true, groundY = -1.4, waterY = 0) {
      t += dt;
      const run = Math.min(Math.abs(speed) / 5, 1);
      mode = inWater ? 'swim' : 'land';
      let wagSpeed = 2, wagAmp = 0.3, tailLift = 0; const env = shakeT > 0 ? Math.sin(Math.min(shakeT / 1.1, 1) * Math.PI) : 0, twist = Math.sin(t * 42) * 0.45 * env * (baked ? 1 - 0.5 * planted.spine.go : 1); // a skinned dog that walks on while it shakes rolls half as far

      const quiet = alive?.before(dt, speed, inWater, pose, landTime === 0, poseMode === 'stand' || sniffing || peeing || barkT > 0);
      if (inWater) {
        planted.update(dt, speed, () => groundY, 0, true); // fades IK out while swimming
        wet = Math.min(1, wet + dt * 2);
        landTime = 0;
        group.position.y = THREE.MathUtils.lerp(group.position.y, waterY, 1 - Math.exp(-dt * 6));
        gait += dt * (4 + Math.abs(speed) * 1.5);
        rig.position.y = -0.1 * S + Math.sin(t * 2.6) * 0.035 + (splashT > 0 ? Math.sin(splashT * 10) * 0.12 : 0);
        rig.rotation.x = baked ? -0.08 : -0.2; // the baked dogs fold their legs up and paddle just under the belly
        legs.forEach((l) => {
          const ph = gait + l.phase;
          l.hip.rotation.x = baked ? (l.front ? -1.1 : -0.9) + Math.sin(ph) * 0.45 : (l.front ? -0.9 : 0.1) + Math.sin(ph) * 0.7;
          l.knee.rotation.x = baked ? 1.95 + Math.sin(ph + 1.3) * 0.4 : (l.front ? 0.9 : -0.6) + Math.max(0, Math.sin(ph + 1.3)) * 0.8 * (l.front ? 1 : -1);
        });
        tailLift = baked && T.root < 0 ? 0.5 : -0.4; wagAmp = baked ? 0.16 : 0.25; // a long tail floats behind the swimmer
        tongue.visible = false; mouthOpen = 0.04;
      } else {
        landTime += dt;
        if (landTime > 0.5 && landTime < 0.6 && wet > 0.6) api.shake();
        wet = Math.max(0, wet - dt * (shakeT > 0 ? 0.6 : 0.02));
        group.position.y = THREE.MathUtils.lerp(group.position.y, groundY + B.legH, 1 - Math.exp(-dt * 10));
        gait += dt * (3 + Math.abs(speed) * 2.6 / Math.max(S, 0.6));
        const move = Math.min(1, Math.abs(speed) * 2), swing = (0.25 + run * 0.55) * move;
        legs.forEach((l) => {
          const ph = gait + l.phase;
          l.hip.rotation.x = l.restU + Math.sin(ph) * swing;
          const lift = Math.max(0, Math.sin(ph + 1.2)) * (0.5 + run * 0.6) * move;
          l.knee.rotation.x = l.restK + (l.front ? lift : -lift);
        });
        rig.position.y = Math.abs(Math.sin(gait)) * 0.04 * run;
        rig.rotation.x = Math.sin(gait * 2) * 0.03 * run;
        // planted paws + IK over the sine pose (fades out while sitting/lying; ?gait=old disables)
        const ground = groundFn || (() => groundY);
        planted.update(dt, speed, ground, 1 - Math.min(1, (sitB + lieB) * 1.5), sitB + lieB > 0.1 || poseMode === 'sit' || poseMode === 'lie', baked ? twist : 0);
        wagSpeed = 8 + run * 6; wagAmp = baked ? 0.42 : 0.55; tailLift = 0.15;
        tongue.visible = true;
        mouthOpen = (baked ? 0.2 : 0.32) + run * 0.12 + Math.sin(t * 9) * (baked ? 0.03 : 0.05); // panting
        idle = alive ? quiet : Math.abs(speed) < 0.2 ? idle + dt : 0;
        if (alive) { mouthOpen = alive.mouth(t, run); [wagSpeed, wagAmp] = alive.wag(run, sitB + lieB); }

        // ---- poses: sit / lie, blended in when stopped ----
        pose = poseMode === 'auto' ? (alive ? alive.pose() : idle > 12 ? 'lie' : idle > 4 ? 'sit' : 'stand') : poseMode;
        if (Math.abs(speed) > 0.3) pose = 'stand';
        const k = 1 - Math.exp(-dt * (alive && pose === 'stand' ? 9 : 4)); // up at once, down with ease
        sitB = THREE.MathUtils.lerp(sitB, pose === 'sit' ? 1 : 0, k);
        lieB = THREE.MathUtils.lerp(lieB, pose === 'lie' ? 1 : 0, k);
        const lieDrop = (B.legH - (baked ? 0.235 : 0.22) * S);
        rig.position.y += -(baked ? 0.48 : 0.3) * B.legH * sitB - lieDrop * lieB;
        rig.rotation.x += -(baked ? 0.58 : 0.42) * sitB;
        if (baked && lieB > 0.01) { // lie along the slope, chest and hips both on the ground
          const h = (d) => ground(group.position.x + Math.sin(group.rotation.y) * d, group.position.z + Math.cos(group.rotation.y) * d), d = 0.4 * S, back = h(-d), front = h(d);
          rig.rotation.x += (Math.atan2(back - front, 2 * d) - 0.2) * lieB; // hips lower than the chest
          rig.position.y += Math.max(0, (back + front) / 2 - groundY) * lieB;
        }
        legs.forEach((l) => {
          if (l.front) {
            l.hip.rotation.x = THREE.MathUtils.lerp(l.hip.rotation.x, 0.42, sitB);
            l.knee.rotation.x = THREE.MathUtils.lerp(l.knee.rotation.x, 0, sitB);
            l.hip.rotation.x = THREE.MathUtils.lerp(l.hip.rotation.x, -1.45, lieB);   // paws forward
            l.knee.rotation.x = THREE.MathUtils.lerp(l.knee.rotation.x, 0.15, lieB);
          } else {
            l.hip.rotation.x = THREE.MathUtils.lerp(l.hip.rotation.x, -0.75, sitB);   // haunches
            l.knee.rotation.x = THREE.MathUtils.lerp(l.knee.rotation.x, 2.3, sitB);
            l.hip.rotation.x = THREE.MathUtils.lerp(l.hip.rotation.x, -1.3, lieB);
            l.knee.rotation.x = THREE.MathUtils.lerp(l.knee.rotation.x, 2.5, lieB);
          }
        });
        peeB = THREE.MathUtils.lerp(peeB, peeing ? 1 : 0, 1 - Math.exp(-dt * 7));
        legs.forEach((l) => { // the lifted leg swings out from the hip and folds
          const k = !l.front && Math.sign(l.hip.position.x) === peeSide ? peeB : 0; l.hip.rotation.z = 1.15 * peeSide * k;
          if (k) { l.hip.rotation.x = THREE.MathUtils.lerp(l.hip.rotation.x, 0.1, k); l.knee.rotation.x = THREE.MathUtils.lerp(l.knee.rotation.x, -1.0, k); }
        });
        tailLift -= 0.6 * (sitB + lieB); wagAmp *= 1 - 0.8 * peeB;
        wagAmp *= 1 - 0.6 * lieB;
      }
      sniffB = THREE.MathUtils.lerp(sniffB, inWater ? 0 : sniffing ? 1 : alive?.nose ?? 0, 1 - Math.exp(-dt * 5));
      neck.rotation.x = (baked ? 0.5 : 0.75) * sniffB; neckBase.rotation.x = 1.1 * sniffB + (baked ? 0.2 * sitB + 0.15 * lieB : 0);
      if (sniffB > 0.5) { mouthOpen = 0.02; nose.scale.setScalar(1 + Math.sin(t * 30) * 0.06); }

      // tail wag travels down the chain
      tailRoot.rotation.x = baked && T.root < 0 ? THREE.MathUtils.lerp(wagBase + tailLift, 0.42 - 0.75 * lieB, Math.min(1, sitB + lieB)) : wagBase + tailLift; // a long tail lies on the ground
      wag = SUMMER ? wag + dt * wagSpeed : t * wagSpeed; // summed, or the tail jumps whenever the speed changes
      tailRoot.rotation.y = Math.sin(wag) * wagAmp;
      tailSegs.forEach((s, i) => { if (i) s.rotation.y = Math.sin(wag - i * 0.7) * wagAmp * 0.35; });

      if (shakeT > 0) {
        rig.rotation.z = twist + (baked && !inWater ? planted.bank : 0);
        neck.rotation.z = Math.sin(t * 42 - 0.8) * 0.6 * env; if (baked) neckBase.rotation.z = neck.rotation.z * 0.4;
        tailRoot.rotation.z = Math.sin(t * 42 - 1.6) * 0.8 * env;
        if (wet > 0.05) emitDrops(Math.ceil(dt * 220 * env * wet), 3.5);
        shakeT -= dt;
      } else {
        rig.rotation.z = inWater ? Math.sin(t * 1.7) * 0.04 : planted.bank - 0.14 * peeSide * peeB;
        neck.rotation.z = neckBase.rotation.z = 0; tailRoot.rotation.z = 0;
      }
      if (barkT > 0) { barkT -= dt; mouthOpen = 0.62; }
      // jaw, tongue, blink, happy squint
      jaw.rotation.x = THREE.MathUtils.lerp(jaw.rotation.x, mouthOpen, 1 - Math.exp(-dt * 10));
      tongue.rotation.x = skin ? jaw.rotation.x * 0.25 : 0.35 + jaw.rotation.x * 0.8; // the modelled tongue lies flat in the jaw
      tongue.scale.z = 1 + Math.sin(t * 9) * 0.08;
      blinkT -= dt; if (blinkT < -0.14) blinkT = 2.5 + Math.random() * 3;
      const bliss = !inWater && idle > 2.5 ? THREE.MathUtils.smoothstep(Math.sin(idle * 0.6), 0.2, 0.6) : 0; // eyes-closed contentment
      const shut = Math.max(blinkT < 0 ? 1 : 0, baked ? 0 : bliss, baked || inWater ? 0 : SUMMER ? 0.08 : 0.12, shakeT > 0 ? 0.9 : 0);
      if (baked) eyes.forEach((e) => e.lid.scale.setScalar(THREE.MathUtils.lerp(e.lid.scale.x, shut > 0.5 ? 1 : 0.01, 1 - Math.exp(-dt * 40)))); // modelled lids are shut or inside the head
      else eyes.forEach((e) => (e.lid.rotation.x = THREE.MathUtils.lerp(e.lid.rotation.x, -1.2 + shut * 2.15, 1 - Math.exp(-dt * 25))));
      head.rotation.x = inWater ? 0.15 + Math.sin(t * 2.6 + 0.5) * 0.04 : 0.05 + (baked ? 0.2 * sitB : Math.sin(gait * 2) * 0.04 * run) - (barkT > 0 ? 0.3 : 0); // the skinned dogs nod with their steps, in dogmesh.js
      splashT = Math.max(0, splashT - dt);

      // ear springs
      const y = group.position.y + rig.position.y, vy = (y - prevY) / Math.max(dt, 1e-4), ay = (vy - prevVy) / Math.max(dt, 1e-4);
      prevY = y; prevVy = vy;
      const flop = B.ears === 'flop';
      ears.forEach((e) => {
        const force = -60 * e.ang - 6 * e.vel - THREE.MathUtils.clamp(ay, -60, 60) * 0.02 + rig.rotation.z * e.s * 8;
        e.vel += force * dt; e.ang = THREE.MathUtils.clamp(e.ang + e.vel * dt, -0.8, 0.8);
        e.pivot.rotation.z = e.s * e.ang * (flop ? 1.4 : 0.4);
        e.pivot.rotation.x = flop ? e.ang * 0.4 + (inWater ? (baked ? -0.08 : -0.3) : 0) : 0;
      });

      furs.forEach((f) => f.userData.fur.setWet(wet));
      swimB = THREE.MathUtils.lerp(swimB, inWater ? 1 : 0, 1 - Math.exp(-dt * 6));
      if (skin) {
        skin.wet.value = wet; tongue.scale.x = tongue.scale.y = tongue.visible ? 1 : 0.01;
        skin.update({ dt, swim: swimB, sit: sitB, lie: lieB, sniff: sniffB, ground: groundFn || (() => groundY) });
        alive?.after(dt, sitB, lieB, swimB, skin.mesh);
      }

      for (let i = 0; i < DROPS; i++) {
        if (dLife[i] <= 0) continue;
        dVel[i * 3 + 1] -= 9.8 * dt;
        dPos[i * 3] += dVel[i * 3] * dt; dPos[i * 3 + 1] += dVel[i * 3 + 1] * dt; dPos[i * 3 + 2] += dVel[i * 3 + 2] * dt;
        dLife[i] -= dt * 1.2;
        if (dLife[i] <= 0) dPos[i * 3 + 1] = -999;
      }
      dropGeo.attributes.position.needsUpdate = true;
    },
  };
  return api;
}
