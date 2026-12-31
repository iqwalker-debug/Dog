// Grown ground close to the lens: every blade is its own bent strip, with clover, small flowers and half-buried stones between. One mesh, one draw call, no cards.
import { THREE } from '../world.js';
import { wind, brush, BRUSH_GLSL } from '../scenery.js';

const S = THREE.MathUtils.smoothstep;
/**
 * spot(r) -> null or { x, z, tall, kind }: tall = metres, kind = 'grass' (a tuft of blades), 'clover', 'bloom' or 'stone' (tall = its half width); blades = how many in a tuft; plain = each blade one triangle, for the distance; hue = 0..4: white, cream, yellow, pink, blue for a bloom.
 * ground(x, z) = height; n = how often spot is asked; sun = direction to the sun.
 * follow = { size, map, rect }: the piece of size[0] x size[1] metres (spots lie in 0..size, ground is 0) goes with the lens instead: every plant that falls behind comes up again ahead, small at first.
 * map = height, how tall grass grows (0..1), how many flowers (0..1), shade (0..1) over rect = [x, z, w, d]. 'head' = one tall flower with a big open head, for the sides of the picture.
 */
export function sward(scene, { r, n, spot, ground = () => 0, sun, follow }) {
  const P = [], N = [], C = [], R = [], I = [], c = new THREE.Color(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), hex = (h) => new THREE.Color(h);
  const put = (x, y, z, col, k, root, tall, nx = 0, ny = 1, nz = 0) => { P.push(x, y, z); N.push(nx, ny, nz); C.push(col.r, col.g, col.b); R.push(root[0], root[1], k, tall); return P.length / 3 - 1; }; // k: 0 at the root .. 1 at the tip
  const foot = hex('#2c5216'), greens = ['#6f9f2a', '#85b332', '#5a8c2c', '#9dbf3c', '#c3bd58'].map(hex), leaf = ['#4f9238', '#5fa440', '#43803a'].map(hex), petals = ['#ffffff', '#fff6e6', '#ffd23c', '#ff8fc0', '#8ea2ff'].map(hex), rock = ['#cbb795', '#b8a788', '#d8c49c'].map(hex), eye = hex('#f3b52a'), heads = ['#ffd21f', '#ffd21f', '#ff7fb6', '#f2559a', '#ffffff', '#7f9bff', '#ff9a2e'].map(hex);
  const blade = (x, z, tall, turn, tone, plain) => { // a strip in two joints that narrows to a point and bends over
    const y = ground(x, z) - 0.012, dx = Math.cos(turn), dz = Math.sin(turn), w = (0.0044 + 0.0036 * r()) * (0.75 + tall * 2.4), bow = tall * (0.18 + 0.75 * r() ** 1.4), root = [x, z], q = greens[r() < 0.06 ? 4 : (r() * 4) | 0], b = [];
    for (const [k, half, o] of plain ? [[0, 1.25, 0]] : [[0, 1, 0], [0.55, 0.82, 0.34]]) for (const s of [-1, 1]) b.push(put(x - dz * w * half * s + dx * bow * o, y + tall * k, z + dx * w * half * s + dz * bow * o, c.copy(foot).lerp(q, S(k, -0.15, 0.75)).multiplyScalar(tone), k, root, tall));
    b.push(put(x + dx * bow, y + tall * (1 - 0.22 * bow / tall), z + dz * bow, c.copy(q).multiplyScalar(1.42 * tone), 1, root, tall)); I.push(...(plain ? b : [b[0], b[1], b[2], b[1], b[3], b[2], b[2], b[3], b[4]])); };
  const disc = (x, y, z, a, size, count, make, k, root, tall) => { for (let i = 0; i < count; i++) make(a + i / count * 6.2832, i); };
  for (let i = 0; i < n; i++) {
    const q = spot(r); if (!q) continue; const { x, z, tall, kind } = q, tone = 0.86 + 0.28 * r();
    if (kind === 'grass') { const m = (q.blades ?? 14) + (r() * 5 | 0), wide = 0.06 + 0.35 * tall; for (let j = 0; j < m; j++) { const a = r() * 6.2832, d = wide * Math.sqrt(r()), t = tall * (0.38 + 0.62 * r()) * (1.05 - 0.35 * d / wide); blade(x + Math.cos(a) * d, z + Math.sin(a) * d, t, a + (r() - 0.5) * 1.6, tone, q.plain); } }
    else if (kind === 'clover') for (let j = 0, m = 7 + r() * 9; j < m; j++) { // three round leaves on a stalk, each folded a little along its middle
      const a = r() * 6.2832, d = 0.15 * Math.sqrt(r()), cx = x + Math.cos(a) * d, cz = z + Math.sin(a) * d, t = tall * (0.6 + 0.4 * r()), y = ground(cx, cz) + t, s = 0.016 + 0.011 * r(), root = [cx, cz], q3 = leaf[(r() * 3) | 0], a0 = r() * 6.28, mid = put(cx, y, cz, c.copy(q3).multiplyScalar(0.62 * tone), 0.9, root, t);
      disc(cx, y, cz, a0, s, 3, (b) => { const e = (f, l, h, m2) => put(cx + Math.cos(b + f) * s * l, y + h * s, cz + Math.sin(b + f) * s * l, c.copy(q3).multiplyScalar(m2 * tone), 0.9, root, t), l0 = e(-0.62, 1.25, 0.30, 0.98), m0 = e(0, 1.75, 0.05, 1.4), r0 = e(0.62, 1.25, 0.30, 1.1); I.push(mid, m0, l0, mid, r0, m0); }); }
    else if (kind === 'bloom') for (let j = 0, m = 2 + r() * 4, col = petals[q.hue ?? (r() * 5) | 0]; j < m; j++) { // a stalk, and six petals round a yellow eye, tipped toward the light
      const a = r() * 6.2832, d = 0.11 * Math.sqrt(r()), cx = x + Math.cos(a) * d, cz = z + Math.sin(a) * d, t = tall * (0.65 + 0.35 * r()), g = ground(cx, cz), s = 0.017 + 0.013 * r(), root = [cx, cz], a0 = r() * 6.28, tip = v.set((r() - 0.5) * 0.7 - 0.25, 1, (r() - 0.5) * 0.7 + 0.35).normalize().clone(), e1 = new THREE.Vector3().crossVectors(tip, up).normalize(), e2 = new THREE.Vector3().crossVectors(tip, e1);
      I.push(put(cx - 0.002, g, cz, foot, 0, root, t), put(cx + 0.002, g, cz, foot, 0, root, t), put(cx, g + t, cz, greens[0], 1, root, t));
      const at = (b, l, h, cc) => { v.copy(e1).multiplyScalar(Math.cos(b) * l * s).addScaledVector(e2, Math.sin(b) * l * s).addScaledVector(tip, h * s); return put(cx + v.x, g + t + v.y, cz + v.z, cc, 1, root, t); };
      for (let p = 0; p < 6; p++) { const b = a0 + p * 1.0472; I.push(at(b, 0.2, 0, c.copy(col).multiplyScalar(0.72)), at(b - 0.42, 1, 0.18, c.copy(col).multiplyScalar(0.94)), at(b + 0.42, 1, 0.18, c.copy(col))); }
      const hub = at(0, 0, 0.32, eye); for (let p = 0; p < 6; p++) I.push(hub, at(p * 1.0472, 0.36, 0.12, c.copy(eye).multiplyScalar(0.8)), at(p * 1.0472 + 1.0472, 0.36, 0.12, c)); }
    else if (kind === 'head') { // a stem with two leaves; eight petals, each widest past its middle, cupped round the eye
      const col = heads[(r() * heads.length) | 0], s = 0.050 + 0.042 * r(), root = [x, z], y = ground(x, z), a0 = r() * 6.28, lean = r() * 6.28, sx = x + Math.cos(lean) * tall * 0.12, sz = z + Math.sin(lean) * tall * 0.12, tip = v.set((r() - 0.5) * 0.9, 0.9, 0.55 + (r() - 0.5) * 0.9).normalize().clone(), e1 = new THREE.Vector3().crossVectors(tip, up).normalize(), e2 = new THREE.Vector3().crossVectors(tip, e1), k = 10 + tall;
      const st = [0, 1, 2].map((j) => [put(x + Math.cos(j * 2.1) * 0.005, y, z + Math.sin(j * 2.1) * 0.005, foot, 0, root, k), put(sx + Math.cos(j * 2.1) * 0.004, y + tall, sz + Math.sin(j * 2.1) * 0.004, greens[1], 1, root, k)]); for (let j = 0; j < 3; j++) { const [p0, p1] = st[j], [q0, q1] = st[(j + 1) % 3]; I.push(p0, p1, q0, q0, p1, q1); }
      for (let j = 0; j < 4; j++) blade(x, z, tall * (0.35 + 0.35 * r()), r() * 6.28, tone);
      const at = (b, l, h, cc) => { v.copy(e1).multiplyScalar(Math.cos(b) * l * s).addScaledVector(e2, Math.sin(b) * l * s).addScaledVector(tip, h * s); return put(sx + v.x, y + tall + v.y, sz + v.z, cc, 1, root, k); };
      for (let p = 0; p < 8; p++) { const b = a0 + p * 0.7854 + (r() - 0.5) * 0.1, m = 0.88 + 0.2 * r(), l = 0.92 + 0.16 * r(), b0 = at(b, 0.18, 0, c.copy(col).multiplyScalar(0.55 * m)), m0 = at(b - 0.36, 0.68 * l, 0.16, c.copy(col).multiplyScalar(0.86 * m)), m1 = at(b + 0.36, 0.68 * l, 0.16, c.copy(col).multiplyScalar(0.98 * m)), t0 = at(b - 0.17, l, 0.10, c.copy(col).multiplyScalar(1.08 * m)), t1 = at(b + 0.17, l, 0.10, c.copy(col).multiplyScalar(1.12 * m)); I.push(b0, m0, m1, m0, t0, m1, m1, t0, t1); }
      const hub = at(0, 0, 0.26, eye); for (let p = 0; p < 8; p++) I.push(hub, at(p * 0.7854, 0.27, 0.10, c.copy(eye).multiplyScalar(0.62)), at(p * 0.7854 + 0.7854, 0.27, 0.10, c)); }
    else { // a worn stone, more than half of it in the ground: flat faces, light on top, moss round the foot
      const y = ground(x, z), a = r() * 6.28, sx = tall * (1 + 0.5 * r()), sz = tall * (0.75 + 0.3 * r()), sy = tall * (0.5 + 0.25 * r()), q3 = rock[(r() * 3) | 0], ring = (k, h, m) => Array.from({ length: 9 }, (_, i2) => { const b = i2 / 9 * 6.2832, l = k * (0.84 + 0.3 * r()); return [Math.cos(b) * l * sx, h * sy * (0.85 + 0.3 * r()), Math.sin(b) * l * sz, m]; });
      const rings = [ring(1.08, -0.35, 0.45), ring(1, 0.18, 0.72), ring(0.72, 0.72, 1.0), ring(0.3, 0.92, 1.08)], face = (...t3) => { const w = t3.map(([px, py, pz]) => new THREE.Vector3(px * Math.cos(a) - pz * Math.sin(a), py, px * Math.sin(a) + pz * Math.cos(a))), nn = new THREE.Vector3().subVectors(w[1], w[0]).cross(new THREE.Vector3().subVectors(w[2], w[0])).normalize(); if (nn.y < -0.05) { w.reverse(); t3.reverse(); nn.negate(); }
        I.push(...w.map((p, i2) => put(x + p.x, y + p.y, z + p.z, c.copy(q3).lerp(foot, t3[i2][3] < 0.6 ? 0.55 : 0).multiplyScalar(t3[i2][3] * tone * 0.9), 0, [x, z], 0, nn.x, nn.y, nn.z))); };
      for (let k = 0; k < 3; k++) for (let j = 0; j < 9; j++) { const A = rings[k][j], B = rings[k][(j + 1) % 9], D = rings[k + 1][j], E = rings[k + 1][(j + 1) % 9]; face(A, D, B); face(B, D, E); }
      for (let j = 1; j < 8; j++) face(rings[3][0], rings[3][j + 1], rings[3][j]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aRoot', new THREE.Float32BufferAttribute(R, 4)); g.setIndex(I); g.computeBoundingSphere();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWindT = wind; sh.uniforms.uBrush = brush; if (follow) { sh.uniforms.uField = { value: follow.map }; sh.uniforms.uRect = { value: new THREE.Vector4(...follow.rect) }; } sh.uniforms.uSun = { value: sun.clone().normalize() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aRoot; varying float vRim; uniform float uWindT; uniform vec3 uSun; ${follow ? 'uniform sampler2D uField; uniform vec4 uRect;' : ''} ${BRUSH_GLSL}`).replace('#include <begin_vertex>', `vec3 transformed = position; float k_ = aRoot.z*aRoot.z, tall_ = aRoot.w; vec2 root_ = aRoot.xy;
      ${follow ? `vec2 mid_ = cameraPosition.xz - 2.6*normalize(vec2(viewMatrix[0][2], viewMatrix[2][2]) + 1e-5), step_ = SIZE*floor((mid_ - root_)/SIZE + 0.5); root_ += step_; // the lens looks along -z of the view
      bool head_ = tall_ > 5.; if (head_) tall_ -= 10.; vec4 g_ = textureLod(uField, (root_ - uRect.xy)/uRect.zw, 0.); vec2 off_ = abs(root_ - mid_)/(0.5*SIZE); float luck_ = fract(sin(dot(aRoot.xy, vec2(12.99, 78.23)))*437.58);
      vec3 eye_ = (viewMatrix*vec4(root_.x, g_.r, root_.y, 1.)).xyz; float lane_ = smoothstep(0.30, 0.44, abs(eye_.x)/max(-eye_.z, 0.1)); // what stands between the lens and the dog stays low
      float grow_ = smoothstep(1., 0.7, max(off_.x, off_.y))*(head_ ? step(luck_, g_.b)*lane_*smoothstep(0.75, 1.15, distance(vec3(root_.x, g_.r + tall_, root_.y), cameraPosition)) : smoothstep(0.08, 0.35, g_.g)*(0.45 + 0.55*g_.g)*mix(0.7, 1., lane_));
      transformed = vec3(root_.x + (position.x - aRoot.x)*grow_, g_.r + position.y*grow_, root_.y + (position.z - aRoot.y)*grow_); vColor.rgb *= mix(vec3(1.), vec3(0.40, 0.52, 0.66), g_.a);` : ''}
      if (tall_ > 0.) { vec3 b_ = brushed(root_, tall_)*tall_*k_; transformed += vec3(b_.x, -b_.z, b_.y); // a dog's feet part it
        transformed.xz += (0.6 + 0.4*sin(uWindT*0.7 + root_.x*0.15 + root_.y*0.1))*vec2(sin(uWindT*1.9 + root_.x*0.9 + root_.y*0.6), 0.7*cos(uWindT*1.5 + root_.y*0.8 + root_.x*0.3))*0.16*tall_*k_; }
      vRim = k_*step(1e-4, tall_)*smoothstep(0.1, 0.9, dot(normalize(transformed - cameraPosition), uSun));`.replaceAll('SIZE', follow ? `vec2(${follow.size.map((v) => v.toFixed(1))})` : ''));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRim;')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;') // both faces lit alike
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*(vec3(0.20, 0.25, 0.30) + vRim*vec3(1.00, 0.78, 0.26));'); // light through the tips, warm toward the sun
  };
  if (follow) mat.customProgramCacheKey = () => 'sward-follow' + follow.size;
  const m = new THREE.Mesh(g, mat); m.frustumCulled = !follow; m.name = 'sward'; m.receiveShadow = true; scene.add(m); return m;
}

/** Per-frame tick: the shade under each paw stays on the ground, 12 mm up, and is no longer pulled toward the lens and over the paw, and is dark, not violet. Looks every few frames: a dog's body arrives late, or is swapped. */
export function underPaws(scene) {
  let n = 0; const done = new Set();
  return () => {
    if (n++ % 8) return;
    scene.traverse((o) => { const m = o.material; if (!o.geometry?.attributes.at || !m.isShaderMaterial || done.has(m)) return; done.add(m); m.polygonOffsetFactor = 0; m.fragmentShader = m.fragmentShader.replace('0.03, 0.06, 0.20', '0.05, 0.055, 0.07'); m.needsUpdate = true; });
  };
}
