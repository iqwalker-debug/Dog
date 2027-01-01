// Shared painted scenery: sky with cumulus, leaf clumps, tree lines and grass tufts.
// Everything here is drawn in code (no image files) and instanced, so a whole bank of trees is one draw call.
import * as THREE from 'three';
import { CINEMA, SUMMER } from './cinema.js';

export const wind = { value: 0 }; // one clock for every leaf and blade
export const updateWind = (t) => { wind.value = t; };

/** Up to 4 dogs brushing through plants: xy = where the dog is (x, z), zw = where it was about 0.5 s ago. Plants lean off that line, so they stay down behind a running dog and swing back. */
export const brush = { value: Array.from({ length: 4 }, () => new THREE.Vector4(1e4, 1e4, 1e4, 1e4)) };
export function updateBrush(dogs, dt) {
  const k = Math.exp(-dt / 0.5);
  brush.value.forEach((q, i) => {
    const p = dogs[i]?.group.position; if (!p) return;
    const far = Math.hypot(q.x - p.x, q.y - p.z) > 3; // first frame, or a jump to a new place: no trail
    q.set(p.x, p.z, far ? p.x : p.x + (q.z - p.x) * k, far ? p.z : p.z + (q.w - p.z) * k);
  });
}
// brushed(root in world metres, plant height in metres) = xz lean at the tip as a share of the height, z = how much it is pressed down
export const BRUSH_GLSL = /* glsl */`
  uniform vec4 uBrush[4];
  vec3 brushed(vec2 p, float tall){ vec3 sum = vec3(0.);
    if (distance(p, cameraPosition.xz) < 18.) for (int i = 0; i < 4; i++) {
      vec2 lag = uBrush[i].zw - uBrush[i].xy, d = p - uBrush[i].xy; float n = dot(lag, lag), k = clamp(dot(d, lag)/max(n, 1e-4), 0., 1.); d -= lag*k; // k: 0 beside the dog, 1 at the end of its trail
      float r = length(d), w = smoothstep(0.95, 0.25, r)*(1. - k)*cos(k*4.2); // the swing back goes a little past upright
      sum += vec3((d/max(r, 0.05) - lag*0.35)*w, max(w, 0.)); }
    float m = length(sum.xy), hard = min(1., 0.9/max(tall, 0.1)); // a tall stem gives way less
    return vec3(sum.xy*min(1., 0.85/max(m, 1e-3)), min(sum.z, 1.)*0.35)*hard; }`;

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
// Summer: one baked panorama (tools/sky_bake.c), 180 degrees wide and repeated behind the viewer, so 4096 pixels stay sharp on a phone. GLSL users add `...skyUniforms` and SKY_GLSL; the texture holds display colors, sceneSky() undoes
// the renderer's exposure and neutral tone map so they reach the screen as baked.
export const summerSky = SUMMER ? new THREE.TextureLoader().load(import.meta.env.BASE_URL + 'sky/summer.jpg') : null;
if (SUMMER) { summerSky.colorSpace = THREE.SRGBColorSpace; summerSky.wrapS = THREE.RepeatWrapping; summerSky.anisotropy = 8; }
export const skyUniforms = { tSky: { value: summerSky }, uSkyT: wind, uSkyExp: { value: 1 } };
export const SKY_GLSL = /* glsl */`
  uniform sampler2D tSky; uniform float uSkyT, uSkyExp;
  vec2 skyUV(vec3 dir){ // clouds sway 5 degrees each way over 14 minutes; the second branch keeps mip levels right across the seam
    float u = atan(dir.x, -dir.z)*.31830989 + .5 + .028*sin(uSkyT*.0075), w = fract(u + .5) - .5;
    u = fract(u); float e = degrees(asin(clamp(dir.y, -1., 1.))); e *= e > 0. ? 1.26 - e*.0029 : 1.; // low sky squeezed a little, so a whole tower fits the view
    return vec2(fwidth(u) <= fwidth(w) + 1e-5 ? u : w, (e + 4.)/94.); }
  vec3 sceneSky(vec3 c){
    float p = min(max(c.r, max(c.g, c.b)), .985); if(p > .76){ float q = .0576/(1. - p) + .52, g = 1./(.15*(q - p) + 1.); c = max((min(c, p) - p*(1. - g))/g, 0.)*q/p; }
    float m = min(c.r, min(c.g, c.b)); return (c + (m < .04 ? .4*sqrt(m) - m : .04))/uSkyExp; }`;

export function makeSky(scene, { radius = 320, cover = 0.45, sun = [-0.4, 0.8, 0.3], streaks = false } = {}) { // streaks: summer, thin cloud from higher up drawn once more round the lone tower at -115 degrees
  if (SUMMER) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...skyUniforms, uBack: { value: 1 } },
      vertexShader: 'varying vec3 vP; uniform float uBack; void main(){ vP = position; gl_Position = projectionMatrix*vec4(mat3(modelViewMatrix)*position, 1.); /* round the camera, wherever it goes */ if (uBack > 0.) gl_Position.z = gl_Position.w*.99999; }',
      fragmentShader: `varying vec3 vP; ${SKY_GLSL} void main(){ vec2 uv = skyUV(normalize(vP)); vec3 c = texture2D(tSky, uv).rgb;
        ${streaks ? 'float w = smoothstep(.085, .05, abs(uv.x - .185))*smoothstep(.10, .20, uv.y)*smoothstep(.56, .44, uv.y); if (w > 0.) c = max(c, mix(c, texture2D(tSky, uv + vec2(.257, .29)).rgb, w));' : ''} gl_FragColor = vec4(sceneSky(c.b > 0. ? c : vec3(.02,.2,.7)), 1.); }` })); // plain blue until the picture has loaded
    m.onBeforeRender = (r, _, cam) => { skyUniforms.uSkyExp.value = r.toneMappingExposure; m.material.uniforms.uBack.value = +(cam.projectionMatrix.elements[6] === 0); }; // the mirror's slanted clip plane needs the real depth
    m.frustumCulled = false; m.renderOrder = 20; /* after everything solid, behind it: only the sky you see is painted */ scene.add(m); return m;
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
let leafTex, bladeTex;
// a spray of small oak leaves; brightness varies per leaf, the instance color carries the hue
export const leafTexture = () => leafTex ??= SUMMER ? clumpAtlas() : paintTexture(256, (g, s) => {
  for (let i = 0; i < 150; i++) {
    const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * s * 0.41, l = s * (0.045 + Math.random() * 0.045), v = 150 + (i / 150) * 105 | 0;
    g.save(); g.translate(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r); g.rotate(a + (Math.random() - 0.5) * 2);
    g.fillStyle = `rgb(${v},${v},${v * 0.92 | 0})`; g.beginPath(); g.ellipse(0, 0, l, l * 0.45, 0, 0, 6.28); g.fill(); g.restore();
  }
});
// summer: four painted boughs in one 1024 texture. r = light and shade inside the bough (lit from above), g = which way each leaf turns
// in hue, a = cut-out. Cards that carry it always face the camera and stay upright, so the painted light keeps its direction.
function clumpAtlas() {
  let sd = 5; const rn = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const t = paintTexture(1024, (g, S) => {
    const s = S / 2;
    for (let k = 0; k < 4; k++) {
      const heads = Array.from({ length: 6 + k }, (_, i) => { const a = i * 2.4 + k, d = Math.sqrt((i + 0.3) / (6 + k)) * 0.27; return [0.5 + Math.cos(a) * d * 1.12, 0.52 + Math.sin(a) * d * 0.9, 0.125 + rn() * 0.055]; }).sort((a, b) => a[1] - b[1]);
      g.save(); g.beginPath(); g.rect((k & 1) * s, (k >> 1) * s, s, s); g.clip(); g.translate((k & 1) * s, (k >> 1) * s);
      for (const [hx, hy, hr] of heads) { // each head: dark leaves below and behind, light ones on its crown
        const list = Array.from({ length: 74 }, () => { const a = rn() * 6.28, q = Math.sqrt(rn()) * (1 + 0.28 * Math.sin(a * 4 + hx * 40)); return [Math.cos(a) * q, Math.sin(a) * q * 0.86, a]; }).sort((a, b) => b[1] - a[1] + (rn() - 0.5) * 0.5);
        for (const [x, y, a] of list) {
          const l = s * (0.024 + rn() * 0.013) * (k === 3 ? 1.25 : 1), v = Math.min(1, Math.max(0.05, 0.44 - y * 0.42 - (hy - 0.5) * 0.55 + (rn() - 0.5) * 0.16)), hue = 90 + rn() * 120 | 0;
          g.save(); g.translate((hx + x * hr) * s, (hy + y * hr) * s); g.rotate(a + (rn() - 0.5) * 1.5);
          for (const [side, m] of [[-1, 1.05], [1, 0.92]]) { g.fillStyle = `rgb(${Math.min(255, v * m * 255) | 0},${hue},0)`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * 0.1, side * l * (k === 1 ? 1.15 : 0.9), l * 1.25, 0); g.closePath(); g.fill(); }
          g.restore();
        }
      }
      g.restore();
    }
  });
  t.colorSpace = THREE.NoColorSpace; return t;
}
/** Turns quads into camera-facing boughs: list of { c: Vector3, s: half size, n: crown normal }. The plain quad stays in `position` for the shadow pass. */
export function boughs(list) {
  const pos = [], nor = [], uv = [], ctr = [], cor = [], idx = [], q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3();
  list.forEach(({ c, s, n }, i) => {
    const h = (k) => { const x = Math.sin(i * 12.9898 + k * 78.233 + c.x * 3.1) * 43758.5453; return x - Math.floor(x); }, roll = (h(1) - 0.5) * 0.9, co = Math.cos(roll), si = Math.sin(roll), tile = h(2) * 4 | 0, flip = h(3) < 0.5 ? -1 : 1;
    q.setFromEuler(e.set(h(4) * 1.6 - 0.8 - Math.PI / 2 * (i % 2), h(5) * 6.28, 0));
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      v.set(x * s, y * s, 0).applyQuaternion(q).add(c); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); ctr.push(c.x, c.y, c.z);
      cor.push((x * co - y * si) * s, (x * si + y * co) * s); uv.push(((x * flip + 1) / 2 + (tile & 1)) / 2, ((y + 1) / 2 + (tile >> 1)) / 2);
    }
    const b = i * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.Float32BufferAttribute(a, k);
  g.setAttribute('position', f(pos, 3)); g.setAttribute('normal', f(nor, 3)); g.setAttribute('uv', f(uv, 2)); g.setAttribute('aC', f(ctr, 3)); g.setAttribute('aK', f(cor, 2)); g.setIndex(idx); return g;
}
const bladeTexture = () => bladeTex ??= paintTexture(256, (g, s) => {
  for (let i = 0; i < 34; i++) {
    const x = s * (0.12 + Math.random() * 0.76), h = s * (0.45 + Math.random() * 0.5), bend = (Math.random() - 0.5) * s * 0.35, w = s * (0.012 + Math.random() * 0.014);
    const grd = g.createLinearGradient(0, s, 0, s - h); grd.addColorStop(0, '#8d8d80'); grd.addColorStop(1, '#ffffff');
    g.fillStyle = grd; g.beginPath(); g.moveTo(x - w, s); g.quadraticCurveTo(x - w, s - h * 0.6, x + bend, s - h); g.quadraticCurveTo(x + w, s - h * 0.6, x + w, s); g.fill();
  }
});

// summer grass cards keep the light of the ground they stand on
const SUMMER_BLADE = 'diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3,.6,.1))), diffuseColor.rgb, .82) * mix(vec3(0.58,0.68,0.72), vec3(1.16,1.08,0.88), lift);';
// Summer leaves are painted, not lit: crown light + bough light + the sun's shadow choose a place on a ramp from blue-violet shade over olive to lime.
const LEAF_VERT = /* glsl */`
        vec3 ctr = aC, lens3 = vec3(length(modelMatrix[0].xyz)); vec4 fw = vec4(transformed, 1.0);
        bool card = dot(aK, aK) > 1e-7; if (card) fw = vec4(aC, 1.0);
        vec3 wn = normal;
        #ifdef USE_INSTANCING
          fw = instanceMatrix * fw; wn = mat3(instanceMatrix) * wn; lens3.x *= length(instanceMatrix[0].xyz);
        #endif
        fw = modelMatrix * fw; wn = normalize(mat3(modelMatrix) * wn);
        float far = distance(fw.xyz, cameraPosition);
        vCrown = dot(wn, vec3(-0.10, 0.82, -0.56))*0.5 + 0.5 + (n_v(fw.xz*0.55 + fw.y*0.8) - 0.5)*0.45; vHue = n_v(fw.zx*0.8 - fw.y*0.5);
        fw.x += sin(uWindT*1.6 + fw.x*0.45 + fw.z*0.3) * uSway; fw.z += cos(uWindT*1.3 + fw.z*0.4 + fw.y*0.5) * uSway * 0.7;
        vec4 mvPosition = viewMatrix * fw;
        if (card) mvPosition.xy += aK * lens3.x * vec2(1., sign(viewMatrix[1][1])); // the mirror's camera hangs upside down
        mvPosition.xyz *= 1. - min(0.12, (card ? 0.9 : 0.)*length(aK)*lens3.x/far); // boughs stand in front of their own twigs
        vFolW = (fw.xyz - cameraPosition)/far; vFar = far;
        gl_Position = projectionMatrix * mvPosition;`;
const LEAF_FRAG = /* glsl */`
        float sunK = clamp(reflectedLight.directDiffuse.g/0.60, 0., 1.), crisp = smoothstep(90., 8., vFar);
        float tone = leafT.r + (vCrown - 0.5)*0.95, w1 = mix(0.16, 0.07, crisp), lift = smoothstep(0.42-w1, 0.42+w1, tone)*0.55 + smoothstep(0.70-w1, 0.70+w1, tone)*0.45;
        lift *= mix(0.60, 1., sunK);
        vec3 tint = mix(vec3(dot(tintC, vec3(.3,.6,.1))), tintC, 0.84) * mix(vec3(0.86,0.98,1.10), vec3(1.16,1.0,0.80), clamp(vHue*0.8 + (leafT.g - 0.6)*0.9, 0., 1.));
        vec3 shadeC = (tint*vec3(0.34,0.36,0.42) + vec3(0.012,0.018,0.036))*(0.55 + 0.95*leafT.r), midC = tint*vec3(0.70,0.66,0.60) + vec3(0.006,0.008,0.012), litC = tint*vec3(1.42,1.12,0.85) + vec3(0.022,0.016,0.004);
        outgoingLight = lift < 0.55 ? mix(shadeC, midC, lift/0.55) : mix(midC, litC, (lift-0.55)/0.45);
        float back = max(dot(vFolW, vec3(0.203,0.545,-0.814)), 0.); back *= back; back *= back;
        outgoingLight += tint*vec3(1.5,1.25,0.25)*back*smoothstep(0.35, 0.8, leafT.r)*mix(0.45, 1., sunK)*0.6; // light through the leaves
        #include <opaque_fragment>`;

/** The same ramp for baked plant pictures: their light and shade kept, their neon green moved to blue-violet shade, olive and lime. Bark and petals pass through. */
export const NATURAL = /* glsl */`
  vec3 natural(vec3 c, float hue){ float g = c.g, leaf = smoothstep(.02, .30, (c.g - max(c.r*.98, c.b))/(c.g + .02));
    float a = smoothstep(.008, .16, g), b = smoothstep(.15, .58, g); vec3 warm = mix(vec3(.90,1.,1.12), vec3(1.14,1.,.80), hue);
    vec3 r = mix(mix(vec3(.034,.078,.066), vec3(.100,.178,.050), a), vec3(.37,.50,.075), b)*warm; return mix(c, r, leaf); }`;

const VN = SUMMER ? 'vNormal + 1e-4' : 'vNormal'; // opposite normals on one card can cancel to zero, and normalize(0) paints a NaN

/**
 * Leaf / blade material: sunlit side warm yellow-green, shade side cool deep green, light glowing through, wind sway.
 * sway = metres of tip movement; up = true for grass (sways from the root, lit like the ground it stands on).
 */
export function foliageMaterial({ map, sway = 0.05, up = false, color = '#ffffff', alphaTest = 0.45 } = {}) {
  const opt = { map, color, alphaTest, side: THREE.DoubleSide }, mat = SUMMER ? new THREE.MeshLambertMaterial(opt) : new THREE.MeshStandardMaterial({ ...opt, roughness: 1 }); // Lambert: cheaper, and no grey sheen against the sun
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWindT = wind; sh.uniforms.uSway = { value: sway }; sh.uniforms.uBrush = brush;
    if (SUMMER && !up) {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 aC; attribute vec2 aK; uniform float uWindT, uSway; varying vec3 vFolW; varying float vCrown, vHue, vFar; ${GLSL_NOISE}`)
        .replace('#include <project_vertex>', LEAF_VERT).replace('#include <worldpos_vertex>', '#if defined(USE_SHADOWMAP)\nvec4 worldPosition = fw;\n#endif'); // one shadow value per bough
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFolW; varying float vCrown, vHue, vFar;')
        .replace('#include <map_fragment>', `vec4 leafT = texture2D(map, vMapUv); leafT.rgb /= max(leafT.a, 0.01); vec2 fw = fwidth(vMapUv)*1024.;
        diffuseColor.a *= leafT.a*(1. + 0.24*max(0., log2(max(max(fw.x, fw.y), 1.)))); // cut-outs stay full far away`)
        .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 tintC = diffuseColor.rgb; diffuseColor.rgb = vec3(1.);')
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); vec3 nonPerturbedNormal = normal;')
        .replace('#include <opaque_fragment>', LEAF_FRAG);
      return;
    }
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWindT, uSway; varying vec3 vFolW; varying float vFolY;' + (SUMMER && up ? BRUSH_GLSL : ''))
      .replace('#include <project_vertex>', `
        vec4 fw = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          fw = instanceMatrix * fw;
        #endif
        fw = modelMatrix * fw;
        vFolY = position.y;
        float fk = ${up ? 'max(position.y, 0.0)' : '1.0'} * uSway;
        fw.x += sin(uWindT*1.6 + fw.x*0.45 + fw.z*0.3) * fk; fw.z += cos(uWindT*1.3 + fw.z*0.4 + fw.y*0.5) * fk * 0.7;${SUMMER && up ? `
        #ifdef USE_INSTANCING
          float tall = length(instanceMatrix[1].xyz); vec3 br = brushed((modelMatrix*instanceMatrix[3]).xz, tall)*tall*fk/uSway; fw.xyz += vec3(br.x, -br.z, br.y);
        #endif` : ''}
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
        ${SUMMER ? SUMMER_BLADE : 'diffuseColor.rgb *= mix(vec3(0.42,0.66,0.60), vec3(1.45,1.32,0.86), lift) * (0.82 + 0.36*fn2);'}`)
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
  const N = SUMMER ? 9 : 22, ball = (i) => { const y = 1 - 2 * (i + 0.5) / N, a = i * 2.4, r = Math.sqrt(1 - y * y); return P.set(Math.cos(a) * r, y, Math.sin(a) * r); }; // even spread over a ball
  const geo = SUMMER ? boughs(Array.from({ length: N }, (_, i) => ({ n: ball(i).clone(), c: ball(i).clone().multiplyScalar(0.55), s: 0.66 }))) : cards(N, (i) => {
    ball(i).multiplyScalar(0.62);
    return { m: new THREE.Matrix4().compose(P, Q.setFromEuler(E.set(Math.sin(i * 7.1) * 1.2, i * 1.9, i * 2.7)), S.setScalar(0.52)), normal: (v, o) => o.copy(v).normalize() };
  });
  const map = leafTexture();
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
