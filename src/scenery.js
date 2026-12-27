// Shared painted scenery: sky with cumulus, leaf clumps, tree lines and grass tufts.
// Everything here is drawn in code (no image files) and instanced, so a whole bank of trees is one draw call.
import * as THREE from 'three';
import { CINEMA, SUMMER } from './cinema.js';

export const wind = { value: 0 }; // one clock for every leaf and blade
export const updateWind = (t) => { wind.value = t; };

const GLSL_NOISE = /* glsl */`
  float n_h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n_v(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(n_h(i), n_h(i+vec2(1,0)), f.x), mix(n_h(i+vec2(0,1)), n_h(i+vec2(1,1)), f.x), f.y); }
  float n_fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a*n_v(p); p = p*2.03 + 17.; a *= .5; } return s; }
  float n_3(vec3 p){ float i = floor(p.y), f = fract(p.y); f = f*f*(3.-2.*f); return mix(n_v(p.xz + i*37.7), n_v(p.xz + (i+1.)*37.7), f); }
  float n_puff(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a*(1.-abs(2.*n_3(p)-1.)); p = p*2.07 + 11.3; a *= .5; } return s; }`;

// golden cinematic sky: towering summer cumulus around the horizon, lit from the sun side
const TOWERS = /* glsl */`
  vec2 nd = normalize(d.xz + 1e-5); float el = d.y; vec3 deep = mix(mix(vec3(.98,.64,.34), vec3(.78,.80,.80), smoothstep(0.,.16,h)), vec3(.10,.30,.62), smoothstep(.06,.62,h));
  c = mix(c, deep, .8);
  for (int k = 0; k < 2; k++) {
    float s = k == 0 ? 1. : 1.8, seed = float(k)*31.; vec3 p = vec3(nd.x*4.6, el*8., nd.y*4.6)*s + seed; p.x += uT*.004;
    float top = (k == 0 ? .74 : .30) * smoothstep(.28, .72, n_v(nd*1.7*s + seed*2. + 5.)) + .05; // where the towers stand
    float puff = n_puff(p), puff2 = n_puff(p + vec3(-.35,-.55,-.7));
    float edge = top*(.30 + 1.25*puff) - el, a = smoothstep(0., .03, edge) * smoothstep(-.01, .05, el);
    float lt = clamp(.55 + (puff - puff2)*1.5 + (el/top - .5)*.5, 0., 1.);
    vec3 cl = mix(vec3(.60,.52,.54), vec3(1.0,.84,.64), smoothstep(.1,.95,lt));
    c = mix(c, mix(cl, deep, k == 0 ? .15 : .0), a*.96);
  }`;

/** Cerulean summer sky with cotton clouds. cover 0..1 = how much cloud. */
// Summer: one baked panorama (tools/sky_bake.c). GLSL users add `...skyUniforms` and SKY_GLSL; the texture holds display colors, sceneSky() undoes
// the renderer's exposure and neutral tone map so they reach the screen as baked.
export const summerSky = SUMMER ? new THREE.TextureLoader().load(import.meta.env.BASE_URL + 'sky/summer.jpg') : null;
if (SUMMER) { summerSky.colorSpace = THREE.SRGBColorSpace; summerSky.wrapS = THREE.RepeatWrapping; summerSky.anisotropy = 8; }
export const skyUniforms = { tSky: { value: summerSky }, uSkyT: wind, uSkyExp: { value: 1 } };
export const SKY_GLSL = /* glsl */`
  uniform sampler2D tSky; uniform float uSkyT, uSkyExp;
  vec2 skyUV(vec3 dir){ // clouds sway 5 degrees each way over 14 minutes; the second branch keeps mip levels right across the seam
    float u = atan(dir.x, -dir.z)*.15915494 + .5 + .014*sin(uSkyT*.0075), w = fract(u + .5) - .5;
    u = fract(u); float e = degrees(asin(clamp(dir.y, -1., 1.))); e *= e > 0. ? 1.45 - e*.005 : 1.; // low sky squeezed, so a whole tower fits the view
    return vec2(fwidth(u) <= fwidth(w) + 1e-5 ? u : w, (e + 4.)/94.); }
  vec3 sceneSky(vec3 c){
    float p = min(max(c.r, max(c.g, c.b)), .985); if(p > .76){ float q = .0576/(1. - p) + .52, g = 1./(.15*(q - p) + 1.); c = max((min(c, p) - p*(1. - g))/g, 0.)*q/p; }
    float m = min(c.r, min(c.g, c.b)); return (c + (m < .04 ? .4*sqrt(m) - m : .04))/uSkyExp; }`;

export function makeSky(scene, { radius = 320, cover = 0.45, sun = [-0.4, 0.8, 0.3] } = {}) {
  if (SUMMER) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyUniforms,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 vP; ${SKY_GLSL} void main(){ vec3 c = texture2D(tSky, skyUV(normalize(vP))).rgb; gl_FragColor = vec4(sceneSky(c.b > 0. ? c : vec3(.02,.2,.7)), 1.); }` })); // plain blue until the picture has loaded
    m.onBeforeRender = (r) => { skyUniforms.uSkyExp.value = r.toneMappingExposure; };
    m.renderOrder = -20; scene.add(m); return m;
  }
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uT: wind, uCover: { value: cover }, uSun: { value: new THREE.Vector3(...sun).normalize() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vP; uniform float uT, uCover; uniform vec3 uSun; ${GLSL_NOISE}
      float cloud(vec2 p){ return n_fbm(p + 0.35*vec2(n_v(p*2.1), n_v(p*2.1+9.))); }
      void main(){
        vec3 d = normalize(vP); float h = clamp(d.y, 0., 1.);
        vec3 c = mix(vec3(0.56,0.80,0.88), vec3(0.07,0.31,0.72), pow(h, 0.55));
        c *= 0.94 + 0.12*n_fbm(d.xz*6./(h+.35));                         // uneven wash, like pigment on wet paper
        vec2 q = d.xz/(h+0.22)*1.7 + uT*0.004;
        float lim = mix(0.68, 0.40, uCover), k = cloud(q);
        float a = smoothstep(lim, lim+0.10, k) * smoothstep(0.015, 0.10, d.y);
        float lit = clamp(0.5 + (k - cloud(q + uSun.xz*0.16))*3.2, 0., 1.); // sun side bright, far side blue-grey
        c = mix(c, mix(vec3(0.42,0.52,0.66), vec3(0.72,0.71,0.67), lit), a*0.94);
        ${CINEMA ? TOWERS : ''}
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  m.renderOrder = -20; scene.add(m); return m;
}

export function paintTexture(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
let leafTex, clumpTex, bladeTex;
// a spray of small oak leaves; brightness varies per leaf, the instance color carries the hue
export const leafTexture = () => leafTex ??= SUMMER ? paintTexture(512, crispLeaves(105, 0.055)) : paintTexture(256, (g, s) => {
  for (let i = 0; i < 150; i++) {
    const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * s * 0.41, l = s * (0.045 + Math.random() * 0.045), v = 150 + (i / 150) * 105 | 0;
    g.save(); g.translate(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r); g.rotate(a + (Math.random() - 0.5) * 2);
    g.fillStyle = `rgb(${v},${v},${v * 0.92 | 0})`; g.beginPath(); g.ellipse(0, 0, l, l * 0.45, 0, 0, 6.28); g.fill(); g.restore();
  }
});
// summer: larger pointed leaves, each with a lit half and a shaded half, dark ones underneath so the gaps read as depth
const crispLeaves = (n, size) => (g, s) => {
  for (let i = 0; i < n; i++) {
    const k = i / n, a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * s * (0.33 + 0.085 * Math.sin(a * 5 + 1) - 0.05 * k), l = s * size * (1 + Math.random() * 0.6), v = 95 + k * 150;
    g.save(); g.translate(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r); g.rotate(a + (Math.random() - 0.5) * 1.8);
    for (const [side, m] of [[-1, 1], [1, 0.76]]) { const w = v * m | 0; g.fillStyle = `rgb(${w},${w},${w * 0.9 | 0})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * 0.1, side * l * 0.86, l * 1.15, 0); g.closePath(); g.fill(); }
    g.restore();
  }
};
const bladeTexture = () => bladeTex ??= paintTexture(256, (g, s) => {
  for (let i = 0; i < 34; i++) {
    const x = s * (0.12 + Math.random() * 0.76), h = s * (0.45 + Math.random() * 0.5), bend = (Math.random() - 0.5) * s * 0.35, w = s * (0.012 + Math.random() * 0.014);
    const grd = g.createLinearGradient(0, s, 0, s - h); grd.addColorStop(0, '#8d8d80'); grd.addColorStop(1, '#ffffff');
    g.fillStyle = grd; g.beginPath(); g.moveTo(x - w, s); g.quadraticCurveTo(x - w, s - h * 0.6, x + bend, s - h); g.quadraticCurveTo(x + w, s - h * 0.6, x + w, s); g.fill();
  }
});

// summer: clear groups of light and shade with a crisp edge between them, and leaf cut-outs that stay full far away
const SUMMER_LEAF = (up) => up ? 'diffuseColor.rgb *= mix(vec3(0.55,0.72,0.55), vec3(1.15,1.12,0.92), lift);' : `
        float leafV = texture2D(map, vMapUv).g, group = wn.y*0.38 + 0.53 + (fn-0.5)*0.55 + (n_v(vFolW.xz*2.1 + vFolW.y*1.9)-0.5)*0.35 + (leafV-0.5)*0.22;
        lift = smoothstep(0.40, 0.56, group)*0.62 + smoothstep(0.62, 0.74, group)*0.38;
        diffuseColor.rgb *= mix(vec3(0.30,0.55,0.46), vec3(1.50,1.42,0.66), lift);
        vec2 fw = fwidth(vMapUv)*512.; diffuseColor.a *= 1. + 0.28*max(0., log2(max(max(fw.x, fw.y), 1.)));`;

const VN = SUMMER ? 'vNormal + 1e-4' : 'vNormal'; // opposite normals on one card can cancel to zero, and normalize(0) paints a NaN

/**
 * Leaf / blade material: sunlit side warm yellow-green, shade side cool deep green, light glowing through, wind sway.
 * sway = metres of tip movement; up = true for grass (sways from the root, lit like the ground it stands on).
 */
export function foliageMaterial({ map, sway = 0.05, up = false, color = '#ffffff', alphaTest = 0.45 } = {}) {
  const opt = { map, color, alphaTest, side: THREE.DoubleSide }, mat = SUMMER ? new THREE.MeshLambertMaterial(opt) : new THREE.MeshStandardMaterial({ ...opt, roughness: 1 }); // Lambert: cheaper, and no grey sheen against the sun
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWindT = wind; sh.uniforms.uSway = { value: sway };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWindT, uSway; varying vec3 vFolW; varying float vFolY;')
      .replace('#include <project_vertex>', `
        vec4 fw = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          fw = instanceMatrix * fw;
        #endif
        fw = modelMatrix * fw;
        vFolY = position.y;
        float fk = ${up ? 'max(position.y, 0.0)' : '1.0'} * uSway;
        fw.x += sin(uWindT*1.6 + fw.x*0.45 + fw.z*0.3) * fk; fw.z += cos(uWindT*1.3 + fw.z*0.4 + fw.y*0.5) * fk * 0.7;
        vFolW = fw.xyz;
        vec4 mvPosition = viewMatrix * fw; gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vFolW; varying float vFolY; ${GLSL_NOISE}`)
      // keep the vertex normal on both faces of a card: a card is a dab of paint on the canopy, not a sheet
      .replace('#include <normal_fragment_begin>', `float faceDirection = 1.0; vec3 normal = normalize(${VN});${SUMMER ? ' normal = normalize(mix(normal, normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), 0.65));' : ''} vec3 nonPerturbedNormal = normal;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float fn = n_v(vFolW.xz*0.9 + vFolW.y*0.7), fn2 = n_v(vFolW.zx*3.4 - vFolW.y*2.9)*0.65 + n_v(vFolW.xz*9. + vFolW.y*8.)*0.35;
        vec3 wn = normalize((vec4(normalize(${VN}), 0.0) * viewMatrix).xyz);
        float lift = ${up ? 'clamp(vFolY, 0., 1.)' : 'smoothstep(0.12, 0.88, wn.y*0.34 + 0.46 + (fn-0.5)*0.35 + (fn2-0.5)*1.25)'};
        ${SUMMER ? SUMMER_LEAF(up) : 'diffuseColor.rgb *= mix(vec3(0.42,0.66,0.60), vec3(1.45,1.32,0.86), lift) * (0.82 + 0.36*fn2);'}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * mix(0.14, 0.34, lift);`); // sun through the leaf
  };
  mat.customProgramCacheKey = () => 'foliage' + up;
  return mat;
}

/** Shadow material that keeps the leaf cut-outs. */
export const foliageDepth = (map, alphaTest = 0.45) => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest, side: THREE.DoubleSide });

function cards(n, place) {
  const pos = [], nor = [], uv = [], idx = [], v = new THREE.Vector3(), nn = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const { m, normal } = place(i);
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      v.set(x, y, 0).applyMatrix4(m); pos.push(v.x, v.y, v.z); normal(v, nn); nor.push(nn.x, nn.y, nn.z); uv.push((x + 1) / 2, (y + 1) / 2);
    }
    const b = i * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); return g;
}

/** Instanced pool of leafy clumps (unit radius). Replaces the old green balls. */
export function makeLeafPool(scene, max) {
  const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const N = SUMMER ? 14 : 22, geo = cards(N, (i) => {
    const y = 1 - 2 * (i + 0.5) / N, a = i * 2.4, r = Math.sqrt(1 - y * y); // even spread over a ball
    P.set(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(0.62);
    return { m: new THREE.Matrix4().compose(P, Q.setFromEuler(E.set(Math.sin(i * 7.1) * 1.2, i * 1.9, i * 2.7)), S.setScalar(SUMMER ? 0.6 : 0.52)), normal: (v, o) => o.copy(v).normalize() };
  });
  const map = SUMMER ? clumpTex ??= paintTexture(512, crispLeaves(260, 0.032)) : leafTexture();
  const im = new THREE.InstancedMesh(geo, foliageMaterial({ map }), max);
  im.customDepthMaterial = foliageDepth(map); im.castShadow = im.receiveShadow = !SUMMER; im.frustumCulled = false; im.count = 0; scene.add(im);
  return {
    mesh: im,
    add(x, y, z, sx, sy, sz, rotY, color) {
      if (im.count >= max) return;
      im.setMatrixAt(im.count, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, rotY, 0)), S.set(sx, sy, sz))); im.setColorAt(im.count, color); im.count++;
      im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
    },
  };
}

/** Grass tufts: place(i) -> { p: Vector3, h: height m, w: width m, c: Color }. */
export function makeGrass(scene, n, place, { sway = 0.12, map = bladeTexture() } = {}) {
  const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  const geo = cards(3, (i) => ({ m: new THREE.Matrix4().makeRotationY(i * Math.PI / 3).multiply(new THREE.Matrix4().makeScale(0.5, 0.5, 1)).multiply(new THREE.Matrix4().makeTranslation(0, 1, 0)), normal: (v, o) => o.set(0, 1, 0) }));
  const im = new THREE.InstancedMesh(geo, foliageMaterial({ map, up: true, sway, alphaTest: 0.35 }), n);
  for (let i = 0; i < n; i++) {
    const { p, h = 0.35, w = h * 1.1, c } = place(i);
    im.setMatrixAt(i, M.compose(p, Q.setFromEuler(E.set(0, i * 2.4, 0)), S.set(w, h, w))); im.setColorAt(i, c);
  }
  im.receiveShadow = true; scene.add(im); return im;
}
