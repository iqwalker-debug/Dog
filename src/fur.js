// Shell-texture fur: N copies of a mesh pushed out along normals; a 3D strand
// pattern discards everything that isn't a hair. Supports curl, droop and wetness.
import * as THREE from 'three';
import { SUMMER } from './cinema.js';

// ---- summer look: drawn light and shade ----
// Three tones with a soft saturated edge, blue-violet shade, warm light off the ground and a thin rim.
// `stroke` (-0.5..0.5) pushes the tone edges along the hair, so they break into drawn strokes instead of a gradient.
export const TOON = /* glsl */`#include <lights_fragment_end>
  #if NUM_DIR_LIGHTS > 0 && NUM_SPOT_LIGHTS == 0
  { vec3 sunC = directionalLights[0].color, up = normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), D = diffuseColor.rgb;
    float shade = smoothstep(0.15, 0.8, dot(directLight.color, vec3(1.))/max(dot(sunC, vec3(1.)), 1e-3)); // shadow map, already looked up
    float nl = dot(normal, directionalLights[0].direction) + stroke*0.42, u = dot(normal, up);
    float lit = smoothstep(-0.02, 0.12, nl), top = smoothstep(0.52, 0.68, nl)*shade, edge = lit*(1. - lit)*4.*shade; lit *= shade;
    float rim = smoothstep(0.62, 0.86, 1. - abs(dot(normal, normalize(vViewPosition))) + stroke*0.25)*smoothstep(-0.35, 0.35, u);
    reflectedLight.directDiffuse = D*sunC*RECIPROCAL_PI*(lit*0.60 + top*0.34) + D*vec3(1.0,0.36,0.22)*edge*0.3;
    reflectedLight.indirectDiffuse *= mix(vec3(0.86,0.88,1.06), vec3(1.), lit);
    reflectedLight.indirectDiffuse += (D*0.8 + 0.016)*vec3(0.27,0.25,0.42)*(1. - lit) + D*vec3(0.62,0.44,0.16)*saturate(-u)*(1. - lit*0.6); // sky fill, then ground bounce
    reflectedLight.directDiffuse += (D*0.8 + vec3(0.05,0.07,0.10))*rim*mix(vec3(0.55,0.75,1.15), vec3(1.7,1.55,1.25), lit);
    reflectedLight.directSpecular *= 0.35; }
  #endif`;
/** Give a plain material (skin, nose, straps) the same drawn light as the fur. */
export function drawn(mat, sheen = '#000000') {
  if (SUMMER) mat.onBeforeCompile = (sh) => { const k = new THREE.Color(sheen), g = ((k.r + k.g + k.b) / 6).toFixed(4); // black coats: the lift their fur gets, so skin never shows through as dots
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n diffuseColor.rgb += ${g};`).replace('#include <lights_fragment_end>', 'float stroke = 0.;\n' + TOON); };
  return mat;
}

// one curl: a tapered comma of hair in the xz plane, humped along +y; normals lean to the coat so a body still reads as one form
let lockGeo;
function lockGeometry() {
  if (lockGeo) return lockGeo;
  const g = new THREE.SphereGeometry(1, 7, 6).rotateX(Math.PI / 2), P = g.attributes.position, N = g.attributes.normal;
  g.setAttribute('aLock', P.clone()); // across, up, along: the strands follow these
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), a = z * 1.75 - 0.3, w = 0.5 - 0.14 * z; // turns about 200 degrees, narrower at the tip
    P.setXYZ(i, 0.62 * (1 - Math.cos(a)) - 0.25 + x * w * Math.cos(a), P.getY(i) * (0.46 - 0.1 * z) + 0.14 * z, 0.68 * Math.sin(a) - x * w * Math.sin(a));
  }
  g.computeVertexNormals();
  for (let i = 0; i < N.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(N, i); v.y += 0.9; v.normalize(); N.setXYZ(i, v.x, v.y, v.z); }
  return (lockGeo = g);
}

/** Curly coat: real overlapping locks (one instanced mesh) over the skin instead of shells. keep(p) = false leaves a spot bare. */
export function makeCurls(geometry, { length = 0.1, comb = [0, -0.4, -0.7], size = 0.6, sheen = '#000000', keep = () => true } = {}) {
  const base = geometry.index ? geometry.toNonIndexed() : geometry, P = base.attributes.position, N = base.attributes.normal, C = base.attributes.color, A = base.attributes.aLen;
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3(), n = new THREE.Vector3(), z = new THREE.Vector3(), x = new THREE.Vector3(), cmb = new THREE.Vector3(...comb).normalize();
  const area = [0]; for (let i = 0; i < P.count; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1).sub(a); c.fromBufferAttribute(P, i + 2).sub(a); area.push(area[area.length - 1] + b.cross(c).length() / 2); }
  const total = area[area.length - 1], spots = [], m = new THREE.Matrix4(), col = new THREE.Color();
  for (let t = 0, tries = Math.min(9000, 14 * total / (length * length * size * size)); t < tries; t++) { // darts, kept apart by their own size
    const w = rnd() * total; let lo = 0, hi = area.length - 1; while (hi - lo > 1) { const k = (lo + hi) >> 1; if (area[k] <= w) lo = k; else hi = k; }
    const i = lo * 3; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const at = (attr, out) => out.fromBufferAttribute(attr, i).multiplyScalar(1 - u - v).addScaledVector(a.fromBufferAttribute(attr, i + 1), u).addScaledVector(a.fromBufferAttribute(attr, i + 2), v);
    at(P, p); const r = length * size * (A ? 0.25 + 0.75 * Math.min(1, A.getX(i)) : 1);
    if (!keep(p) || spots.some((s) => s.p.distanceToSquared(p) < (0.36 * (s.r + r)) ** 2)) continue;
    at(N, n).normalize(); spots.push({ p: p.clone(), n: n.clone(), r, i });
  }
  const mat = new THREE.MeshStandardMaterial({ roughness: 1 }), wet = { value: 0 }, grow = { value: 1 };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWet = wet; sh.uniforms.uGrow = grow;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aLock; varying vec3 vLock; uniform float uWet, uGrow;')
      .replace('#include <begin_vertex>', 'vLock = aLock; vec3 transformed = position*mix(vec3(1.), vec3(0.9,0.65,1.05), uWet)*uGrow;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLock; uniform float uWet;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float across = vLock.x/sqrt(max(1. - vLock.z*vLock.z, 0.03)), h = smoothstep(-0.6, 0.8, vLock.y);
        float hair = 0.6*sin(across*7. + vLock.z*1.5) + 0.4*sin(across*15. + 1.7*sin(vLock.z*3.));
        if (hair*0.5 + 0.5 < (vLock.z - 0.6)*2.2) discard; // the tip splits into strands
        float stroke = hair*0.34 + (h - 0.6)*0.5;
        diffuseColor.rgb *= mix(vec3(0.60,0.52,0.58), vec3(1.05), h)*(0.93 + 0.10*hair)*(1. - uWet*0.3);`)
      .replace('#include <lights_fragment_end>', TOON);
  };
  const lift = new THREE.Color(sheen).multiplyScalar(0.3); // black curls still show their form
  const mesh = new THREE.InstancedMesh(lockGeometry(), mat, spots.length); mesh.receiveShadow = true; // only the skin casts, so locks never shade themselves in stripes
  spots.forEach((s, k) => {
    z.copy(cmb).addScaledVector(s.n, -cmb.dot(s.n)); if (z.lengthSq() < 0.02) z.set(s.n.y, s.n.z, s.n.x).addScaledVector(s.n, -(s.n.y * s.n.x + s.n.z * s.n.y + s.n.x * s.n.z));
    z.normalize().applyAxisAngle(s.n, (rnd() - 0.5) * 1.9); x.crossVectors(s.n, z);
    const r = s.r * (0.85 + rnd() * 0.4), sx = rnd() < 0.5 ? -1 : 1; // half of them bend the other way
    m.makeBasis(x.multiplyScalar(r), s.n.clone().multiplyScalar(r), z.clone().multiplyScalar(r)).setPosition(p.copy(s.p).addScaledVector(s.n, r * 0.22));
    if (sx < 0) m.multiply(new THREE.Matrix4().makeRotationZ(0.35));
    mesh.setMatrixAt(k, m); mesh.setColorAt(k, col.fromBufferAttribute(C, s.i).multiplyScalar(0.94 + rnd() * 0.12).add(lift));
  });
  mesh.computeBoundingSphere();
  mesh.userData.fur = { shells: 24, setShells(k) { const f = Math.min(1, k / 24); mesh.count = Math.ceil(spots.length * f); grow.value = f ** -0.35; }, setWet(w) { wet.value = w; } }; // from afar: fewer, larger curls (darts land in random order, so any first part is even)
  return mesh;
}

export function makeFur(geometry, {
  color = '#222', length = 0.08, density = 38, shells = 24, curl = 0, droop = 0.25,
  rim = 0.45, // warm backlight on the fur tips, like the sun catching coat edges in the paintings
  comb = [0, -0.4, -0.7], // mesh-local direction the coat lies in; longer = flatter
  sheen = '#000000', // sky light on the top planes of black coats
} = {}) {
  const base = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  if (!base.attributes.normal) base.computeVertexNormals(); // recomputing on a non-indexed mesh would facet it
  const P = base.attributes.position.array, N = base.attributes.normal.array;
  const n = P.length / 3;
  const C = base.attributes.color ? base.attributes.color.array : null;
  const A = base.attributes.aLen ? base.attributes.aLen.array : null; // per-vertex fur length multiplier
  const pos = new Float32Array(P.length * shells), nor = new Float32Array(N.length * shells), sh = new Float32Array(n * shells);
  const col = C ? new Float32Array(C.length * shells) : null;
  const len = new Float32Array(n * shells).fill(1);
  // summer: the base and one upper shell first, then the ones between, so drawing fewer from afar thins the coat without shortening it
  const order = [...Array(shells).keys()];
  if (SUMMER) { const hi = Math.round(shells * 0.6), rank = (s) => (s === 0 ? 0 : s === hi ? 1 : s % 3 === 1 ? 2 : 3); order.sort((a, b) => rank(a) - rank(b) || a - b); }
  for (let s = 0; s < shells; s++) {
    pos.set(P, s * P.length); nor.set(N, s * N.length); if (col) col.set(C, s * C.length); if (A) len.set(A, s * n);
    sh.fill((order[s] + 1) / shells, s * n, (s + 1) * n);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('aShell', new THREE.BufferAttribute(sh, 1));
  if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aLen', new THREE.BufferAttribute(len, 1));

  const uniforms = {
    uLen: { value: length }, uDensity: { value: density }, uWet: { value: 0 },
    uCurl: { value: curl }, uDroop: { value: droop }, uRim: { value: rim },
    uComb: { value: new THREE.Vector3(...comb) }, uSheen: { value: new THREE.Color(sheen) },
  };
  const mat = new THREE.MeshStandardMaterial({ color: col ? '#ffffff' : color, roughness: 0.85, vertexColors: !!col });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aShell; attribute float aLen;
        uniform float uLen, uWet, uCurl, uDroop; uniform vec3 uComb;
        varying float vShell; varying vec3 vBase; varying vec3 vN;${SUMMER ? ' varying float vLong;' : ''}`)
      .replace('#include <begin_vertex>', `
        vec3 transformed = vec3(position);
        vBase = position; vN = normal; vShell = aShell;${SUMMER ? ' vLong = uLen * aLen;' : ''}
        float L = uLen * aLen * (1.0 - uWet * 0.55);
        vec3 g = normalize(transpose(mat3(modelMatrix)) * vec3(0.0, -1.0, 0.0));
        transformed += normal * aShell * L * 0.8 + uComb * aShell * aShell * L;
        transformed += g * aShell * aShell * L * (uDroop + uWet * 0.9);
        transformed += uCurl * L * aShell * 0.2 * vec3(
          sin(aShell * 9.0 + position.y * 30.0),
          cos(aShell * 9.0 + position.x * 30.0),
          sin(aShell * 7.0 + position.z * 30.0));`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uDensity, uWet, uRim, uCurl; uniform vec3 uComb, uSheen;
        varying float vShell; varying vec3 vBase; varying vec3 vN;${SUMMER ? ' varying float vLong;' : ''}
        float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 q = vBase * uDensity * mix(1.0, 0.45, uWet); // wet fur clumps
        vec3 cell = floor(q); vec3 l = fract(q) - 0.5;
        vec3 nn = normalize(vN); vec3 lp = l - dot(l, nn) * nn;
        float r = h3(cell);
        // locks: soft clumps, stretched along the comb on straight coats, round on wool
        float wool = step(0.5, uCurl);
        vec3 c = normalize(uComb), k = (vBase - c * dot(vBase, c) * 0.8 * (1.0 - wool)) * mix(48.0, 85.0, wool);
        float lock = 0.5 + 0.5 * sin(k.x + 1.7 * sin(k.y * 0.8 + k.z * 0.3)) * sin(k.y * 0.9 + 1.7 * sin(k.z * 0.7 + k.x * 0.3) + k.z * 0.6);
        // wool is a solid lumpy surface: whole locks rise and fall instead of single strands
        float strand = mix((0.5 + 0.5 * r) * (0.75 + 0.25 * lock), 0.5 + 0.4 * lock + 0.1 * r, wool);
        if (vShell > strand${SUMMER ? ` && vShell > ${(1.01 / shells).toFixed(3)}` : ''}) discard;${SUMMER ? ' // the first shell stays whole, so no skin shows as specks' : ''}
        float tip = vShell / strand;                       // 0 at the root, 1 at this strand's tip
        if (${SUMMER ? `vShell > ${(1.01 / shells).toFixed(3)} && ` : ''}wool < 0.5 && length(lp) > (1.0 - tip * tip) * 0.74) discard; // strands taper to a point instead of a stub
        // painted fur: dark roots, warm tips, slight strand-to-strand variation
        vec3 tipTint = vec3(1.08, 1.0, 0.9);
        diffuseColor.rgb *= mix(${SUMMER ? 'mix(1.0, 0.70, smoothstep(0.012, 0.06, vLong))' : '0.68'}, 1.05, vShell) * (1.0 - uWet * 0.35) * (0.94 + 0.12 * ${SUMMER ? '0.5' : 'r'}) * mix(${SUMMER ? 'mix(0.95, 0.72 + 0.46 * lock, smoothstep(0.012, 0.06, vLong))' : '0.68 + 0.54 * lock'}, 0.6 + 0.65 * lock, wool);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * tipTint, vShell);${SUMMER ? `
        float deep = smoothstep(0.012, 0.06, vLong), fine = sin(k.x*2.6 + 2.*sin(k.z*1.1))*sin(k.z*2.3 + 2.*sin(k.y*0.9)); // short fur: calm planes; long fur: broken by its locks
        float stroke = (lock - 0.5) * 0.7 * deep + fine * (0.05 + 0.13 * deep);
        diffuseColor.rgb *= 1.0 + fine * 0.07;
        diffuseColor.rgb += mix(uSheen, vec3(dot(uSheen, vec3(0.33))), 0.6) * (0.42 + 0.3 * lock * lock * deep)
          + uSheen * 0.8 * smoothstep(0.66, 0.9, dot(normalize(vNormal), (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz) + stroke * 0.5 + fine * 0.1); // black coats: a drawn band of sky on the top planes` : `        // warm rim where the sun comes through the coat edge
        vec3 V = normalize(vViewPosition); vec3 Nn = normalize(vNormal);
        float fres = pow(1.0 - abs(dot(V, Nn)), 3.0);
        diffuseColor.rgb += vec3(1.0, 0.86, 0.6) * fres * vShell * uRim * (1.0 - uWet * 0.5);
        float up = max(0.0, dot(Nn, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)));
        diffuseColor.rgb += uSheen * (up * up * lock * lock * 1.3 + fres * 0.7 + 0.03) * (1.0 + uWet);`}`);
    if (SUMMER) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', TOON);
  };

  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.fur = {
    uniforms, mat, vertsPerShell: n, shells,
    setShells(k) { geo.setDrawRange(0, n * Math.max(1, Math.min(shells, k))); },
    setWet(w) { uniforms.uWet.value = w; mat.roughness = 0.85 - w * 0.5; },
  };
  return mesh;
}
