// Golden River's solid things. Summer look: Blender-made boulders, ivy wall, dock, boat, horizon and riverbed (tools/blender/river_*.py).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { wetShine } from './textures.js';
import { wind, brush, BRUSH_GLSL } from './scenery.js';
import { turfed } from './flora.js';

const url = (f) => import.meta.env.BASE_URL + f;
const picture = (f, color = true, repeat = false, done) => {
  const t = new THREE.TextureLoader().load(url(f), done); t.anisotropy = repeat ? 2 : 4; // the tiled ground pictures fill the screen: 8 made the ground most of the frame
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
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
 * Loads the props of one file and calls build(add): add(name, x, y, z, { turn, tilt, s, c, big, live }) puts one down. big = casts a shadow and shows in the mirror water; live(set) gets a function that moves it: set(Matrix4).
 * Two draw calls in all: the pieces of a BatchedMesh are culled one by one. Nothing is shown until the files are here.
 */
export function placeProps(scene, build, file = 'river', dry = false) { // dry: a level without water, whose ground may lie below 0
  const map = picture(`bake/${file}.webp`, true, false, () => { mat.visible = true; }); map.flipY = false; // glTF's picture origin is the top left
  const mat = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, visible: false, color: new THREE.Color(1.05, 1.05, 1.05) });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float wY;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q = vec4(transformed, 1.);
      #ifdef USE_BATCHING
        q = batchingMatrix*q;
      #endif
      wY = (modelMatrix*q).y; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float wY;').replace('#include <map_fragment>', `#include <map_fragment>\n${dry ? '' : `diffuseColor.rgb *= ${DRINK};`}`);
    if (!dry) wetShine(sh);
  };
  new GLTFLoader().load(url(`models/${file}.glb`), ({ scene: glb }) => {
    const geo = {}, lists = [[], []], E = new THREE.Euler(), Q = new THREE.Quaternion();
    glb.traverse((o) => { if (o.isMesh) geo[o.name] = o.geometry; });
    build((name, x, y, z, { turn = 0, tilt = 0, s = 1, c = null, big = false, live } = {}) => {
      lists[+big].push({ name, c, live, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(tilt, turn, tilt * 0.6, 'YXZ')), new THREE.Vector3(...(s.length ? s : [s, s, s]))) });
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
    const X0 = box[0] + (x + 0.5) / W * box[2], Z0 = box[1] + (y + 0.5) / H * box[3], fine = 0.55 * (1 + 0.35 * S(-Z0, -4, 60)), X = X0 * fine, Z = Z0 * fine, a = n(X * 0.45, Z * 0.35) - 0.5, b = n(X * 0.45 + 40, Z * 0.35) - 0.5, a2 = n(X * 1.6, Z * 1.6 + 9) - 0.5;
    const px = (X + a * 3 + a2 * 1.1) / 2.3, pz = (Z + b * 3.4 + a2) / 3.1, i = Math.floor(px), j = Math.floor(pz); let d1 = 9, d2 = 9, id = 0;
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const q = Math.hypot(i + u + 0.1 + 0.8 * h(i + u, j + v, 1) - px, j + v + 0.1 + 0.8 * h(i + u, j + v, 2) - pz); if (q < d1) { d2 = d1; d1 = q; id = h(i + u, j + v, 3); } else if (q < d2) d2 = q; }
    const off = X0 - bankL(Z0), field = n(X * 0.11 + 3, Z * 0.06), blob = 0.42 * n(X * 0.23 + 7, Z * 0.17) + 0.36 * n(X * 0.75, Z * 0.6 + 5) + 0.22 * n(X * 2.1, Z * 1.7);
    const c0 = off - 3.6 - Math.sin(Z * 0.33) * 1.3 - a * 3, gully = Math.exp(-c0 * c0 / 0.3); // a blue channel that winds along the bank
    const plate = Math.min((d2 - d1) * 0.9 - 0.22 * n(X * 0.5 + 20, Z * 0.4) - 0.03, (blob - 0.42 - 0.35 * gully + 0.02 * S(off, 0, 6) * S(bankR(Z0) - X0, 1, 7) + 0.10 * (field - 0.5)) * 2.6); // ragged islands, split by cracks that open and close
    let foam = 0; // long lines of breakers running up the river: 1 on the crest, fading over 1.7 m of wash on the shore side
    [[6.5, 0.05, 1.4, 0], [12.5, 0.037, 2.0, 2], [19.5, 0.045, 2, 4], [27, 0.05, 2, 1]].forEach(([o, f, w, s], k) => { const c = off - o - Math.sin(Z * f + s) * w - (n(Z * 0.30, k * 7) - 0.5) * 2.4 - (n(Z * 1.1, k * 7 + 3) - 0.5) * 0.7, on = S(n(Z * 0.085 + k * 5.3, k * 3 + 0.5), 0.46, 0.68); foam = Math.max(foam, on * (c < 0 ? 1 + c / 1.7 : 1 - c / 0.35)); });
    d.set([S(plate, -0.6, 0.6) * 255, THREE.MathUtils.clamp(n(X * 0.19 + 30, Z * 0.15) * 1.1 + (id - 0.5) * 0.9 + 0.06, 0, 1) * 255, foam * 255, (0.16 + 0.75 * n(X * 0.21 + 9, Z * 0.13) + 0.02 + 0.28 * S(off, 8, 24) + 0.4 * gully) * 255], (y * W + x) * 4);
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

/** Tall grass with feathery seed heads, and yellow flower stalks: thin blades in painted colors, no picture. spots = [{ x, y, z, s, turn }]. */
export function seedGrass(scene, spots, r) {
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uWindT = wind; sh.uniforms.uBrush = brush;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nuniform float uWindT; ${BRUSH_GLSL}`).replace('#include <begin_vertex>', `vec3 transformed = position, ip = (modelMatrix*instanceMatrix*vec4(0., 0., 0., 1.)).xyz; float s = length(instanceMatrix[1].xyz), h = position.y;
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
    for (let i = 0; i < 5; i++) {
      const a = r() * 6.28, len = kind ? 0.6 + r() * 0.4 : 0.95 + r() * 0.35, pts = blade(Math.cos(a) * 0.05, Math.sin(a) * 0.05, a, len, kind ? 0.12 + r() * 0.15 : 0.3 + r() * 0.3, 0.005, '#4d6a22', kind ? '#6d8a34' : '#c9b06a', 6);
      if (!kind) for (let j = 0; j < 34; j++) { // the plume: fine hairs that all fall to one side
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
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float green; varying float vGreen; varying vec3 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGreen = green; vW = (modelMatrix*vec4(position, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uBed, uSand, uNet; uniform float uTime; varying float vGreen; varying vec3 vW;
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
        vec3 soil = vec3(0.); if (meadow > 0.) soil = turf(vW.xz, bn(vW.xz*0.13 + 9.), dist, lod);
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
