// Golden River's solid things. Summer look: Blender-made boulders, ivy wall, dock, boat, horizon and riverbed (tools/blender/river_*.py).
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { wetShine } from './textures.js';
import { wind, brush, BRUSH_GLSL } from './scenery.js';
import { turfed } from './flora.js';
import { seeded } from './world.js';
import { PART_VERT, parts, SIGHT_VERT, sightUniforms } from './sight.js';

const url = (f) => import.meta.env.BASE_URL + f;
const RAILS = { house: [1, -1].map((s) => new THREE.Box3().setFromPoints([new THREE.Vector3(-3.4, -2, s * 1.3), new THREE.Vector3(-3, 3, s * 4.4)])) }; // the two rails of the boathouse deck, each with its posts
const picture = (f, color = true, repeat = false, done) => {
  const t = new THREE.TextureLoader().load(url(f), done); t.anisotropy = repeat ? 2 : 4; // the tiled ground pictures fill the screen: 8 made the ground most of the frame
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
const AIR = /* glsl */`
      #define AIR(d) (0.20*smoothstep(14., 42., d) + 0.27*smoothstep(52., 72., d) + 0.27*smoothstep(84., 130., d))
      #define SKYAIR vec3(0.15, 0.36, 0.66)`; // blue summer air over the far farmland
const DRINK = 'exp(min(wY, 0.)*vec3(2.6, 0.25, 0.35)) * mix(0.62, 1., max(smoothstep(0.03, 0.12, wY), smoothstep(-0.02, -0.20, wY)))'; // water drinks the red; a dark wet band at the waterline

/** Cut an instanced scatter into n pieces along z, so that the view and the shadow box skip the ones they cannot see. Same picture. */
export function chunk(im, n = 6) {
  const M = im.instanceMatrix.array, order = Array.from({ length: im.count }, (_, i) => i).sort((a, b) => M[a * 16 + 14] - M[b * 16 + 14]), m = new THREE.Matrix4(), c = new THREE.Color();
  for (let k = 0; k < n; k++) {
    const part = order.slice(Math.round(k * im.count / n), Math.round((k + 1) * im.count / n)), q = new THREE.InstancedMesh(im.geometry, im.material, part.length);
    part.forEach((i, j) => { im.getMatrixAt(i, m); q.setMatrixAt(j, m); if (im.instanceColor) { im.getColorAt(i, c); q.setColorAt(j, c); } });
    q.castShadow = im.castShadow; q.receiveShadow = im.receiveShadow; im.parent.add(q);
  }
  im.removeFromParent(); im.dispose();
}

/**
 * Loads the props of one file and calls build(add): add(name, x, y, z, { turn, tilt, roll, s, c, big, live }) puts one down. big = casts a shadow and shows in the mirror water; live(set) gets a function that moves it: set(Matrix4).
 * Two draw calls in all: the pieces of a BatchedMesh are culled one by one. Nothing is shown until the files are here.
 */
export function placeProps(scene, build, file = 'river', dry = false) { // dry: a level without water, whose ground may lie below 0
  const map = picture(`bake/${file}.webp`, true, false, () => { mat.visible = true; }); map.flipY = false; // glTF's picture origin is the top left
  const mat = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, visible: false, color: new THREE.Color(1.05, 1.05, 1.05) }); mat.userData.parts = true;
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying float wY; ${PART_VERT}`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = fold(transformed, modelMatrix*batchingMatrix);').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q = vec4(transformed, 1.);
      #ifdef USE_BATCHING
        q = batchingMatrix*q;
      #endif
      wY = (modelMatrix*q).y; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float wY, vBig;').replace('#include <map_fragment>', `#include <map_fragment>\n${dry ? '' : `{ vec3 k = diffuseColor.rgb; float moss = smoothstep(0.02, 0.14, k.g - max(k.r, k.b*1.3)); diffuseColor.rgb = mix(k, vec3(0.55,0.62,0.30)*k.g*vec3(1.05,1.,0.8), 0.75*moss)*${DRINK}; }`}`);
    if (!dry) wetShine(sh);
  };
  new GLTFLoader().load(url(`models/${file}.glb`), ({ scene: glb }) => {
    const geo = {}, lists = [[], []], E = new THREE.Euler(), Q = new THREE.Quaternion();
    glb.traverse((o) => { if (o.isMesh) geo[o.name] = parts(o.geometry, RAILS[o.name]); });
    build((name, x, y, z, { turn = 0, tilt = 0, roll = tilt * 0.6, s = 1, c = null, big = false, live } = {}) => {
      lists[+big].push({ name, c, live, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(tilt, turn, roll, 'YXZ')), new THREE.Vector3(...(s.length ? s : [s, s, s]))) });
    });
    lists.forEach((list, big) => {
      if (!list.length) return; // an empty batch without colors would spoil the shared material
      const names = [...new Set(list.map((q) => q.name))], sum = (f) => names.reduce((n, k) => n + f(geo[k]), 0);
      const b = new THREE.BatchedMesh(list.length, sum((g) => g.attributes.position.count), sum((g) => g.index.count), mat), id = {};
      names.forEach((k) => (id[k] = b.addGeometry(geo[k])));
      for (const { name, m, c, live } of list) { const i = b.addInstance(id[name]); b.setMatrixAt(i, m); b.setColorAt(i, c || new THREE.Color(1, 1, 1)); live?.((q) => b.setMatrixAt(i, q)); }
      b.sortObjects = false; b.castShadow = !!big; b.receiveShadow = true; b.name = big ? 'props' : 'pebbles'; scene.add(b);
    });
  }, undefined, (e) => console.warn('props not loaded', e));
}

/** Flat faces between rings of points [x, y, z, lip, height in the bed, green], closed on top. lip: 1 at the edge of a bed; green: how mossy it may grow (attribute aO). */
function rock(rings, hub) {
  const P = [], O = [], N = rings[0].length, tri = (...t) => { for (const q of t) { P.push(q[0], q[1], q[2]); O.push(q[3], q[4], q[5]); } };
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = rings[k][i], b = rings[k][j], c = rings[k + 1][i], d = rings[k + 1][j]; if ((i + k) % 2) { tri(a, c, b); tri(b, c, d); } else { tri(a, d, b); tri(a, c, d); } }
  const last = rings.at(-1); for (let i = 0; i < N; i++) tri(last[i], hub, last[(i + 1) % N]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(O, 3)); return toCreasedNormals(g, 0.52); // worn stone: only real breaks stay hard
}
/** Marks a rock for fold() in sight.js: a block that hides the dog goes as a whole, only the big mass opens in a window. */
export function whole(g, big = false) {
  g.computeBoundingBox(); const n = g.attributes.position.count, m = g.boundingBox.getCenter(new THREE.Vector3()), h = g.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(0.5); if (big) h.x = -1;
  for (const [k, v] of [['aMid', m], ['aHalf', h]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => v.getComponent(i % 3)), 3)); return g;
}
/** A fallen block of bedded limestone, half size 1: two or three beds, corners broken off. */
function slab(seed, chops = 0) {
  const r = seeded(seed), K = 5 + (seed % 3), N = K * 3, beds = 2 + (seed % 2), rings = [], at = Array.from({ length: K }, (_, i) => (i + (r() - 0.5) * 0.62) / K * 6.2832), out = at.map(() => 0.84 + r() * 0.2); let y0 = -1, dx = 0, dz = 0;
  for (let b = 0; b < beds; b++) {
    const y1 = b === beds - 1 ? 1 : y0 + 2 / beds * (0.7 + r() * 0.5), h = y1 - y0, c = out.map((o) => o * (0.93 + r() * 0.2) * (b ? 0.95 - 0.10 * r() : 1)); dx += (r() - 0.5) * 0.16; dz += (r() - 0.5) * 0.16;
    for (const [f, inset, lip, v] of [[0.02, 0.09, 0, 0.05], [0.20, 0.012, 0.3, 0.25], [0.80, 0, 1, 0.85], [0.98, 0.07, 0.8, 1]]) rings.push(Array.from({ length: N }, (_, i) => { const e = (i / 3) | 0, w = (i % 3) / 3, e2 = (e + 1) % K, a = at[e], a2 = at[e2] + (e2 ? 0 : 6.2832), X = Math.cos(a) * c[e] * (1 - w) + Math.cos(a2) * c[e2] * w, Z = Math.sin(a) * c[e] * (1 - w) + Math.sin(a2) * c[e2] * w, q = 1 - inset + (r() - 0.5) * 0.06; return [X * q + dx, y0 + f * h + (r() - 0.5) * 0.16 * h + 0.10 * Z, Z * q + dz, lip, v, 0.3 * (y0 + f * h > 0.6)]; }));
    y0 = y1; }
  const hub = [dx, 1.05, dz, 0, 1, 0.3]; if (!chops) return rock(rings, hub);
  for (let k = 0; k < chops; k++) { const a = (k + r() * 0.7) / chops * 6.2832, up = k ? 0.35 + r() * 0.9 : 2.6, l = Math.hypot(1, up), n = [Math.cos(a) / l, up / l, Math.sin(a) / l], d = k ? 0.80 + r() * 0.16 : 0.86; for (const q of [...rings.flat(), hub]) { const o = q[0] * n[0] + q[1] * n[1] + q[2] * n[2] - d; if (o > 0) { for (let j = 0; j < 3; j++) q[j] -= n[j] * o; q[3] *= 0.5; } } } // planes knock off its corners, the first one tilts its top
  for (const q of [...rings.flat(), hub]) q[5] = 0.8 * (q[1] < -0.55); // green only where it stands in the dirt
  return rock(rings, hub);
}
/** A rock that stands in the river, radius 1, from the bed (y -0.6) to y 1: one mass on a broad foot. Its beds are lines and small ledges in it, two clefts run down it, and on one side it steps down. On top lie broken blocks, each at its own height and slant, with dirt and moss in the gaps. tops = points in those gaps, for plants. */
function stack(seed) {
  const r = seeded(seed), N = 30, S = THREE.MathUtils.smoothstep, turn = r() * 6.28, clefts = [turn + 1.2 + r(), turn + 3.6 + r()], ph = [r() * 6.28, r() * 6.28, r() * 6.28], rings = [], tops = [], gap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const cut = [-0.6, 0.06 + r() * 0.08, 0.20 + r() * 0.05, 0.54 + r() * 0.08, 0.66 + r() * 0.05, 0.88 + r() * 0.04, 1], K = 5 + (seed % 2), back = Array.from({ length: N }, () => 0), at = Array.from({ length: N }, (_, i) => (i + (r() - 0.5) * 0.5) / N * 6.2832);
  const sides = () => { const corner = Array.from({ length: K }, (_, i) => { const a = (i + (r() - 0.5) * 0.7) / K * 6.2832, q = 0.98 + 0.16 * Math.sin(a * 2 + ph[0]) + (r() - 0.5) * 0.2; return [a, Math.cos(a) * q, Math.sin(a) * q]; }); // every bed breaks along its own flat sides, so no edge runs straight down the rock
    return (a) => { for (let i = 0; i < K; i++) { const [p, x, z] = corner[i], [q, u, v] = corner[(i + 1) % K], w = i < K - 1 ? q : q + 6.2832, b = a < p - 1e-6 ? a + 6.2832 : a; if (b >= p - 1e-6 && b <= w + 1e-6) return 0.72 * (x * v - z * u) / (Math.cos(a) * (v - z) - Math.sin(a) * (u - x)) + 0.27; } return 1; }; };
  for (let b = 0; b < cut.length - 2; b++) {
    const y0 = cut[b], y1 = cut[b + 1], h = y1 - y0, sector = r() * 6.28, wide = sides(), chips = Array.from({ length: 4 }, () => [r() * 6.28, 0.10 + r() * 0.20, 0.07 + r() * 0.14, r() < 0.7]); // corners and edges broken off: where, how wide, how deep, at the upper edge or the lower
    at.forEach((a, i) => { back[i] += b < 1 ? 0 : 0.13 * S(0.9 - gap(a, sector), 0, 0.4) + (b === 3 ? 0.36 * S(1.25 - gap(a, turn), 0, 0.3) : 0); }); // each bed lies a little inside the one below: here and there a ledge, on one side a step
    for (const [f, inset, lip, v] of [[0.03, 1.2, 0, 0.10], [0.16, 0.2, 0.1, 0.25], [0.45, -0.5, 0.1, 0.5], [0.76, -0.1, 0.6, 0.8], [0.91, 0.35, 1, 0.93], [0.99, 1.2, 0.6, 1]]) { const far = at.map((a, i) => {
      const y = y0 + f * h, foot = 0.30 * S(0.35 - y, 0, 0.8), open_ = 0.03 + 0.04 * S(Math.sin(a * 1.5 + ph[1] + b * 2.1), -0.3, 0.6), split = 0.17 * clefts.reduce((m, c) => Math.max(m, S(0.30 - gap(a, c + 0.25 * Math.sin(b * 2.3 + ph[2])), 0, 0.26)), 0) * S(y, -0.2, 0.3), worn = 0.035 * Math.sin(a * 5 + ph[1] + b * 1.7) + 0.02 * Math.sin(a * 11 + ph[2] + y * 4),
        off = chips.reduce((m, [c, w, d, up]) => Math.max(m, d * S(w - gap(a, c), 0, 0.12) * (up ? S(f, 0.45, 0.85) : S(-f, -0.55, -0.15))), 0); return wide(a) * (1.0 + foot - 0.16 * S(y, 0.2, 1)) - back[i] - split - inset * open_ + worn - off + (r() - 0.5) * 0.012; });
      rings.push(at.map((a, i) => { const y = y0 + f * h, R = 0.4 * far[i] + 0.3 * (far[(i + 1) % N] + far[(i + N - 1) % N]); return [Math.cos(a) * R, y + (0.10 * Math.sin(a + ph[0]) + 0.04 * Math.sin(a * 3 + ph[2] + b)) * S(y, -0.1, 0.4) + (r() - 0.5) * 0.03, Math.sin(a) * R, lip, v, b > 0 && f > 0.95 ? 0.8 : 0.1]; })); } // each point goes half way to its neighbours: no blades of stone
    if (b > 1) for (const q of rings.at(-1)) if (r() < (b > 3 ? 0.26 : 0.10)) tops.push([q[0] * 0.88, q[1] - 0.01, q[2] * 0.88]); }
  const last = rings.at(-1), dome = last.map((q) => [q[0] * 0.6, q[1] + 0.02, q[2] * 0.6, 0, 1, 1]); rings.push(dome);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), heap = [[0.05, 0, 0.50, 0.22], [0.50, 1.9, 0.38, 0.18], [0.55, 3.2, 0.42, 0.25], [0.50, 4.5, 0.36, 0.14], [0.62, 0.3, 0.30, 0.11]].map(([far, a, wide_, tall], k) => { a += turn; const g = slab(seed * 5 + k, 4); return g.applyMatrix4(M.compose(new THREE.Vector3(Math.cos(a) * far, 0.72 + tall * 0.75 - 0.20 * (k === 4), Math.sin(a) * far), Q.setFromEuler(E.set((r() - 0.5) * 0.5, r() * 6.28, (r() - 0.5) * 0.5)), new THREE.Vector3(wide_, tall, wide_ * (0.8 + r() * 0.3)))); });
  for (const g of heap) { const p = g.attributes.position, m = g.attributes.normal; for (let i = 0; i < p.count; i += 3) if (m.getY(i) > 0.8 && r() < 0.05) tops.push([p.getX(i), p.getY(i) - 0.02, p.getZ(i)]); }
  return Object.assign(mergeGeometries([whole(rock(rings, [0, 0.82, 0, 0, 1, 1]), true), ...heap.map((g) => whole(g))]), { tops });
}
/** Outcrops of limestone. blocks, stacks = [Matrix4]: one draw call. Returns points on the ledges of the stacks, for plants. Painted in the shader from the two noises and the cracks of rock.webp: chips, worn edges, pebbles, rain stains, rust, a dark weedy foot. */
export function crags(scene, blocks, stacks = []) {
  if (cragMat) return cragMesh(scene, blocks, stacks);
  const mat = cragMat = new THREE.MeshLambertMaterial({ userData: { parts: true } }), map = { value: picture('bake/rock.webp', false, true) };
  mat.onBeforeCompile = (sh) => { sh.uniforms.uRock = map;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aO; varying vec3 vW, vN, vO; ' + PART_VERT).replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = aO; mat4 at = modelMatrix*batchingMatrix; transformed = fold(transformed, at); vW = (at*vec4(transformed, 1.)).xyz; vN = mat3(at)*(normal/vec3(dot(at[0].xyz, at[0].xyz), dot(at[1].xyz, at[1].xyz), dot(at[2].xyz, at[2].xyz)));');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uRock; varying float vBig; varying vec3 vW, vN, vO; vec3 paint_ = vec3(0., 1., 0.);').replace('#include <map_fragment>', `
      { vec3 n = normalize(vN), f = abs(n) + 0.10*sin(vW.yzx*4.3 + 2.*vW.zxy); float wY = vW.y; vec2 q = f.y > max(f.x, f.z) + 0.1 ? vW.xz : f.x > f.z ? vW.zy : vW.xy; float dist = distance(vW, cameraPosition), near = smoothstep(11., 6., dist), side = 1. - smoothstep(0.55, 0.85, n.y);
        vec3 a = texture2D(uRock, q*0.24 + 0.17, 1.6).rgb, b = texture2D(uRock, q.yx*0.80 + 0.4, 1.6).rgb, c = near > 0. ? texture2D(uRock, q*3.7).rgb : vec3(0.5, 0., 0.5); c.rb = mix(vec2(0.5), c.rb, near); float run = side > 0. && dist < 24. ? textureLod(uRock, vec2(q.x*0.42 + 0.06*sin(q.y*2.1) + 0.2, q.y*0.11), log2(max(dist*0.35, 1.))).r : 0.;
        paint_ = normalize(n + 0.75*vec3(a.r - 0.5, 0.6*(a.b - 0.45), b.r - 0.5) + 0.30*vec3(b.b - 0.45, c.r - 0.5, a.b - 0.45) + 0.10*vec3(c.b - 0.45, 0., c.r - 0.5)); // the stone as a brush sees it: the light turns with its form, and where two tones meet the edge is a dabbed one
        float turn_ = length(fwidth(n))/max(length(fwidth(vW)), 1e-4), edge_ = smoothstep(1.6, 5., turn_)*smoothstep(26., 12., dist); // how sharply the stone bends here
        float bed = vO.y + 0.50*(a.r - 0.5) + 0.20*(b.r - 0.5); vec3 dry = mix(vec3(0.62,0.55,0.48), vec3(0.86,0.78,0.65), smoothstep(0.12, 0.80, bed)); dry *= 0.90 + 0.20*(0.6*a.r + 0.4*b.r) + 0.10*(c.r - 0.5);
        dry = mix(dry, vec3(0.66,0.46,0.27), 0.30*smoothstep(0.52, 0.70, a.b*0.6 + b.b*0.25 + c.r*0.15)); // rust
        dry *= mix(vec3(1.), vec3(0.72,0.69,0.74), side*smoothstep(0.56, 0.68, run + 0.10*(b.r - 0.5))*smoothstep(0.25, 0.9, vO.y)); // what the rain washed down from the edge
        if (side > 0. && dist < 24.) { float lay = vO.y*3.2 + 1.1*(a.r - 0.5) + 0.35*(b.r - 0.5), ln = fract(lay) - 0.5, wd = 0.05 + 0.004*dist, torn = smoothstep(0.42, 0.56, 0.6*b.r + 0.4*a.b)*side*smoothstep(24., 10., dist);
        dry *= 1. - 0.42*torn*smoothstep(wd, 0.3*wd, abs(ln)); dry *= 1. + 0.16*torn*smoothstep(0.10, 0.02, abs(ln - wd - 0.06)); // the layers of the stone: broken lines that follow the bed, each with a lit edge under it
        dry *= 1. - 0.50*side*smoothstep(0.016 + 0.0012*dist, 0.004, abs(run - 0.47))*smoothstep(0.46, 0.60, 0.5*a.b + 0.5*b.r)*smoothstep(20., 9., dist); } // cracks that run down
        float rim = max(edge_*smoothstep(0.30, 0.50, vO.y + 0.4*(b.r - 0.5)), smoothstep(0.80, 0.95, vO.x + 0.16*(b.r - 0.5) + 0.08*(c.r - 0.5)))*smoothstep(0.30, 0.46, 0.6*b.r + 0.4*c.r); dry = mix(dry, vec3(0.99,0.93,0.80), 0.55*rim); // worn, pale edges
        float deep_ = vO.y + 0.26*(a.r - 0.45) + 0.16*(b.r - 0.5); dry *= mix(vec3(0.30,0.27,0.36), vec3(1.), 0.55*smoothstep(0.03, 0.12, deep_) + 0.45*smoothstep(0.20, 0.42, deep_)); // the joint under a bed lies in the dark
        if (near > 0.) { float dab = 0.55*c.r + 0.30*b.b + 0.15*a.r; dry *= 1. - 0.13*near*smoothstep(0.56, 0.60, dab) + 0.06*near*smoothstep(0.42, 0.38, dab); } // single dabs of the brush close by
        float moss = smoothstep(0.50, 0.55, 0.30*smoothstep(0.72, 0.92, n.y) + vO.z*(0.36 + 0.55*max(n.y, 0.)) + 0.40*(b.r - 0.5) + 0.30*(a.r - 0.5) + 0.35*(c.r - 0.5)); vec3 leaf_ = mix(vec3(0.13,0.19,0.06), vec3(0.36,0.43,0.13), smoothstep(0.36, 0.62, 0.6*c.r + 0.25*b.b + 0.25*n.y)); // moss keeps to cracks and hollows, its edge torn
        float line_ = 9.; if (wY < 1.1) { line_ = wY + 0.34*(a.r - 0.5) + 0.20*(b.r - 0.5) + 0.08*(c.r - 0.5); moss = max(moss, side*smoothstep(0.74, 0.60, line_)*smoothstep(-0.25, 0.10, sin(vW.x*2.7 + 1.9*sin(vW.z*1.6))*sin(vW.z*2.4 + vW.x*0.8) + 1.1*(b.r - 0.45))); } dry = mix(dry, leaf_, moss);
        dry = mix(dry, vec3(0.12,0.13,0.14), 0.85*smoothstep(0.42, 0.26, line_)); // a wet dark foot
        float foam = 0.; if (wY < 0.5) { float lap = wY - 0.10 - 0.12*(b.r - 0.5) - 0.05*sin(vW.x*2.3 + vW.z*1.9); foam = step(0., wY)*side*smoothstep(0.13, 0.10, abs(lap) + 0.12*b.b*step(0.02, lap))*(0.55 + 0.45*step(0.45, a.b)); dry = mix(dry, vec3(0.92,0.97,0.96), foam); } // broken foam where the water laps
        diffuseColor.rgb = dry*vec3(1.14,1.04,0.88)*mix(${DRINK}, vec3(1.), foam); }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ normal = normalize(mix(normal, (viewMatrix*vec4(paint_, 0.)).xyz, 0.75)); float g = dot(normal, directionalLights[0].direction), dim = smoothstep(0.34, 0.20, g); if (dim > 0.) normal = normalize(normal - directionalLights[0].direction*dim*(max(g, 0.) + 0.05)); } // a side the sun only grazes is a shaded side')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float up = paint_.y, lit = smoothstep(0.05, 0.40, dot(normal, directionalLights[0].direction)), form = dot(paint_, vec3(-0.80, 0.42, 0.42)), sand = 0.45*smoothstep(0.02, 0.14, form) + 0.55*smoothstep(0.42, 0.56, form); float full_ = smoothstep(0.52, 0.64, dot(normal, directionalLights[0].direction)); diffuseColor.rgb *= mix(mix(vec3(0.88,0.85,1.0), vec3(1.05,0.92,0.75), sand), mix(vec3(0.80,0.66,0.55), vec3(1.04,0.88,0.65), full_), lit); totalEmissiveRadiance += diffuseColor.rgb*(mix(mix(vec3(0.105,0.120,0.200), vec3(0.37,0.33,0.27), sand), vec3(0.20,0.23,0.27), lit) + vec3(0.13,0.15,0.18)*max(up, 0.) + vec3(0.02,0.16,0.17)*smoothstep(0.6, -0.3, up)*exp(-1.6*max(vW.y, 0.))); } // three tones: warm where the sun strikes, sand toward the river and the sky, blue-violet where it turns away; and turquoise light off the water below');
    wetShine(sh); };
  return cragMesh(scene, blocks, stacks);
}
let cragMat;
function cragMesh(scene, blocks, stacks) {
  const geo = [...[7, 12, 16, 23].map((q) => whole(slab(q))), ...stacks.map((_, i) => stack(44 + i))], b = new THREE.BatchedMesh(blocks.length + stacks.length, geo.reduce((n, g) => n + g.attributes.position.count, 0), 0, cragMat), id = geo.map((g) => b.addGeometry(g)), tops = []; // blocks out of view are skipped one by one
  stacks.forEach((m, i) => { b.setMatrixAt(b.addInstance(id[4 + i]), m); for (const [x, y, z] of geo[4 + i].tops) tops.push(new THREE.Vector3(x, y, z).applyMatrix4(m)); }); // the big ones first: they hide what lies behind
  blocks.forEach((m, i) => b.setMatrixAt(b.addInstance(id[i % 4]), m));
  b.sortObjects = false; b.castShadow = b.receiveShadow = true; b.name = 'crags'; b.userData.mirrored = true; scene.add(b); return tops;
}

/** What lies on still water: lily pads in groups (some with a flower) and petals that drift by, one draw call; under the surface dark fish that swim their rounds and pale lines of current, a second one. pads = [[x, z, size, flower]], petals = [[x, z]], fish = [[x, z, round, size]], flow = [[x, z, length]]. */
export function floats(scene, { pads, petals, fish, flow }) {
  const P = [], C = [], A = [], c = new THREE.Color(), v = new THREE.Vector3(), tri = (at, kind, ...t) => { for (const [x, y, z, col] of t) { P.push(x, y, z); C.push(...c.set(col).toArray()); A.push(at[0], at[1], kind); } };
  pads.forEach(([x, z, s, flower], n) => { const a0 = n * 2.4, N = 9, g = ['#3f8f3a', '#5aa544', '#2f7d45', '#7fb04a'][n % 4], rim = ['#8fca5c', '#a6d468', '#6fb86a', '#c9c45c'][n % 4], at = (i, q, y) => { const a = a0 + 0.22 + i / N * 5.84, w = q * s * (1 + 0.05 * Math.sin(i * 2.6 + n)); return [Math.cos(a) * w, y + 0.006 * (n % 3), Math.sin(a) * w]; };
    for (let i = 0; i < N; i++) { const lit = i % 2 ? g : c.set(g).multiplyScalar(0.86).getStyle(); tri([x, z], 0, [0, 0.016, 0, '#a8d46a'], [...at(i + 1, 0.86, 0.018), lit], [...at(i, 0.86, 0.018), lit]); const o = [...at(i, 0.86, 0.018), g], p = [...at(i + 1, 0.86, 0.018), g], q = [...at(i, 1, 0.034), rim], u = [...at(i + 1, 1, 0.034), rim]; tri([x, z], 0, o, p, q); tri([x, z], 0, p, u, q); }
    if (flower) for (let k = 0; k < 14; k++) { const out = k < 8, a = k * (out ? 0.785 : 1.047) + n, l = s * (out ? 0.44 : 0.27), h = s * (out ? 0.20 : 0.34), w = 0.30, e = (q, d) => [Math.cos(a + d) * l * q, 0.05 + h * q * q, Math.sin(a + d) * l * q]; const pale = flower > 1 ? '#ffffff' : '#ffd3e6', deep = flower > 1 ? '#f3e7b0' : '#f07fae'; tri([x, z], 0, [0, 0.045, 0, deep], [...e(0.62, w), pale], [...e(1, 0), pale]); tri([x, z], 0, [0, 0.045, 0, deep], [...e(1, 0), pale], [...e(0.62, -w), pale]); if (k > 7) tri([x, z], 0, [0, 0.05, 0, '#e8a020'], [Math.cos(a) * s * 0.09, 0.05 + s * 0.22, Math.sin(a) * s * 0.09, '#ffd23c'], [Math.cos(a + 1) * s * 0.09, 0.05 + s * 0.20, Math.sin(a + 1) * s * 0.09, '#ffd23c']); } });
  petals.forEach(([x, z], n) => { const a = n * 1.7, s = 0.045 + 0.025 * (n * 0.37 % 1), col = ['#ffb7d2', '#ffffff', '#ff8fb8', '#ffe08a'][n % 4], q = (i, j) => [Math.cos(a) * i * s - Math.sin(a) * j * s, 0.014 + 0.01 * Math.abs(i), Math.sin(a) * i * s + Math.cos(a) * j * s, col]; tri([x, z], 1, q(-1.5, 0), q(0, 0.8), q(1.5, 0)); tri([x, z], 1, q(-1.5, 0), q(1.5, 0), q(0, -0.8)); });
  const mesh = (mat, head, body) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aAt', new THREE.Float32BufferAttribute(A, 3)); P.length = C.length = A.length = 0;
    mat.onBeforeCompile = (sh) => { sh.uniforms.uWindT = wind; sh.uniforms.uBrush = brush; sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 aAt; uniform float uWindT; uniform vec4 uBrush[4]; ${head}`).replace('#include <begin_vertex>', body); };
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.layers.set(1); m.name = 'floats'; scene.add(m); return m; };
  mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), '', `vec3 transformed = position; vec2 at = aAt.xy; float ph = at.x*1.7 + at.y*2.3;
    if (aAt.z > 0.5) { at.y = 30. - mod(30. - at.y + uWindT*0.10, 90.); at.x += 0.5*sin(uWindT*0.13 + ph); float k = uWindT*0.2 + ph; transformed.xz = mat2(cos(k), sin(k), -sin(k), cos(k))*transformed.xz; } else at += 0.05*vec2(sin(uWindT*0.5 + ph), cos(uWindT*0.4 + ph));
    if (distance(at, cameraPosition.xz) < 18.) for (int i = 0; i < 4; i++) { vec2 d = at - uBrush[i].xy; float r = length(d); at += d/max(r, 0.05)*0.75*smoothstep(1.1, 0.1, r); } // a dog pushes them aside
    transformed.y += 0.008*sin(uWindT*1.1 + ph + position.x*4.); transformed.xz += at;`);
  fish.forEach(([x, z, , s], n) => { const L = [[-1, 0], [-0.55, 0.10], [0.1, 0.20], [0.65, 0.13], [1, 0]], y = -0.02; for (let i = 0; i < 4; i++) { const [a, u] = L[i], [b, w] = L[i + 1], q = (p, o) => [p * s, y, o * s, '#04304a']; tri([x, z], 2 + n * 0.1, q(a, u), q(b, w), q(a, -u)); tri([x, z], 2 + n * 0.1, q(b, w), q(b, -w), q(a, -u)); } const t = (p, o) => [p * s, y, o * s, '#04304a']; tri([x, z], 2 + n * 0.1, t(-0.9, 0), t(-1.35, 0.20), t(-1.2, 0)); tri([x, z], 2 + n * 0.1, t(-0.9, 0), t(-1.2, 0), t(-1.35, -0.20)); });
  flow.forEach(([x, z, l], n) => { const M = 28, at = (i) => { const t = i / M * 6.28; return [0.30 * Math.sin(t * 0.8 + n) + 0.05 * Math.sin(t * 2 + n * 2), (i / M - 0.5) * l, 0.022 * Math.sin(i / M * Math.PI) * (0.65 + 0.35 * Math.sin(t * 3 + n))]; }, f = '#a8ecf4'; for (let i = 0; i < M; i++) { const [a, b, k] = at(i), [d, e, j] = at(i + 1); tri([x, z], 1, [a - k, 0.008, b, f], [a + k, 0.008, b, f], [d + j, 0.008, e, f]); tri([x, z], 1, [a - k, 0.008, b, f], [d + j, 0.008, e, f], [d - j, 0.008, e, f]); } });
  const soft = mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.42, depthWrite: false }), '', `vec3 transformed = position; vec2 at = aAt.xy;
    if (aAt.z > 1.5) { float n = floor((aAt.z - 2.)*10. + 0.5), k = uWindT*(0.10 + 0.02*n)*(mod(n, 2.) < 0.5 ? 1. : -1.) + n*2., R = 1.2 + 0.4*mod(n, 4.), way = k + (mod(n, 2.) < 0.5 ? 1.571 : -1.571); transformed.z += 0.10*position.x*sin(uWindT*3. + n - position.x*3.); vec2 f = vec2(cos(way), sin(way)); transformed.xz = f*transformed.x + vec2(-f.y, f.x)*transformed.z; at += R*vec2(cos(k), 0.7*sin(k)); transformed.y += 0.024; }
    else at.y = 30. - mod(30. - at.y + uWindT*0.22, 90.);
    transformed.xz += at;`); soft.renderOrder = 3;
}

/** Small farmhouses far off: list = [x, y, z, turn, size, roof color, kind]; kind: 0 house with a wing, 1 cottage, 2 long barn, 3 tall house, 4 chapel. Pale walls and weathered roofs that fade into blue air. One draw call. */
export function farms(scene, list) {
  const P = [], C = [], c = new THREE.Color(), M = new THREE.Matrix4(), v = new THREE.Vector3();
  for (const [x, y, z, turn, s, tile = '#a88474', kind = 0] of list) { M.makeRotationY(turn).scale(v.set(s, s, s)).setPosition(x, y, z);
    const quad = (col, ...q) => { for (const i of q.length < 4 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]) { v.set(...q[i]).applyMatrix4(M); P.push(v.x, v.y, v.z); C.push(...c.set(col).toArray()); } };
    const hall = (X, Z, w, h, l, top) => { const a = X - w, b = X + w, e = Z - l, f = Z + l, t = h + top, o = 0.22, d = h - o * top / w;
      quad('#fff1d6', [a, -2, f], [b, -2, f], [b, h, f], [a, h, f]); quad('#e9d6b4', [b, -2, e], [a, -2, e], [a, h, e], [b, h, e]); quad('#d9c39c', [b, -2, f], [b, -2, e], [b, h, e], [b, h, f]); quad('#f6e4c2', [a, -2, e], [a, -2, f], [a, h, f], [a, h, e]); quad('#fff1d6', [a, h, f], [b, h, f], [X, t, f]); quad('#e9d6b4', [b, h, e], [a, h, e], [X, t, e]);
      quad(tile, [b + o, d, f + o], [b + o, d, e - o], [X, t, e - o], [X, t, f + o]); quad(new THREE.Color(tile).multiplyScalar(1.35), [a - o, d, e - o], [a - o, d, f + o], [X, t, f + o], [X, t, e - o]);
      for (let k = 0; k < 3; k++) { const q = e + (k + 0.5) * 2 * l / 3; quad('#9aa9b4', [b + 0.02, 0.7, q + 0.32], [b + 0.02, 0.7, q - 0.32], [b + 0.02, 1.6, q - 0.32], [b + 0.02, 1.6, q + 0.32]); quad('#9aa9b4', [a - 0.02, 0.7, q - 0.32], [a - 0.02, 0.7, q + 0.32], [a - 0.02, 1.6, q + 0.32], [a - 0.02, 1.6, q - 0.32]); }
      for (const q of [-0.5, 0.5]) { quad('#9aa9b4', [X + q * w - 0.3, 0.7, f + 0.02], [X + q * w + 0.3, 0.7, f + 0.02], [X + q * w + 0.3, 1.6, f + 0.02], [X + q * w - 0.3, 1.6, f + 0.02]); quad('#8d9ca8', [X + q * w + 0.3, 0.7, e - 0.02], [X + q * w - 0.3, 0.7, e - 0.02], [X + q * w - 0.3, 1.6, e - 0.02], [X + q * w + 0.3, 1.6, e - 0.02]); } };
    if (kind === 0) { hall(0, 0, 1.9, 2.4, 3.1, 1.5); hall(3.0, 1.2, 1.3, 1.7, 1.7, 1.0); } else if (kind === 1) hall(0, 0, 1.6, 1.9, 2.1, 1.3); else if (kind === 2) hall(0, 0, 1.7, 1.9, 4.6, 1.2); else if (kind === 3) hall(0, 0, 1.9, 3.9, 2.2, 1.4); else { hall(0, 0, 1.6, 2.4, 3.2, 1.9); hall(0, 3.9, 0.95, 5.2, 0.95, 2.6); }
    for (const [a, b, d, e] of [[-0.9, 0.9, -0.4, 0.9], [-0.4, 0.9, -0.4, 1.4], [-0.4, 1.4, -0.9, 1.4], [-0.9, 1.4, -0.9, 0.9]]) quad('#e2cfae', [d, 2.6, e], [a, 2.6, b], [a, 4.4, b], [d, 4.4, e]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, color: '#d8d6d0' }), map = { value: picture('bake/rock.webp', false, true) }; mat.onBeforeCompile = (sh) => { sh.uniforms.uRock = map; // weather on the walls, courses on the tiles
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>${AIR}\nuniform sampler2D uRock; varying vec3 vW;`).replace('#include <color_fragment>', '#include <color_fragment>\n{ float roof = step(vColor.g*1.25, vColor.r), k = texture2D(uRock, vec2(vW.x + vW.z, vW.y)*0.13).r, j = texture2D(uRock, vec2(vW.x - vW.z, vW.y*2.)*0.4).b; diffuseColor.rgb *= mix(vec3(0.88 + 0.25*k), vec3(0.80 + 0.4*j), roof); }').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, SKYAIR, AIR(distance(vW, cameraPosition)));\n#include <opaque_fragment>'); };
  const m = new THREE.Mesh(g, mat); m.name = 'farms'; m.layers.set(1); scene.add(m); // not in the mirror: the ground they stand on is not in it either
}

/** The valley behind the river's start: three painted hillsides (tools/valley.py), each at its true distance, so they slide against each other as you move. One draw call. */
export function valley(scene) {
  const P = [], U = [], I = [], N = 24;
  for (const [z, x0, x1, y0, y1, r0, r1] of [[84, -62, 66, 2.6, 11, 0, 268], [106, -84, 88, 6, 19, 268, 578], [142, -124, 128, 12, 36, 578, 968]]) for (let i = 0; i <= N; i++) { // the numbers of HILLS in valley.py
    const x = x0 + (x1 - x0) * i / N, u = i / N, bend = z - 0.0022 * (x - 2) ** 2; // bent round the viewer
    P.push(x, y0, bend, x, y1, bend); U.push(1 - u, 1 - (r1 - 1.5) / 1024, 1 - u, 1 - (r0 + 1.5) / 1024); if (i) { const q = P.length / 3; I.push(q - 4, q - 3, q - 2, q - 2, q - 3, q - 1); }
  }
  const g = new THREE.BufferGeometry().setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: picture('bake/valley.webp', true, false, () => { m.visible = true; }), alphaTest: 0.5, fog: false, side: THREE.DoubleSide, color: new THREE.Color().setScalar(0.95) })); m.name = 'valley'; m.visible = false; scene.add(m);
}

/** The far world in one picture (tools/blender/river_backdrop.py): a ring of blue hills and the city behind the water, then the bridge and two headlands standing on it. Two draw calls. */
export function horizon(scene, x, z) {
  const map = picture('bake/horizon.webp'), row = (px) => 1 - px / 1664, mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, color: new THREE.Color().setScalar(0.8) }); // 0.8 = 1 / exposure: shown as painted
  const sheet = (order, draw) => {
    const P = [], U = [], I = []; draw((a, b, y0, y1, u0, u1, top, bottom) => {
      const i = P.length / 3, v0 = row(bottom - 0.6), v1 = row(top + 6); y1 -= (y1 - y0) * 6 / (bottom - top); /* clear of the strip above, in the small mipmaps too */ P.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]); U.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(i, i + 1, i + 2, i, i + 2, i + 3); });
    const g = new THREE.BufferGeometry().setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    const m = new THREE.Mesh(g, mat); m.renderOrder = order; m.name = 'horizon'; m.userData.treatAsOpaque = true; scene.add(m); // opaque to N8AO, which would draw it a second time only to keep occlusion off it
  };
  const n = 48, at = (k) => [x + Math.sin(k / n * 6.2832) * 235, z - Math.cos(k / n * 6.2832) * 235];
  sheet(-1, (quad) => { for (let k = 0; k < n; k++) quad(at(k), at(k + 1), -1, 36.5, (k % 8) / 8, (k % 8 + 1) / 8, 704, 1024); quad([-73, -190], [87, -190], -1, 54, 0.001, 0.999, 0, 704); }); // the hills repeat 6 times
  sheet(3, (quad) => { quad([-108, -152], [92, -152], 0, 24, 0.001, 0.999, 1408, 1664 - 10.24); quad([-80, -112], [80, -112], 0, 29, 0.001, 0.999, 1024, 1408 - 12.8); }); // after the water, which runs on behind them
}

/** Where the coral stands: a map of the river bed drawn once at the start. red = signed distance to the edge of a plate, green = its hue, blue = foam, alpha = how blue the floor is. Uniforms for mirrorWater. */
export function reefMap(bankL, bankR, hull) {
  const W = 256, H = 768, box = [-20, -112, 50, 156], d = new Uint8Array(W * H * 4), h = (i, j, k = 0) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); }, S = THREE.MathUtils.smoothstep;
  const n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = h(i, j), b = h(i + 1, j), c = h(i, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + h(i + 1, j + 1)) * u * v; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X0 = box[0] + (x + 0.5) / W * box[2], Z0 = box[1] + (y + 0.5) / H * box[3], fine = 0.34 * (1 + 0.35 * S(-Z0, -4, 60)), X = X0 * fine, Z = Z0 * fine, a = n(X * 0.45, Z * 0.35) - 0.5, b = n(X * 0.45 + 40, Z * 0.35) - 0.5, a2 = n(X * 1.6, Z * 1.6 + 9) - 0.5;
    const px = (X + a * 3 + a2 * 1.1) / 2.3, pz = (Z + b * 3.4 + a2) / 3.1, i = Math.floor(px), j = Math.floor(pz); let d1 = 9, d2 = 9, id = 0;
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const q = Math.hypot(i + u + 0.1 + 0.8 * h(i + u, j + v, 1) - px, j + v + 0.1 + 0.8 * h(i + u, j + v, 2) - pz); if (q < d1) { d2 = d1; d1 = q; id = h(i + u, j + v, 3); } else if (q < d2) d2 = q; }
    const off = X0 - bankL(Z0), field = n(X * 0.11 + 3, Z * 0.06), blob = 0.42 * n(X * 0.23 + 7, Z * 0.17) + 0.36 * n(X * 0.75, Z * 0.6 + 5) + 0.22 * n(X * 2.1, Z * 1.7);
    const c0 = off - 3.6 - Math.sin(Z * 0.33) * 1.3 - a * 3, gully = Math.exp(-c0 * c0 / 0.3); // a blue channel that winds along the bank
    const plate = Math.min((d2 - d1) * 0.95 - 0.40 * n(X * 0.5 + 20, Z * 0.4) - 0.11, (blob - 0.46 + 0.05 * S(off, 8, 20) - 0.35 * gully + 0.02 * S(off, 0, 6) * S(bankR(Z0) - X0, 1, 7) + 0.10 * (field - 0.5)) * 2.6); // ragged islands, split by cracks that open and close
    let foam = 0; // long lines of breakers running up the river: 1 on the crest, fading over 1.7 m of wash on the shore side
    [[6.5, 0.05, 1.4, 0], [12.5, 0.037, 2.0, 2], [19.5, 0.045, 2, 4], [27, 0.05, 2, 1]].forEach(([o, f, w, s], k) => { const c = off - o - Math.sin(Z * f + s) * w - (n(Z * 0.30, k * 7) - 0.5) * 2.4 - (n(Z * 1.1, k * 7 + 3) - 0.5) * 0.7, on = S(n(Z * 0.085 + k * 5.3, k * 3 + 0.5), 0.46, 0.68); foam = Math.max(foam, on * (c < 0 ? 1 + c / 1.7 : 1 - c / 0.35)); });
    d.set([S(plate, -0.6, 0.6) * 255, THREE.MathUtils.clamp(n(X * 0.19 + 30, Z * 0.15) * 0.75 + (id - 0.5) * 0.5 - 0.02, 0, 1) * 255, foam * 255, (0.08 + 0.40 * n(X * 0.30 + 9, Z * 0.19) + 0.04 * S(off, 8, 24) + 0.12 * gully) * 255], (y * W + x) * 4);
  }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.UnsignedByteType, THREE.UVMapping, THREE.MirroredRepeatWrapping, THREE.MirroredRepeatWrapping, THREE.LinearFilter, THREE.LinearMipmapLinearFilter, 4); t.generateMipmaps = t.needsUpdate = true;
  return { uReef: { value: t }, uReefBox: { value: new THREE.Vector4(...box) }, uCoral: { value: picture('bake/reef.webp', false, true) }, uHull: { value: hull } };
}

/** Sun glints: many fine points and a few four-pointed stars that open and close on the water. One draw call of points. at(i) -> [x, z] */
export function glints(scene, count, at, time) {
  const g = new THREE.BufferGeometry(), P = []; for (let i = 0; i < count; i++) { const [x, z] = at(i); P.push(x, 0.03, z); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: time, uSize: { value: 1 } },
    vertexShader: `uniform float uTime, uSize; varying float vK; void main(){ vec4 q = modelViewMatrix*vec4(position, 1.); float k = fract(sin(dot(position.xz, vec2(12.99, 78.23)))*437.58), big = step(0.985, k), c = sin(uTime*(0.9 + k) + k*40.); vK = smoothstep(0.55, 1., c)*smoothstep(4., 9., -q.z);
      gl_Position = vK > 0. ? projectionMatrix*q : vec4(2., 2., 2., 1.); gl_PointSize = uSize*mix(0.004 + 0.005*k, 0.030, big)*mix(1., 0.5, smoothstep(20., 90., -q.z))*(0.5 + 0.5*vK); }`,
    fragmentShader: 'varying float vK; void main(){ vec2 p = abs(gl_PointCoord - 0.5)*2.; float s = max(0., 1. - length(p)), a = s*s*(0.05/(p.x + 0.03) + 0.05/(p.y + 0.03))*0.9 + smoothstep(0.22, 0.05, length(p)); gl_FragColor = vec4(vec3(1., 0.99, 0.94)*a*vK*1.4, 1.); }' }));
  m.onBeforeRender = (r) => { m.material.uniforms.uSize.value = r.getCurrentViewport(CV).w; }; m.frustumCulled = false; m.renderOrder = 4; m.name = 'glints'; m.userData.treatAsOpaque = true; scene.add(m);
}
const CV = new THREE.Vector4();

/** Bare tree roots that creep from the grass over the stones into the water, each with a fork. One draw call. from = [[x, z]] at the top of the bank; the water lies toward +x. */
export function roots(scene, from, ground, r) {
  const P = [], N = [], I = [];
  const creep = (x, z, len, w, a, fork) => {
    const at = []; for (let i = 0; i <= 9; i++) { at.push([x, ground(x, z) + w * (0.35 + 0.5 * Math.sin(i * 1.7 + w * 90)), z]); a += (r() - 0.5) * 0.9 - a * 0.15; x += Math.cos(a) * len / 9; z += Math.sin(a) * len / 9; if (fork && i === 4) creep(x, z, len * 0.55, w * 0.6, a + (r() < 0.5 ? 0.8 : -0.8), false); }
    const o = P.length / 3; at.forEach((p, i) => { const q = at[Math.min(i + 1, 9)], b = at[Math.max(i - 1, 0)], dx = q[0] - b[0], dz = q[2] - b[2], l = Math.hypot(dx, dz) || 1, k = w * (1.05 - i / 9);
      for (let j = 0; j < 6; j++) { const c = Math.cos(j * 1.047), s = Math.sin(j * 1.047), nx = -dz / l * c, nz = dx / l * c; P.push(p[0] + nx * k, p[1] + s * k, p[2] + nz * k); N.push(nx, s, nz); if (i) { const e = o + i * 6, m = (j + 1) % 6; I.push(e + j, e + j - 6, e + m, e + m, e + j - 6, e + m - 6); } } }); };
  for (const [x, z] of from) creep(x, z, 1.3 + r() * 0.7, 0.05 + r() * 0.035, (r() - 0.5) * 0.9, true);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#7a5c40', side: THREE.DoubleSide })); m.receiveShadow = true; m.name = 'roots'; m.layers.set(1); scene.add(m); // layer 1: not in the water mirror
}

/** Tall grass with feathery seed heads, and yellow flower stalks: thin blades in painted colors, no picture. spots = [{ x, y, z, s, turn }]; soft = few stalks with slim smooth ears, for plants close to the lens; yields = a plant between lens and dog folds low, as the meadow does. */
export function seedGrass(scene, spots, r, soft = false, yields = false) {
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); material.customProgramCacheKey = () => `seed${yields}`;
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uWindT = wind; sh.uniforms.uBrush = brush; if (yields) sightUniforms(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nuniform float uWindT; ${BRUSH_GLSL}${yields ? SIGHT_VERT : ''}`).replace('#include <begin_vertex>', `vec3 transformed = position, ip = (modelMatrix*instanceMatrix*vec4(0., 0., 0., 1.)).xyz; float s = length(instanceMatrix[1].xyz), h = position.y;${yields ? ' transformed *= stoop(ip, 1.2*s);' : ''}
      transformed *= smoothstep(0.7, 1.3, distance(ip, cameraPosition)); // a plant about to touch the lens folds away
      vec3 b = brushed(ip.xz, s)*h*h; b.xz = b.xy + (0.6 + 0.4*sin(uWindT*0.7 + ip.x*0.15 + ip.z*0.1))*vec2(sin(uWindT*1.9 + ip.x*0.9 + ip.z*0.6), 0.7*cos(uWindT*1.5 + ip.z*0.8 + ip.x*0.3))*0.10*h*h; transformed += vec3(b.x, 0., b.z)*mat3(instanceMatrix)/s;`);
  };
  const kinds = [0, 1].map((kind) => {
    const P = [], C = [], c = new THREE.Color(), tri = (a, b, d, ca, cb, cd) => { P.push(...a, ...b, ...d); for (const q of [ca, cb, cd]) C.push(...c.set(q).toArray()); };
    const blade = (x, z, a, len, lean, w, lo, hi, joints = 3) => { // an arc that hangs over at the tip; returns the points along it
      const pts = Array.from({ length: joints + 1 }, (_, i) => { const t = i / joints; return [x + Math.cos(a) * lean * t * t, len * (t - 0.42 * lean / len * t * t * t), z + Math.sin(a) * lean * t * t, w * (1 - t * 0.9)]; }), sx = -Math.sin(a + 0.6), sz = Math.cos(a + 0.6), k = new THREE.Color(lo), k2 = new THREE.Color(hi);
      for (let i = 0; i < joints; i++) { const p = pts[i], q = pts[i + 1], A = [p[0] - sx * p[3], p[1], p[2] - sz * p[3]], B = [p[0] + sx * p[3], p[1], p[2] + sz * p[3]], D = [q[0] - sx * q[3], q[1], q[2] - sz * q[3]], E = [q[0] + sx * q[3], q[1], q[2] + sz * q[3]], u = k.clone().lerp(k2, i / joints), v = k.clone().lerp(k2, (i + 1) / joints); tri(A, B, D, u, u, v); if (i < joints - 1) tri(B, E, D, u, v, v); }
      return pts; };
    for (let i = 0; i < 22; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 0.16; blade(Math.cos(a) * q, Math.sin(a) * q, a + (r() - 0.5), 0.45 + r() * 0.5, 0.15 + r() * 0.42, 0.010 + r() * 0.007, '#1f3d10', ['#8fae3a', '#b8c257', '#6f9a34', '#d2c878'][(r() * 4) | 0]); }
    for (let i = 0; i < (soft ? 3 : 5); i++) {
      const a = r() * 6.28, len = kind ? 0.6 + r() * 0.4 : 0.95 + r() * 0.35, pts = blade(Math.cos(a) * 0.05, Math.sin(a) * 0.05, a, len, kind ? 0.12 + r() * 0.15 : 0.3 + r() * 0.3, 0.005, '#4d6a22', kind ? '#6d8a34' : '#c9b06a', 6);
      if (!kind && soft) { // the ear up close: slim grains that lie along the stalk, one over the other, clean at every size
        const at = (t) => { const k = Math.min(5, t | 0), f = t - k; return [0, 1, 2].map((m) => pts[k][m] + (pts[k + 1][m] - pts[k][m]) * f); };
        for (let j = 0; j < 22; j++) { const u = j / 21, o = at(3 + u * 2.9), e = at(3.15 + u * 2.9), w = j * 2.4, T = e.map((v, m) => v - o[m]), n = Math.hypot(...T), L = len * 0.085 * (1 - 0.45 * u), W = L * 0.13, R = [Math.cos(w), 0, Math.sin(w)], A = [-R[2], 0, R[0]], tip = o.map((v, m) => v + T[m] / n * L + R[m] * L * 0.24), mid = o.map((v, m) => v + T[m] / n * L * 0.45 + R[m] * L * 0.16), c = j % 3 ? '#e6c98f' : '#cda768';
          tri(o, mid.map((v, m) => v + A[m] * W), mid.map((v, m) => v - A[m] * W), '#b08c55', c, c); tri(mid.map((v, m) => v - A[m] * W), mid.map((v, m) => v + A[m] * W), tip, c, c, '#f3dfb4'); } }
      else if (!kind) for (let j = 0; j < 34; j++) { // the plume: fine hairs that all fall to one side
        const t = 3 + (j / 34) * 2.99, k = t | 0, f = t - k, p = pts[k], q = pts[k + 1], at = [0, 1, 2].map((m) => p[m] + (q[m] - p[m]) * f), L = 0.20 * (1 - 0.6 * (j / 34)) * (0.7 + 0.6 * r()), b = a + (r() - 0.5) * 1.5, w = 0.007;
        tri([at[0] - w, at[1], at[2] + w], [at[0] + w, at[1] + w, at[2] - w], [at[0] + Math.cos(b) * L * 0.75, at[1] + L * (0.15 - 0.6 * r()), at[2] + Math.sin(b) * L * 0.75], '#c9a873', '#d8bd8c', j % 3 ? '#fbeecb' : '#ffffff'); }
      else for (let j = 0; j < 9; j++) { // small yellow flowers up the stalk
        const t = 3 + j / 9 * 2.99, k = t | 0, f = t - k, p = pts[k], q = pts[k + 1], o = [0, 1, 2].map((m) => p[m] + (q[m] - p[m]) * f), b0 = j * 2.4, R0 = 0.042 - j * 0.002, e = [o[0] + Math.cos(b0) * 0.03, o[1] + 0.01, o[2] + Math.sin(b0) * 0.03];
        for (let m = 0; m < 4; m++) { const g = m * 1.571 + j; tri(e, [e[0] + Math.cos(g - 0.5) * R0, e[1] + Math.sin(g - 0.5) * R0, e[2] + 0.35 * R0 * Math.sin(g * 2 + j)], [e[0] + Math.cos(g + 0.5) * R0, e[1] + Math.sin(g + 0.5) * R0, e[2] - 0.35 * R0 * Math.cos(g + j)], '#e08a10', '#ffd21f', '#ffe45c'); } }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 0.9); return g;
  });
  kinds.forEach((g, k) => {
    const mine = spots.filter((s) => (s.kind || 0) === k), im = new THREE.InstancedMesh(g, material, mine.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    mine.forEach((s, i) => im.setMatrixAt(i, M.compose(new THREE.Vector3(s.x, s.y, s.z), Q.setFromEuler(E.set(0, s.turn ?? r() * 6.28, 0)), new THREE.Vector3().setScalar(s.s)))); im.computeBoundingSphere(); im.name = 'seedgrass'; scene.add(im);
  });
}

/** Riverbed, sand and meadow soil from two baked pictures; attribute green 0..1 = meadow. Returns { mat, time }. */
export function bedMaterial() {
  const time = { value: 0 }, mat = new THREE.MeshLambertMaterial({ color: '#c9c4bd' });
  const maps = { uBed: { value: picture('bake/bed.webp', true, true) }, uSand: { value: picture('bake/sand.webp', true, true) }, uNet: { value: picture('bake/net.webp', false, true) }, uTime: time };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, maps); turfed(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, SKYAIR, air_);\n#include <opaque_fragment>');
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float green; varying float vGreen; varying vec3 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGreen = green; vW = (modelMatrix*vec4(position, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uBed, uSand, uNet; uniform float uTime; varying float vGreen; varying vec3 vW;
      ${AIR}
      float air_ = 0.;
      float bh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
      float bn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(bh(i), bh(i+vec2(1,0)), f.x), mix(bh(i+vec2(0,1)), bh(i+vec2(1,1)), f.x), f.y); }
      vec3 strewn(sampler2D t, vec2 uv, float k, float lod){ // the picture jumps to a new place every few metres, so the tile never shows
        k *= 7.; float i = floor(k), f = k - i; vec3 a = vec3(0.), b = a; // two fetches only where the two places meet
        if (f < 0.9) a = textureLod(t, uv + sin(vec2(3., 7.)*i), lod).rgb;
        if (f > 0.1) b = textureLod(t, uv + sin(vec2(3., 7.)*(i + 1.)), lod).rgb;
        if (f <= 0.1) return a; if (f >= 0.9) return b;
        return mix(a, b, smoothstep(0.3, 0.7, f - 0.25*(dot(a - b, vec3(1.))))); }`)
      .replace('#include <map_fragment>', `
        float wY = vW.y, n1 = bn(vW.xz*0.37 + 5.), n2 = bn(vW.xz*2.7), dist = distance(vW, cameraPosition);
        vec2 uv = vW.xz/2.4, dx = dFdx(uv), dy = dFdy(uv); vec2 side = 0.5*log2(max(vec2(dot(dx, dx), dot(dy, dy)), 1e-9)); float lod = 9.7 + max(max(side.x, side.y) - 1., 0.5*(side.x + side.y)); // as sharp as 2x anisotropy, for one read
        float stony = smoothstep(-0.02, -0.20, wY + (n2 - 0.5)*0.16) * smoothstep(0.16, 0.26, n1 + (n2 - 0.5)*0.12); // pebbles from the waterline down, with patches of sand
        float meadow = smoothstep(0.38, 0.56, vGreen + (n2 - 0.5)*0.5); vec3 bed = vec3(0.), sand = bed; // fetch only what shows here
        if (stony > 0. && meadow < 1.) bed = strewn(uBed, uv, n1, lod);
        if (stony < 1. && meadow < 1.) sand = strewn(uSand, uv, n1, lod);
        vec3 soil = vec3(0.); float farm = smoothstep(2.25, 2.75, wY + 0.5*(n1 - 0.5) + 1.8*(bn(vW.xz*0.11 + 21.) - 0.5)); if (meadow > 0. && farm < 1.) soil = turf(vW.xz, bn(vW.xz*0.13 + 9.), dist, lod);
        if (farm > 0.) { vec2 w = vW.xz + 2.6*vec2(n1 - 0.5, bn(vW.zx*0.31) - 0.5), p = mat2(0.94, 0.34, -0.34, 0.94)*w/vec2(9., 3.6), i = floor(p), f = p - i, id = i; float a = 9., b = 9.; // small fields of uneven shape on the far hills, each one soft tone, dark along the hedges
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = g + 0.15 + 0.7*vec2(bh(i + g), bh(i + g + 57.)) - f; float d = dot(o, o); if (d < a) { b = a; a = d; id = i + g; } else b = min(b, d); }
          float k = bh(id + 3.), edge = smoothstep(0.16, 0.02, sqrt(b) - sqrt(a) + 0.08*(n2 - 0.5));
          vec3 crop = k < 0.28 ? vec3(0.09,0.21,0.03) : k < 0.50 ? vec3(0.22,0.42,0.06) : k < 0.72 ? vec3(0.14,0.31,0.04) : k < 0.88 ? vec3(0.32,0.44,0.08) : vec3(0.44,0.43,0.12);
          soil = mix(soil, mix(crop*(0.50 + 0.18*n1 + 0.16*n2 + 1.1*textureLod(uTurf, vW.xz/2.9, lod).g), vec3(0.05,0.13,0.05), 0.6*edge*smoothstep(0.42, 0.60, bn(vW.xz*0.45 + 3.)))*1.5, farm); air_ = farm*AIR(dist); }
        diffuseColor.rgb *= mix(mix(sand, bed, stony), soil, meadow) * ${DRINK.replaceAll('wY)', '(wY + (n2 - 0.6)*0.10))')};
        if (wY > 0. && meadow < 1.) diffuseColor.rgb *= mix(vec3(1.), vec3(0.40, 0.46, 0.55), smoothstep(0., 0.08, wY)*smoothstep(0.40, 0.52, 0.65*bn(vW.xz*7.) + 0.35*bn(vW.xz*17.))); // leaf shade on the bare rim`)
      .replace('#include <emissivemap_fragment>', `
        float lit = smoothstep(-0.08, -0.40, wY)*smoothstep(-2.2, -0.3, wY)*smoothstep(34., 8., dist);
        vec2 q = vW.xz*0.55 + 0.05*n2; if (lit > 0.) totalEmissiveRadiance += vec3(0.72, 1., 0.94)*1.1*lit*min(textureLod(uNet, q + vec2(0.013, 0.021)*uTime, lod - 0.6).r, textureLod(uNet, q.yx*1.13 + vec2(-0.017, 0.011)*uTime, lod - 0.6).r);`);
  };
  return { mat, time };
}

/** Ground mesh whose columns follow the banks: fine where the shore is, coarse where nobody looks. xs(z) = x of each column, rows = z of each row. */
export function bankMesh(scene, mat, rows, xs, height, green, cover = -1.25) { // below cover the water shader hides the ground
  const P = [], G = [], I = []; let w = 0;
  rows.forEach((z, j) => { const line = xs(z); w = line.length; line.forEach((x, i) => { const y = height(x, z); P.push(x, y, z); G.push(green(x, z, y)); if (i && j) { const a = j * w + i; I.push(a - w - 1, a - 1, a - w, a - w, a - 1, a); } }); });
  const low = [], up = []; for (let k = 0; k < I.length; k += 3) (Math.max(P[I[k] * 3 + 1], P[I[k + 1] * 3 + 1], P[I[k + 2] * 3 + 1]) < cover ? low : up).push(I[k], I[k + 1], I[k + 2]);
  const g = new THREE.BufferGeometry().setIndex(up); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('green', new THREE.Float32BufferAttribute(G, 1)); g.computeVertexNormals();
  const deep = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', g.attributes.position).setIndex(low), new THREE.MeshBasicMaterial({ color: '#06305c' })); deep.name = 'deep'; deep.renderOrder = 1; deep.layers.set(1); scene.add(deep); // the reef in mirror.js covers it whole: no picture, no light, no shadow
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.name = 'ground'; m.renderOrder = 1; scene.add(m); return m; // after the plants and dogs, so hidden ground is never painted
}
