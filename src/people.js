// Summer people modelled and painted in Blender (tools/blender/people.py): one skinned mesh each, one small picture for all.
// The walk is built from where the feet stand: a planted foot keeps its place in the world, so it cannot slide.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SUN } from './cinema.js';

const { clamp, lerp, smoothstep } = THREE.MathUtils, url = (p) => import.meta.env.BASE_URL + p, clock = { value: 0 }, px = { value: 1 }, dot = { value: 1 }, buf = new THREE.Vector2();
let files;
const load = () => (files ??= Promise.all([new GLTFLoader().loadAsync(url('models/people.glb')), new THREE.TextureLoader().loadAsync(url('bake/people.webp'))]).then(([g, map]) => {
  map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; g.scene.updateMatrixWorld(true);
  const by = {}; g.scene.traverse((o) => { if (o.isSkinnedMesh) by[o.name] = o; });
  return { map, by };
}));

const SWAY = /* glsl */`attribute vec4 color; float under(){ return 0.10*step(0.5, color.b)*step(color.a, 0.05)*smoothstep(0.34, 0.44, position.y)*step(position.y, 0.72); } /* knee and thigh are drawn as if 10 cm further back: never through a skirt */ uniform float uTime; varying vec4 vCol; varying vec3 vRest; varying vec2 vLock;
  uniform vec2 uGrip; vec3 grasp(vec3 p){ // the fingers bend round what the hand holds (a circle of 34 mm at a full grip)
    vec3 X = vec3(0.814, 0.581, 0.), D = vec3(0.581, -0.814, 0.), q = vec3(abs(p.x), p.y, p.z) - vec3(0.4185, 0.953, -0.018); float s = dot(q, D) - 0.076, k = 29.*(p.x < 0. ? uGrip.x : uGrip.y); if (abs(p.x) < 0.3 || p.y > 1. || s < 0. || k < 0.5) return p;
    float x = dot(q, X), a = s*k; vec2 c = vec2(sin(a), cos(a)); q = D*(0.076 + c.x*(1./k + x)) + X*((1./k + x)*c.y - 1./k) + vec3(0., 0., q.z); return vec3(0.4185, 0.953, -0.018)*vec3(sign(p.x), 1., 1.) + q*vec3(sign(p.x), 1., 1.); }
  vec3 sway(vec3 p){ float a = atan(p.x, p.z); return p + vec3(sin(a), 0.15, cos(a))*color.g*( // out from the middle, not along the normal: thin tips and both sides of a cloth stay together
    0.016*sin(uTime*5.2 + p.y*9. + a*3.) + 0.009*sin(uTime*7.9 + p.y*17. - a*2.)) + vec3(0.022, 0., -0.008)*color.g*sin(uTime*2.3 + p.y*6.)
    + step(color.a, 0.05)*color.g*(0.5 + 0.5*sin(uTime*1.7 - p.y*5. + a*1.4))*(vec3(sin(a), 0.1, cos(a))*0.026 + vec3(0.034, 0.006, -0.014)) // cloth fills and falls, only outward
    + step(0.05, color.a)*color.g*(vec3(0.060, 0.016, -0.034)*sin(uTime*2.9 - color.g*3.4 + color.a*11.) + vec3(0.020, 0.012, 0.024)*sin(uTime*5.7 - color.g*5.5 + color.a*29.)); }`; // hair (alpha: its place in the wind): waves run out along each lock
// Drawn light: a warm lit side and a blue-violet shade, with a clean border on skin and hair and a soft one on cloth. Alpha of the picture shifts that border, so folds and
// locks come out as drawn shapes. The light is turned a little toward the lens: people are mostly seen against the sun.
const LIGHT = /* glsl */`
  { vec3 sunC = directionalLights[0].color*RECIPROCAL_PI, L = directionalLights[0].direction, up = normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), V = normalize(vViewPosition), D = diffuseColor.rgb;
    float shade = smoothstep(0.15, 0.8, dot(directLight.color, vec3(1.))/max(dot(directionalLights[0].color, vec3(1.)), 1e-3)), u = dot(normal, up);
    float limb = vCol.b*(1. - smoothstep(1.44, 1.50, vRest.y)), nl = dot(normal, normalize(L + V*mix(0.80, 0.62 - 0.28*limb, vCol.b))) + drawn*0.60, hair = step(0.05, vCol.a), cloth = (1. - vCol.b)*(1. - hair), w = max(fwidth(nl), 0.02 + 0.05*vCol.b + 0.16*cloth + 0.10*hair), sun = smoothstep(-w, w, nl - 0.34)*shade;
    float soft = 0.05 + 0.27*cloth + 0.12*vCol.b, open = smoothstep(-soft, soft, drawn*1.2 + dot(normal, L)*0.30 + u*0.30 + 0.30), pale = smoothstep(0.30, 0.75, dot(D, vec3(0.33))), white = 1. - smoothstep(0.12, 0.35, 1. - min(D.r, D.b)/max(D.r, D.b));
    vec3 dim = D*mix(mix(vec3(0.56,0.56,0.80), mix(vec3(0.82,0.72,0.74), vec3(0.79,0.80,0.84), white), pale), vec3(0.90,0.79,0.83), vCol.b)*mix(mix(vec3(0.64,0.65,0.80), mix(vec3(0.80,0.80,0.90), vec3(0.84,0.84,0.86), white), pale), vec3(1.), open) + D*vec3(0.03,0.07,0.13)*saturate(u);
    dim = mix(dim, D*vec3(0.70,0.69,0.68)*mix(0.86, 1., open), hair*white*smoothstep(0.10, 0.30, dot(D, vec3(0.33)))); // silver hair stays a neutral grey in the shade
    vec3 col = mix(dim, D*mix(vec3(1.0,0.97,0.92), vec3(0.93,0.91,0.88), pale), sun);
    col = mix(col, D*mix(vec3(0.76,0.56,0.44), vec3(0.60,0.63,0.73), white), cloth*pale*smoothstep(0.0, 0.26, -drawn)*0.95); col = mix(col, D*vec3(0.80,0.58,0.57), max(vCol.b*0.95*smoothstep(0.04, 0.42, -drawn), 0.70*limb*(1. - sun))); // skin: one large soft plane of shade on arm, leg and neck; a limb takes its light from the sun, a face more from the lens; pale cloth: its few large folds stay one clear shade
    float edge = smoothstep(-0.13 - 0.14*cloth, 0., nl - 0.34)*(1. - sun)*shade; col = mix(col, D*mix(vec3(1.02,0.72,0.60), vec3(1.0,0.72,0.68), vCol.b), edge*mix(0.5 - 0.3*pale*white - 0.2*vCol.b, 0.2, hair)); // the shade begins warm
    col += D*vec3(0.12,0.10,0.08)*vCol.b*smoothstep(0.40, 1.05, nl)*(0.35 + 0.65*shade); // skin: light gathers softly on brow, cheek and arm
    if (hair > 0.5) { vec3 q = vRest - vec3(0., 1.612, -0.018); float ring = abs(q.y/length(q) - 0.60 - 0.05*sin(atan(q.x, q.z)*3. + 0.8) - comb*0.05); col += (D*1.3 + vec3(0.09,0.10,0.12))*(1. - smoothstep(0.03, 0.13, ring))*mix(0.75, 1., shade)*mix(0.85, 1., sun)*smoothstep(0.02, 0.10, vLock.y); } // one soft band of light lies round the crown, at the same height from every side
    float side = smoothstep(-0.2, 0.5, dot(normal, normalize(L - V*dot(L, V)))); col += (D*0.45 + 0.05 + 0.10*saturate(u)*(1. - vCol.b))*vec3(1.15,1.02,0.82)*(1. - 0.75*hair)*smoothstep(0.58, 0.70, 1. - abs(dot(normal, V)) + drawn*0.1)*side*mix(0.35, 1., shade);
    reflectedLight.directDiffuse = col*mix(sunC, vec3(dot(sunC, vec3(0.33))), 0.5); reflectedLight.indirectDiffuse = vec3(0.); }`;
// A lock of hair is one wide blade. Here it is combed: fine strands run along it, and toward its end it parts into pointed tips with air between them. vLock: across (-1..1), along (0..1).
const STRANDS = `
  float chance(float n){ return fract(sin(n*12.9898)*43758.5453); }
  float strand(float x){ float i = floor(x), f = x - i; return mix(chance(i), chance(i + 1.), f*f*(3. - 2.*f)); }`;
const LOCKS = /* glsl */`
  if (vCol.a > 0.05) {
    float id = floor(vCol.a*255. + 0.5), px = fwidth(vLock.x), thin = 17.*uDot/gl_FragCoord.w, k = vLock.x*0.75 + 0.5 + (chance(id) - 0.5)*0.5, tip = floor(k), gap = abs(fract(k) - 0.5)*2., end = 0.88 + 0.18*chance(tip + id*3.), wide = 1.02 - 1.02*pow(clamp((vLock.y - 0.46)/(end - 0.46), 0., 1.), 2.6)*(1. - smoothstep(0.12, 0.34, thin)), cut = 1.02 - wide;
    if (gap > wide || wide < 2.4*thin) discard; // each tip ends at its own length, and before it gets too thin for the drawn pixels
    comb = (strand(vLock.x*9. + id*7.) - 0.5)*(1. - smoothstep(0.06, 0.20, px)) + (strand(vLock.x*3.5 + id*3.) - 0.5)*(1. - smoothstep(0.2, 0.6, px));
    drawn += comb*0.55 - 0.7*smoothstep(0.70, 1.0, gap + cut*0.6)*step(gap, 1.02)*(1. - smoothstep(0.10, 0.30, px))*smoothstep(0.1, 0.4, vLock.y);
  }`;
// Cloth answers the pose. uBend: how far the right and the left arm have left the body, how far the right and the left knee are bent. Creases fan out from the armpit and lie round the knee.
const FOLDS = /* glsl */`
  if (vCol.a < 0.05 && vCol.b < 0.5) {
    float s = step(0., vRest.x); vec2 d = vec2(abs(vRest.x) - 0.125, vRest.y - 1.285); float l = length(d), a = atan(d.y, -d.x), pull = mix(uBend.x, uBend.y, s);
    if (vRest.y > 1.0 && vRest.y < 1.42) drawn -= 0.45*pull*smoothstep(0.02, 0.07, l)*(1. - smoothstep(0.08, 0.26, l))*smoothstep(-0.1, 1., sin(a*3.6 + l*9. + s*1.3 + step(0., vRest.z)));
    float knee = mix(uBend.z, uBend.w, s), y = vRest.y - 0.50; drawn -= knee*exp(-y*y*130.)*smoothstep(0.2, 0.95, sin(y*62. + (abs(vRest.x) - 0.09)*sign(vRest.z)*34. + s));
  }`;
// The picture is read a little sharper than usual, so faces hold at a distance. uEye: how far the lids are shut, size of the eyes, length of the face.
const LIDS = /* glsl */`diffuseColor *= texture2D(map, vMapUv, -0.9);
  if (uEye.x > 0.01 && vCol.b > 0.5 && vRest.z > 0.045 && abs(vRest.y - 1.578) < 0.022) {
    float ex = (abs(vRest.x) - 0.0335)/(0.0192*uEye.y), y0 = (vRest.y < 1.577 ? (vRest.y - 1.577)/uEye.z : vRest.y - 1.577)/uEye.y, lid = mix(0.0165, -0.0085, uEye.x) - 0.004*ex*ex*uEye.x;
    if (abs(ex) < 1.08 && y0 > lid - 0.0024 && y0 < 0.0195) diffuseColor.rgb = y0 < lid + 0.0014 ? vec3(0.02, 0.012, 0.014) : uSkin; }
  `;
const SKIN = { hat: '#fbdac2', pack: '#f0c3a4', bob: '#f9d3b9', bun: '#f4cdb3' }, EYES = { hat: [1, 1], pack: [0.84, 1.28], bob: [1, 1], bun: [0.88, 1.08] };
function materials(map, tint, model, eye, folds, grip) {
  const body = new THREE.MeshLambertMaterial({ map }), ink = new THREE.MeshBasicMaterial({ map, side: THREE.BackSide }), uTint = { value: new THREE.Color(tint) }, uSkin = { value: new THREE.Color(SKIN[model]) };
  const both = (sh) => {
    Object.assign(sh.uniforms, { uTime: clock, uTint, uSkin, uEye: { value: eye }, uBend: { value: folds }, uGrip: { value: grip }, uPx: px, uDot: dot });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uPx, uDot;\n' + SWAY).replace('#include <begin_vertex>', 'vec3 transformed = color.b > 0.5 && color.a < 0.05 ? grasp(position) : sway(position); vCol = color; vRest = position; vLock = vec2(color.r*2. - 1., color.b); if (color.a > 0.05) vCol.rb = vec2(0.);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTint, uSkin, uEye; uniform vec4 uBend; uniform float uDot; varying vec4 vCol; varying vec3 vRest; varying vec2 vLock;' + STRANDS)
      .replace('#include <map_fragment>', LIDS + 'float drawn = (diffuseColor.a - 0.75)*4., comb = 0.;' + LOCKS + FOLDS + ' diffuseColor.a = 1.; diffuseColor.rgb *= mix(vec3(1.), uTint, vCol.r);');
  };
  body.onBeforeCompile = (sh) => {
    both(sh); sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nif (color.b > 0.5 && color.a < 0.05) objectNormal = normalize(mix(objectNormal, vec3(0., 0.15, 1.), 0.72*smoothstep(1.485, 1.53, position.y)*smoothstep(-0.02, 0.05, position.z)));'); // a face takes one tone, not a patchwork
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position = projectionMatrix*mvPosition; vec4 deep = projectionMatrix*vec4(mvPosition.xy, mvPosition.z - under(), 1.); gl_Position.z = deep.z/deep.w*gl_Position.w;');
    sh.vertexShader = sh.vertexShader.replace('vRest = position;', `vRest = position;
      if (color.a > 0.05) { vec3 ra = normalize((position - vec3(0., 1.612, -0.018))*vec3(1., 0.35, 1.)), s = (normal - ra*dot(normal, ra))/0.41; transformed += (s + (ra + vec3(0., 1., 0.))*max(0., 1. - length(s)))*smoothstep(0., 0.2, color.g)*min(-(modelViewMatrix*vec4(position, 1.)).z*uDot, 0.016); }`); // the ends of the hair open to both sides (their normal leans out from the head) and upward, so they stay about two drawn pixels wide, also where the wind lays them flat
    // the shadow is looked up 0.7 m toward the sun: trees shade a person, but the body does not blotch itself
    sh.vertexShader = sh.vertexShader.replace('#include <shadowmap_vertex>', `#if NUM_DIR_LIGHT_SHADOWS > 0\nworldPosition.xyz += vec3(${SUN.offset.map((c) => (c * 0.7 / Math.hypot(...SUN.offset)).toFixed(3))});\n#endif\n#include <shadowmap_vertex>`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', LIGHT).replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = vCol.a > 0.05 ? 0.5 : vCol.b < 0.5 && min(diffuseColor.r, diffuseColor.b) > 0.55 ? 0.75 : 1.;'); // hair: the final picture gives it the grey cloud shade of the dogs' coats, and no second ink line, which broke thin strands into dots; white cloth gets that grey shade too
  };
  ink.onBeforeCompile = (sh) => { // the line: the back faces, pushed out about one pixel, in a dark tone of the color they surround
    both(sh); // it lies 3 cm behind, so creases do not fill with ink
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nmvPosition.xyz += normalize(normalMatrix*objectNormal)*clamp(-mvPosition.z*uPx, 0.0012, 0.009)*(1. - 0.9*step(0.05, color.a)*color.g); /* no line round the ends of the hair */ gl_Position = projectionMatrix*mvPosition; vec4 back = projectionMatrix*vec4(mvPosition.xy, mvPosition.z - 0.03 - under(), 1.); gl_Position.z = back.z/back.w*gl_Position.w; ');
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'if (vCol.a > 0.05 && vLock.y > 0.4) discard; outgoingLight = outgoingLight*vec3(0.20,0.17,0.26) + vec3(0.010,0.010,0.028);\n#include <opaque_fragment>');
  };
  body.customProgramCacheKey = () => 'person'; ink.customProgramCacheKey = () => 'person-ink';
  return [body, ink];
}

const DOWN = new THREE.Vector3(0, -1, 0), v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), M = new THREE.Matrix4(), OUT = Math.sin(0.62), LINE = new THREE.Vector3(OUT, -Math.cos(0.62), 0); // the line of the left arm as modelled
const STAND = 0.62, SOLE = 0.085, BALL = 0.098, JOINT = 0.03, HEEL = 0.055; // part of a step the foot is down; ankle height; ball (and how high its joint lies) and heel from the ankle

const paint = new THREE.MeshLambertMaterial({ vertexColors: true });
const piece = (g, color, x = 0, y = 0, z = 0) => { if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); const c = new THREE.Color(color), n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3)); return g.translate(x, y, z); };
/** Wild flowers in a hand (they point along +z of the hand). */
function posy() {
  const parts = []; ['#ff6fa5', '#fff6e0', '#5b7dff', '#ffd23e', '#ff6fa5', '#fff6e0', '#5b7dff'].forEach((c, i) => { const a = i * 2.4, r = i ? 0.045 : 0, x = Math.cos(a) * r, y = Math.sin(a) * r, z = 0.17 + 0.03 * Math.sin(i * 5); parts.push(piece(new THREE.CylinderGeometry(0.0025, 0.0025, 0.26, 3).rotateX(Math.PI / 2), '#4f8f3a', x * 0.45, y * 0.45, 0.05), piece(new THREE.ConeGeometry(0.030, 0.022, 6).rotateX(-Math.PI / 2), c, x, y, z), piece(new THREE.OctahedronGeometry(0.009), i % 2 ? '#e8a020' : '#fff2b0', x, y, z + 0.010)); });
  return new THREE.Mesh(mergeGeometries(parts), paint);
}
const phone = () => new THREE.Mesh(mergeGeometries([piece(new THREE.BoxGeometry(0.17, 0.082, 0.010), '#2b3140'), piece(new THREE.BoxGeometry(0.155, 0.070, 0.002), '#8fd0ff', 0, 0, -0.006), piece(new THREE.CylinderGeometry(0.010, 0.010, 0.006, 8).rotateX(Math.PI / 2), '#8a93a8', 0.06, 0.02, 0.007)]), paint);

/** An adult: model 'hat' | 'pack' | 'bob' | 'bun'; tint colors the top; ground(x, z) is the height under a foot. Same shape as the older makePerson. */
export function makeAdult({ model = 'bob', tint = '#ffffff', size = 1, ground = null } = {}) {
  const group = new THREE.Group(), gaze = { x: 0, y: 0 }, rig = new THREE.Group(), eye = new THREE.Vector3(), folds = new THREE.Vector4(), grip = new THREE.Vector2(0.25, 0.25); group.add(rig); rig.scale.setScalar(size);
  let J = null, prop = null, home = null, hold = 0, wave = 0, waver = 1, bend = 0, shot = 0, wink = 2, act = {}, ph = Math.random(), go = 0, t = Math.random() * 9, yaw = 0, turn = 0;
  const last = new THREE.Vector3(NaN), vel = new THREE.Vector3(), legs = [-1, 1].map((s) => ({ s, k: s < 0 ? 'R' : 'L', off: s < 0 ? 0 : 0.5, at: new THREE.Vector3(NaN), from: new THREE.Vector3(), to: new THREE.Vector3(), down: true, yaw: 0 }));
  const sk = Array.from({ length: 6 }, (_, i) => ({ a: i / 6 * Math.PI * 2, x: 0, v: 0 })), hair = [{ x: 0, v: 0 }, { x: 0, v: 0 }];
  load().then(({ map, by }) => {
    const src = by[model], bones = src.skeleton.bones.map((o) => o.clone(false)), at = new Map(src.skeleton.bones.map((o, i) => [o, bones[i]])); J = {}; home = {};
    src.skeleton.bones.forEach((o, i) => { (at.get(o.parent) || rig).add(bones[i]); J[o.name] = bones[i]; home[o.name] = o.getWorldPosition(new THREE.Vector3()); });
    const skeleton = new THREE.Skeleton(bones, src.skeleton.boneInverses), mats = materials(map, tint, model, eye.set(0, ...EYES[model]), folds, grip), [mesh, line] = mats.map((m) => new THREE.SkinnedMesh(src.geometry, m));
    for (const o of [mesh, line]) { o.name = 'person'; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3); o.bind(skeleton, new THREE.Matrix4()); rig.add(o); }
    prop = model === 'hat' ? posy() : model === 'pack' ? phone() : null; if (model === 'hat') { prop.position.set(-0.020, -0.084, 0.03); J.handR.add(prop); } else if (prop) rig.add(prop);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.onBeforeRender = (r, s, cam) => { // from the next frame on: no line where it is thinner than a pixel, no shadow beyond the shadow box
      const far = v.setFromMatrixPosition(cam.matrixWorld).distanceTo(group.position); line.visible = far < 13; mesh.castShadow = far < 26;
      px.value = 1.15 * 2 * Math.tan(cam.fov * Math.PI / 360) / 900; dot.value = 3 * Math.tan(cam.fov * Math.PI / 360) / (r.getRenderTarget() ?? r.getDrawingBufferSize(buf)).height; skeleton.update(); // 900 lines: the line keeps its share of the page
    };
    J.head.scale.setScalar({ pack: 1.05, bun: 1.07 }[model] ?? 1.12); pose(0, 0);
  }, (e) => console.warn('people not loaded', e));

  const spring = (o, goal, w, dt, damp = 0.5) => { o.v += (w * w * (goal - o.x) - 2 * damp * w * o.v) * dt; return (o.x += o.v * dt); };
  const seg = (bone, from, to, rest) => { bone.position.copy(from); bone.quaternion.setFromUnitVectors(rest, v.subVectors(to, from).normalize()); };
  function pose(dt, speed) {
    const g = group.position, sy = Math.sin(group.rotation.y), cy = Math.cos(group.rotation.y), world = (x, z, out) => out.set(g.x + cy * x * size + sy * z * size, 0, g.z - sy * x * size + cy * z * size), floor = (p) => (ground ? ground(p.x, p.z) : g.y);
    const run = clamp((speed - 1.7) / 1.2, 0, 1), stride = 0.62 + 0.55 * speed, beat = speed / stride; go += (clamp(speed / 0.9, 0, 1) - go) * (1 - Math.exp(-dt * 6));
    const side = vel.x * sy + vel.z * cy < -0.05 ? -1 : 1;
    let step = beat; if (speed < 0.25) step = Math.max(beat, legs.some((l) => !l.down || l.at.distanceTo(world(l.s * 0.086, 0, a).setY(l.at.y)) > 0.07) ? 1.0 : 0); // standing: finish the step, then rest
    ph = (ph + step * dt) % 1;
    const bob = Math.cos(ph * Math.PI * 4 - 0.6), low = 0.012 + go * (0.020 + 0.018 * run);
    J.hips.position.set(Math.sin((ph - 0.06) * Math.PI * 2) * -0.022 * go, home.hips.y - low - bob * 0.014 * go, 0);
    J.hips.rotation.set(0.03 * go + 0.05 * run, Math.sin((ph + 0.18) * Math.PI * 2) * 0.10 * go, -Math.sin((ph - 0.02) * Math.PI * 2) * 0.045 * go);
    const rest = 1 - go; const lean = Math.tanh(3 * Math.sin(t * 0.42 + 1)) * rest; J.hips.position.x += 0.036 * lean; J.hips.position.y -= 0.010 * rest; J.hips.rotation.z += 0.085 * lean; J.hips.rotation.y += 0.10 * lean; // standing: the weight on one leg, then on the other
    J.hips.position.y -= 0.17 * bend; J.hips.position.z -= 0.10 * bend; J.hips.rotation.x += 0.42 * bend; // picking flowers
    if (act.sit) { J.hips.position.set(0, act.sit / size + 0.10, 0); J.hips.rotation.set(-0.10, 0, 0); }
    J.hips.updateMatrix();
    for (const l of legs) {
      if (act.sit) { world(l.s * 0.10, 0.40 + l.s * 0.05, l.at); l.at.y = g.y; l.from.copy(l.at); l.to.copy(l.at); l.down = true; l.yaw = group.rotation.y + l.s * 0.12; }
      const p = act.sit ? 0.3 : (ph + l.off) % 1; if (isNaN(l.at.x)) { world(l.s * 0.086, 0, l.at); l.at.y = floor(l.at); l.from.copy(l.at); l.to.copy(l.at); l.yaw = group.rotation.y; }
      const air = p >= STAND && step > 0 && !act.sit, u = clamp((p - STAND) / (1 - STAND), 0, 1); let pitch = 0; // pitch: + toes down
      if (air) {
        if (l.down) { l.from.copy(l.at); l.down = false; }
        const ahead = STAND * 0.5 * speed / Math.max(step, 0.3) + (1 - u) * (1 - STAND) * speed / Math.max(step, 0.3); // where the body will be, and half a stance beyond
        world(l.s * (0.078 - 0.02 * run), 0, l.to).addScaledVector(a.copy(vel).setY(0).normalize(), ahead * (speed > 0.05 ? 1 : 0)); l.to.y = floor(l.to);
        const e = u * u * (3 - 2 * u); l.yaw += Math.atan2(Math.sin(group.rotation.y - l.yaw), Math.cos(group.rotation.y - l.yaw)) * e; l.at.lerpVectors(l.from, l.to, e); l.at.y += Math.sin(Math.PI * u) * (0.045 + 0.05 * go * (0.4 + run)) * size;
        pitch = lerp(0.62, -0.30, smoothstep(u, 0, 0.85)) * go;
      } else {
        if (!l.down) { l.down = true; l.at.copy(l.to); } const f = p / STAND; pitch = (f < 0.16 ? -0.30 * (1 - f / 0.16) : f > 0.56 ? 0.62 * ((f - 0.56) / 0.44) ** 1.5 : 0) * go; if (side < 0) pitch = 0;
      }
      const dx = l.at.x - g.x, dz = l.at.z - g.z, X = (cy * dx - sy * dz) / size, Z = (sy * dx + cy * dz) / size, Y = (l.at.y - g.y) / size, pivot = pitch > 0 ? BALL : -HEEL, sn = Math.sin(pitch), cs = Math.cos(pitch), turned = l.yaw - group.rotation.y; // the foot rolls over its heel, then its ball
      const low = pitch > 0 ? JOINT : 0, back = pivot - 0.02 - pivot * cs + (SOLE - low) * sn; b.set(X + Math.sin(turned) * back, Y + low + (SOLE - low) * cs + pivot * sn, Z + Math.cos(turned) * back);
      const foot = J['foot' + l.k], hip = a.set(l.s * 0.088, home['thigh' + l.k].y - home.hips.y, 0).applyMatrix4(J.hips.matrix), L1 = 0.41, L2 = 0.407;
      const reach = v.subVectors(b, hip), len = reach.length(), d = Math.min(len, (L1 + L2) * 0.998); foot.position.copy(b); // a leg too short gives at the shin, never at the foot
      const bend = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), dir = reach.divideScalar(len), fwd = l.knee ??= new THREE.Vector3(); fwd.set(l.s * 0.08, 0, 1).addScaledVector(dir, -dir.z - l.s * 0.08 * dir.x).normalize();
      fwd.multiplyScalar(Math.sin(bend) * L1).addScaledVector(dir, Math.cos(bend) * L1).add(hip); // the knee
      seg(J['thigh' + l.k], hip, fwd, l.r1 ??= home['shin' + l.k].clone().sub(home['thigh' + l.k]).normalize()); seg(J['shin' + l.k], fwd, b, l.r2 ??= home['foot' + l.k].clone().sub(home['shin' + l.k]).normalize());
      foot.rotation.set(pitch, turned, 0, 'YXZ'); const toe = J['toe' + l.k]; toe.position.copy(v.subVectors(home['toe' + l.k], home['foot' + l.k]).applyQuaternion(foot.quaternion)).add(b); toe.rotation.set(pitch > 0 && !air ? 0 : pitch * (air ? 1 - (1 - u) * 0.6 : 1), turned, 0, 'YXZ');
      l.ankle ??= new THREE.Vector3(); l.ankle.copy(b);
    }
    // trunk against the hips, head level and calm, arms against the legs
    const swing = -Math.sin((ph + 0.18) * Math.PI * 2), breath = Math.sin(t * 1.7) * 0.008; turn += (clamp(yaw, -1, 1) - turn) * (1 - Math.exp(-dt * 4));
    J.spine.rotation.set(0.01 + 0.03 * run, swing * 0.10 * go, -J.hips.rotation.z * 0.8); J.chest.rotation.set(breath, swing * 0.09 * go, -J.hips.rotation.z * 0.55);
    J.neck.rotation.set(-0.02 * go, -swing * 0.05 * go, 0); J.head.rotation.set(-0.02 + 0.012 * bob * go - breath, -swing * 0.05 * go + Math.sin(t * 0.31) * Math.sin(t * 0.17 + 2) * 0.35 + turn * 0.3, Math.sin(t * 0.23) * 0.03);
    for (const l of legs) {
      const f = Math.sin((ph + l.off + 0.18) * Math.PI * 2), amp = go * (0.34 + 0.25 * run), arm = J['arm' + l.k], fore = J['fore' + l.k], hand = J['hand' + l.k]; // the arm goes back while its own leg goes forward
      arm.rotation.set(lerp(0.03 + f * amp, -0.42 + f * 0.04 * go, hold), 0, l.s * (model === 'hat' ? -0.26 : model === 'pack' || model === 'bun' ? -0.48 : -0.42));
      fore.rotation.set(lerp(-0.40 - 0.10 * lean * l.s * rest - 0.34 * go * clamp(0.5 - f, 0, 1) - 0.8 * run, -0.72 + f * 0.05 * go, hold), 0, -l.s * 0.16); hand.rotation.set(-0.16 - 0.10 * f * go, l.s * -0.35 * hold, l.s * -0.12);
    }
    // the head follows what it looks at (act.look), the chest a little; act.wave lifts an arm; on a seat it reaches forward and never covers the face
    let gx = 0, gy = 0; if (act.look) { const dx = act.look.x - g.x, dz = act.look.z - g.z, x = cy * dx - sy * dz, z = sy * dx + cy * dz; gy = clamp(Math.atan2(x, z), -1.25, 1.25); gx = clamp(Math.atan2(g.y + 1.55 * size - act.look.y, Math.hypot(x, z)), -0.3, 0.75); }
    const ease = 1 - Math.exp(-dt * 5); gaze.x += (gx - gaze.x) * ease; gaze.y += (gy - gaze.y) * ease; wave += ((act.wave ? 1 : 0) - wave) * ease;
    J.chest.rotation.y += gaze.y * 0.22; J.chest.rotation.x += gaze.x * 0.12; J.neck.rotation.y += gaze.y * 0.25; J.neck.rotation.x += gaze.x * 0.3; J.head.rotation.y = lerp(J.head.rotation.y, 0, Math.min(1, Math.abs(gaze.x) * 4)) + gaze.y * 0.5; J.head.rotation.x += gaze.x * 0.5;
    if (act.sit) for (const l of legs) { J['arm' + l.k].rotation.set(-0.22, 0, l.s * -0.46); J['fore' + l.k].rotation.set(-0.50, 0, -l.s * 0.26); J['hand' + l.k].rotation.set(-0.25, 0, 0); }
    if (wave < 0.02) waver = act.sit && model !== 'hat' && gaze.y > 0 ? -1 : 1; // on a seat: the arm away from the one who is greeted
    if (wave > 0.01) { const W = waver > 0 ? 'L' : 'R', beat = Math.sin(t * 8.5); for (const [n, x, y, z] of (act.sit ? [['arm', -1.05, 0, -0.14], ['fore', -1.55 + 0.14 * beat, 0, -0.36 + 0.22 * beat], ['hand', 0.10 * beat, 0, 0.18 * beat]] : [['arm', -0.45, 0, 0.22], ['fore', -0.35, 0, 2.02 + 0.26 * beat], ['hand', 0, 0, 0.18 * beat]])) { const r = J[n + W].rotation; r.set(lerp(r.x, x, wave), y, lerp(r.z, z * waver, wave)); } v.copy(LINE).x *= waver; J['fore' + W].quaternion.multiply(q.setFromAxisAngle(v, -0.8 * wave * waver)); J['hand' + W].quaternion.multiply(q.setFromAxisAngle(v, -0.7 * wave * waver)); }
    const hang = (n, x, z, k, y = 0) => { const r = J[n].rotation; r.set(lerp(r.x, x, k), lerp(r.y, y, k), lerp(r.z, z, k)); };
    bend += ((act.pick ? 0.12 + 0.88 * smoothstep(Math.sin(t * 0.7), -0.5, 0.3) : 0) - bend) * (1 - Math.exp(-dt * 3)); shot += ((act.photo ? 1 : 0) - shot) * (1 - Math.exp(-dt * 4));
    if (act.pick || bend > 0.01) { J.spine.rotation.x += 0.42 * bend; J.chest.rotation.x += 0.28 * bend; J.head.rotation.x += 0.12; const k = Math.min(1, bend * 3); hang('armL', -1.25 * bend + 0.12 * Math.sin(t * 3) * bend, -0.40, k); hang('foreL', -0.30, 0, k); }
    if (model === 'hat') { hang('armR', -0.25 - 0.3 * bend, 0.42, 1 - wave * 0.3); hang('foreR', -1.15, 0.35, 1); } // one hand carries the flowers
    if (shot > 0.01) for (const l of legs) { hang('arm' + l.k, -0.78, l.s * -0.38, shot, l.s * -0.34); hang('fore' + l.k, -1.76, l.s * -0.71, shot, l.s * -0.55); hang('hand' + l.k, -0.10, 0, shot); }
    if (prop && model !== 'hat' && (prop.visible = shot > 0.5)) { rig.updateMatrixWorld(true); for (const [n, s, p] of [['handR', -1, a], ['handL', 1, b]]) rig.worldToLocal(J[n].localToWorld(p.set(OUT * 0.09 * s, -0.085, 0))); prop.position.addVectors(a, b).multiplyScalar(0.5); prop.position.y += 0.035; } // held between the fingers
    wink -= dt; if (wink < -0.17) wink = 1.6 + Math.random() * 3.6; eye.x = wink < 0 ? Math.sin(Math.PI * Math.min(1, -wink / 0.17)) ** 0.5 : 0; // blink
    const arms = (k) => clamp(Math.abs(J['arm' + k].rotation.x) * 1.3 + Math.max(0, 0.15 + J['arm' + k].rotation.z * (k === 'L' ? 1 : -1)) * 2 + 0.12, 0, 1), knees = (l) => clamp((0.80 - v.copy(l.ankle).sub(a.set(l.s * 0.088, home['thigh' + l.k].y - home.hips.y, 0).applyMatrix4(J.hips.matrix)).length()) * 7, 0, 1); folds.set(arms('R'), arms('L'), knees(legs[0]), knees(legs[1]));
    const open = (k, held) => lerp(grip[k], held ? 1 : 0.22, 1 - Math.exp(-dt * 8)); grip.set(open('x', hold || model === 'hat'), open('y', hold)); const free = wave * (waver > 0 ? 1 : 0); if (free) grip.y *= 1 - free; if (wave && waver < 0) grip.x *= 1 - wave;
    // skirt: each panel gives way to the legs behind it, then swings back
    const waist = J.hips.position.y + 0.1, gust = 0.11 + 0.10 * Math.sin(t * 0.9) + 0.06 * Math.sin(t * 2.1 + 1); // the wind blows to the person's left and back
    for (const s of sk) {
      const dx = Math.sin(s.a), dz = Math.cos(s.a); let need = 0;
      for (const l of legs) for (const [p, r] of [[l.knee, 0.125], [v.copy(l.ankle).lerp(l.knee, 0.55), 0.115]]) { const far = Math.hypot(p.x, p.z), h = Math.min(far, (p.x * dx + p.z * dz) * 1.25) + r, d = waist - p.y; need = Math.max(need, Math.atan2(h, d) - Math.atan2(0.095 + 0.22 * d, d)); }
      need += Math.max(0, J.hips.rotation.x) * dz; spring(s, need + go * (0.03 - 0.05 * dz) + gust * Math.max(-0.3, 0.9 * dx - 0.35 * dz) + 0.045 * Math.sin(t * 2.4 + s.a * 2) + 0.05 * Math.sin(t * 3.6 - s.a), 13, dt); if (s.x < need) { s.x = need; s.v = Math.max(s.v, 0); }
      J['skirt' + sk.indexOf(s)].quaternion.setFromAxisAngle(v.set(-dz, 0, dx), s.x);
    }
    spring(hair[0], (0.05 + 0.10 * run) * go + bob * 0.05 * go + 0.03 * Math.sin(t * 1.3), 9, dt, 0.35); spring(hair[1], hair[0].x * 1.4 + 0.05 * Math.sin(t * 1.9 + 1), 7, dt, 0.3);
    J.hair0.rotation.set(Math.max(0, hair[0].x) - 0.8 * Math.max(0, J.head.rotation.x + J.neck.rotation.x), 0, 0.03 * Math.sin(t * 1.1) - swing * 0.03 * go); J.hair1.rotation.set(Math.max(-0.02, hair[1].x), 0, 0.09 * Math.sin(t * 1.5 + 0.8) - swing * 0.05 * go);
  }
  let was = 0;
  return {
    group,
    /** side > 0: the right hand (the trail's right as the person walks along it). */
    hand: (side, out = new THREE.Vector3()) => (J ? J[side > 0 ? 'handR' : 'handL'].localToWorld(out.set(0.020 * (side > 0 ? -1 : 1), -0.084, 0.005)) : group.localToWorld(out.set(side > 0 ? -0.24 : 0.24, 0.95, 0.3))),
    update(dt, speed, holdLeashes = false, doing = {}) { // doing: look (a point in the world), wave, pick, photo, sit (height of the seat over the ground)
      if (!group.visible) { last.x = NaN; return; }
      t += dt; clock.value = t; act = doing; hold = holdLeashes ? 1 : 0; const p = group.position;
      if (isNaN(last.x) || last.distanceTo(p) > 0.8) { legs.forEach((l) => { l.at.x = NaN; }); vel.set(Math.sin(group.rotation.y), 0, Math.cos(group.rotation.y)).multiplyScalar(speed); was = group.rotation.y; } // first frame, or set down elsewhere
      else if (dt > 0) vel.subVectors(p, last).setY(0).divideScalar(dt);
      yaw = dt > 0 ? Math.atan2(Math.sin(group.rotation.y - was), Math.cos(group.rotation.y - was)) / dt : 0; was = group.rotation.y; last.copy(p);
      if (J) pose(Math.min(dt, 0.05), vel.length());
    },
  };
}
