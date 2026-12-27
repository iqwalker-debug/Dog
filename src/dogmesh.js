// Summer dogs modelled, groomed and painted in Blender (tools/blender/dogs.py): one skinned mesh, one draw call.
// dog.js keeps its rig, gait and poses; here the skin follows those joints, and each leg gets real anatomy
// (shoulder, elbow, wrist, toes; hip, knee, hock, toes) solved from where the gait put the paw.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SUMMER } from './cinema.js';
import { BREEDS } from './breeds.js';

const NEAR = 9; // metres: the full mesh inside, the light one beyond, in shadows and in the mirror
export const NECK_BASE = [0, 0.12, 0.42]; // same as JOINT['neck'] in dogs.py
export const isBaked = (key) => SUMMER && !!BREEDS[key].model; // a breed's own block in breeds.js names its model

const models = {}, skins = {};
const url = (p) => import.meta.env.BASE_URL + p;
const model = (name) => (models[name] ??= new GLTFLoader().loadAsync(url(`models/dog-${name}.glb`)).then((g) => {
  g.scene.updateMatrixWorld(true);
  const by = {}; g.scene.traverse((o) => { if (o.isSkinnedMesh) by[o.name] = o; });
  // one index holds every version side by side, so a collar, a bare neck or a harness, near or far, is one range of it
  const names = ['collar', 'body', 'gear', 'collarFar', 'bodyFar', 'gearFar'].filter((n) => by[n]), parts = names.map((n) => by[n].geometry), geo = mergeGeometries(parts), span = {};
  let at = 0; names.forEach((n, i) => { span[n] = [at, parts[i].index.count]; at += parts[i].index.count; });
  const range = (far) => { const body = span['body' + far]; return { undefined: body, collar: span['collar' + far] ? [span['collar' + far][0], span['collar' + far][1] + body[1]] : body, harness: span['gear' + far] ? [body[0], body[1] + span['gear' + far][1]] : body }; };
  const bones = by.body.skeleton.bones.map((b) => ({ name: b.name, at: b.getWorldPosition(new THREE.Vector3()) }));
  const clip = {}; g.scene.traverse((o) => { clip.harness ??= o.userData.clip; clip.collar ??= o.userData.clipCollar; });
  return { geo, bones, clip, near: range(''), far: range('Far') };
}));
const texture = (p, srgb) => new THREE.TextureLoader().loadAsync(url(p)).then((t) => { t.flipY = false; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; });

/** Calls ready(skin) at once when the files are there already, else when they arrive; fail() when they cannot be loaded. */
export function loadBaked(key, ready, fail) {
  if (skins[key]?.model) return ready(skins[key]);
  (skins[key + '…'] ??= Promise.all([model(BREEDS[key].model), texture(`bake/dog-${key}.webp`, true), texture(`bake/dog-${BREEDS[key].model}-n.webp`)])
    .then(([m, map, normalMap]) => (skins[key] = { model: m, map, normalMap }))).then(ready, (e) => { console.warn('dog model not loaded, using the built one', e); fail(); });
}

// Drawn light: smooth simple volumes in two clean groups, a warm sunlit one and a blue-violet shade. Inside each the coat is
// calm; the locks show where the two meet, so the border runs in tufts. A thin bright rim toward the sun, sky from above, grass from below.
const LIGHT = /* glsl */`
  #if NUM_DIR_LIGHTS > 0
  { vec3 sunC = directionalLights[0].color*RECIPROCAL_PI, L = directionalLights[0].direction, up = normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), V = normalize(vViewPosition), G = normalize(vNormal), D = diffuseColor.rgb;
    float shade = smoothstep(0.15, 0.8, dot(directLight.color, vec3(1.))/max(dot(directionalLights[0].color, vec3(1.)), 1e-3)), calm = vCol.g; // calm: the face, lit by its big shapes only
    vec3 n = normalize(mix(normal, G, max(calm*0.85, smoothN))); float u = dot(G, up), lock = (stroke - 0.5)*(1. - calm*0.75)*coat, soft = mix(0.07, 0.12, calm), g0 = dot(G, L);
    float nl = mix(g0, dot(n, L), 0.45) + lock*0.42 - (1. - vCol.r)*0.55, sun = smoothstep(-soft, soft, nl - 0.22)*shade;
    float turn = smoothstep(-0.7, 0.6, dot(n, normalize(up + V*0.35))), full = smoothstep(0.15, 0.95, nl); // a slow turn inside each group gives legs, chest and neck their volume
    float open = smoothstep(-0.09, 0.09, vCol.b - 0.78 + calm*0.34 + min(u, 0.)*mix(1.5, 0.7, calm) + max(u, 0.)*0.3 + lock*0.28), top = smoothstep(0.15, 0.55, u + lock*0.25); // second step of the shade: belly, inner legs, throat go deeper; the back takes the sky
    float pale = smoothstep(0.45, 0.85, dot(D, vec3(0.33)));
    vec3 dim = D*shadeTint*mix(0.76, 1.0, turn)*mix(vec3(1.), vec3(0.73,0.73,0.83), pale)*mix(vec3(0.60,0.60,0.74), vec3(1.), max(open, ink*0.6))*mix(vec3(0.60,0.62,0.80), vec3(1.), vCol.r) + D*vec3(0.05,0.13,0.24)*top*(1. - ink) + vec3(0.004,0.005,0.008) + ink*vec3(0.012,0.012,0.014);
    vec3 lit = D*mix(vec3(0.60,0.60,0.70), vec3(0.88,0.87,0.86), full)*mix(vec3(0.84,0.85,0.94), vec3(1.), smoothstep(-0.2, 0.5, u + lock*0.5)) + ink*vec3(0.010,0.010,0.011);
    vec3 col = mix(dim, lit, sun);
    float edge = sun*(1. - sun)*4.; col = mix(col, D*warmEdge, edge*0.22*coat*(1. - ink)); // light glows through the hair along the border
    col += (D*0.30 + 0.006)*vec3(0.36,0.58,1.)*saturate(u)*(1. - sun*0.8) + (D*0.24 + 0.002)*vec3(0.40,0.60,0.26)*saturate(-u);
    float band = dot(n, normalize(up*0.70 + L*0.55 + V*0.35)) + lock*0.12; // black coats mirror the sky in one soft sheen that slides with the view
    col += gloss*pow(smoothstep(0.0, 1.05, band), 2.)*mix(0.55, 1., shade)*coat*(1. + uWet);
    float fres = 1. - abs(dot(G, V)), side = smoothstep(-0.25, 0.45, dot(G, normalize(L - V*dot(L, V)))); col += (D*0.55 + rimLight)*vec3(1.2,1.04,0.80)*smoothstep(0.74, 0.90, fres + lock*0.16)*side*mix(0.45, 1., shade);
    reflectedLight.directDiffuse = col*mix(sunC, vec3(dot(sunC, vec3(0.33))), 0.55 + 0.45*ink); reflectedLight.indirectDiffuse = vec3(0.); }
  #endif`;
function material({ map, normalMap }, coat, wet, px) {
  const mat = new THREE.MeshLambertMaterial({ map, normalMap });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWet = wet; sh.uniforms.uPx = px;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color; varying vec3 vCol; uniform float uWet;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvCol = color.rgb;${coat !== 'short' ? ' if (uv.y > 0.1) transformed -= normal*uWet*0.016;' : ''}`); // wet wool clings; the painted tiles (eyes, nose, straps) lie in the top tenth of the map
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol; uniform float uWet, uPx;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float coat = step(0.1, vMapUv.y), eye = step(vMapUv.y, 0.092)*step(0.815, vMapUv.x), ink = 1. - smoothstep(0.03, 0.12, dot(diffuseColor.rgb, vec3(0.33))); const float smoothN = ${{ short: '0.', long: '0.3', wool: '0.2' }[coat]};
        vec3 gloss = mix(vec3(0.), vec3(0.085,0.086,0.094), ink), shadeTint = mix(vec3(0.42,0.47,0.76), vec3(0.66,0.66,0.76), ink), warmEdge = vec3(0.92,0.72,0.60), rimLight = mix(vec3(0.05,0.045,0.035), vec3(0.055,0.053,0.055), ink); // ink: how black the coat is here
        diffuseColor.rgb *= 1. - uWet*0.38*coat;`)
      .replace('#include <normal_fragment_maps>', 'vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz; float stroke = mapN.z; mapN.xy = (mapN.xy*2. - 1.)*(1. - uWet*0.4); mapN.z = sqrt(max(1. - dot(mapN.xy, mapN.xy), 0.04)); normal = normalize(tbn*mapN);')
      .replace('#include <lights_fragment_end>', LIGHT)
      .replace('#include <opaque_fragment>', `float ndv = dot(normalize(vNormal), normalize(vViewPosition)), line = 1. - smoothstep(0.4, 1.4, ndv/max(fwidth(ndv), 1e-4)/uPx); // hardly a line: the last pixel darkens a little in its own color
        outgoingLight = mix(outgoingLight, outgoingLight*vec3(0.66,0.60,0.74), line*0.5*(1. - vCol.g*0.6)); outgoingLight = mix(outgoingLight, texture2D(map, vMapUv).rgb*0.95, eye); // eyes are drawn, not lit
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

const at = new THREE.Vector3(), eyeAt = new THREE.Vector3(), buf = new THREE.Vector2();
/** joints: { name: Object3D } of the rig in its bind pose, with inv = { name: Matrix4 } taken then. Legs' own joints are made here. */
export function wear(skin, { rig, group, joints, inv, legs, gear, coat, S, segLen, pawR }) {
  const { geo, bones } = skin.model, near = skin.model.near[gear], far = skin.model.far[gear], wet = { value: 0 }, px = { value: 1 }, J = { ...joints };
  const inverses = bones.map((b) => {
    if (!J[b.name]) { const o = (J[b.name] = new THREE.Object3D()); o.position.copy(b.at); rig.add(o); return new THREE.Matrix4().makeTranslation(-b.at.x, -b.at.y, -b.at.z); }
    return inv[b.name];
  });
  const mesh = new THREE.SkinnedMesh(geo, material(skin, coat, wet, px)); mesh.name = 'dog'; mesh.castShadow = mesh.receiveShadow = true;
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.1, 0.1), 1.3);
  rig.add(mesh); mesh.updateWorldMatrix(true, false); mesh.bind(new THREE.Skeleton(bones.map((b) => J[b.name]), inverses), new THREE.Matrix4());
  const range = (r) => geo.setDrawRange(r[0], r[1]);
  mesh.onBeforeShadow = () => range(far);
  mesh.onBeforeRender = (r, s, camera) => { // the mirror's camera looks up from under the water
    px.value = r.getDrawingBufferSize(buf).y / 1080; at.setFromMatrixPosition(mesh.matrixWorld); eyeAt.setFromMatrixPosition(camera.matrixWorld);
    mesh.skeleton.update(); // three.js may have marked it done in the last frame's shadow pass, and the skin would trail its joints
    range(eyeAt.y < at.y - 0.4 || eyeAt.distanceTo(at) > NEAR ? far : near);
  };
  const flag = new THREE.Object3D(); flag.userData.fur = {}; rig.add(flag); // tells mirror.js that this body belongs in the reflection
  const blobs = contact(), quad = blobs.geometry.attributes; group.add(blobs);

  const chains = legs.map((l, i) => {
    const [A, B, C, D] = (l.front ? ['fu', 'fl', 'fm', 'fp'] : ['hu', 'hl', 'hm', 'hp']).map((n) => J[n + i]), ang = (p, q) => Math.atan2(p.position.z - q.position.z, p.position.y - q.position.y); // 0 = straight down, + = back
    const len = (p, q) => Math.hypot(p.position.y - q.position.y, p.position.z - q.position.z);
    return { l, A, B, C, D, a0: ang(A, B), b0: ang(B, C), l1: len(A, B), l2: len(B, C), ay: A.position.y, az: A.position.z, cy: C.position.y - D.position.y, cz: C.position.z - D.position.z, home: D.position.z, soleH: 0.045 };
  });
  const { clamp, lerp } = THREE.MathUtils;
  function update({ swim, sit, lie, ground }) {
    const r = rig.rotation.x, cr = Math.cos(r), sr = Math.sin(r), yaw = group.rotation.y, sy = Math.sin(yaw), cy = Math.cos(yaw), g = group.position, posed = Math.min(1, sit + lie);
    chains.forEach((c, i) => {
      const { l } = c, a = l.hip.rotation.x, b = a + l.knee.rotation.x, x = l.hip.position.x;
      let y = l.hip.position.y - Math.cos(a) * segLen - Math.cos(b) * (segLen + pawR), z = l.hip.position.z - Math.sin(a) * segLen - Math.sin(b) * (segLen + pawR);
      let slope = 0, lift = 0, floorY = 0, zf = 0;
      if (swim < 1) {
        const floor = (zz) => ground(g.x + cy * x * S + sy * zz, g.z - sy * x * S + cy * zz) - g.y - rig.position.y; // height under the paw, from the rig's origin
        if (posed > 0.01) { // sitting and lying: put the paws on the ground, hind feet tucked beside the belly
          const zz = (l.front ? lerp(0.36, 0.67, lie) : lerp(-0.02, 0.02, lie)) * S, h = floor(zz) / S, w = zz / S;
          y = lerp(y, cr * h + sr * w, posed); z = lerp(z, cr * w - sr * h, posed);
        }
        const zw = (y * sr + z * cr) * S, h = floor(zw); slope = Math.atan2(floor(zw - 0.08) - floor(zw + 0.08), 0.16);
        lift = clamp(((y * cr - z * sr) * S - h) / 0.13, 0, 1); floorY = h + g.y + rig.position.y; zf = zw + 0.02;
      }
      const flat = slope - r, back = l.hip.position.z - z, k = lift * (1 - posed);
      const toe = lerp(flat + k * (l.front ? 0.9 : 0.6), b * 0.7 + 0.5, swim), heel = lerp(flat + back * (l.front ? 0.7 : 1.1) * (1 - posed) + k * (l.front ? 1.1 : 0.45) + posed * (l.front ? lie * 0.9 : -0.95), b * 0.7 + 0.25, swim);
      const dy = y + c.soleH * Math.cos(toe), dz = z + c.soleH * Math.sin(toe), ch = Math.cos(heel), sh = Math.sin(heel);
      const wy = dy + c.cy * ch - c.cz * sh, wz = dz + c.cy * sh + c.cz * ch; // wrist or hock
      const ay = c.ay, az = c.az + (l.front ? clamp((z - c.home) * 0.25, -0.06, 0.07) : 0); // the shoulder blade glides with the stride
      const ey = wy - ay, ez = wz - az, d = clamp(Math.hypot(ey, ez), Math.abs(c.l1 - c.l2) + 0.01, (c.l1 + c.l2) * 0.995);
      const alpha = Math.acos(clamp((c.l1 * c.l1 + d * d - c.l2 * c.l2) / (2 * c.l1 * d), -1, 1)), t1 = Math.atan2(-ez, -ey) + (l.front ? alpha : -alpha);
      const t2 = Math.atan2(az - Math.sin(t1) * c.l1 - wz, ay - Math.cos(t1) * c.l1 - wy);
      c.A.position.set(c.A.position.x, ay, az); c.A.rotation.x = t1 - c.a0;
      c.B.position.y = wy + Math.cos(t2) * c.l2; c.B.position.z = wz + Math.sin(t2) * c.l2; c.B.rotation.x = t2 - c.b0; // measured from the paw, so a stretched leg gives at the elbow and never slides on the ground
      c.C.position.y = wy; c.C.position.z = wz; c.C.rotation.x = heel;
      c.D.position.y = dy; c.D.position.z = dz; c.D.rotation.x = toe;
      const out = l.hip.rotation.z; // a leg lifted sideways: the whole chain turns about the hip
      if (out || c.out) for (const j of [c.A, c.B, c.C, c.D]) {
        j.rotation.order = 'ZYX'; j.rotation.z = out; const hx = c.A.position.x, d = ay - j.position.y;
        if (j !== c.A) j.position.x = (j.userData.x ??= j.position.x) + Math.sin(out) * d; if (j !== c.A) j.position.y = ay - Math.cos(out) * d;
      }
      c.out = out;
      for (let k = 0; k < 4; k++) { // world coordinates: the quad lies along the slope
        const v = i * 4 + k, u = quad.at.getX(v) * 0.105 * S, w = quad.at.getY(v) * 0.135 * S, X = x * S + u, Z = zf + w;
        quad.position.setXYZ(v, g.x + cy * X + sy * Z, floorY - Math.tan(slope) * w + 0.012, g.z - sy * X + cy * Z); quad.at.setZ(v, (1 - lift) * (1 - swim));
      }
    });
    quad.position.needsUpdate = quad.at.needsUpdate = true;
  }
  return { mesh, update, wet, clip: skin.model.clip[gear], dispose() { mesh.skeleton.dispose(); mesh.material.dispose(); } };
}
