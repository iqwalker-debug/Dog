// Summer dogs modelled, groomed and painted in Blender (tools/blender/dogs.py): one skinned mesh, one draw call.
// dog.js keeps its rig, gait and poses; here the skin follows those joints, and each leg gets real anatomy
// (shoulder, elbow, wrist, toes; hip, knee, hock, toes) solved from where the gait put the paw.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SUMMER } from './cinema.js';
import { BREEDS } from './breeds.js';
import { wind } from './scenery.js';
import { WET } from './textures.js';

const pack = new Set(), lens = new THREE.Vector3(0, 1e6, 0); // what a dog may look at: the other heads, and the camera
const NEAR = 9; // metres: the full mesh inside, the light one beyond, in shadows and in the mirror
export const NECK_BASE = [0, 0.12, 0.42]; // same as JOINT['neck'] in dogs.py
export const isBaked = (key) => SUMMER && !!BREEDS[key].model; // a breed's own block in breeds.js names its model

const models = {}, skins = {};
const url = (p) => import.meta.env.BASE_URL + p;
const model = (name) => (models[name] ??= new GLTFLoader().loadAsync(url(`models/dog-${name}.glb`)).then((g) => {
  g.scene.updateMatrixWorld(true);
  const by = {}; g.scene.traverse((o) => { if (o.isSkinnedMesh) by[o.name] = o; });
  // one index holds every version side by side, so a collar, a bare neck or a harness, near or far, is one range of it
  const whisk = by.body.geometry.attributes.uv1 && whiskers(by.body.geometry);
  const names = ['collar', 'body', 'gear', 'collarFar', 'bodyFar', 'gearFar'].filter((n) => by[n]), parts = names.map((n) => by[n].geometry), geo = mergeGeometries(parts), span = {};
  let at = 0; names.forEach((n, i) => { span[n] = [at, parts[i].index.count]; at += parts[i].index.count; });
  const range = (far) => { const body = span['body' + far]; return { undefined: body, collar: span['collar' + far] ? [span['collar' + far][0], span['collar' + far][1] + body[1]] : body, harness: span['gear' + far] ? [body[0], body[1] + span['gear' + far][1]] : body }; };
  const bones = by.body.skeleton.bones.map((b) => ({ name: b.name.replace('_1', ''), at: b.getWorldPosition(new THREE.Vector3()) })); // the loader calls the bone 'body' body_1, because a mesh has that name too
  broad(geo, bones, WIDE[name]); spine(geo, bones);
  const clip = {}; g.scene.traverse((o) => { clip.harness ??= o.userData.clip; clip.collar ??= o.userData.clipCollar; });
  if (whisk) { whisk.index.array.forEach((v, i, a) => { a[i] = v + (by.collar ? by.collar.geometry.attributes.position.count : 0); }); whisk.geo = new THREE.BufferGeometry(); Object.assign(whisk.geo.attributes, geo.attributes); whisk.geo.setIndex(whisk.index); }
  const on = (n) => bones.find((b) => b.name === n).at, eyeZ = on('lid0').z - on('head').z, head = new THREE.Vector4(0, on('head').y, on('head').z + 0.35 * eyeZ, eyeZ); // middle of the head, and its size
  return { geo, bones, clip, head, whisk, near: range(''), far: range('Far') };
}));
// Takes the whiskers out of a body (their eight triangles each follow one another) and lists them again: three a side first, then the rest.
function whiskers(geo) {
  const { index, uv, color, position: P } = geo.attributes.uv ? { ...geo.attributes, index: geo.index } : {}, body = [], all = [];
  for (let i = 0; i < index.count; i += 3) { const t = [0, 1, 2].map((k) => index.getX(i + k)); (uv.getY(t[0]) < 0.1 && color.getW(t[0]) < 0.9 && t.every((v) => color.getW(v) < 0.9) ? all : body).push(...t); }
  geo.setIndex(body); if (!all.length) return null;
  const each = []; for (let i = 0; i < all.length; i += 24) each.push(all.slice(i, i + 24));
  const side = each.length / 2, first = [1, 4, 7], rank = (i) => (first.includes(i % side) ? 0 : 1);
  return { index: new THREE.BufferAttribute(new Uint32Array(each.map((w, i) => [rank(i), i, w]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).flatMap((w) => w[2])), 1), few: 6 * 24, many: all.length };
}
// Thinner than a pixel, a line breaks into dots. So it is drawn half a pixel to each side at least, and as much fainter as it should have been thinner.
function whiskerMaterial(map, thin) {
  const mat = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uThin = thin;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color; uniform float uThin; varying float vFaint;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { float own = 0.0011*(0.35 + 1.3*color.a), turned = 1./max(length((normalMatrix*(skinMatrix*vec4(color.rgb*2. - 1., 0.)).xyz).xy), 0.3), want = max(own*0.6, uThin*0.9*turned); /* turned: a ribbon seen from its edge is thinner than it is */ vFaint = 0.8*clamp(own*0.75/max(own*0.6, uThin*0.55), 0., 1.)*smoothstep(0., 0.12, color.a + 0.03); transformed += (color.rgb*2. - 1.)*(want - own); }`);
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = projectionMatrix*(mvPosition + vec4(0., 0., 0.035, 0.)); gl_Position.z = q.z/q.w*gl_Position.w; } // the short hair of the cheek does not cut it into dashes');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFaint;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = vFaint;');
  };
  return mat;
}
// Seen from the lens behind it a dog is a barrel on legs that stand apart, not a post: trunk, hips and legs grow wider, the head keeps its size.
const WIDE = { golden: 1.16, lab: 1.18, doodle: 1.14, husky: 1.14, collie: 1.14, bernese: 1.12, frenchie: 1.16, raccoon: 1.1 };
function broad(geo, bones, wide) {
  const { smoothstep } = THREE.MathUtils, { position: P, normal: N } = geo.attributes, head = bones.find((b) => b.name === 'head').at, up = head.y - NECK_BASE[1], on = head.z - NECK_BASE[2], long = up * up + on * on, v = new THREE.Vector3();
  const by = (y, z) => 1 + (wide - 1) * (1 - smoothstep(((y - NECK_BASE[1]) * up + (z - NECK_BASE[2]) * on) / long, -0.2, 0.7));
  for (let i = 0; i < P.count; i++) { const k = by(P.getY(i), P.getZ(i)); P.setX(i, P.getX(i) * k); v.fromBufferAttribute(N, i); v.x /= k; v.normalize(); N.setXYZ(i, v.x, v.y, v.z); }
  bones.forEach((b) => { b.at.x *= by(b.at.y, b.at.z); });
}
// The models have one bone for the whole trunk. Give its two ends their own: the loin bends, the chest breathes.
function spine(geo, bones) {
  const body = bones.findIndex((b) => b.name === 'body'), hipZ = bones.find((b) => b.name === 'hu2').at.z, n = bones.length, { position: P, skinIndex: I, skinWeight: Q } = geo.attributes, { smoothstep } = THREE.MathUtils;
  bones.push({ name: 'pelvis', at: new THREE.Vector3(0, 0.06, hipZ + 0.18) }, { name: 'chest', at: new THREE.Vector3(0, 0.02, 0.24) });
  for (let v = 0; v < P.count; v++) {
    const z = P.getZ(v), back = 1 - smoothstep(z, hipZ + 0.02, hipZ + 0.34), part = back || smoothstep(z, 0.12, 0.26); if (!part) continue;
    let from = -1, spare = -1; for (let k = 0; k < 4; k++) { if (I.getComponent(v, k) === body && Q.getComponent(v, k) > 0) from = k; else if (Q.getComponent(v, k) < 1e-3) spare = k; }
    if (from < 0) continue;
    const w = Q.getComponent(v, from), end = back ? n : n + 1;
    if (spare < 0) { if (part > 0.5) I.setComponent(v, from, end); continue; } // all four slots taken: the whole share goes to the nearer end
    I.setComponent(v, spare, end); Q.setComponent(v, spare, w * part); Q.setComponent(v, from, w * (1 - part));
  }
}
let tuftPicture;
const texture = (p, srgb) => new THREE.TextureLoader().loadAsync(url(p)).then((t) => { t.flipY = false; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; });

/** Calls ready(skin) at once when the files are there already, else when they arrive; fail() when they cannot be loaded. */
export function loadBaked(key, ready, fail) {
  if (skins[key]?.model) return ready(skins[key]);
  (skins[key + '…'] ??= Promise.all([model(BREEDS[key].model), texture(`bake/dog-${BREEDS[key].paintOf || key}.webp`, true), texture(`bake/dog-${BREEDS[key].model}-n.webp`)])
    .then(async ([m, map, hair]) => (skins[key] = { model: m, map, hair, warm: BREEDS[key].honey, cream: key === 'creamGolden' || key === 'whiteDoodle', tufts: m.geo.attributes.uv1 && await (tuftPicture ??= texture('bake/dog-tufts.webp')) }))).then(ready, (e) => { console.warn('dog model not loaded, using the built one', e); fail(); });
}

// Drawn light, like a cel: one crisp border between a warm sunlit side and a cool, still luminous shade side. The border runs along the
// painted tufts; inside each side there are only pen strokes and a slow turn. Thin bright rim toward the sun, sky from above, grass from below.
const LIGHT = /* glsl */`
  #if NUM_DIR_LIGHTS > 0
  { vec3 sunC = directionalLights[0].color*RECIPROCAL_PI, L = directionalLights[0].direction, up = normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), V = normalize(vViewPosition), G = normalize(vNormal), D = diffuseColor.rgb;
    if (vCol.a < 0.9) G = normalize(G + V*max(0., 0.45 - dot(G, V))); // loose hair past the outline is lit like the coat just inside it
    float calm = vCol.g, gl = dot(G, L), u = dot(G, up); // calm: the face, lit by its big shapes only
    float shadow = smoothstep(0.25, 0.6, dot(directLight.color, vec3(1.))/max(dot(directionalLights[0].color, vec3(1.)), 1e-3)); shadow = mix(1., shadow, smoothstep(-0.05, 0.2, gl)); // the side turned away is drawn by its shape, not by its own cast shadow
    float nl = dot(G, normalize(L + V*0.45)) + (hair.r - 0.5)*coat*mix(TUFT, 0.05, calm) - (1. - hair.b)*0.12 - 0.36, w = 0.05 + 0.03*calm;
    float sun = smoothstep(-w, w, nl)*shadow, turn = smoothstep(-0.9, 0.5, dot(G, normalize(up + V*0.6))), pale = smoothstep(0.35, 0.8, dot(D, vec3(0.33)));
    float seam = exp(-nl*nl*14.), pen = (hair.g - 0.5)*coat*mix(mix(0.40, 0.70, sun), 1., seam)*(1. - 0.5*calm); D *= // strokes gather where light meets shade and stay readable in full sun; the shade is calm
      1. + pen*mix(0.62, 0.30, pale)*PEN*(1. + uWet*0.8) + (smoothstep(0.25, 0.85, hair.r) - 0.6)*coat*TONE*mix(mix(0.35, 0.7, sun), 1., seam)*mix(1., 0.5, pale); // each tuft: dark where it comes out from under the next, light at the tip D += max(pen, 0.)*ink*vec3(0.035,0.038,0.050);
    vec3 lit = D*mix(vec3(0.76,0.70,0.74), vec3(0.99,0.97,0.96), smoothstep(-0.1, 0.55, nl));
    vec3 dim = D*mix(mix(vec3(0.52,0.46,0.66), vec3(0.50,0.57,0.80), pale), vec3(0.70,0.72,0.86), ink)*mix(0.82, 1.08, turn)*mix(vec3(0.74,0.72,0.86), vec3(1.), max(hair.b, coat*ink));
    dim += (D*0.16 + 0.008)*vec3(0.35,0.62,1.)*smoothstep(-0.1, 0.9, u) + (D*0.20 + 0.006)*vec3(0.62,0.80,0.22)*smoothstep(0.1, 0.9, -u); // colored light from sky and grass
    vec3 col = mix(dim, lit, sun);
    float edge = smoothstep(-0.12, 0., nl)*(1. - smoothstep(0., 0.02, nl))*shadow; col = mix(col, D*vec3(0.86,0.52,0.50), edge*0.4*coat*(1. - calm)*(1. - ink)*(1. - pale*0.6)); // warm glow where the light ends
    float band = dot(G, normalize(up*0.70 + L*0.55 + V*0.35)) + (hair.r - 0.5)*0.22; // black coats mirror the sky in one soft sheen that slides with the view
    col += gloss*(smoothstep(0.46, 0.86, band + pen*0.6)*0.40 + smoothstep(0.1, 1., band)*0.30)*(1. + (hair.g - 0.5)*1.6 + (hair.r - 0.5)*0.7)*mix(0.55, 1., shadow)*coat*(1. - calm*0.35)*(1. + uWet) + uWet*coat*vec3(0.10,0.13,0.17)*smoothstep(0.66, 0.78, band); // wet hair shines in streaks
    float fres = 1. - abs(dot(G, V)), side = smoothstep(0.0, 0.5, dot(G, normalize(L - V*dot(L, V)))); // rim
    col += (D*0.75 + rimLight)*vec3(1.15,1.04,0.84)*smoothstep(0.70, 0.80, fres + (hair.r - 0.5)*0.10*coat)*side*mix(0.35, 1., smoothstep(-0.4, 0.2, gl)*shadow);
    col += (D*0.35 + 0.045)*vec3(0.30,0.60,1.15)*smoothstep(0.55, 0.85, fres + (hair.r - 0.5)*0.10*coat)*smoothstep(-0.5, 0.3, u)*(1. - sun)*(1. - side*shadow); // the sky glows along the edge of the shade side
    reflectedLight.directDiffuse = col*mix(sunC, vec3(dot(sunC, vec3(0.33))), 0.55 + 0.45*ink); reflectedLight.indirectDiffuse = vec3(0.); }
  #endif`;
// The coat of tuft cards. The cards carry the normals of the smooth body, so sun and shade are two big soft shapes; the hairs only
// break their border a little. Light shines through the tips at the outline, and a sheen runs across the hair as the dog turns.
const FUR = /* glsl */`
  #if NUM_DIR_LIGHTS > 0
  { vec3 sunC = directionalLights[0].color*RECIPROCAL_PI, L = directionalLights[0].direction, up = normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), V = normalize(vViewPosition), G = normalize(vNormal), D = mix(vec3(dot(diffuseColor.rgb, vec3(0.3,0.6,0.1))), diffuseColor.rgb, 0.82);
    float raw = dot(G, V), u = dot(G, up), head = vFace.w*fur, calm = max(mix(vCol.g, 0., isCard), head); G = normalize(G + V*max(0., 0.10 - raw) + round_);
    float shadow = smoothstep(0.1, 0.8, dot(directLight.color, vec3(1.))/max(dot(directionalLights[0].color, vec3(1.)), 1e-3)); shadow = mix(1., shadow, smoothstep(0., 0.35, dot(G, L))*mix(0.85, 0.06, calm)*fur);
    vec3 F0 = normalize(mix(G, normalize(vFace.xyz), 0.55*head)); // the head is lit nearly as one round form, so a face holds one shade shape and the muzzle keeps its own light side
    float nl = dot(F0, normalize(L + V*0.18)) - mix(0.25, 0.23, calm) - (1. - vCol.b)*0.14*(1. - calm), sun = smoothstep(-0.035 - 0.05*calm - 0.12*soaked - 0.10*SOFT, 0.055 + 0.05*calm + 0.12*soaked + 0.14*SOFT, nl + (tone*mix(0.24, 0.05, calm) + (own*0.02 + grp*0.05)*isLock*(1. - head)*(1. - SOFT))*fur)*shadow, seam = exp(-nl*nl*12.);
    float bleach = (D.r - D.b)/max(D.r, 1e-3), lum = dot(D, vec3(0.3,0.6,0.1)), milk = max(uCream*smoothstep(0.10, 0.25, lum), smoothstep(0.07, 0.12, bleach)*(1. - smoothstep(0.40, 0.55, bleach))*smoothstep(0.30, 0.50, lum)*(1. - uWarm));
    D *= 1. - 0.34*smoothstep(0.30, 0.70, lum)*fur*(1. - 0.5*head); // a pale coat keeps room above it for the light on its hair tips
    { float s = tone*(1. - 0.6*SOFT*(1. - CURL)*step(tone, 0.))*mix(1., 0.55, isLock)*mix(1., mix(0.75, 0.40, CURL), smoothstep(0.003 - 0.0015*CURL, 0.010 - 0.004*CURL, length(px)))*mix(1., mix(0.6, 0.35, soaked), head)*(1. - 0.45*soaked*(1. - CURL))*fur; // the strokes, fainter from afar, most on curls, whose short hairs would flicker: hair tips a little lighter, and between them the deeper color of the under coat
      D *= mix(vec3(1.), mix(mix(vec3(0.62,0.44,0.32), vec3(0.70,0.72,0.84), cool), vec3(0.74,0.63,0.58), milk), clamp(-s, 0., 1.))*(1. + 0.30*max(s, 0.)); }
    vec3 lit = D*mix(vec3(0.94,0.87,0.85), vec3(1.14,1.12,1.08), smoothstep(0., 0.40, nl)); lit = mix(lit, dot(lit, vec3(0.3,0.6,0.1))*mix(vec3(1.62,1.44,1.16), vec3(2.0,1.36,0.70), uWarm), mix(0.34, 0.16, uWarm)*smoothstep(0., 0.36, nl)*fur*(1. - cool)); // the sun bleaches what faces it
    float deep = smoothstep(0.55, 1., 1. - vCol.r); // the shade is one cool shape
    vec3 dim = mix(vec3(dot(D, vec3(0.3,0.6,0.1))), D, 0.80)*vec3(0.41,0.385,0.49)*mix(0.80, 1.08, smoothstep(-0.8, 0.6, u)) + (D*0.14 + 0.012)*vec3(0.35,0.62,1.)*smoothstep(-0.3, 0.9, u) + D*0.08*vec3(0.90,0.70,0.34)*smoothstep(0.1, 0.9, -u);
    float top = smoothstep(-0.07 - 0.25*SOFT, 0.09 + 0.25*SOFT, u - 0.06 + (tone*0.10 + (own*0.02 + grp*0.05 + (along - 0.5)*0.14)*isLock)*(1. - head)); // a honey coat stays honey in the shade: rosier and deeper, in two tones, sky on what looks up and warm ground light on what looks down
    vec3 honey = D*mix(vec3(0.47,0.355,0.32), vec3(0.74,0.60,0.55), mix(top, 0.7, 0.8*head)) + (D*0.12 + 0.012)*vec3(0.35,0.62,1.)*smoothstep(0.35, 0.9, u) + D*vec3(0.34,0.19,0.07)*smoothstep(0.20, 0.80, -u)*mix(0.6, 1., vCol.b);
    dim = mix(dim, honey, uWarm);
    float ink = cool*(1. - smoothstep(0.05, 0.16, dot(D, vec3(0.33)))); // white, grey and black coats: blue shade, and blue-violet shapes of sky on the black
    dim = mix(dim, D*mix(mix(vec3(0.77,0.71,0.655), vec3(0.65,0.69,0.80), smoothstep(-0.6, 0.35, u)), mix(vec3(0.55,0.54,0.55), vec3(0.75,0.73,0.74), smoothstep(-0.8, 0.6, u)), 1. - smoothstep(0.018, 0.045, dot(D, vec3(0.33)))), cool*(1. - uWarm)); // white hair in the shade is a light grey: cool where it looks up to the sky, warm where the ground shines on it
    dim = mix(dim, D*mix(vec3(0.71,0.64,0.615), vec3(0.74,0.755,0.87), mix(top, 0.7, 0.8*head)), milk); dim = mix(dim, D*mix(vec3(0.69,0.65,0.70), vec3(0.71,0.75,0.95), mix(top, 0.7, 0.8*head)), uCream*CURL*milk); // a cream coat stays cream in the shade, lighter and cooler above, warm below
    dim = mix(dim, dot(dim, vec3(0.3,0.6,0.1))*vec3(0.80,0.72,1.20), deep*0.30*(1. - uWarm)*(1. - milk)*(1. - ink))*mix(mix(0.72, 0.80, uWarm), 1., vCol.r)*mix(mix(mix(0.70, 0.86, uWarm), 1., calm), 1., vCol.b); // belly and inner legs
    vec3 col = mix(dim, lit, sun);
    { float nook = vNook; if (CURL > 0.) nook = max(nook, 0.80*(1. - head)*(1. - smoothstep(-0.18, 0.50, u + 0.30*tone))); // the turn of the body away from the sky, in soft planes that hold in full sun too
      if (nook > 0.004) col *= mix(vec3(1.), mix(mix(vec3(0.64,0.52,0.52), mix(vec3(0.49,0.48,0.54), vec3(0.56,0.56,0.70), uCream*CURL), milk), vec3(0.62,0.64,0.74), cool), nook*fur*(1. - 0.6*ink)*mix(0.75, 1., CURL)*mix(0.6, 1., sun)); }
    if (ink > 0.) col += ink*fur*(1. - 0.35*calm*SLEEK)*mix(mix(vec3(0.0235,0.0235,0.0265), vec3(0.036,0.0365,0.041), sun), mix(vec3(0.020,0.021,0.026), vec3(0.056,0.053,0.052), sun), SLEEK)*smoothstep(-0.12, 0.16, dot(G, normalize(up*0.6 + L*(0.5*sun) + V*mix(0.8, 0.4, sun))) - mix(0.75, 0.80, sun) + (tone*0.29 + (own*0.04 + grp*0.07)*isLock)*(1. - 0.5*SLEEK)); // sky on black hair, quieter in the shade and on a smooth face (SLEEK: short coat)
    if (ink > 0.) col += ink*fur*max(tone, 0.)*mix(1., 0.5, isLock)*mix(vec3(0.044,0.045,0.050), vec3(0.026,0.025,0.025), SLEEK)*mix(0.45, 1., sun)*(1. - 0.6*head); // hair tips on black
    if (SLEEK*ink > 0.) col += SLEEK*ink*fur*mix(vec3(0.0076,0.0079,0.0092), vec3(0.0095,0.0092,0.0098), sun)*(0.45 + 0.55*smoothstep(-0.5, 0.5, u) + 0.8*calm + head*(2.2*smoothstep(0.35, 0.90, 1. - abs(raw)) + 1.4*smoothstep(0.55, 0.95, dot(G, normalize(up + V*0.5))))); // short black hair: the shade side takes a little light from the sky, most on the face, and the sun lies on it as a warm sheen
    float edge = 1. - abs(raw), side = smoothstep(-0.1, 0.6, dot(G, normalize(L - V*dot(L, V)))), behind = 0.45 + 0.55*smoothstep(0.3, -0.6, dot(L, V));
    side *= 1. - 0.7*CURL*isCard; // the tufts of a curly coat stand on edge: full light would make pale horns of them
    if (edge > 0.5) { // the outline
      col += (D*1.25 + 0.05)*vec3(1.20,0.98,0.66)*mix(2.2, 3.2, uWarm)*smoothstep(0.78 - 0.12*uWarm, 0.92 - 0.12*uWarm, edge)*side*behind*fur*mix(0.45, 1.5, along)*(1. - 0.6*head*isCard); // sun through the hair at the outline
      float thin = isCard > 0.5 ? edge : min(edge, 1. - abs(dot(normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), V))); // the true turn of the skin: the light normal of a head is rounder than its brow
      col += (D*3.2 + mix(1.2, 0.30 - 0.22*SLEEK, max(ink, 1. - smoothstep(0.05, 0.14, dot(D, vec3(0.33))))))*vec3(1.30,0.95,0.50)*smoothstep(0.84, 0.95, thin + (tone*0.06 + own*0.05*isCard)*fur)*smoothstep(0.15, 0.65, side)*smoothstep(0.25, -0.45, dot(L, V))*(1. - smoothstep(0., 0.02, vSink))*fur*mix(0.75, 1.5, along)*(1. - 0.85*head*isCard); // and its hot core: a thin warm line of hair tips, on the dark coats too
      col += (D*0.30 + 0.035 + 0.060*ink*(1. - head))*vec3(0.34,0.62,1.10)*smoothstep(0.60, 0.92, edge)*(1. - side*(1. - 0.6*ink*(1. - head)))*smoothstep(-0.5, 0.3, u)*fur; }
    if (isLock > 0.5) { float across = dot(T, normalize(L + V)); col += (D*0.6 + mix(0.14, 0.03, ink))*mix(vec3(1.,0.94,0.82), mix(vec3(0.60,0.72,1.12), vec3(0.86,0.88,0.96), ink), cool)*pow(max(1. - across*across, 0.), mix(14., 40., soaked))*smoothstep(0.1, 0.7, dot(G, L))*shadow*isLock*mix(0.10, 0.6, soaked); }
    float ring = dot(G, normalize(up + V*0.45)) - 0.80 + (own*0.04 + grp*0.06 + tone*0.03 + (along - 0.4)*0.10)*isLock + CURL*tone*0.16*(1. - isLock); // CURL: 1 on the painted curls of a doodle
    col += (D*1.3 + mix(0.34, 0.20, ink))*mix(vec3(1.,0.93,0.76), mix(mix(vec3(0.66,0.74,1.10), vec3(0.86,0.87,0.95), ink), vec3(1.0,0.91,0.80), SLEEK), cool)*fur*(1. - calm)*(isCard > 0.5 ? 0.35*isLock : 0.25)*smoothstep(0.110, mix(0.035, -0.010, ink), abs(ring))*mix(0.22, 1., sun); // sheen: one band round the body, broken by the locks, like the ring of light on drawn hair
    if (soaked > 0.) col += (0.10 + D*0.5)*vec3(0.9,0.95,1.)*soaked*fur*(0.9*shadow*smoothstep(0.95, 1.01, dot(G, normalize(L + V)) + 0.10*tone) + 0.35*smoothstep(0.80, 0.94, dot(G, normalize(up + V*0.6)) + 0.26*tone)); // wet hair lies in points, and each has a line of sheen: from the sun, and a soft one from the sky
    if (fur < 0.5) { vec3 F = normalize(vNormal), M = reflect(-V, F); float wetLook = gloss*(0.02 + 0.09*pow(1. - max(dot(F, V), 0.), 3.)); // nose: sky in the leather, and the sun as one spot
      col += wetLook*vec3(0.42,0.66,1.)*smoothstep(-0.1, 0.7, dot(M, up)) + gloss*vec3(0.15,0.145,0.14)*smoothstep(0.93, 0.995, dot(M, L)); }
    reflectedLight.directDiffuse = col*mix(sunC, vec3(dot(sunC, vec3(0.33))), 0.60); reflectedLight.indirectDiffuse = vec3(0.); }
  #endif`;
function furMaterial({ map, hair, tufts, warm, cream, model }, coat, wet, go, gaze, shut) {
  const mat = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWet = wet; sh.uniforms.uTime = wind; sh.uniforms.uGo = go; sh.uniforms.uBob = go.bob; sh.uniforms.uGaze = gaze; sh.uniforms.uShut = shut; sh.uniforms.uWarm = { value: +(warm || 0) }; sh.uniforms.uCream = { value: cream ? 1 : 0 }; sh.uniforms.uHead = { value: model.head }; sh.uniforms.uHair = { value: hair }; sh.uniforms.uTuft = { value: tufts }; sh.uniforms.uWetY = WET;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color; attribute vec2 uv1; varying vec4 vCol; varying vec3 vTuft; varying vec4 vFace; varying float vSink, vNook; uniform vec4 uHead; uniform float uWet, uTime, uGo, uBob, uWetY;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vCol = color; vTuft = vec3(uv1, clamp(uWet*1.7 - smoothstep(-0.55, 0.20, position.y)*0.7, 0., 1.)); // water climbs from the legs
        { float k = color.a < 0.9 ? 1. - 2.*color.a : 0.7*(1. - color.a)/0.09, t = uTime*2.3 - dot(position, vec3(2., 3., 6.)); k *= k*(uv1.y < 0.5 ? 0.12 : 0.5)*(1. - 0.7*vTuft.z)*mix(1., 0.35, smoothstep(-0.42, -0.52, position.z)); // the tips move, the roots hold
          transformed += k*(vec3(sin(t) + 0.4*sin(t*2.7), 0.3*sin(t*1.7 + 1.), 0.)*(0.013 + 0.010*uGo) + vec3(0., 0.25 + 0.35*sin(uTime*13. - position.z*9.), -1.)*0.032*uGo + vec3(0., 0.10, -0.03)*uBob)
            - normal*max(0.5 - color.a, 0.)*vTuft.z*0.016; } // a breeze, the wind of running, and water that makes hair cling
        vFace = vec4(normalMatrix*(skinMatrix*vec4(normalize((position - uHead.xyz)*vec3(1., 1., 0.8)), 0.)).xyz, 1. - smoothstep(2.7*uHead.w, 3.5*uHead.w, distance(position, uHead.xyz)));
        { float leg = 1. - smoothstep(-0.32, -0.13, position.y), mid = position.x*sign(normal.x)*step(0.02, abs(position.x)) < 0. ? abs(normal.x) : 0., away = -sign(position.x)*normalize(normalMatrix*skinMatrix[0].xyz).z; // vNook: where the body keeps the sky out, whatever the sun does: the legs on the far side, between the legs, the belly, behind the ears
          vNook = clamp(max(leg*smoothstep(0.25, 0.75, away), max(leg*0.75*smoothstep(0.25, 0.8, mid), 0.8*smoothstep(0.35, 0.95, -normal.y)*(1. - smoothstep(-0.10, 0.10, position.y))*(1. - leg*0.6))), 0., 1.)*(1. - vFace.w) + 0.7*vFace.w*smoothstep(0.1, 0.7, -normal.z)*(1. - smoothstep(-0.02, 0.06, position.y - uHead.y)); }`);
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vSink = uWetY - (modelMatrix*vec4(transformed, 1.)).y; // how far under water
        if (vSink > 0.) { mvPosition.x += sin(vSink*21. + uTime*2.2)*0.014*min(vSink*6., 1.); gl_Position = projectionMatrix*mvPosition; } // the surface bends what is below
        if (uv.y < 0.1 && uv.x < 0.81 && (uv.x > 0.63 || uv.y < 0.044 || (uv.x > 0.415 && uv.x < 0.455))) { vec4 q = projectionMatrix*(mvPosition + vec4(0., 0., 0.045, 0.)); gl_Position.z = q.z/q.w*gl_Position.w; } // straps win over the hair that lies on them
        if (color.a < 0.9 && uv1.y < 0.5 && modelViewMatrix[3].z < -4.) gl_Position = vec4(0., 0., 2., 1.); // the fine short hairs are thinner than a pixel from here on`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vCol; varying vec3 vTuft; varying vec4 vFace; varying float vSink, vNook; uniform float uWarm, uCream; uniform sampler2D uHair, uTuft; uniform vec2 uGaze; uniform float uShut;\nfloat step3(float x, float far) { return mix(0.55*smoothstep(0.16, 0.32, x) + 0.45*smoothstep(0.58, 0.74, x), smoothstep(0., 1., x), far); } // root, coat, lit tip: the three tones of a drawn lock; from far away they run together, or they flicker\n#define CURL ' + (coat === 'wool' ? '1.' : '0.') + '\n#define SOFT ' + (coat === 'wool' ? '1.' : coat === 'short' ? '0.' : '(0.6*uWarm)') + ' // how softly one tone runs into the next: most on curls, some on a honey coat\n#define SLEEK ' + (coat === 'short' ? '1.' : '0.'))
      .replace('#include <map_fragment>', `diffuseColor *= texture2D(map, vMapUv, ${coat === 'wool' ? '1.8' : '1.2'}*step(0.1, vMapUv.y)*smoothstep(0.0012, 0.0045, length(dFdx(vViewPosition)))); // the painted hairs melt into large shapes from play distance on, or they would scratch and flicker
        float isCard = step(vCol.a, 0.9), isLock = isCard*step(0.5, vTuft.y), fur = step(0.1, vMapUv.y), eye = step(vMapUv.y, 0.092)*step(0.815, vMapUv.x), gloss = step(vMapUv.y, 0.096)*step(vMapUv.x, 0.13)*step(0.048, vMapUv.y), along = 0., tone = 0., own = 0., grp = 0., soaked = vTuft.z; vec3 T = vec3(0.), round_ = vec3(0.); // round_: a lock is round, so each has its own light side and shade side
        if (vMapUv.x > 0.32 && vMapUv.x < 0.40 && vMapUv.y > 0.05 && vMapUv.y < 0.095) discard; // the lid of the old rig: here the eye itself is painted shut, from above, so nothing can show beside a lid
        if (eye > 0.5) { vec2 q = (vMapUv - vec2(vMapUv.x < 0.9075 ? 0.82 : 0.915, 0.01))/0.08; if (q.y < uShut*1.3 - 0.1) { eye = 0.; diffuseColor.rgb = texture2D(map, vec2(0.32, 0.05) + q*vec2(0.08, 0.045), -1.).rgb; } }
        vec2 dx = dFdx(vTuft.xy), dy = dFdy(vTuft.xy); vec3 px = dFdx(vViewPosition), py = dFdy(vViewPosition);
        float cool = 0.;
        if (isCard > 0.5) { vec4 t = texture2D(uTuft, vTuft.xy); float size = log2(max(length(dx), length(dy))*1024. + 1.);
          along = 1. - 2.*vCol.a; if (t.r < mix(0.50, mix(0.20, 0.38, isLock), clamp(size*0.35, 0., 1.)) + soaked*0.12*along + smoothstep(0.02, 0.10, vSink)*smoothstep(0.12, 0.42, along) + (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5)*0.07*clamp(size - 0.6, 0., 1.)) discard; // from far away a tuft keeps its body
          grp = vCol.g - 0.5; own = fract(sin(dot(floor(vMapUv*4096. + 0.5), vec2(12.9898, 78.233)))*43758.5453) - 0.5; tone = (t.g - 0.5)*2.*clamp(1.9 - size*0.2, 0.8, 1.5);
          float white = smoothstep(0.35, 0.7, diffuseColor.b)*(1. - 0.85*CURL); tone *= 1. - 0.45*white*isLock; // white locks lie in layers: cool shade at the root of each, quiet strands, a bright tip
          float far = smoothstep(0.0025, 0.0060, length(px)); vec3 h = px*dy.x - py*dx.x; T = normalize(h + 1e-6); round_ = normalize((py*dx.y - px*dy.y)*sign(dx.x*dy.y - dx.y*dy.x) + 1e-6)*(fract(vTuft.x*4.) - 0.5)*isLock*mix(1.2, 0.25, smoothstep(0.0012, 0.0040, length(px))); diffuseColor.rgb = texture2D(map, vMapUv, 3.).rgb*mix(vec3(1.), mix(mix(mix(mix(vec3(0.80,0.71,0.62), vec3(0.93,0.89,0.86), CURL*(1. - 0.8*vFace.w)), vec3(0.98), smoothstep(0.30, 0.05, (diffuseColor.r - diffuseColor.b)/max(diffuseColor.r, 1e-3))), mix(vec3(0.74,0.78,0.90), mix(vec3(0.98,0.955,0.93), vec3(0.80,0.79,0.88), CURL*vFace.w), smoothstep(0.05, 0.10, (diffuseColor.r - diffuseColor.b)/max(diffuseColor.r, 1e-3))), white), vec3(mix(1.12, 1.07, far)), mix(step3(along + 0.2*own, far), step3(along + 0.10*own + 0.35*grp - 0.08, far), white)), isLock)*(1. + (own*0.03 + grp*0.04*(1. - SOFT))*isLock); } // a lock takes the mean color of the coat round its root
        cool = (1. - uCream*smoothstep(0.10, 0.25, diffuseColor.r))*(1. - smoothstep(0.02, 0.18, (diffuseColor.r - diffuseColor.b)/max(diffuseColor.r, 1e-3))); // white, grey and black coats take blue where a red one takes honey
        if (isCard < 0.5) { tone = (texture2D(uHair, vMapUv).g - 0.5)*2.*fur; diffuseColor.rgb *= mix(vec3(1.), mix(vec3(0.93,0.88,0.81), vec3(0.80,0.84,0.95), cool), fur*vTuft.x); } // the dark honey layer between the locks
        tone *= 1. - mix(0.72, 0.40, CURL)*smoothstep(0.0012, 0.0040, length(px)); // from play distance on the coat is one light side, one shade side and a sheen, not strokes
        tone *= 1. - 0.75*smoothstep(0., 0.08, vSink); if (soaked > 0.) { float clump = smoothstep(-0.25, 0.35, tone); tone *= 1. - 0.6*soaked*(1. - isCard); diffuseColor.rgb *= mix(vec3(1.), mix(mix(mix(vec3(0.70,0.64,0.61), vec3(0.46,0.36,0.31), smoothstep(0.55, 0.78, (diffuseColor.r - diffuseColor.b)/max(diffuseColor.r, 1e-3))), vec3(0.50,0.54,0.64), cool), vec3(0.74,0.75,0.78), uCream)*mix(mix(mix(0.90, 0.72, CURL), 0.95, vFace.w), 1.06, clump), soaked*fur); } // wet: darker, and darkest between the clumps`)
      .replace('#include <lights_fragment_end>', FUR)
      .replace('#include <opaque_fragment>', `vec2 tile = vec2(vMapUv.x < 0.9075 ? 0.82 : 0.915, 0.01); // the painted iris slides in its opening (0.0209: under a third of its width on the map), and never past its own tile, or the lid line takes the color of the harness
        vec3 ball = texture2D(map, mix(vMapUv, clamp(vMapUv - uGaze*vec2(0.0209, -0.0209), tile + 0.003, tile + 0.077), eye)).rgb;
        if (eye > 0.5) { vec2 q = (vMapUv - vec2(vMapUv.x < 0.9075 ? 0.86 : 0.955, 0.05))*vec2(28.7, -28.7); // drawn light that stays with the eye: a corner of white, sky under the lid, a glow across from the sun
          ball = mix(ball, vec3(0.34,0.27,0.25)*(0.75 - 0.35*q.y), 0.7*smoothstep(0.98, 1.12, length(q - uGaze*0.6))*smoothstep(0.05, 0.18, length(uGaze))*(1. - smoothstep(0.88, 1.0, length(q))));
          ball += vec3(0.022,0.034,0.050)*smoothstep(0.55, 0.1, length((q - vec2(0.18, 0.46))*vec2(0.8, 1.7))) + ball*0.28*smoothstep(0.55, 0.05, length(q - vec2(0.30, -0.42))); }
        outgoingLight = mix(outgoingLight, ball*0.95, eye);
        { outgoingLight = mix(outgoingLight, outgoingLight*mix(vec3(1.36, 1.06, 0.74), vec3(1.16, 1.04, 0.94), max(cool, uCream)), smoothstep(-0.01, 0.05, vSink)); // the water drawn over it drinks the red and adds its own blue: give that back first, so the coat keeps its color with a light tint
          outgoingLight += vec3(0.12, 0.19, 0.21)*smoothstep(0.016, 0.004, abs(vSink + 0.006 + 0.008*sin(vViewPosition.x*31.))); } // and the water draws a bright line round it
        #include <opaque_fragment>
        gl_FragColor.a = isCard > 0.5 || soaked*fur > 0.4 ? 0.5 : fur > 0.5 ? 0.75 : 1.; // tells the final picture what is coat, and to draw no ink line round loose hair`);
  };
  mat.customProgramCacheKey = () => 'dogfur' + coat;
  return mat;
}
function material({ map, hair }, coat, wet, px) {
  const mat = new THREE.MeshLambertMaterial({ map });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWet = wet; sh.uniforms.uPx = px; sh.uniforms.uHair = { value: hair };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color; varying vec4 vCol; uniform float uWet, uPx;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvCol = color; if (color.a < 0.9) transformed -= normal*(0.5 - color.a)*${coat === 'wool' ? '0.008' : '0.026'}*smoothstep(1.2, 2.6, -(modelViewMatrix*vec4(position, 1.)).z*1.85/projectionMatrix[1][1]/uPx); /* far away, hairs thinner than a pixel lie down (1.85: mm per pixel on a 1080-line page) */${coat !== 'short' ? ' if (uv.y > 0.1) transformed -= normal*uWet*0.016*(1. - color.g);' : ''}`); // wet wool clings, but not on the face, or the eyes would stand off it; the painted tiles (eyes, nose, straps) lie in the top tenth of the map
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vCol; uniform float uWet, uPx; uniform sampler2D uHair;\n#define TUFT ${{ short: '0.28', long: '0.40', wool: '0.55' }[coat]}\n#define TONE ${{ short: '0.18', long: '0.30', wool: '0.60' }[coat]}\n#define PEN ${coat === 'wool' ? '0.6' : '1.'}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float coat = step(0.1, vMapUv.y), eye = step(vMapUv.y, 0.092)*step(0.815, vMapUv.x), ink = 1. - smoothstep(0.03, 0.12, dot(diffuseColor.rgb, vec3(0.33)));
        vec3 hair = mix(vec3(0.5, 0.5, 1.), texture2D(uHair, vMapUv).rgb, coat); // tufts, pen strokes, occlusion
        float loose = vCol.a < 0.9 ? 1. - 2.*vCol.a : -1.; if (loose >= 0.) { hair = vec3(0.45 + 0.35*loose, 0.5, 1.); diffuseColor.rgb *= mix(0.84, 1.02, loose); } // hair that stands off the coat: its own color, a little deeper at the root
        vec3 gloss = vec3(0.075,0.082,0.105)*ink, rimLight = mix(vec3(0.06,0.055,0.045), vec3(0.10,0.105,0.12), ink); // ink: how black the coat is here
        diffuseColor.rgb *= 1. - uWet*0.32*coat;`)
      .replace('#include <lights_fragment_end>', LIGHT)
      .replace('#include <opaque_fragment>', `float ndv = dot(normalize(vNormal), normalize(vViewPosition)), line = ndv < 0. ? 0.12 : 1. - smoothstep(0.4, 1.4, ndv/max(fwidth(ndv), 1e-4)/uPx); // a thin line in the coat's own dark
        outgoingLight = mix(outgoingLight, outgoingLight*vec3(0.50,0.42,0.50), line*0.6*step(0.9, vCol.a)); outgoingLight = mix(outgoingLight, texture2D(map, vMapUv).rgb*0.95, eye); // eyes are drawn, not lit
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'dog' + coat;
  return mat;
}

// soft blue shade under each paw: four small quads laid on the ground
const SHADE = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  vertexShader: 'attribute vec3 at; varying vec3 vAt; void main(){ vAt = at; gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.); }',
  fragmentShader: 'varying vec3 vAt; void main(){ float r = length(vAt.xy); gl_FragColor = vec4(0.03, 0.06, 0.20, vAt.z*0.62*smoothstep(1., 0.15, r)); }' });
function contact() {
  const geo = new THREE.BufferGeometry(), c = []; for (let i = 0; i < 4; i++) c.push(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0);
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(48), 3)); geo.setAttribute('at', new THREE.Float32BufferAttribute(c, 3)); geo.setIndex([0, 1, 2, 3].flatMap((i) => [0, 2, 1, 0, 3, 2].map((k) => k + i * 4)));
  const m = new THREE.Mesh(geo, SHADE); m.frustumCulled = false; return m;
}

// Every breed has its own skeleton, and the model knows it: move the joints of dog.js, and the spots where the paws stand, to the bones of the model.
function fit(bones, J, legs) {
  const B = Object.fromEntries(bones.map((b) => [b.name, b.at])), put = (o, name, from) => o.position.subVectors(B[name], from);
  J.head.scale.setScalar(1); put(J.neck, 'neck', B.body); put(J.head.parent, 'head', B.neck); put(J.jaw, 'jaw', B.head); put(J.tongue, 'tongue', B.jaw);
  for (const i of [0, 1]) { put(J['ear' + i], 'ear' + i, B.head); const eye = J['lid' + i].parent; put(eye, 'lid' + i, B.head); eye.rotation.y = 0; eye.scale.setScalar(1); }
  J.tail0.parent.position.copy(B.tail0);
  legs.forEach((l, i) => { const paw = B[(l.front ? 'fp' : 'hp') + i]; l.hip.position.x = paw.x; l.hip.position.z = paw.z; });
}

const at = new THREE.Vector3(), eyeAt = new THREE.Vector3(), buf3 = new THREE.Vector3(), buf = new THREE.Vector2();
/** joints: { name: Object3D } of the rig in its bind pose, with inv = { name: Matrix4 } taken then. Legs' own joints are made here. */
export function wear(skin, { rig, group, joints, inv, legs, flop, gear, coat, S, segLen, pawR, gait }) {
  const { geo, bones } = skin.model, near = skin.model.near[gear], far = skin.model.far[gear], wet = { value: 0 }, px = { value: 1 }, go = { value: 0, bob: { value: 0 } }, gaze = { value: new THREE.Vector2() }, shut = { value: 0 }, J = { ...joints };
  fit(bones, J, legs);
  const inverses = bones.map((b) => {
    if (!J[b.name]) { const o = (J[b.name] = new THREE.Object3D()); o.name = b.name; o.position.copy(b.at); rig.add(o); }
    const m = b.name.startsWith('tail') ? new THREE.Matrix4().extractRotation(inv[b.name]).invert() : new THREE.Matrix4(); // only the tail is bent in the pose the model was made in
    return m.setPosition(b.at).invert();
  });
  const mesh = new THREE.SkinnedMesh(geo, skin.tufts ? furMaterial(skin, coat, wet, go, gaze, shut) : material(skin, coat, wet, px)); mesh.name = 'dog'; mesh.castShadow = mesh.receiveShadow = true;
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.1, 0.1), 1.3);
  rig.add(mesh); mesh.updateWorldMatrix(true, false); mesh.bind(new THREE.Skeleton(bones.map((b) => J[b.name]), inverses), new THREE.Matrix4());
  const thin = { value: 0 }, W = skin.model.whisk, hairs = W && new THREE.SkinnedMesh(W.geo, whiskerMaterial(skin.map, thin));
  if (W) {
    hairs.frustumCulled = false; rig.add(hairs); hairs.bind(mesh.skeleton, new THREE.Matrix4());
    hairs.onBeforeRender = (r, s, camera) => { // thin: how wide a pixel is here
      eyeAt.setFromMatrixPosition(camera.matrixWorld); at.setFromMatrixPosition(head.matrixWorld);
      thin.value = eyeAt.distanceTo(at) * 2 / (camera.projectionMatrix.elements[5] * r.getDrawingBufferSize(buf).y * S);
      W.geo.setDrawRange(0, thin.value > 0.004 ? 0 : thin.value > 0.0012 ? W.few : W.many);
    };
  }
  const range = (r) => geo.setDrawRange(r[0], r[1]);
  mesh.onBeforeShadow = () => range(far);
  mesh.onBeforeRender = (r, s, camera) => { // the mirror's camera looks up from under the water
    px.value = r.getDrawingBufferSize(buf).y / 1080; at.setFromMatrixPosition(mesh.matrixWorld); eyeAt.setFromMatrixPosition(camera.matrixWorld);
    mesh.skeleton.update(); // three.js may have marked it done in the last frame's shadow pass, and the skin would trail its joints
    if (eyeAt.y >= at.y - 0.4) lens.copy(eyeAt);
    range(eyeAt.y < at.y - 0.4 || eyeAt.distanceTo(at) > NEAR ? far : near);
  };
  const flag = new THREE.Object3D(); flag.userData.fur = {}; rig.add(flag); // tells mirror.js that this body belongs in the reflection
  const blobs = contact(), quad = blobs.geometry.attributes; group.add(blobs);

  const chains = legs.map((l, i) => {
    const [A, B, C, D] = (l.front ? ['fu', 'fl', 'fm', 'fp'] : ['hu', 'hl', 'hm', 'hp']).map((n) => J[n + i]), ang = (p, q) => Math.atan2(p.position.z - q.position.z, p.position.y - q.position.y); // 0 = straight down, + = back
    const len = (p, q) => Math.hypot(p.position.y - q.position.y, p.position.z - q.position.z);
    return { l, A, B, C, D, a0: ang(A, B), b0: ang(B, C), l1: len(A, B), l2: len(B, C), cy: C.position.y - D.position.y, cz: C.position.z - D.position.z, at: [A, B, C, D].map((o) => o.position.clone()), home: D.position.z, soleH: 0.045 };
  });
  const { clamp, lerp } = THREE.MathUtils;
  const { pelvis, chest, neck, head } = J, tails = Object.keys(J).filter((n) => n.startsWith('tail')).sort().map((n) => J[n]), tail = tails[0].parent, tailAt = tail.position.clone().sub(pelvis.position), low = tail.rotation.x < 0, bend = tails.map((o) => o.rotation.x), lag = tails.map(() => [0, 0]);
  const inverse = new THREE.Matrix4(), v = new THREE.Vector3(), hipAt = pelvis.position.clone(), sprung = (st, goal, dt, w) => { st.v += (w * w * (goal - st.x) - 0.6 * w * st.v) * dt; return (st.x += st.v * dt); }; // overshoots once or twice, like an ear
  const tailUp = { x: 0, v: 0 }, coatUp = { x: 0, v: 0 }, tailSide = { x: 0, v: 0 }, earUp = { x: 0, v: 0 }, look = { x: 0, y: 0, toX: 0, toY: 0, t: 0, at: null, jit: 0, jx: 0, jy: 0 }, eyeMid = J.lid0.parent.position.clone().setX(0);
  const spot = new THREE.Vector3(), aim = { x: 0, y: 0 }, toward = (p) => { head.worldToLocal(spot.copy(p)).sub(eyeMid); aim.y = Math.atan2(spot.x, spot.z); aim.x = -Math.atan2(spot.y, Math.hypot(spot.x, spot.z)); return spot.length(); }; // turn from where the head points now, + = left and down
  pack.add(head);
  function choose() { // the camera when it is near, else another dog, else somewhere ahead
    look.t = 1.2 + Math.random() * 3; look.at = null; const sees = (p, far) => { const d = toward(p); return d < far && Math.abs(look.y + aim.y) < 1.25; };
    if (Math.random() < 0.6 && sees(lens, 6)) look.at = lens;
    else if (Math.random() < 0.6) for (const o of pack) if (o !== head && sees(buf3.setFromMatrixPosition(o.matrixWorld), 4)) { look.at = o; break; }
    look.toY = (Math.random() - 0.5) * 1.1; look.toX = (Math.random() - 0.55) * 0.2;
  }
  let clock = Math.random() * 9, headY = null, rumpY = 0, slope = 0;

  // trunk, neck, tail and ears follow the steps; added to what dog.js has set this frame
  function follow(dt, swim, sit, lie, sniff) {
    const m = gait.spine, land = 1 - swim, up = land * (1 - Math.min(1, sit + lie)), calm = 1 - m.run * 0.65, still = land * (1 - m.go) * (1 - sniff);
    clock += dt; go.value += (land*(0.35*m.go + 0.65*m.run) - go.value)*(1 - Math.exp(-dt*4));
    pelvis.rotation.set(m.flex, m.yaw * 1.3 - m.turn * 0.7, m.roll * 1.5); pelvis.updateMatrix();
    chest.scale.setScalar(1 + 0.012 * Math.sin(clock * 2.6) * land);
    shut.value = J.lid0.scale.x; // dog.js opens and shuts the lids by their size
    // gaze: the eyes jump to a thing, the head follows part of the way, and the eyes stay on it while the head moves
    if ((look.t -= dt) < 0) choose();
    if ((look.jit -= dt) < 0) { look.jit = 0.3 + Math.random() * 0.9; look.jx = (Math.random() - 0.5) * 0.08; look.jy = (Math.random() - 0.5) * 0.05; }
    const goal = api.watch || look.at; if (goal) toward(goal.isVector3 ? goal : buf3.setFromMatrixPosition(goal.matrixWorld)); else { aim.y = look.toY * (1 - 0.6 * m.go) + m.turn * 0.6 - look.y; aim.x = look.toX - look.x; }
    if (goal && Math.abs(look.y + aim.y) > 1.4) { aim.x = aim.y = 0; look.at = null; } // behind its back
    const follows = Math.max(still, 0.3 * land * (1 - sniff)), ease = 1 - Math.exp(-dt * 4), quick = 1 - Math.exp(-dt * 38), awake = 1 - sniff;
    look.y += (clamp((look.y + aim.y) * 0.65, -0.6, 0.6) * follows - look.y) * ease; look.x += (clamp((look.x + aim.x) * 0.6, -0.3, 0.25) * follows - look.x) * ease;
    gaze.value.x += (clamp(aim.y * 0.6 + look.jx, -0.30, 0.30) * awake - gaze.value.x) * quick; gaze.value.y += (clamp(-aim.x * 0.6 + look.jy, -0.18, 0.16) * awake - gaze.value.y) * quick;
    const bow = land * (1 - sniff) * (0.07 + 0.17 * m.go) * up * (low ? 1 : 0.4); neck.rotation.x += m.nod * 1.5 + bow; neck.rotation.y = m.turn * 0.75 + look.y * 0.4 - m.yaw * 0.3; // the head turns first
    head.rotation.x += look.x - m.nod * 0.6 - bow * 0.85; // on the move the head goes in line with the back
    head.rotation.y = m.turn * 0.4 + look.y * 0.6; head.rotation.z = -look.y * 0.15;

    const y = group.position.y + rig.position.y, tip = Math.sin(rig.rotation.x) * 0.55 * S, hY = y - tip, rY = y + tip + Math.sin(m.flex) * 0.2 * S;
    if (headY === null) { headY = hY; rumpY = rY; }
    const per = land / Math.max(dt, 1e-3), rate = clamp((rY - rumpY) * per, -4, 4); slope += (rate - slope) * (1 - Math.exp(-dt * 3)); // the steady part is the hill the dog walks on, not a bounce
    const vHead = clamp((hY - headY) * per - slope, -1.5, 1.5), vRump = clamp(rate - slope, -1.5, 1.5); headY = hY; rumpY = rY;
    const step = Math.min(dt, 0.033), lift = low ? 0.012 : 0.05; // a long tail hangs, so that the player behind it sees its whole length; held level it points at the lens and shortens to a stump. In the run it streams about 30 degrees below level
    tail.position.copy(tailAt).applyMatrix4(pelvis.matrix); tail.rotation.x += m.flex * (low ? 0.2 : 0.7); tail.rotation.y = tail.rotation.y * calm + pelvis.rotation.y;
    lag[0][0] = sprung(tailUp, (m.run * lift - vRump * (low ? 0.10 : 0.17)) * up, step, 13); lag[0][1] = sprung(tailSide, -m.turn * 0.5, step, 9);
    if (low) lag[0][0] = Math.max(lag[0][0], -0.012); // pushed down it would hang at the hocks
    tails.forEach((o, i) => { // each piece follows the one before it a moment later
      if (i) { const k = 1 - Math.exp(-dt * 20); lag[i][0] += (lag[i - 1][0] - lag[i][0]) * k; lag[i][1] += (lag[i - 1][1] - lag[i][1]) * k; }
      o.rotation.x = bend[i] + lag[i][0]; o.rotation.y = (i ? o.rotation.y * calm : 0) + lag[i][1];
    });
    go.bob.value = clamp(sprung(coatUp, -vHead * 0.8 * land, step, 17), -1, 1); // the long hair of chest and flanks is thrown up as the dog comes down
    const fly = clamp(sprung(earUp, (m.run * 0.12 - vHead * 0.62) * land, step, 15), -0.3, 0.8);
    [J.ear0, J.ear1].forEach((e, i) => { const side = i ? 1 : -1; // hanging ears fly out and stream back; upright ears fold back
      if (flop) { e.rotation.z += side * fly; e.rotation.x += m.run * 0.35 * land + fly * 0.3; } else e.rotation.x -= m.run * 0.42 * land + fly * 0.6;
    });
  }

  function update({ dt, swim, sit, lie, sniff, ground }) {
    follow(dt, swim, sit, lie, sniff);
    if (gait.weight > 0.01) { rig.updateWorldMatrix(true, false); inverse.copy(rig.matrixWorld).invert(); }
    const roll = Math.sin(rig.rotation.z), r = rig.rotation.x, cr = Math.cos(r), sr = Math.sin(r), yaw = group.rotation.y, sy = Math.sin(yaw), cy = Math.cos(yaw), g = group.position, posed = Math.min(1, sit + lie);
    chains.forEach((c, i) => {
      const { l } = c, a = l.hip.rotation.x, b = a + l.knee.rotation.x; let x = l.hip.position.x;
      let y = l.hip.position.y - Math.cos(a) * segLen - Math.cos(b) * (segLen + pawR), z = l.hip.position.z - Math.sin(a) * segLen - Math.sin(b) * (segLen + pawR);
      if (gait.weight > 0.01) { // the two-bone leg may fall short of the planted paw: put the paw where it belongs, sideways too
        v.copy(l.foot).applyMatrix4(inverse); const w = gait.weight; x += (v.x - l.fk.x) * w; y += (v.y - l.fk.y) * w; z += (v.z - l.fk.z) * w;
      }
      const dx = x - l.hip.position.x, tilt = x * roll; // tilt: a leaning trunk moves the ground up or down under this leg
      let slope = 0, lift = 0, floorY = 0, zf = 0;
      if (swim < 1) {
        const floor = (zz) => ground(g.x + cy * x * S + sy * zz, g.z - sy * x * S + cy * zz) - g.y - rig.position.y; // height under the paw, from the rig's origin
        if (posed > 0.01) { // sitting and lying: put the paws on the ground, hind feet tucked beside the belly
          const zz = (l.front ? lerp(0.27, 0.67, lie) : lerp(-0.02, 0.04, lie)) * S, h = floor(zz) / S, w = zz / S;
          y = lerp(y, cr * h + sr * w - tilt, posed); z = lerp(z, cr * w - sr * h, posed);
        }
        const zw = ((y + tilt) * sr + z * cr) * S, h = floor(zw); slope = Math.atan2(floor(zw - 0.08) - floor(zw + 0.08), 0.16);
        lift = clamp((((y + tilt) * cr - z * sr) * S - h) / 0.13, 0, 1); floorY = h + g.y + rig.position.y; zf = zw + 0.02;
      }
      const flat = slope - r, back = l.hip.position.z - z, k = lift * (1 - posed);
      const toe = lerp(flat + k * (l.front ? 0.9 : 0.6), b * 0.7 + 0.5, swim); let heel = lerp(flat + back * (l.front ? 0.7 : 1.1) * (1 - posed) + k * (l.front ? 1.1 : 0.45) + posed * (l.front ? lie * 0.9 : -1.2), b * 0.7 + 0.25, swim);
      let dy = y + c.soleH * Math.cos(toe), dz = z + c.soleH * Math.sin(toe); const ch = Math.cos(heel), sh = Math.sin(heel);
      let wy = dy + c.cy * ch - c.cz * sh, wz = dz + c.cy * sh + c.cz * ch; // wrist or hock
      if (l.front) v.copy(c.at[0]); else v.copy(c.at[0]).sub(hipAt).applyMatrix4(pelvis.matrix); // the hips ride on the pelvis
      const side = v.x - c.at[0].x, ax = v.x; let ay = v.y, az = v.z + (l.front ? clamp((z - c.home) * 0.38, -0.08, 0.09) : 0); // the shoulder blade glides with the stride
      const most = (c.l1 + c.l2) * 0.995, off = () => Math.hypot(wy - ay, wz - az) - most;
      if (posed < 0.01 && off() > 0) { // the paw is out of reach: a leg never stretches
        const from = heel, to = from + Math.atan2(Math.sin(Math.atan2(az - dz, ay - dy) - Math.atan2(c.cz, c.cy) - from), Math.cos(Math.atan2(az - dz, ay - dy) - Math.atan2(c.cz, c.cy) - from));
        for (let k = 1; k <= 8 && off() > 0; k++) { heel = lerp(from, to, k / 8); wy = dy + c.cy * Math.cos(heel) - c.cz * Math.sin(heel); wz = dz + c.cy * Math.sin(heel) + c.cz * Math.cos(heel); } // first the heel comes up
        const far = Math.max(0, off()), pull = lerp(Math.max(0, far - 0.12), far, Math.min(1, lift * 4)) / (far + most), py = (wy - ay) * pull, pz = (wz - az) * pull; wy -= py; dy -= py; wz -= pz; dz -= pz; // then a paw in the air follows the leg, and one that hangs over a step too
        const give = Math.min(Math.max(0, off()), 0.12) / (off() + most); ay += (wy - ay) * give; az += (wz - az) * give; // and over a planted one the shoulder or hip gives
      }
      const ey = wy - ay, ez = wz - az, d = clamp(Math.hypot(ey, ez), Math.abs(c.l1 - c.l2) + 0.01, (c.l1 + c.l2) * 0.995);
      const alpha = Math.acos(clamp((c.l1 * c.l1 + d * d - c.l2 * c.l2) / (2 * c.l1 * d), -1, 1)), t1 = Math.atan2(-ez, -ey) + (l.front ? alpha : -alpha);
      const t2 = Math.atan2(az - Math.sin(t1) * c.l1 - wz, ay - Math.cos(t1) * c.l1 - wy);
      const lean = (dx - side) / (c.at[0].y - c.at[3].y); // legs reach sideways as one line from hip to paw
      c.A.position.set(ax, ay, az); c.A.rotation.z = c.B.rotation.z = lean;
      c.B.position.x = c.at[1].x + side + lean * (c.at[0].y - c.at[1].y); c.C.position.x = c.at[2].x + side + lean * (c.at[0].y - c.at[2].y); c.D.position.x = c.at[3].x + dx;
       c.A.rotation.x = t1 - c.a0;
      c.B.position.y = wy + Math.cos(t2) * c.l2; c.B.position.z = wz + Math.sin(t2) * c.l2; c.B.rotation.x = t2 - c.b0; // measured from the paw, so a stretched leg gives at the elbow and never slides on the ground
      c.C.position.y = wy; c.C.position.z = wz; c.C.rotation.x = heel;
      c.D.position.y = dy; c.D.position.z = dz; c.D.rotation.x = toe;
      const out = l.hip.rotation.z; // a leg lifted sideways: the whole chain turns about the hip
      if (out || c.out) for (const j of [c.A, c.B, c.C, c.D]) {
        const X = j.position.x - ax, Y = j.position.y - ay, co = Math.cos(out), si = Math.sin(out);
        j.rotation.order = 'ZYX'; j.rotation.z = (j === c.A || j === c.B ? lean : 0) + out; j.position.x = ax + X * co - Y * si; j.position.y = ay + X * si + Y * co;
      }
      c.out = out;
      for (let k = 0; k < 4; k++) { // world coordinates: the quad lies along the slope
        const v = i * 4 + k, u = quad.at.getX(v) * 0.105 * S, w = quad.at.getY(v) * 0.135 * S, X = x * S + u, Z = zf + w;
        quad.position.setXYZ(v, g.x + cy * X + sy * Z, floorY - Math.tan(slope) * w + 0.012, g.z - sy * X + cy * Z); quad.at.setZ(v, (1 - lift) * (1 - swim));
      }
    });
    quad.position.needsUpdate = quad.at.needsUpdate = true;
  }
  const api = { mesh, update, wet, watch: null, clip: skin.model.clip[gear], dispose() { pack.delete(head); mesh.skeleton.dispose(); mesh.material.dispose(); hairs?.material.dispose(); } }; // watch: a point that holds its eyes, such as a flying ball
  return api;
}
