// The player always sees the dog (summer look): whatever stands between the lens and the dog melts, and the lens keeps out of the hills.
import * as THREE from 'three';
import { WET } from './textures.js';

const dog = { value: new THREE.Vector4(0, 0, 0, 0) }, seen = { value: new THREE.Vector3(0, 0, -1) }, lens = { value: new THREE.Vector2(1, 1) }, away = { value: 0 }; // the dog's chest in the world, w = 1 once a level steers by it; the same from the lens; half the picture's width and height at 1 m; away: 0 in the view a level starts with, 1 once the player has walked a few metres
export const sightUniforms = (sh) => { sh.uniforms.uDog = dog; sh.uniforms.uDogV = seen; sh.uniforms.uLens = lens; sh.uniforms.uHemY = WET; sh.uniforms.uAway = away; };
const CROWN = /* glsl */`
  float crown(vec3 e, float root){ float z = -e.z, D = -uDogV.z; if (z > D + 2.4) return 0.; vec2 n = e.xy/(z*uLens); // a tree over that line opens the middle of the picture, as far as just behind the dog; its leaves stay as a frame
    return uDog.w*step(uDog.y, cameraPosition.y)*max(smoothstep(7., 5.5, root)*smoothstep(1.05, 0.70, abs(n.x))*smoothstep(1.05, 0.55, n.y)*smoothstep(D + 2.4, D + 0.8, z), smoothstep(2.4, 1.2, z)); }`;
export const SIGHT_VERT = /* glsl */`uniform float uAway; uniform vec4 uDog; uniform vec3 uDogV; uniform vec2 uLens; varying vec3 vSee; varying float vRoot_;
  float lane(vec2 p){ vec2 a = cameraPosition.xz, d = uDog.xz - a; return distance(p, a + d*clamp(dot(p - a, d)/max(dot(d, d), 0.01), 0., 0.88)); } // metres from the line between lens and dog, seen from above
  ${CROWN}
  float stoop(vec3 p, float tall){ vec2 a = cameraPosition.xz, d = uDog.xz - a; float k = clamp(dot(p.xz - a, d)/max(dot(d, d), 0.01), 0., 1.); // a plant right in that line stands only as high as the line passes over it
    return mix(1., clamp((mix(cameraPosition.y, uDog.y - 0.85, k) - p.y - 0.08)/tall, 0.15, 1.), uDog.w*smoothstep(1.05 + 0.3*tall, 0.55 + 0.3*tall, distance(p.xz, a + d*k))*smoothstep(1., 0.94, k)); }`;
/** For props made of loose parts (posts, boards, a parasol's cloth): a part on the line from lens to dog folds away whole, no dots. aMid, aHalf = middle and half size of the part (parts()); a wall, a hull or a canopy, wide both ways (aHalf.x < 0), opens in one clean round window instead (vBig). */
const partVert = (air, end) => /* glsl */`uniform vec4 uDog; attribute vec3 aMid, aHalf; varying float vBig;
  vec3 fold(vec3 p, mat4 at){ vBig = step(aHalf.x, 0.); if (vBig > 0. || uDog.w*step(uDog.y, cameraPosition.y) < 0.5) return p;
    vec3 m = (at*vec4(aMid, 1.)).xyz, d = uDog.xyz - cameraPosition; float reach = length(aHalf)*length(at[0].xyz) + 0.7, t = clamp(dot(m - cameraPosition, d)/dot(d, d), 0., 1.); if (distance(m, cameraPosition + d*t) > reach || m.y + aHalf.y*length(at[1].xyz) < uDog.y - 0.28) return p; // most parts end here, and what lies under the paws stays
    mat3 r = mat3(at); vec3 k2 = vec3(dot(r[0], r[0]), dot(r[1], r[1]), dot(r[2], r[2])), h = aHalf + vec3(${air})/sqrt(k2), a = ((cameraPosition - m)*r)/k2/h, b = (d*r)/k2/h; t = clamp(-dot(a, b)/dot(b, b), 0., ${end});
    vec3 c = abs(a + b*t); return mix(p, aMid, smoothstep(1.12, 1.0, max(c.x, max(c.y, c.z)))); }`;
export const PART_VERT = partVert('0.36, 0.45, 0.36', '0.97');
/** For instanced stones marked by whole() in props.js: a stone goes whole or stays whole, never cut to a splinter. One beside the dog, or one it swims up to, stays: only what stands clearly in front of it goes. */
export function folding(m) {
  const inner = m.onBeforeCompile; m.userData.parts = true;
  m.onBeforeCompile = (sh, r) => { inner.call(m, sh, r); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${partVert('0.15, 0.25, 0.15', '0.86')}`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = fold(transformed, modelMatrix*instanceMatrix);'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBig;'); };
  return m;
}
/** Finds the loose parts of a geometry and writes their middle and half size into it. sets = [Box3]: what has its middle in one of them goes as one part (a rail with its posts). */
export function parts(g, sets = []) {
  const P = g.attributes.position, n = P.count, up = Int32Array.from({ length: n }, (_, i) => i), at = new Map(), find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, box = new Map(), mid = new Float32Array(n * 3), half = new Float32Array(n * 3), v = new THREE.Vector3(), I = g.index;
  for (let i = 0; i < n; i++) { const k = `${Math.round(P.getX(i) * 500)},${Math.round(P.getY(i) * 500)},${Math.round(P.getZ(i) * 500)}`; if (at.has(k)) up[find(i)] = find(at.get(k)); else at.set(k, i); }
  for (let i = 0; i < I.count; i += 3) { const a = find(I.getX(i)); up[find(I.getX(i + 1))] = a; up[find(I.getX(i + 2))] = find(a); }
  for (let i = 0; i < n; i++) { const r = find(i); if (!box.has(r)) box.set(r, new THREE.Box3()); box.get(r).expandByPoint(v.fromBufferAttribute(P, i)); }
  const c = new THREE.Vector3(), s = new THREE.Vector3(), all = [...box], vol = (b) => b.getSize(s).x * s.y * s.z, slim = (b) => { b.getSize(s); return s.x + s.y + s.z - Math.max(s.x, s.y, s.z) - Math.min(s.x, s.y, s.z) < 0.7; };
  for (const [r, b] of all) { b.getCenter(c); const host = all.find(([, h]) => h !== b && slim(h) && vol(h) > vol(b) * 2 && h.containsPoint(c) && h.clone().expandByScalar(0.06).containsBox(b)); if (host) box.set(r, host[1]); } // a band or a cap goes with its post
  const joined = sets.map((q) => { const own = all.filter(([, b]) => q.containsPoint(b.getCenter(c))), one = own.reduce((o, [, b]) => o.union(b), new THREE.Box3()); for (const [r] of own) box.set(r, one); return one; });
  for (let i = 0; i < n; i++) { const b = box.get(find(i)); b.getCenter(c).toArray(mid, i * 3); b.getSize(s).multiplyScalar(0.5); if (!joined.includes(b) && s.x + s.y + s.z - Math.max(s.x, s.y, s.z) - Math.min(s.x, s.y, s.z) > 0.7) s.x = -1; s.toArray(half, i * 3); }
  g.setAttribute('aMid', new THREE.BufferAttribute(mid, 3)); g.setAttribute('aHalf', new THREE.BufferAttribute(half, 3)); return g;
}
export const SIGHT_FRAG = /* glsl */`uniform float uAway; uniform vec4 uDog; uniform vec3 uDogV; uniform vec2 uLens; uniform float uHemY; varying vec3 vSee; varying float vRoot_;
  float cell_(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f*(3. - 2.*f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1,311.7))) + vec4(0., 127.1, 311.7, 438.8))*43758.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
  float leafy(vec2 p){ return 0.03 + 0.92*(0.65*cell_(p) + 0.35*cell_(p*2.7)); } // a painted tree opens leaf by leaf
  bool gone(float open_){ return open_ > 0. && open_ > 0.02 + 0.96*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))); } // leaves and trunks thin out evenly; solid things open in one ragged gap (pane)
  float tube(){ float k = vSee.z/min(uDogV.z, -0.5); if (k > 1.06) return 0.; float e = distance(vSee.xy, uDogV.xy*k); if (e > 0.28 + 0.60*k) return 0.; float y = cameraPosition.y + dot(vSee, viewMatrix[1].xyz) - uDog.y; return uDog.w*step(uDog.y, cameraPosition.y)*smoothstep(1.06, 1.0, k)*smoothstep(0.28 + 0.60*k, 0.15 + 0.49*k, e)*smoothstep(-0.42, -0.28, y); } // round the line from lens to dog; the ground under the paws stays
  ${CROWN}
  float stem(){ return uDog.w*step(uDog.y, cameraPosition.y)*max(smoothstep(1.20, 1.12, vRoot_), smoothstep(1.8, 1.4, -vSee.z)); } // a trunk goes whole or stays whole: no sawn ends, and nothing half gone
  float pane(){ float k = vSee.z/min(uDogV.z, -0.5); if (k > 0.98 || uDog.w*step(uDog.y, cameraPosition.y) < 0.5) return 0.; vec2 d = vSee.xy - uDogV.xy*k; float e = -vSee.z < 2.*uAway ? 0. : length(d)/(0.14 + 0.32*k); if (e > 1.25) return 0.; vec3 r = vSee*mat3(viewMatrix); if (cameraPosition.y + r.y < uDog.y - 0.36) return 0.; vec3 w = cameraPosition + r/k; // w: where this line of sight passes the dog, so that every stone on it opens alike
    return (1.25 - e)*smoothstep(0.98, 0.95, k) - 0.40*(0.75*cell_(vec2(w.x + w.z, w.y*1.3 + 0.6*w.x)*3.1) + 0.25*cell_(vec2(w.x - w.z, w.y + 0.5*w.z)*9.)); } // above 0 a stone is open: no wider than the dog, only in front of it, with an edge like broken stone; nor does one stand within 2 m of the lens, blurred and as large as the dog, once the player walks
  float hem(){ if (cameraPosition.y + dot(vSee, viewMatrix[1].xyz) - uHemY > 1.2) return 0.; vec3 w = cameraPosition + (vec4(vSee, 0.)*viewMatrix).xyz; return smoothstep(0.75, 0.05, w.y - uHemY + 0.22*sin(w.x*3.1 + w.z*1.7) + 0.18*sin(w.z*6.3 - w.x*4.9)); } // low leaves end in a loose fringe over the water, not in a straight cut`;

/** Lets every solid thing of a level (rocks, posts, walls) melt on the line from lens to dog. Call it every frame: it looks again when something was added, so models that arrive late are caught too. The land stays whole, its rocks too (one plain mesh more than 14 m wide): the lens passes over it (clearWay). */
const land = (o) => { if (!o.isMesh || o.isInstancedMesh || o.isBatchedMesh) return false; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); return o.geometry.boundingSphere.radius > 7; };
let had = 0, turn = 0;
export function openSight(scene, dogs) {
  if (scene.children.length === had && ++turn % 90) return; had = scene.children.length;
  const skip = new Set(dogs.map((d) => d.group)), visit = (o) => {
    if (skip.has(o)) return; if (o.name !== 'ground' && !land(o)) for (const m of [o.material].flat()) if (m?.isMaterial && !m.transparent && !m.userData.sees && (m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshToonMaterial || m.isMeshPhongMaterial)) {
      const inner = m.onBeforeCompile, key = m.customProgramCacheKey(); m.userData.sees = true; m.needsUpdate = true; m.customProgramCacheKey = () => key + 'sight';
      m.onBeforeCompile = (sh, r) => { inner.call(m, sh, r); sightUniforms(sh);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSee; varying float vRoot_;').replace('#include <clipping_planes_vertex>', '#include <clipping_planes_vertex>\nvSee = mvPosition.xyz; vRoot_ = 0.;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${SIGHT_FRAG}`).replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif (${m.userData.parts ? 'vBig > 0.5 && ' : ''}pane() > 0.) discard;`); };
    }
    o.children.forEach(visit); };
  visit(scene);
}

/** True when a low solid (list of [x, z, turn, half length, half width, top above sea level]) stands between the dog and a lens back metres behind it at height eye. */
export const veiled = (list, p, a, back, eye, more = 0) => list.some(([x, z, q, u, v, h]) => { const c = Math.cos(q), s = Math.sin(q); for (let k = 0.04; k < 1.05; k += 0.06) { if (p.y - 0.1 + (eye - p.y + 0.1) * k > h) return false; const dx = p.x - Math.sin(a) * back * k - x, dz = p.z - Math.cos(a) * back * k - z; if (((dx * c - dz * s) / (u + 0.15 + more)) ** 2 + ((dx * s + dz * c) / (v + 0.15 + more)) ** 2 < 1) return true; } return false; });
/** The smallest step to the side that is free, or 0; an angle in use stays while it is free. */
export const stepAside = (now, shut) => !shut(0, now ? 0.2 : 0) ? 0 : now && !shut(now, 0) ? now : [0.5, -0.5, 0.8, -0.8, 1.15, -1.15, 1.5, -1.5].find((a) => !shut(a, 0.05)) ?? 0;

/** Where the lens rests once the player walks: a little to one side of the dog's back, so that head, back and tail stand apart; it stays on its side until that is shut, then changes to the other; straight behind the dog where both are. */
export const rest = (shut) => { const a = LEAN * away.value * hand; if (Math.abs(a) < 0.02) return 0; if (!shut(a)) return a; if (shut(-a)) return 0; hand = -hand; return -a; };
const LEAN = 0.36; let hand = 1;
let eye = null;
/** Where the lens takes the dog to look: small turns left and right, up to FREE radians, it waits out and only drifts after them; a real turn it follows. */
export function follow(heading, dt) {
  const d = eye === null || dt > 1 ? 0 : Math.atan2(Math.sin(heading - eye), Math.cos(heading - eye)), free = THREE.MathUtils.clamp(d, -FREE, FREE);
  return (eye = heading - free * Math.exp(-dt * 1.5));
}
const FREE = 0.25;
let reach = 1, lift = 0, side = 0, swing = 0, pace = 0;
const tilt = (camera) => 0.66 / camera.projectionMatrix.elements[5]; // the steepest the lens looks down: the horizon stays under the upper edge
/** Keeps want (where the chase camera would like to be) and look out of a hillside behind the dog: over it where a small lift is enough, else nearer to the dog, else round it, a little at a time; the dog stays in the picture, and so does the sky. base = the dog's hips or the water, back = metres behind it; posts = [x, z, radius] of trunks as thick as a room, low = boats, benches and rocks to look past (veiled). */
export function clearWay(want, look, camera, p, base, heading, back, groundH, dt, posts = [], low = []) {
  const aside = Math.atan2(look.x - p.x, look.z - p.z) - heading; heading = follow(heading, dt); want.x = p.x - Math.sin(heading) * back; want.z = p.z - Math.cos(heading) * back;
  want.y += 0.3 * away.value; const rise = want.y - base, paws = base > p.y ? base + 0.3 : groundH(p.x, p.z) + 0.1;
  const need = (r, a = 0, foot = paws) => { const sn = Math.sin(heading + a) * back * r, cs = Math.cos(heading + a) * back * r; let up = 0; for (let k = 0.1; k <= 1.01; k += 0.09) up = Math.max(up, (groundH(p.x - sn * k, p.z - cs * k) + 0.05 + 0.55 * k - foot - (want.y - foot) * k) / k); return up; }; // metres the line from the dog's paws to the lens must rise to pass over the ground
  const shut = (r, a = 0) => posts.some(([x, z, wide]) => { const sn = Math.sin(heading + a), cs = Math.cos(heading + a), u = x - p.x, v = z - p.z, k = -(u * sn + v * cs); return k > 0 && k < back * r + wide && Math.abs(u * cs - v * sn) < wide; }); // a trunk too thick to melt stands between dog and lens, or round the lens
  const high = (r) => p.y + 0.3 + 2 * tilt(camera) * back * r - base - rise, ok = (r) => need(r) <= Math.min(high(r), 1.6), hid = (a) => need(free, a, paws + 0.25) > high(free); // high: how far the lens may rise and still see the sky over the dog; hid: from there the ground hides its back too
  const round = shut(1) || !ok(1) ? stepAside(side, (a, more) => shut(1, a) || need(1, a) > Math.min(high(1), 1.6) || veiled(low, p, heading + a, back, want.y, more)) : 0; // a rock or a thick trunk at the dog's back: first go round it at full distance; only where no side is free come nearer, which looks down and loses the sky
  let free = 1; if (!round) while (free > 0.35 && shut(free)) free -= 0.05; const most = free; if (!round) while (free > 0.45 && !ok(free)) free -= 0.1;
  const flat = ok(free); if (!flat) free = most;
  const hill = (a) => (a ? shut(free, a) : false) || (!(flat && !a) && hid(a)); // a stone at the dog's heels may hide its paws, never the sky; from a steep bank the lens steps aside, and past a boat, a bench or a rock
  const was = side; if (round) side = round; else { side = stepAside(was, (a, more) => hill(a) || veiled(low, p, heading + a, back * free, want.y, more)); if (!side && hill(0)) side = stepAside(was, hill); }
  const e = 1 - Math.exp(-dt * 4); reach += (free - reach) * e; lift += (Math.max(0, Math.min(need(free, side), high(free))) - lift) * e; if (dt > 1) { swing = side; pace = 0; } else { const goal = side || rest((a) => hill(a) || shut(free, a) || need(free, a) > Math.max(high(free), 0) || veiled(low, p, heading + a, back * free, want.y, 0.1)); pace += (Math.max(-0.8, Math.min(0.8, (goal - swing) * 4)) - pace) * (1 - Math.exp(-dt * 8)); swing += pace * dt; } // it gathers speed and slows down, and turns no faster than 0.8 radian a second
  const sn = Math.sin(heading + swing), cs = Math.cos(heading + swing), far = Math.hypot(look.x - p.x, look.z - p.z);
  want.set(p.x - sn * back * reach, base + rise + lift, p.z - cs * back * reach); look.x = p.x + sn * far; look.z = p.z + cs * far;
  if (dt < 1) steady(look, camera, p); const off = Math.atan2(Math.sin(aside), Math.cos(aside)); if (Math.abs(off) > 1e-6) { const a = Math.atan2(look.x - p.x, look.z - p.z) + off; look.x = p.x + Math.sin(a) * far; look.z = p.z + Math.cos(a) * far; } keepIn(look, camera, p); // off: where the level looks beside the way the dog goes (a fight)
}

/** The lens looks mostly at the dog and only a little to where the dog has turned, so that quick turns left and right do not shake the picture; walking straight on, both are the same. */
export function steady(look, camera, p) {
  const x = p.x - camera.position.x, z = p.z - camera.position.z, far = Math.hypot(look.x - p.x, look.z - p.z), to = Math.atan2(look.x - p.x, look.z - p.z), off = Math.atan2(x, z) - to;
  const a = to + Math.atan2(Math.sin(off), Math.cos(off)) * 0.8 * THREE.MathUtils.smoothstep(Math.hypot(x, z), 1.5, 3.5); look.x = p.x + Math.sin(a) * far; look.z = p.z + Math.cos(a) * far;
}

/** Turns the lens down where it would lose the dog under the lower edge of the picture. */
export function keepIn(look, camera, p) {
  const c = camera.position, d = Math.max(Math.hypot(c.x - p.x, c.z - p.z), 0.8), low = Math.max((p.y + 0.3 - c.y) / d + 0.66 / camera.projectionMatrix.elements[5], -tilt(camera)); // the slope at which the dog stands low in the picture
  look.y = Math.min(look.y, c.y + low * Math.hypot(look.x - c.x, look.z - c.z));
}

/** metres walked from the start: from here on the view is the player's own, and plants and stones keep off the lens (away). */
export const setOff = (metres) => { away.value = Math.max(away.value, THREE.MathUtils.smoothstep(metres, 0.5, 4)); };

/** Tells the leaves and the solids where lens and dog are; last thing before the picture is drawn. */
const from = new THREE.Vector3(0, 1e6, 0);
export function updateSight(camera, p) { if (from.y > 1e5) from.copy(p); setOff(Math.hypot(p.x - from.x, p.z - from.z)); dog.value.set(p.x, p.y + 0.42, p.z, 1); camera.updateMatrixWorld(); seen.value.copy(dog.value).applyMatrix4(camera.matrixWorldInverse); lens.value.set(1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5]); }
