// Stones, coral and weed of the summer pool: rough worn limestone above the water, overgrown below it. Shapes are made here.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { ImprovedNoise } from 'three/examples/jsm/math/ImprovedNoise.js';
import { seeded } from '../world.js';
import { SUN } from '../cinema.js';

/** GLSL. drowned(): a color as seen through the water in the way. netLight(): the net of light on a bed. They need uReef, uNet and uTime. */
export const REEF_SKIN = /* glsl */`uniform sampler2D uReef; // the brush marks of tools/plates.py, 4 m wide
      float netLight(vec2 p, float dist){ vec2 q = p*0.42; float lod = log2(1. + dist*0.25); return smoothstep(10., 5., dist)*smoothstep(0.22, 0.75, min(textureLod(uNet, q + vec2(0.013, 0.021)*uTime, lod).r, textureLod(uNet, q.yx*1.13 + vec2(-0.017, 0.011)*uTime, lod).r)); } // few thin lines, no haze
      vec3 drowned(vec3 c, float y, float vy){ return mix(vec3(0.01,0.27,0.40), c, exp(0.045*min(y, 0.)/max(vy, 0.05))); }`;

const N3 = new ImprovedNoise(), nz = (v, k, o = 0) => N3.noise(v.x * k + o, v.y * k + o * 1.7, v.z * k - o);
const soft = (g, f) => { const P = g.attributes.position, a = new Float32Array(P.count), v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) a[i] = f(v.fromBufferAttribute(P, i)); g.setAttribute('soft', new THREE.BufferAttribute(a, 1)); g.deleteAttribute('uv'); return g; };

/** One boulder of radius 1: a ball cut by blunt planes, with ledges worn into its sides, chips and bumps. */
function boulder(seed, detail, flat = 9) { // flat = the height where its top is worn level
  const g0 = new THREE.IcosahedronGeometry(1, detail); g0.deleteAttribute('uv'); g0.deleteAttribute('normal');
  const g = mergeVertices(g0), P = g.attributes.position, v = new THREE.Vector3(), r = seeded(seed), o = seed * 3.1;
  const cuts = Array.from({ length: 11 }, () => [new THREE.Vector3().randomDirection().set(r() * 2 - 1, r() * 1.6 - 0.8, r() * 2 - 1).normalize(), 0.56 + r() * 0.26]);
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).normalize(); let q = 1;
    for (const [n, d] of cuts) { const c = v.dot(n); if (c > 0.2) { const e = d / c, h = Math.max(0.05 - Math.abs(q - e), 0) / 0.05; q = Math.min(q, e) - h * h * 0.012; } } // blunt, not sharp
    const ledge = v.y * 4.2 + nz(v, 1.6, o) * 1.6, f = ledge - Math.floor(ledge);
    q *= 1 + 0.09 * nz(v, 1.9, o) + 0.045 * nz(v, 4.3, o) + 0.02 * nz(v, 9, o) - 0.10 * Math.exp(-((f - 0.5) ** 2) / 0.012) * (1 - v.y * v.y) - 0.07 * Math.max(0, 0.3 - Math.abs(nz(v, 3.1, o + 9)) * 6); // ledges and cracks
    const h = v.y * q * 0.86; P.setXYZ(i, v.x * q * 1.15, h > flat ? flat + (h - flat) * 0.12 : h, v.z * q);
  }
  g.computeVertexNormals(); return soft(g, () => 0);
}
/** A squared block with worn, blunt edges, half size 1: a stair stone. The middle of its top is trodden hollow. */
function block(seed) {
  const g0 = new THREE.BoxGeometry(2, 2, 2, 5, 4, 9); g0.deleteAttribute('uv'); g0.deleteAttribute('normal'); const g = mergeVertices(g0), P = g.attributes.position, v = new THREE.Vector3(), o = seed * 1.7;
  const r = seeded(seed * 13), chips = Array.from({ length: 4 }, () => [new THREE.Vector3((r() < 0.5 ? -1 : 1) * (0.5 + r()), 0.3 + r() * 0.9, (r() < 0.5 ? -1 : 1) * (0.2 + r())).normalize(), 0.98 + r() * 0.22]); // corners broken off
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = Math.pow(Math.abs(v.x) ** 7 + Math.abs(v.y) ** 7 + Math.abs(v.z) ** 11, -1 / 8) * (1 + 0.05 * nz(v, 1.3, o) + 0.035 * nz(v, 3.1, o)); P.setXYZ(i, v.x * k, v.y * k - (v.y > 0.9 ? 0.10 * (1 - v.z * v.z) * (1 - 0.4 * v.x) : 0), v.z * Math.min(k, 1.0));
    v.fromBufferAttribute(P, i); for (const [n, d] of chips) { const over = v.dot(n) - d; if (over > 0) v.addScaledVector(n, -over); } P.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return soft(g, () => 0);
}
/** A broken rock, about 1 in radius: flat faces that meet in hard edges, a tilted top, a bed that juts out. */
function crag(seed, N) { // N = how often each face is divided
  const r = seeded(seed), V = [], ring = (n, y, q, lean) => { const a0 = r() * 6.28; for (let i = 0; i < n; i++) { const a = a0 + (i + r() * 0.6) / n * 6.28, k = q * (0.80 + r() * 0.35); V.push(new THREE.Vector3(Math.cos(a) * k, y + Math.cos(a) * lean + (r() - 0.5) * 0.06, Math.sin(a) * k)); } };
  ring(5, 0.80, 0.55, (r() - 0.5) * 0.5); ring(6, 0.42 + r() * 0.2, 0.95, 0.12); ring(6, -0.5, 1.05, 0); const cap = new ConvexGeometry(V.splice(0)); ring(6, 0.22 + r() * 0.15, 1.12, 0.10); ring(6, -0.6, 1.2, 0);
  const hull = mergeGeometries([cap, new ConvexGeometry(V).translate((r() - 0.5) * 0.3, 0, 0.12)]).attributes.position, parts = [], A = [0, 1, 2].map(() => new THREE.Vector3()), v = new THREE.Vector3(), o = seed * 2.3;
  for (let t = 0; t < hull.count; t += 3) { // each face is worn and chipped, and still meets the next one in an edge
    A.forEach((q, k) => q.fromBufferAttribute(hull, t + k)); const P = [], I = [], at = (a, b) => a * (N + 1) - a * (a - 1) / 2 + b;
    for (let a = 0; a <= N; a++) for (let b = 0; b <= N - a; b++) { v.set(0, 0, 0).addScaledVector(A[0], 1 - (a + b) / N).addScaledVector(A[1], a / N).addScaledVector(A[2], b / N); v.multiplyScalar(1 + 0.16 * nz(v, 1.9, o) + 0.09 * nz(v, 4.7, o) - 0.12 * Math.max(0, 0.22 - Math.abs(nz(v, 2.3, o + 5))) / 0.22); P.push(v.x, v.y, v.z);
      if (a + b < N) { I.push(at(a, b), at(a + 1, b), at(a, b + 1)); if (a + b < N - 1) I.push(at(a + 1, b), at(a + 1, b + 1), at(a, b + 1)); } }
    const g = new THREE.BufferGeometry().setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); parts.push(g); }
  return soft(mergeGeometries(parts), () => 0);
}
/** Table coral: a wide plate with a wandering rim on a short foot, radius 1. */
function table(seed) {
  const r = seeded(seed), p = [r() * 6.28, r() * 6.28, r() * 6.28], g0 = new THREE.LatheGeometry([[0.001, 0.26], [0.5, 0.22], [0.92, 0.33], [1, 0.27], [0.62, 0.08], [0.22, -0.1], [0.24, -1.2]].reverse().map((q) => new THREE.Vector2(...q)), 15); g0.deleteAttribute('uv'); g0.deleteAttribute('normal');
  const g = mergeVertices(g0), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), a = Math.atan2(z, x), q = Math.hypot(x, z), k = 1 + q * (0.16 * Math.sin(2 * a + p[0]) + 0.13 * Math.sin(3 * a + p[1]) + 0.09 * Math.sin(7 * a + p[2])); P.setXYZ(i, x * k, P.getY(i) + q * q * 0.08 * Math.sin(5 * a + p[1]), z * k); }
  g.computeVertexNormals(); return soft(g, () => 0);
}
/** Staghorn coral: a bush of blunt branches, 1 high. soft = 0 at the root .. 1 at the tips. */
function staghorn(seed) {
  const r = seeded(seed), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), parts = [];
  const twig = (at, dir, len, w, deep) => {
    const g = new THREE.CylinderGeometry(w * 0.62, w, len, 5, 1, deep > 0).translate(0, len / 2, 0);
    g.applyMatrix4(M.compose(at, Q.setFromUnitVectors(up, dir), new THREE.Vector3(1, 1, 1))); parts.push(g);
    if (deep > 0) for (let k = 0; k < 3; k++) twig(at.clone().addScaledVector(dir, len * (0.7 + r() * 0.28)), dir.clone().add(new THREE.Vector3(r() - 0.5, r() * 0.5, r() - 0.5).multiplyScalar(1.5)).normalize(), len * (0.62 + r() * 0.25), w * 0.66, deep - 1);
  };
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + r(); twig(new THREE.Vector3(Math.cos(a) * 0.12, -0.05, Math.sin(a) * 0.12), new THREE.Vector3(Math.cos(a) * 0.7, 0.9, Math.sin(a) * 0.7).normalize(), 0.55, 0.095, 1); }
  return soft(mergeGeometries(parts), (v) => THREE.MathUtils.clamp(v.y, 0.02, 1));
}
/** Weed: ribbons that sway, 1 high. soft runs 2 .. 3 up the blade, which tells the shader to move it. */
function weed(seed) {
  const r = seeded(seed), parts = [];
  for (let i = 0; i < 8; i++) { const a = r() * 6.28, h = 0.55 + r() * 0.45, q = r() * 0.28, g = new THREE.PlaneGeometry(0.12, h, 1, 3).translate(0, h / 2, 0), P = g.attributes.position;
    for (let k = 0; k < P.count; k++) { const t = P.getY(k) / h; P.setX(k, P.getX(k) * (1 - t * t * 0.85)); P.setZ(k, t * t * 0.28); }
    parts.push(g.rotateY(a).translate(Math.cos(a) * q, 0, Math.sin(a) * q)); }
  const g = mergeGeometries(parts), I = [...g.index.array]; g.setIndex([...I, ...I.reverse()]); // both faces
  return soft(g, (v) => 2 + THREE.MathUtils.clamp(v.y, 0, 1));
}

/** add(kind, x, y, z, { s, turn, c }) puts one down; kind 'stone' | 'slab' (level top at 0.55 of its height) | 'crag' (a broken rock) | 'step' (a stair block) | 'table' (coral) | 'stag' | 'weed'. finish() gives the mesh. Stones above s = 0.4 are finer. */
export function stoneYard(maps, sky, wet) {
  const list = [], r = seeded(17), geo = {}, E = new THREE.Euler(), Q = new THREE.Quaternion();
  for (let i = 0; i < 4; i++) { geo['big' + i] = boulder(21 + i, 5); geo['far' + i] = boulder(21 + i, 3); geo['small' + i] = boulder(41 + i, 2); }
  for (let i = 0; i < 2; i++) { geo['stag' + i] = staghorn(61 + i); geo['weed' + i] = weed(71 + i); geo['table' + i] = table(51 + i); }
  geo.slab0 = boulder(83, 8, 0.55);
  for (let i = 0; i < 6; i++) geo['step' + i] = block(5 + i * 3); for (let i = 0; i < 4; i++) { geo['bigc' + i] = crag(91 + i, 4); geo['farc' + i] = crag(91 + i, 2); }
  // sunk = the reef: it has its own simple light, no lamps and no shadow map
  const make = (sunk) => { const mat = sunk ? new THREE.MeshBasicMaterial() : new THREE.MeshLambertMaterial(); mat.defines = sunk ? { SUNK: '', FINE: '6.' } : { FINE: '9.' }; mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, maps);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n#define REACH (3. + cameraPosition.y*3.4)\nattribute float soft; uniform float uTime; uniform vec2 uCalm; varying float vSoft; varying vec3 vW, vN, vHue;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vSoft = soft; mat4 place = modelMatrix;
        #ifdef USE_BATCHING
          place = modelMatrix*batchingMatrix;
        #endif
        if (soft >= 2.) { float t = soft - 2., k = place[3].x*1.3 + place[3].z*1.7; transformed.xz += t*t*0.22*vec2(sin(uTime*0.9 + k + t*2.), cos(uTime*0.7 + k*1.3 + t*1.6)); }
        #ifdef SUNK
          if (soft > 0.) transformed.xz += 0.045*transformed.y*vec2(sin(uTime*1.9 + place[3].x*3. + transformed.y*9.), cos(uTime*1.6 + place[3].z*3. + transformed.y*7.)); // the picture shivers under the moving water
          transformed *= smoothstep(REACH, REACH*0.72, distance(place[3].xyz, cameraPosition))*(length(place[0].xyz) < 0.6 ? smoothstep(1.0, 1.35, distance(place[3].xz, uCalm)) : 1.); // small growth draws in before the player's dog, so its legs read // grows as you come near, under a water that turns from mirror to glass
        #endif
        vW = (place*vec4(transformed, 1.)).xyz; vN = mat3(place)*normal; vHue = place[3].xyz*0.137;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uCoral, uNet; uniform float uTime; varying float vSoft; varying vec3 vW, vN, vHue; float bump = 0.; ${REEF_SKIN}`)
      .replace('#include <map_fragment>', `float wY = vW.y, dist = distance(vW, cameraPosition), vy = (cameraPosition.y - vW.y)/dist, under = smoothstep(0.03, -0.10, wY), glow = 0.; vec3 n = normalize(vN), c, tint = diffuseColor.rgb;
        if (vSoft > 0.) { float t = vSoft >= 2. ? vSoft - 2. : vSoft; c = mix(0.35, 1.25, t)*vec3(1.) + 0.25*t*t; if (vSoft < 2.) c *= 0.75 + 0.6*textureLod(uCoral, vW.xy*1.9 + vW.z, log2(max(dist*0.8, 1.))).b; glow = 0.10*t; }
        else { vec3 w = pow(abs(n), vec3(5.)); w = max(w/(w.x + w.y + w.z) - 0.08, 0.); w /= w.x + w.y + w.z; float l1 = log2(max(dist*0.35, 1.)), l2 = log2(max(dist*1.1, 1.));
          vec2 q = w.x > w.y && w.x > w.z ? vW.zy : w.y > w.z ? vW.xz : vW.xy;
          #ifdef SUNK
          vec3 a = textureLod(uCoral, q*0.33, l1).rgb;
          #else
          vec3 a = textureLod(uCoral, q*0.33, l1).rgb; if (cameraPosition.y > 0. && dist < 20.) { a = vec3(0.); if (w.x > 0.) a += w.x*textureLod(uCoral, vW.zy*0.33, l1).rgb; if (w.y > 0.) a += w.y*textureLod(uCoral, vW.xz*0.33, l1).rgb; if (w.z > 0.) a += w.z*textureLod(uCoral, vW.xy*0.33, l1).rgb; } // one side is enough far off and in the mirror
          #endif
          vec3 b = a; if (dist < FINE && cameraPosition.y > 0.) b = mix(b, textureLod(uCoral, q*1.15 + 0.2, l2).rgb, smoothstep(FINE, FINE*0.7, dist)); // a: broad, b: the brush up close
          float crack = smoothstep(0.022, 0.004, abs(a.b - 0.5 + 0.03*(a.r - 0.45)))*smoothstep(0.40, 0.50, a.r); // a few long lines, broken off where the stone is smooth
          bump = a.r*0.020 + b.r*0.010 - crack*0.020;
          if (under < 1.) { float sunny = smoothstep(-0.10, 0.34, dot(n, SUN_AT) + 0.30*(a.r - 0.45)); // two tones with a brushed border: a side in the sun, a side in the shade
            vec3 dry = mix(vec3(0.66,0.58,0.52), vec3(1.0,0.88,0.70), smoothstep(0.25, 0.70, 0.5*a.r + 0.5*a.b))*(0.74 + 0.56*b.r); dry *= mix(vec3(0.80,0.76,0.86), vec3(1.10,1.04,0.94), sunny); dry = mix(dry, dry*vec3(0.30,0.27,0.36), crack);
            dry = mix(dry, mix(vec3(0.74,0.76,0.60), vec3(0.86,0.58,0.20), step(0.5, fract(a.b*7.)))*(0.55 + 0.5*sunny), 0.60*smoothstep(0.56, 0.62, b.r)*smoothstep(0.60, 0.70, a.b)); // lichen, pale and orange
            float own = fract(vHue.x*17.3 + vHue.y*41.7 + vHue.z*23.9); dry *= mix(vec3(1.), vec3(0.62,0.60,0.58), 0.8*smoothstep(0.50, 0.62, a.b + 0.30*(own - 0.5) + 0.25*(b.r - 0.45))*smoothstep(0.75, 0.35, n.y))*(0.56 + 0.74*smoothstep(0.02, 0.52, dot(n, vec3(0.80,0.56,0.20)) + 0.20*(b.r - 0.45))); /* rain stains, and hard shade: every face its own tone */
            float moss = smoothstep(0.66, 0.78, n.y + 0.55*(a.r - 0.45) + 0.9*(a.b - 0.45) + 0.8*(b.r - 0.45) - 0.42*own)*smoothstep(0.14, 0.40, wY); dry = mix(dry, mix(vec3(0.12,0.24,0.05), vec3(0.40,0.52,0.11), smoothstep(0.2, 0.75, b.r + 0.35*(sunny - 0.5))), moss); bump *= 1. - 0.6*moss; // moss where it is flat, in torn patches, on some stones more than on others
            float cobble = step(1.3, tint.r), band = smoothstep(0.20, 0.04, wY + 0.16*(a.r - 0.45))*(1. - 0.8*cobble); dry = mix(dry, dry*vec3(0.36,0.39,0.42), band); dry = mix(dry, vec3(0.13,0.17,0.05)*(0.5 + b.r), 0.7*(1. - cobble)*smoothstep(0.09, 0.0, wY + 0.10*(b.r - 0.5))); c = dry; } // the dark wet band, weed at its foot
          if (under > 0.) { vec3 grown = textureLod(uReef, q*0.25 + vHue.xy, log2(max(dist*1.4, 1.))).rgb; float g = fract(vHue.x*3.7 + vHue.z*2.3) + (grown.b - 0.5)*0.9; vec3 live = mix(mix(vec3(0.09,0.24,0.16), vec3(0.27,0.29,0.08), smoothstep(0.1, 0.55, g)), vec3(0.52,0.37,0.12), smoothstep(0.6, 1., g))*(0.35 + 1.5*grown.r)*(1. - 0.6*grown.g); /* overgrown in the colors of the plates */ c = under < 1. ? mix(c, live, under) : live; glow = 0.22*under; } } // coral grows on every stone below
        c *= tint; if (wY < 0. && dist < 10.) { c *= 1. + 2.0*netLight(vW.xz + 0.3*vW.y, dist)*max(n.y + 0.25, 0.); }
        #ifdef SUNK
        c *= mix(vec3(0.62,0.74,0.95), vec3(1.42,1.34,1.18), vSoft > 0. ? smoothstep(-0.35, 0.75, dot(n, SUN_AT)) : max(dot(n, SUN_AT), 0.));
        if (vSoft > 0.) c *= mix(vec3(0.50,0.68,0.95), vec3(1.45,1.38,1.2), smoothstep(-0.5, 0.5, dot(n, SUN_AT))); // a lit and a blue side
        #endif
        diffuseColor.rgb = c;`.replaceAll('SUN_AT', `vec3(${new THREE.Vector3(...SUN.offset).normalize().toArray().map((q) => q.toFixed(3))})`))
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (vSoft == 0. && dist < 22.) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); normal = normalize(abs(det)*normal*1.15 - smoothstep(22., 9., dist)*sign(det)*(dFdx(bump)*r1 + dFdy(bump)*r2)); } // chips catch the light`)
      .replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb*glow; if (wY < 0.) outgoingLight = drowned(outgoingLight*mix(1., 0.9, under), wY, vy);
        #ifdef SUNK
        { float t = vSoft >= 2. ? vSoft - 2. : vSoft, rim = 1. - abs(dot(normalize(vN), (cameraPosition - vW)/dist));
          outgoingLight = mix(outgoingLight, mix(vec3(0.02,0.20,0.36), vec3(0.34,0.60,0.56), smoothstep(-1.5, -0.35, wY)), vSoft > 0. ? 0.10 + 0.30*(1. - t) + 0.12*rim*rim : 0.6*rim*rim*rim*smoothstep(-0.05, -0.4, wY)); } // the color of the water lies over them, most at the foot and along the edges
        #endif
        \n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'stones' + sunk; if (!sunk) wet(mat); return mat; };
  return {
    add(kind, x, y, z, { s = 1, turn = r() * 6.28, tilt = (r() - 0.5) * 0.4, c = '#ffffff' } = {}) {
      const v = s.length ? s : [s, s, s], name = kind === 'stone' ? (Math.max(...v) > 0.4 ? 'big' : 'small') + ((r() * 4) | 0) : kind === 'slab' ? 'slab0' : kind === 'crag' ? 'bigc' + ((r() * 4) | 0) : kind + ((r() * (kind === 'step' ? 6 : 2)) | 0);
      list.push({ name, sunk: y + (kind === 'stag' || kind === 'weed' ? 0 : v[1]) < 0, c: new THREE.Color(c), m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(tilt, turn, tilt * 0.6, 'YXZ')), new THREE.Vector3(...v)) });
    },
    /** Two meshes: what shows above the water, and the reef, which casts no shadow and stays out of the mirror. Returns a tick(camera). */
    finish(scene) {
      for (const k in geo) if (!geo[k].index) geo[k].setIndex([...Array(geo[k].attributes.position.count).keys()]);
      const near = new THREE.Vector3(), parts = [false, true].map((sunk) => {
        const mine = list.filter((q) => q.sunk === sunk), used = Object.keys(geo).filter((k) => mine.some((q) => q.name === k || q.name.replace('big', 'far') === k)), sum = (f) => used.reduce((n, k) => n + f(geo[k]), 0);
        const b = new THREE.BatchedMesh(mine.length, sum((g) => g.attributes.position.count), sum((g) => g.index.count), make(sunk)), id = {};
        for (const k of used) id[k] = b.addGeometry(geo[k]);
        for (const q of mine) { q.i = b.addInstance(id[q.name]); b.setMatrixAt(q.i, q.m); b.setColorAt(q.i, q.c); q.at = new THREE.Vector3().setFromMatrixPosition(q.m); }
        b.renderOrder = -1; b.receiveShadow = !sunk; b.castShadow = !sunk; if (sunk) b.layers.set(1); b.name = sunk ? 'reef' : 'stones'; scene.add(b); return { b, id, mine, sunk };
      });
      return (cam) => { // the water is all mirror from 11 m (15 on a phone): no reef is drawn beyond it, and far boulders are plainer
        if (near.distanceTo(cam.position) < 0.5) return; near.copy(cam.position); const reach = 3.5 + cam.position.y * 3.4; // REACH and the half metre the camera may move before this runs again
        for (const { b, id, mine, sunk } of parts) for (const q of mine) { const d = q.at.distanceTo(near); b.setVisibleAt(q.i, d < (sunk ? reach : q.name.startsWith('small') ? 32 : 1e3)); if (q.name.startsWith('big')) b.setGeometryIdAt(q.i, id[d < (sunk ? 5 : 9) ? q.name : q.name.replace('big', 'far')]); }
      };
    },
  };
}
