// Summer planting (the default look), modelled and baked in Blender by tools/blender/plants.py. Three kinds, near to far:
// low-triangle flowers that wear close-up pictures, meadow clumps (one card each, turned to the lens), and whole trees:
// spray-card trees beside the path, one card each in the far lines. A file still on its way leaves its plants out, nothing waits.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { wind, brush, BRUSH_GLSL, foliageDepth, paintTexture, NATURAL } from './scenery.js';

const BLOOM_FAR = 11, CHUNK = 9, GONE = 75, BASE = import.meta.env.BASE_URL; // metres
const M = new THREE.Matrix4(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), col = (h) => new THREE.Color(h);

const models = {};
/** A shared geometry that is empty until plants.glb arrives; size = its rough reach, for culling until then. */
function model(name, size) {
  if (!Object.keys(models).length) new GLTFLoader().load(`${BASE}models/plants.glb`, ({ scene }) => scene.traverse((o) => o.isMesh && models[o.name]?.copy(o.geometry)), undefined, (e) => console.warn('plants.glb', e));
  if (!models[name]) { models[name] = new THREE.BufferGeometry(); models[name].boundingSphere = new THREE.Sphere(new THREE.Vector3(0, size / 2, 0), size); }
  return models[name];
}

const mats = {};
/** One material per baked picture. begin: vertex code after `transformed`; shade: fragment code after the picture is read. */
function baked(name, Type, { head = '', vary = '', begin, shade = '', soft = '0.', normal = false, bends = false, map, rootShade = false }) {
  const key = name + (rootShade ? '-root' : ''); if (mats[key]) return mats[key];
  const mat = mats[key] = new Type({ side: THREE.DoubleSide, alphaTest: 0.45, visible: !!map });
  mat.map = map || new THREE.TextureLoader().load(`${BASE}bake/${name}.webp`, () => { mat.visible = true; }, undefined, () => console.warn(name + '.webp'));
  mat.map.colorSpace = THREE.SRGBColorSpace; mat.map.flipY = false; mat.map.anisotropy = 4;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWindT = wind; sh.uniforms.uBrush = brush;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nuniform float uWindT; varying float vHue; ${vary} ${head} ${bends ? BRUSH_GLSL + BEND : ''}
      vec2 blow(vec3 p){ return (0.6 + 0.4*sin(uWindT*0.7 + p.x*0.15 + p.z*0.1))*vec2(sin(uWindT*1.9 + p.x*0.9 + p.z*0.6), 0.7*cos(uWindT*1.5 + p.z*0.8 + p.x*0.3)); } // the one wind over the bank`)
      .replace('#include <begin_vertex>', `vec3 transformed = position, ip = (modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; vHue = fract(sin(dot(floor(ip.xz*2.), vec2(12.99, 78.23)))*437.58);\n${begin}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vHue; ${vary} ${NATURAL}`)
      .replace('#include <map_fragment>', `diffuseColor *= texture2D(map, vMapUv, ${soft}); // soft: out of focus at the lens, in the corners of the frame only
        vec2 fw = fwidth(vMapUv)*vec2(textureSize(map, 0)); diffuseColor.a *= 1. + 0.25*clamp(log2(max(max(fw.x, fw.y), 1.)), 0., 4.); // thin leaves stay full in the small mipmaps`)
      .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>\ndiffuseColor.rgb = natural(diffuseColor.rgb, vHue);\n${shade}`);
    if (normal) sh.fragmentShader = sh.fragmentShader
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;') // both faces lit alike: sun glows through a petal
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.20, 0.25, 0.34);');
  };
  if (rootShade) { // the sun's shadow is read at the corners of the card, not at every pixel: in thick turf the cards overlap many times
    const inner = mat.onBeforeCompile; mat.onBeforeCompile = (sh) => {
      inner(sh); sh.vertexShader = sh.vertexShader.replace('#include <shadowmap_pars_vertex>', '#include <packing>\n#include <shadowmap_pars_vertex>\nvarying float vShade;\n#if NUM_DIR_LIGHT_SHADOWS > 0\nuniform sampler2D directionalShadowMap[NUM_DIR_LIGHT_SHADOWS];\n#endif')
        .replace('#include <shadowmap_vertex>', `#include <shadowmap_vertex>
        vShade = 1.;
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          vec3 sc = vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w; if (all(lessThan(abs(sc - 0.5), vec3(0.5)))) { vShade = 0.; for (int i = 0; i < 4; i++) vShade += 0.25*step(sc.z - 0.0008, unpackRGBAToDepth(textureLod(directionalShadowMap[0], sc.xy + vec2(i & 1, i >> 1)*0.0028 - 0.0014, 0.))); }
        #endif`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vShade;').replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/getShadow\( directionalShadowMap[^;]*?\) : 1\.0/, 'vShade : 1.0'));
    };
  }
  mat.customProgramCacheKey = () => 'baked' + key;
  return mat;
}
// a dog presses the plant aside: root still, tip furthest. h = 0 at the root, 1 at the tip; tall = metres
const BEND = `
      vec3 bend(vec3 p, vec3 ip, float h, float tall){ float s = length(instanceMatrix[1].xyz); vec3 b = brushed(ip.xz, tall*s)*tall*h*h; return p + vec3(b.x, -b.z*h, b.y)*mat3(instanceMatrix)/s; }`;
const FOLD = 'transformed *= smoothstep(0.7, 1.3, distance(ip, cameraPosition));'; // a plant about to touch the lens folds away
const FACE = 'vec2 toEye = normalize(cameraPosition.xz - ip.xz + 1e-4), side = vec2(toEye.y, -toEye.x);';
const bloomMat = () => baked('bloom', THREE.MeshLambertMaterial, { normal: true, bends: true, soft: 'smoothstep(3.4, 2.2, vViewPosition.z)*max(smoothstep(0.55, 0.8, abs(vViewPosition.x)/vViewPosition.z), smoothstep(0.32, 0.45, vViewPosition.y/vViewPosition.z))*3.2', begin: `${FOLD} transformed.xz += blow(ip + position*2.)*transformed.y*transformed.y*0.22/(0.4 + transformed.y); transformed = bend(transformed, ip, clamp(position.y/0.6, 0., 1.2), 0.6);` });
// cards: aRect = left, right, bottom, top in the picture; position.x runs -1..1 across, position.y 0..1 up
const CARD = 'attribute vec4 aRect;', CARD_UV = 'vMapUv = vec2(mix(aRect.x, aRect.y, position.x*0.5 + 0.5), mix(aRect.z, aRect.w, position.y));';
const clumpMat = (rootShade) => baked('meadow', THREE.MeshLambertMaterial, { rootShade, normal: true, bends: true, head: CARD + ' attribute vec3 aGround;', vary: 'varying vec4 vRoot; varying float vBand;',
  shade: 'diffuseColor.rgb = mix(diffuseColor.rgb, vRoot.rgb*(0.45 + 1.6*diffuseColor.g), 0.6*smoothstep(0.34, 0.02, vRoot.a)); diffuseColor.rgb *= 1. + 0.20*vBand*vRoot.a;', // rooted in the color of the ground; slow bands of light run over the tips with the wind
  begin: `${CARD_UV} ${FACE}
  float yaw = sin(ip.x*37. + ip.z*53.)*0.5; side = mat2(cos(yaw), sin(yaw), -sin(yaw), cos(yaw))*side;
  transformed = vec3(side.x*position.x*0.5, position.y, side.y*position.x*0.5); ${FOLD} vRoot = vec4(aGround, position.y); vBand = smoothstep(0.1, 0.9, sin(ip.x*0.31 + ip.z*0.19 - uWindT*0.7 + 1.8*sin(ip.z*0.13 - ip.x*0.07 + uWindT*0.11)));
  transformed.y *= smoothstep(${GONE}., 40., distance(ip, cameraPosition)); transformed.xz += blow(ip)*0.09*position.y*position.y; transformed = bend(transformed, ip, position.y, 1.);` });
const farTreeMat = () => baked('trees', THREE.MeshBasicMaterial, { head: CARD, begin: `${CARD_UV} ${FACE}
  transformed = vec3(side.x*position.x*0.5, position.y, side.y*position.x*0.5); transformed.xz += blow(ip*0.5)*0.008*position.y;` });
// a crown is a heap of clump pictures, each opened toward the lens from its middle (color.g = half size / 4 m, 0 on the trunk)
const OPEN = `if (color.g > 0.) { vec3 z = normalize((vec4(cameraPosition - (modelMatrix*instanceMatrix*vec4(position, 1.)).xyz, 0.)*instanceMatrix).xyz), x = normalize(cross(vec3(0., 1., 0.), z));
  vec2 k = sign(fract(uv*2.) - 0.5)*color.g*4.; transformed += x*k.x - cross(z, x)*k.y; }`;
// limbs rise into the crown and sink into its shade; short and bare they read as stumps
const STEM = 'if (color.g <= 0.) { float k = smoothstep(0.5, 2.4, position.y); transformed.y *= 1. + 0.45*k; transformed.xz *= 1. - 0.7*k; vBark = 0.42 - 0.42*smoothstep(0., 1.2, position.y); }';
const treeMat = (name = 'leaf', map) => baked(name, THREE.MeshBasicMaterial, { map, head: 'attribute vec4 color;', vary: 'varying float vLit, vBark;', begin: `vLit = color.r; vBark = 1.; ${STEM} ${name === 'sprig' ? OPEN.replace('color.g*4.;', 'color.g*4.*smoothstep(1.5, 3.5, distance(ip, cameraPosition));') : OPEN} transformed.xz += blow(ip + position)*0.05*smoothstep(2., 5., position.y);`,
  shade: 'diffuseColor.rgb *= mix(vec3(0.76,0.84,1.0), vec3(1.30,1.22,1.04), smoothstep(0.25, 0.85, vLit))*mix(vec3(0.16,0.19,0.24), vec3(1.), vBark);' }); // light through the crown was traced in Blender

const quad = (rects) => { // one card per instance
  const g = new THREE.PlaneGeometry(2, 1).translate(0, 0.5, 0); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute('aRect', new THREE.InstancedBufferAttribute(new Float32Array(rects.flat()), 4)); return g;
};
const cell = (i, x = 0.5, y0 = 0, y1 = 1) => { const u = (i % 4 + 0.5) / 4, v = i >> 2; return [u - x / 4, u + x / 4, (v + 1 - y0) / 2, (v + 1 - y1) / 2]; };

const TINT = ['#ffffff', '#eaf4d0', '#d2e6bc', '#fff4e0'];
/**
 * Plant a bank. where(kind, z, r) -> { x, z, s, cell } or null, called counts[kind] times per chunk ('clump' = a meadow
 * card, cell 0..7 of meadow.webp); tone(x, z) = the color of the ground; nothing grows below floor; extra = [{ kind, x, z, s, turn }] placed by hand; middle = blooms show by the distance to the middle of the strip, for a path between two banks; rootShade = cheaper shadows for thick turf; full = metres up to which every card is drawn.
 */
export function plantMeadow(scene, { z0, z1, ground, tone, floor = -0.1, counts, where, extra = [], middle = false, rootShade = false, full = 26, r }) {
  for (let z = z0; z < z1; z += CHUNK) {
    const near = new THREE.Group(), lod = new THREE.LOD(), mid = z + CHUNK / 2, all = []; let cx = -1e4;
    for (const kind in counts) {
      const spots = extra.filter((e) => e.kind === kind && e.z >= z && e.z < z + CHUNK && ground(e.x, e.z) > floor);
      for (let i = 0; i < counts[kind]; i++) { const w = where(kind, z + r() * CHUNK, r); if (w && ground(w.x, w.z) > floor) { spots.push(w); cx = Math.max(cx, w.x); } } // cx: the waterside edge, where the distance is measured
      if (spots.length) all.push([kind, spots]);
    }
    if (middle && all.length) { const xs = all.flatMap(([, q]) => q.map((w) => w.x)); cx = xs.reduce((p, q) => p + q) / xs.length; }
    const y0 = all.length ? ground(cx, mid) : 0; lod.position.set(cx, y0, mid); // on its own ground, or a chunk far down a hillside would count as far away
    for (const [kind, spots] of all) {
      const clump = kind === 'clump', tall = kind === 'sunflower' || kind === 'hibiscus', im = new THREE.InstancedMesh(clump ? quad(spots.map((w) => cell(w.cell, 0.485, 0.015, 0.98))) : model(kind, tall ? 1.3 : 0.7), clump ? clumpMat(rootShade) : bloomMat(), spots.length);
      spots.forEach((w, i) => {
        const o = P.set(w.x - cx, ground(w.x, w.z) - y0 - (clump ? 0.04 : 0.02), w.z - mid);
        im.setMatrixAt(i, M.compose(o, Q.setFromEuler(clump ? E.set(0, 0, 0) : E.set((r() - 0.5) * 0.2, w.turn ?? r() * 6.28, (r() - 0.5) * 0.2)), S.setScalar(w.s))); im.setColorAt(i, col(clump ? TINT[(r() * 4) | 0] : '#ffffff'));
      });
      if (clump) im.geometry.setAttribute('aGround', new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap((w) => tone(w.x, w.z).toArray())), 3));
      if (clump) im.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 0.75); // the card's true reach; also keeps it out of the water mirror
      im.computeBoundingSphere(); im.receiveShadow = true; im.castShadow = tall; // small plants stay out of the shadow pass
      if (clump) { // the meadow thins with distance, where the cards overlap most, and sinks into its ground
        const n = spots.length; im.onBeforeRender = (_, __, cam) => { const d = Math.hypot(cam.position.x - cx, cam.position.z - mid); im.count = d > GONE + CHUNK ? 0 : Math.ceil(n * THREE.MathUtils.clamp(full / d, full / 65, 1)); }; im.position.copy(lod.position); scene.add(im); // its own place, so near chunks are drawn first and hide the rest
      } else near.add(im);
    }
    lod.addLevel(near, 0); lod.addLevel(new THREE.Object3D(), BLOOM_FAR, 0.05); scene.add(lod);
  }
}

// four loose sprigs, drawn in code: single leaves with sky between them, for the rim of a crown
const sprigMat = () => mats.sprig || treeMat('sprig', paintTexture(512, (g) => {
  let sd = 9; const rn = () => ((sd = (sd * 16807) % 2147483647) / 2147483647), T = 256;
  for (let k = 0; k < 4; k++) {
    g.save(); g.beginPath(); g.rect((k & 1) * T, (k >> 1) * T, T, T); g.clip(); g.translate((k & 1) * T + T / 2, (k >> 1) * T + T / 2);
    const leaves = Array.from({ length: 58 }, (_, i) => { const a = i * 2.4 + rn() * 0.5, d = Math.sqrt((i + 0.5) / 58) * 100 * (0.86 + 0.2 * Math.sin(a * 3 + k)); return [Math.cos(a) * d, Math.sin(a) * d, a + (rn() - 0.5) * 2.4, 20 + rn() * 11]; });
    leaves.sort((p, q) => q[1] - p[1] + (rn() - 0.5) * 90);
    for (const [x, y, a, l] of leaves) for (const q of [-1, 1]) { // each leaf in two halves, one in the light
      const v = Math.min(1, Math.max(0.16, 0.56 - y / 300 + (rn() - 0.5) * 0.5)) * (q < 0 ? 1.12 : 0.78);
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgb(${v * 165 | 0},${Math.min(255, v * 228) | 0},${v * 52 | 0})`; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, q * l * 0.66, l, 0); g.closePath(); g.fill(); g.restore();
    }
    g.restore();
  }
}));
let shade;
const treeShade = () => { // the shadow of cards that open toward the lens
  if (!shade) { shade = foliageDepth(treeMat().map); shade.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${OPEN}`); }; }
  return shade;
};
/** Boughs of a hand-made tree: list of { p, s: half size in metres, k: light, 0.2 deep shade .. 1.2 full sun, tint }; sprig = loose leaves instead of dense clumps, without a shadow. Three draw calls. */
export function leafMass(scene, list, sprig = false) {
  const mat = sprig ? sprigMat() : treeMat();
  for (let c = 0; c < 3; c++) {
    const mine = list.filter((_, i) => i % 3 === c), g = new THREE.BufferGeometry().setIndex([0, 1, 2, 0, 2, 3]), u = (c % 2) / 2, v = (c >> 1) / 2, e = 0.004;
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Array(4).fill([0.6, 0.25, 0, 1]).flat(), 4));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([u + e, v + 0.5 - e, u + 0.5 - e, v + 0.5 - e, u + 0.5 - e, v + e, u + e, v + e], 2)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.42);
    const im = new THREE.InstancedMesh(g, mat, mine.length); mine.forEach(({ p, s, k, tint = '#fff' }, i) => { im.setMatrixAt(i, M.compose(p, Q.identity(), S.setScalar(s))); im.setColorAt(i, col(tint).multiplyScalar(k)); });
    im.computeBoundingSphere(); im.castShadow = !sprig; im.customDepthMaterial = treeShade(); im.name = sprig ? 'sprigs' : 'boughs'; im.renderOrder = sprig ? -2 : -1; scene.add(im);
  }
}

/** Trees to walk under: spots = [{ p, h, turn, k, tint }] (k: light, below 1 for a dark tree), shared among three crowns. */
export function nearTrees(scene, spots) {
  [['oak', 10], ['wide', 9], ['pecan', 11]].forEach(([name, H], c) => {
    const mine = spots.filter((_, i) => i % 3 === c), im = new THREE.InstancedMesh(model(name, H), treeMat(), mine.length);
    mine.forEach(({ p, h, turn, k, tint = '#fff' }, i) => { im.setMatrixAt(i, M.compose(p, Q.setFromEuler(E.set(0, turn, 0)), S.setScalar(h / H))); if (k) im.setColorAt(i, col(tint).multiplyScalar(k)); });
    im.computeBoundingSphere(); im.castShadow = true; im.customDepthMaterial = treeShade(); scene.add(im);
  });
}

// trees.webp: [half width, bottom, top] of each picture inside its cell
const TREES = [[0.36, 0, 0.90], [0.47, 0, 0.80], [0.16, 0, 0.94], [0.32, 0, 0.98], [0.35, 0, 0.98], [0.43, 0, 0.94]], BUSHES = [[0.42, 0.09, 0.60], [0.42, 0.05, 0.56]];
/** A line of whole trees (or bushes) between a and b, one card each, front row first so that it hides the rest early. */
export function mixedTreeline(scene, a, b, { n = 40, h = [7, 13], depth = 8, cols, bush = false, r }) {
  const back = new THREE.Vector3(b.z - a.z, 0, a.x - b.x).normalize(), pick = bush ? [0, 0, 1] : [0, 5, 1, 2, 3, 4, 0, 5, 4, 1], set = bush ? BUSHES : TREES;
  const all = Array.from({ length: n }, (_, i) => ({ k: (i + r()) / n, d: (r() - 0.5) * depth, c: pick[(r() * pick.length) | 0], H: h[0] + r() * (h[1] - h[0]) })).sort((p, q) => Math.abs(a.x + back.x * p.d) - Math.abs(a.x + back.x * q.d));
  const im = new THREE.InstancedMesh(quad(all.map(({ c }) => { const q = cell(c + (bush ? 6 : 0), ...set[c]); return r() < 0.5 ? q : [q[1], q[0], q[2], q[3]]; })), farTreeMat(), n);
  all.forEach(({ k, d, c, H }, i) => {
    const [w, y0, y1] = set[c]; im.setMatrixAt(i, M.compose(P.lerpVectors(a, b, k).addScaledVector(back, d).setY(a.y + (b.y - a.y) * k - H * 0.05), Q.identity(), S.set(H * w * 2, H * (y1 - y0), H * w * 2))); im.setColorAt(i, col(cols[(r() * cols.length) | 0]));
  });
  im.computeBoundingSphere(); scene.add(im);
}
