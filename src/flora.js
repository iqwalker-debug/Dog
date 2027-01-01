// Summer planting (the default look), modelled and baked in Blender by tools/blender/plants.py and trees.py. Three kinds, near to far:
// low-triangle flowers that wear close-up pictures, meadow clumps (one card each, turned to the lens), and whole trees:
// spray-card trees beside the path, one card each in the far lines. A file still on its way leaves its plants out, nothing waits.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { sightUniforms, SIGHT_VERT, SIGHT_FRAG } from './sight.js';
import { SUN } from './cinema.js';
import { wind, brush, BRUSH_GLSL, foliageDepth, NATURAL } from './scenery.js';

const SOFT = 0.08, BLOOM_FAR = 11, CHUNK = 9, GONE = 75, BASE = import.meta.env.BASE_URL; // metres
const M = new THREE.Matrix4(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), col = (h) => new THREE.Color(h);

/** Puts the outer leaves of a crown first in the drawing order: they hide the inner ones, which are then never painted. Same picture. */
function outerFirst(g) {
  const p = g.attributes.position, c = g.attributes.color, I = g.index, mid = new THREE.Vector3(), tris = [], leaf = (v) => c.getY(v) > 0; let n = 0;
  for (let v = 0; v < p.count; v++) if (leaf(v)) { mid.add(P.fromBufferAttribute(p, v)); n++; }
  mid.divideScalar(n || 1);
  for (let k = 0; k < I.count; k += 3) { const v = I.getX(k); tris.push([leaf(v) ? P.fromBufferAttribute(p, v).distanceTo(mid) : -1, I.getX(k), I.getX(k + 1), I.getX(k + 2)]); }
  g.setIndex(tris.sort((a, b) => b[0] - a[0]).flatMap((t) => t.slice(1)));
}

const models = {}, asked = {}, LEAN = '-lean';
/** Bends the oak so that it leaves its bank low, toward +x, and turns up to the light; first it turns round its own trunk, to lift its low boughs off the water. */
function leaned(g) {
  const at = (y) => { let o = 0, h = 0; const a = (q) => 1.05 - 0.80 * THREE.MathUtils.smoothstep(q, 0.6, 6), n = Math.ceil(Math.abs(y) / 0.25) || 1, d = y / n; for (let i = 0; i < n; i++) { const w = a((i + 0.5) * d); o += Math.sin(w) * d; h += Math.cos(w) * d; } return [o, h, a(y)]; }; // where the trunk is, y metres along it: out, up, its angle
  const A = g.attributes.position, N = g.attributes.normal; g.rotateY(2.4);
  for (let i = 0; i < A.count; i++) { const [o, h, w] = at(A.getY(i)), c = Math.cos(w), s = Math.sin(w), x = A.getX(i), u = N.getX(i), v = N.getY(i); A.setXYZ(i, o + x * c, h - x * s, A.getZ(i)); N.setXYZ(i, u * c + v * s, v * c - u * s, N.getZ(i)); }
  g.computeBoundingSphere();
}
/** A shared geometry that is empty until its file arrives; size = its rough reach, for culling until then. */
function model(name, size, file = 'plants') {
  asked[file] ??= new GLTFLoader().load(`${BASE}models/${file}.glb`, ({ scene }) => scene.traverse((o) => { if (!o.isMesh) return; if (file === 'trees') outerFirst(o.geometry); if (o.name === 'leafy') o.geometry.setAttribute('aLeafy', new THREE.BufferAttribute(new Float32Array(o.geometry.attributes.position.count).fill(1), 1)); /* only broad leaves, large and pale at the lens; 0 in every other plant */ models[file + o.name]?.copy(o.geometry); if (models[file + o.name + LEAN]) leaned(models[file + o.name + LEAN].copy(o.geometry)); }), undefined, (e) => console.warn(file + '.glb', e)) || true;
  if (!models[file + name]) { const g = models[file + name] = new THREE.BufferGeometry(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, size / 2, 0), size); }
  return models[file + name];
}

const mats = {};
/** One material per baked picture. begin: vertex code after `transformed`; shade: fragment code after the picture is read. */
function baked(name, Type, { head = '', vary = '', begin, shade = '', soft = '0.', file = name, normal = false, bends = false, light = false, rootShade = false, oneDepth = false, bark = false, trunk = '' }) {
  const key = name + (rootShade ? '-root' : ''); if (mats[key]) return mats[key];
  const mat = mats[key] = new Type({ side: THREE.DoubleSide, alphaTest: 0.45, visible: false }); mat.userData.sees = true;
  mat.map = new THREE.TextureLoader().load(`${BASE}bake/${file}.webp`, () => { mat.visible = true; }, undefined, () => console.warn(file + '.webp'));
  if (!light) mat.map.colorSpace = THREE.SRGBColorSpace; mat.map.flipY = false; mat.map.anisotropy = 4;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWindT = wind; sh.uniforms.uBrush = brush; sightUniforms(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${SIGHT_VERT}\nuniform float uWindT; varying float vHue; ${vary} ${head} ${bends ? BRUSH_GLSL + BEND : ''}
      vec2 blow(vec3 p){ return (0.6 + 0.4*sin(uWindT*0.7 + p.x*0.15 + p.z*0.1))*vec2(sin(uWindT*1.9 + p.x*0.9 + p.z*0.6), 0.7*cos(uWindT*1.5 + p.z*0.8 + p.x*0.3)); } // the one wind over the bank`)
      .replace('#include <begin_vertex>', `vec3 transformed = position, ip = (modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; vHue = fract(sin(dot(floor(ip.xz*2.), vec2(12.99, 78.23)))*437.58);\n${begin}\n${light ? '' : `transformed.y *= stoop(ip, length(instanceMatrix[1].xyz)*${name === 'bloom' ? '1.4' : '1.'});`}`)
      .replace('#include <clipping_planes_vertex>', `vSee = mvPosition.xyz; vRoot_ = ${light ? 'lane(ip.xz)' : '0.'};`);
    if (oneDepth) sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec3 back_ = ip - cameraPosition; vec4 mid = projectionMatrix*viewMatrix*vec4(ip + vec3(0., 3., 0.) + (length(instanceMatrix[1].xyz) > 5.5 ? normalize(back_)*min(4.5, 0.3*length(back_)) : vec3(0.)), 1.); if (mid.w > 1.) gl_Position.z = mid.z/mid.w*gl_Position.w;'); // a card stands wholly before or behind its neighbour: two that cross show a straight seam that slides as you walk; a tall tree counts as a few metres further off, so the bushes round it cover its foot
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${light ? SIGHT_FRAG : ''}\nvarying float vHue; ${vary} ${light ? RAMP : NATURAL}`)
      .replace('#include <clipping_planes_fragment>', light ? trunk ? `if (gone(max(tube(), ${trunk}))) discard;` : 'float open_ = max(tube(), crown(vSee, vRoot_)); if (open_ > 0. && open_ > leafy(vMapUv*150.)) discard;' : '')
      .replace('#include <map_fragment>', `diffuseColor *= texture2D(map, vMapUv, ${soft}); // soft: out of focus at the lens, in the corners of the frame only
        vec2 fw = fwidth(vMapUv)*vec2(textureSize(map, 0)); diffuseColor.a *= 1. + 0.25*clamp(log2(max(max(fw.x, fw.y), 1.)), 0., 4.); // thin leaves stay full in the small mipmaps`)
      .replace('#include <color_fragment>', light ? '' : '#include <color_fragment>')
      .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>\n${light ? '' : 'diffuseColor.rgb = natural(diffuseColor.rgb, vHue);'}\n${shade}`);
    if (normal) sh.fragmentShader = sh.fragmentShader
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;') // both faces lit alike: sun glows through a petal
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.20, 0.25, 0.34);');
  };
  if (bark) { const inner = mat.onBeforeCompile; mat.onBeforeCompile = (sh) => { inner(sh); barked(sh); }; }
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
const FOLD = 'transformed *= smoothstep(0.9 + NEAR*uAway, 1.5 + 1.6*NEAR*uAway, distance(ip + vec3(0., clamp(cameraPosition.y - ip.y, 0., 1.3*length(instanceMatrix[1].xyz)), 0.), cameraPosition));'; // a plant about to touch the lens, with its root or its head, folds away; NEAR: metres sooner once the player walks (the view a level starts with keeps its flowers at the lens)
const FACE = 'vec2 toEye = normalize(cameraPosition.xz - ip.xz + 1e-4), side = vec2(toEye.y, -toEye.x);';
const bloomMat = (crisp) => baked('bloom', THREE.MeshLambertMaterial, { normal: true, bends: true, head: 'attribute float aLeafy;', vary: 'varying float vLeafy;', shade: 'diffuseColor.rgb *= mix(vec3(1.), vec3(0.34, 0.50, 0.42), vLeafy);', /* broad leaves: green with their veins, not one lime patch in the sun */ soft: crisp ? '0.' : 'smoothstep(3.4, 2.2, vViewPosition.z)*max(smoothstep(0.55, 0.8, abs(vViewPosition.x)/vViewPosition.z), smoothstep(0.32, 0.45, vViewPosition.y/vViewPosition.z))*3.2', begin: `vLeafy = aLeafy; ${FOLD.replaceAll('NEAR', '(1.1 + 1.4*aLeafy)')} vec3 eye_ = (viewMatrix*vec4(ip, 1.)).xyz; transformed *= 1. - 0.65*smoothstep(5., 3., -eye_.z)*smoothstep(0.45, 0.2, abs(eye_.x)/max(-eye_.z, 0.1)); /* low between the lens and the dog */ transformed *= smoothstep(${BLOOM_FAR}., ${BLOOM_FAR - 1.5}, distance(modelMatrix[3].xyz, cameraPosition) + 1.4*vHue); // each bloom grows as you come near, at its own moment: the bed never pops in
  transformed.xz += blow(ip + position*2.)*transformed.y*transformed.y*0.22/(0.4 + transformed.y); transformed = bend(transformed, ip, clamp(position.y/0.6, 0., 1.2), 0.6);` });
// cards: aRect = left, right, bottom, top in the picture; position.x runs -1..1 across, position.y 0..1 up
const CARD = 'attribute vec4 aRect;', CARD_UV = 'vMapUv = vec2(mix(aRect.x, aRect.y, position.x*0.5 + 0.5), mix(aRect.z, aRect.w, position.y));';
const GLOW = `
  float blue_ = smoothstep(0.02, 0.16, diffuseColor.b - diffuseColor.g)*smoothstep(-0.02, 0.10, diffuseColor.b - diffuseColor.r); if (blue_ > 0.) { float t = vTint < 0. ? fract(vHue*29.7) : vTint, l = dot(diffuseColor.rgb, vec3(0.75, 0.95, 0.35)); diffuseColor.rgb = mix(diffuseColor.rgb, (t < 0.40 ? vec3(0.30,0.36,1.42) : t < 0.62 ? vec3(0.72,0.40,1.40) : t < 0.80 ? vec3(1.30,0.52,1.12) : vec3(0.80,0.98,1.50))*l, 0.85*blue_); } // the spikes: blue, violet, rose and pale blue plants; pink stays pink
  if (vTint >= 0.) { float g_ = diffuseColor.g, petal_ = smoothstep(0.015, 0.10, max(diffuseColor.r, diffuseColor.b) - g_), t = fract(vHue*53.3); if (petal_ > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, t < 0.10*step(5., vViewPosition.z) ? diffuseColor.rgb*0.35 + vec3(0.09,0.17,0.02) : t < 0.42 ? diffuseColor.rgb*vec3(0.92,0.62,0.80) : t < 0.76 ? diffuseColor.rgb : diffuseColor.rgb*1.10 + 0.04, petal_); } // in a drift: some plants in green bud, the rest deep, clear or pale
  diffuseColor.rgb *= vTint < -1.5 ? 0.90 + 0.18*vHue : 0.74 + 0.46*vHue;
  #if NUM_DIR_LIGHTS > 0
  diffuseColor.rgb *= 1. + vec3(1.25,1.05,0.45)*vRoot.a*vRoot.a*vShade*smoothstep(0.15, 0.95, -dot(normalize(vViewPosition), directionalLights[0].direction));
  #endif`; // no two plants equally light; against the sun the tips glow
// broad bands of color that run over the whole meadow, the same for the ground and for every blade on it, so a slope reads as one: 0 = cool and dark, 1 = warm and light
const SWATH = `float swath(vec2 p){ p += 1.6*vec2(sin(p.y*0.31), sin(p.x*0.27)); return 0.5 + 0.30*sin(p.x*0.17 + p.y*0.38 + 1.7*sin(p.x*0.07 - p.y*0.05)) + 0.20*sin(p.x*0.53 - p.y*0.24 + 2.*sin(p.y*0.11)); }`;
const clumpMat = (rootShade, wild) => baked(wild ? 'wild' : 'meadow', THREE.MeshLambertMaterial, { rootShade, normal: true, bends: true, head: CARD + ' attribute vec3 aGround; attribute vec4 aKeep; attribute vec3 aLie; ' + SWATH, vary: 'varying vec4 vRoot; varying float vBand, vTint, vSwath;',
  shade: 'diffuseColor.rgb = mix(diffuseColor.rgb, vRoot.rgb*(0.45 + 1.6*diffuseColor.g), 0.6*smoothstep(0.34, 0.02, vRoot.a)); diffuseColor.rgb *= 1. + 0.20*vBand*vRoot.a;' + (wild ? GLOW + '\nif (diffuseColor.g > max(diffuseColor.r, diffuseColor.b)) diffuseColor.rgb *= mix(vec3(0.62,0.80,0.86), vec3(1.18,1.07,0.84), vSwath)*(vTint < -1.5 ? 0.58 + 0.57*smoothstep(0.02, 0.42, vRoot.a) : 1.);' : ''), // rooted in the color of the ground; slow bands of light run over the tips with the wind
  begin: `${CARD_UV} ${FACE} vTint = aKeep.w; vSwath = swath(ip.xz); float away_ = distance(ip, cameraPosition), tiny = 1.; ${wild ? `vec3 eye_ = (viewMatrix*vec4(ip, 1.)).xyz; bool grass_ = vTint < -1.5; // far off a flower is tiny; between the lens and the dog plants stand low, to both sides tall
    tiny = mix(1., grass_ ? 0.75 : 0.5, smoothstep(12., 42., away_))*mix(1., 0.66, smoothstep(7.5, 5., away_)*smoothstep(0.34, 0.16, abs(eye_.x)/max(-eye_.z, 0.1)));` : ''} float wide = tiny*mix(aLie.z, min(aLie.z, 1.3), smoothstep(9., 28., away_)); float py = position.y${wild ? '*(aRect.z - aRect.w)*4.145' : ''}; // a low plant has a low card: fewer empty pixels to read
 
  float yaw = sin(ip.x*37. + ip.z*53.)*${wild ? '(grass_ ? 1.0 : 0.5)' : '0.5'}; side = mat2(cos(yaw), sin(yaw), -sin(yaw), cos(yaw))*side;
  transformed = vec3(side.x*position.x*0.5*wide, py - (wide - 1.)*0.05 + dot(aLie.xy, side*position.x*0.5*wide), side.y*position.x*0.5*wide); ${FOLD.replaceAll('NEAR', '0.4')} vRoot = vec4(aGround, py); vBand = smoothstep(0.1, 0.9, sin(ip.x*0.31 + ip.z*0.19 - uWindT*0.7 + 1.8*sin(ip.z*0.13 - ip.x*0.07 + uWindT*0.11)));
  transformed.y *= tiny*smoothstep(${GONE}., 40., away_)*smoothstep(0., ${SOFT}, clamp(aKeep.y/distance(mix(modelMatrix[3].xz, ip.xz, aKeep.z), cameraPosition.xz), aKeep.y/65., ${1 + SOFT}) - aKeep.x); // the last cards of a thinning chunk sink instead of vanishing
  ${wild ? 'float lean = fract(vHue*17.3) - 0.5; transformed.xz += side*lean*(grass_ ? 1.1 : 0.55)*py*py; transformed.y *= 0.80 + 0.45*fract(vHue*41.7);' : ''}
  transformed.xz += blow(ip)*0.09*py*py; transformed = bend(transformed, ip, py, 1.);` });
// trees.webp and leaf.webp hold light, not color: red = how sunlit, green below red = bark, blue below red = blossom (tools/blender/trees.py).
// This ramp paints it: blue-black shade, deep green, green, lime where the sun lands. vColor = hue of the tree; its green = how light it stands.
const RAMP = /* glsl */`vec3 leafLight(vec3 p, float lift, vec3 hue, float h) {
    float L = p.r*lift, bark = clamp((p.r - p.g)/(p.r + .02), 0., 1.), bloom = clamp((p.r - p.b)/(p.r + .02)*1.3, 0., 1.)*(1. - bark); vec3 tint = hue/hue.g; L *= hue.g;
    vec3 c = mix(vec3(.018,.060,.082), vec3(.042,.142,.066), smoothstep(.03, .20, L)); c = mix(c, vec3(.130,.262,.040), smoothstep(.18, .44, L)); c = mix(c, vec3(.58,.68,.12), smoothstep(.42, .80, L));
    c *= mix(vec3(1.), tint, .35 + .65*smoothstep(.1, .5, L)); c = mix(c, vec3(.040,.036,.052) + vec3(.50,.36,.25)*L, bark);
    return mix(c, (h < .5 ? vec3(1.,.30,.46) : vec3(1.,.86,.80))*(.12 + .9*L), bloom); }`;
const CREST = 'float high_ = (1. - fract(vMapUv.y*4.))*(vMapUv.y > 0.75 ? 1.8 : 1.), crest_ = mix(0.74, 1.34, smoothstep(0.30, 0.92, high_));\n  float side_ = fract(vMapUv.x*4.), row_ = vMapUv.y*4.; if (min(side_, 1. - side_) < 0.055 + 0.022*sin(row_*31.) + 0.018*sin(row_*83. + 1.)) discard;\n'; // the head of a far tree stands in the sun, its foot in shade; a crown that fills its cell ends in lobes, not in a straight cut
// for the woods that stand open: lit clumps and sky holes in the dark half of a crown (needs pic_, the picture's light)
const CLUMPS = `vec2 l_ = vMapUv*vec2(58., 74.) + vHue*vec2(23., 41.); l_.x += 0.9*sin(l_.y*0.7); float lump_ = sin(l_.x)*sin(l_.y + 0.8*sin(l_.x*0.6)), leafy_ = step(0.6*pic_.r, pic_.g + 0.02), bit_ = fract(sin(dot(floor(vMapUv*820.), vec2(12.99, 78.23)))*437.58);
    if (leafy_ > 0.5 && high_ > 0.42 && abs(fract(vMapUv.x*4.) - 0.5) > 0.24 && -lump_ + 0.9*pic_.r + 0.16*bit_ > 0.98) discard; pic_ = mix(pic_, pic_ + (0.16 + 0.44*pic_.r + 0.10*bit_)*step(0.5, pic_.g/max(pic_.r, 0.01)), smoothstep(0.05, 0.75, lump_ + 0.25*(bit_ - 0.5))*leafy_*smoothstep(0.62, 0.30, pic_.r*crest_));`;
const farTreeMat = (bark, sunny) => baked((bark ? 'trees-bark' : 'trees') + (sunny ? '-sunny' : ''), THREE.MeshBasicMaterial, { light: true, oneDepth: true, file: sunny ? 'trees-open' : 'trees', bark, head: CARD, vary: bark ? 'varying vec3 vStem;' : '', begin: `${CARD_UV} ${FACE}
  ${bark ? 'vStem = vec3(position.x*0.5*length(instanceMatrix[0].xyz), position.y*length(instanceMatrix[1].xyz), 0.);' : ''}
  transformed = vec3(side.x*position.x*0.5, position.y, side.y*position.x*0.5); transformed.xz += blow(ip*0.5)*0.008*position.y;`,
  shade: CREST + (sunny ? `vec3 pic_ = diffuseColor.rgb; ${CLUMPS} diffuseColor.rgb = pic_;\n` : '') + (bark ? `float lit_ = diffuseColor.r; bool stem_ = diffuseColor.g < 0.6*diffuseColor.r; diffuseColor.rgb = leafLight(diffuseColor.rgb, crest_, vColor, vHue);
    if (stem_ && abs(vStem.x) < 0.45) diffuseColor.rgb = mossy(barkAt(vec2(vStem.y + vHue*7., vStem.x*1.3 + 20. + vHue*9.), barkLod(vStem)), vStem + vHue*5., vStem.y, 0.35)*(0.14 + 0.95*lit_)*(0.45 + 0.55*cos(vStem.x*3.4 - 0.5));` : `if (diffuseColor.g < 0.6*diffuseColor.r) { vec2 b = vMapUv*vec2(900., 150.) + ${sunny ? '0.25' : '0.8'}*sin(vMapUv.yx*vec2(700., 900.)); diffuseColor.rgb *= ${sunny ? '0.72 + 0.45*abs(sin(1.6*b.x + 0.5*sin(b.y)))' : '0.55 + 0.75*abs(sin(b.x + 1.3*sin(b.y)))'}; } // furrows, where the picture holds a flat trunk
    diffuseColor.rgb = leafLight(diffuseColor.rgb, crest_, vColor, vHue);`) + (sunny ? '\n    if (leafy_ > 0.5) diffuseColor.rgb += (1. - smoothstep(0.08, 0.40, pic_.r*crest_*vColor.g))*vec3(0.044,0.074,0.046)*(0.45 + pic_.r);' : '') });
// a crown is a heap of leaf pictures, each opened toward the lens from its middle (color.g = half size / 4 m, 0 on the trunk). One about to touch the lens folds away.
const open = (a, b, melt = '') => `if (color.g > 0.) { vec3 eye = cameraPosition - (modelMatrix*instanceMatrix*vec4(position, 1.)).xyz, z = normalize((vec4(eye, 0.)*instanceMatrix).xyz), x = normalize(cross(vec3(0., 1., 0.), z));
  vec2 k = sign(fract(uv*vec2(4., 2.)) - 0.5)*color.g*4.*smoothstep(${a}, ${b}, length(eye))${melt}; transformed += x*k.x - cross(z, x)*k.y; }`, OPEN = open('0.7', '2.4');
const MELT = '*(1. - crown((viewMatrix*vec4(cameraPosition - eye, 1.)).xyz, lane(ip.xz)))'; // leaves on the way to the dog fold, they do not turn to grain
// a sunny crown: planes that face the sun are lit, the sun shines through the leaves at its rim, its shade is violet-green, and at its rim, where nothing dark lies behind the leaves, the sky looks through here and there
const SUNNY = `vTop = vRim = 0.; if (vLeaf > 0.5) { vec3 o_ = normalize(mat3(instanceMatrix)*vec3(position.x, (position.y - 6.)*1.2, position.z)), e_ = normalize(cameraPosition - ip - vec3(0., 4., 0.)); float back_ = 0.45 + 0.55*smoothstep(0.1, 0.9, dot(-e_, SUN_TO));
    vTop = smoothstep(0.05, 0.85, dot(o_, SUN_TO))*(0.35 + 0.65*color.r); vRim = back_*pow(1. - abs(dot(o_, e_)), 2.)*smoothstep(0.25, 0.85, color.r);
    vec2 d_ = normalize(ip.xz + 1e-3), w_ = (mat3(instanceMatrix)*position).xz; float u_ = dot(w_, vec2(-d_.y, d_.x)), v_ = position.y; if (v_ > 3.6 && abs(dot(o_, e_)) < 0.42 && sin(u_*1.9 + vHue*20.)*sin(v_*1.6 + vHue*40. + sin(u_*1.1)) > 0.70) transformed = position; }`.replaceAll('SUN_TO', `vec3(${new THREE.Vector3(...SUN.offset).normalize().toArray().map((q) => q.toFixed(3))})`);
export const treeMat = (bark, sunny) => baked((bark ? 'leaf-bark' : 'leaf') + (sunny ? '-sunny' : ''), THREE.MeshBasicMaterial, { light: true, file: 'leaf', bark, head: 'attribute vec4 color;', trunk: '(vLeaf < 0.5 ? stem() : hem())', vary: 'varying float vLit, vLeaf;' + (sunny ? ' varying float vTop, vRim;' : '') + (bark ? ' varying vec3 vStem, vTrunk;' : ''), begin: `${bark ? 'vTrunk = normal*step(color.g, 0.); vStem = transformed; ' : ''} vLeaf = step(1e-4, color.g); vLit = color.g > 0. ? 0.34 + 0.80*color.r + 0.42*smoothstep(0.72, 0.8, color.b) : 1.5*color.r; // one bough in four catches a fleck of sun
  ${bark ? open('1.6', '4.6', MELT) : open('0.7', '2.4', MELT)} ${sunny ? SUNNY : ''} transformed.xz += blow(ip + position)*0.05*smoothstep(2., 5., position.y);`,
  shade: (sunny ? `vec3 pic_ = diffuseColor.rgb; diffuseColor.rgb = leafLight(pic_, vLit + 0.55*vTop, vColor, vHue);
    if (vLeaf > 0.5) { float dim_ = 1. - smoothstep(0.08, 0.40, pic_.r*(vLit + 0.55*vTop)*vColor.g); diffuseColor.rgb += dim_*vec3(0.050,0.084,0.052)*(0.45 + pic_.r) + vRim*pic_.r*vec3(0.46,0.40,0.03); }` : 'diffuseColor.rgb = leafLight(diffuseColor.rgb, vLit, vColor, vHue);') + (bark ? 'if (dot(vTrunk, vTrunk) > 0.05) { float up = vStem.y; vec3 b = barkAt(vec2(up + 0.9*length(vStem.xz) + vHue*9., (atan(vTrunk.z, vTrunk.x)/6.2832 + 0.5)*3.), barkLod(vStem*1.2)); diffuseColor.rgb = mossy(b, vStem, up, 0.4)*(0.16 + 0.75*vLit)*vColor.g; }' : '') });

const quad = (rects) => { // one card per instance
  const g = new THREE.PlaneGeometry(2, 1).translate(0, 0.5, 0); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute('aRect', new THREE.InstancedBufferAttribute(new Float32Array(rects.flat()), 4)); return g;
};
const cell = (i, x = 0.5, y0 = 0, y1 = 1, rows = 2) => { const u = (i % 4 + 0.5) / 4, v = i >> 2; return [u - x / 4, u + x / 4, (v + 1 - y0) / rows, (v + 1 - y1) / rows]; };
/** The hue of a tree from a tint, and k = how light it stands (1 = in the sun). */
const hue = (tint, k = 1) => { const c = col(tint); return c.setRGB(Math.min(c.r / c.g, 1.8) * k, k, c.b / c.g * k); };

const TOPS = [0.86, 0.98, 0.89, 0.93, 0.87, 0.97, 0.66, 0.95, 0.87, 0.78, 0.40, 0.90]; // how high the plant reaches in each cell of wild.webp
const TINT = ['#ffffff', '#eaf4d0', '#d2e6bc', '#fff4e0'];
/** Things that plants must not hide, [{ x, z, r }]: meadows planted later stay short around them, more so on the +z side, where the camera follows. */
export const inSight = [];
const short = (x, z) => (inSight.some((o) => Math.hypot(x - o.x, z - o.z - o.r * 0.4) < o.r) ? 0.5 : 1);

/**
 * Plant a bank. where(kind, z, r) -> { x, z, s, cell } or null, called counts[kind] times per chunk ('clump' = a meadow
 * card, cell 0..7 of meadow.webp); tone(x, z) = the color of the ground; nothing grows below floor; extra = [{ kind, x, z, s, turn }] placed by hand; middle = blooms show by the distance to the middle of the strip, for a path between two banks; rootShade = cheaper shadows for thick turf; full = metres up to which every card is drawn; long = metres of bank in one draw call; own = each card thins by its own distance, not its chunk's: a wide bank stays thick round the dog; wild = cell 0..11 of wild.webp instead (see beds); a spot's lit = sun patch it stands in, hue = 0..1 picks the colour of its spikes (0.2 blue, 0.5 violet, 0.7 rose, 0.9 pale blue), sink = metres its stem stands in the ground; crisp = blooms at the lens stay sharp.
 */
/** Places where the plants are trodden down, so that who stands there can be seen: { x, z }. A level fills it before it plants. */
export const trodden = [];
const tread = (x, z) => trodden.reduce((k, c) => Math.min(k, 0.3 + 0.7 * THREE.MathUtils.smoothstep(Math.hypot(x - c.x, z - c.z), 4.5, 7)), 1);
export function plantMeadow(scene, { z0, z1, ground, tone, floor = -0.1, counts, where, extra = [], middle = false, rootShade = false, full = 26, own = false, wild = false, crisp = false, long = CHUNK, r }) {
  const lie = (w) => { const { x, z, s, cell } = w; // grass lies across its neighbours, 1.75 times as wide as it was drawn near the lens, and follows the slope; one card in three makes room (width 0 draws nothing); at the edge of the green and beside a step it keeps to itself
    if (!wild || (cell !== 6 && cell !== 7)) return [0, 0, 1]; const e = 0.9 * s, h = ground(x, z), at = [[e, 0], [-e, 0], [0, e], [0, -e]].map(([i, j]) => [ground(x + i, z + j), tone(x + i, z + j)]), k = (a, b) => THREE.MathUtils.clamp((a[0] - b[0]) / (2 * e), -0.4, 0.4);
    return at.every(([y, c]) => y > floor && Math.abs(y - h) < 0.7 * e && c.g > c.r * 1.08) ? [k(at[0], at[1]), k(at[2], at[3]), luck(w, 9) < 0.36 ? 0 : 1.75] : [0, 0, 1.05]; };
  for (let z = z0; z < z1; z += long) {
    const near = new THREE.Group(), lod = new THREE.LOD(), mid = z + long / 2, all = []; let cx = -1e4;
    for (const kind in counts) {
      const spots = extra.filter((e) => e.kind === kind && e.z >= z && e.z < z + long && ground(e.x, e.z) > floor);
      for (let i = 0; i < counts[kind]; i++) { const w = where(kind, z + r() * long, r); if (w && ground(w.x, w.z) > floor) { w.s *= short(w.x, w.z); spots.push(w); cx = Math.max(cx, w.x); } } // cx: the waterside edge, where the distance is measured
      if (spots.length) all.push([kind, spots]);
    }
    if (middle && all.length) { const xs = all.flatMap(([, q]) => q.map((w) => w.x)); cx = xs.reduce((p, q) => p + q) / xs.length; }
    const y0 = all.length ? ground(cx, mid) : 0; lod.position.set(cx, y0, mid); // on its own ground, or a chunk far down a hillside would count as far away
    for (const [kind, spots] of all) {
      const clump = kind === 'clump', tall = kind === 'sunflower' || kind === 'hibiscus', im = new THREE.InstancedMesh(clump ? quad(spots.map((w) => { const q = cell(w.cell, 0.485, 0.015, wild ? TOPS[w.cell] : 0.98, wild ? 4 : 2); return wild && luck(w, 6) < 0.5 ? [q[1], q[0], q[2], q[3]] : q; })) : model(kind, tall ? 1.3 : 0.7), clump ? clumpMat(rootShade, wild) : bloomMat(crisp), spots.length);
      spots.forEach((w, i) => {
        const o = P.set(w.x - cx, ground(w.x, w.z) - y0 - (clump ? 0.04 : 0.02) - (w.sink || 0), w.z - mid);
        im.setMatrixAt(i, M.compose(o, Q.setFromEuler(clump ? E.set(0, 0, 0) : E.set((r() - 0.5) * 0.2, w.turn ?? r() * 6.28, (r() - 0.5) * 0.2)), S.setScalar(w.s * tread(w.x, w.z)))); im.setColorAt(i, col(clump ? TINT[(r() * 4) | 0] : '#ffffff').multiplyScalar(1 + (w.lit || 0)));
      });
      if (clump) im.geometry.setAttribute('aGround', new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap((w) => tone(w.x, w.z).toArray())), 3));
      if (clump) im.geometry.setAttribute('aKeep', new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap((w, i) => [i / spots.length, full, own ? 1 : 0, wild && (w.cell === 6 || w.cell === 7) ? -2 : w.hue ?? -1])), 4)); // place in the thinning order
      if (clump) im.geometry.setAttribute('aLie', new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap((w) => lie(w))), 3)); // the slope it stands on, and how wide it lies
      if (clump) im.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 0.75); // the card's true reach; also keeps it out of the water mirror
      im.computeBoundingSphere(); im.receiveShadow = true; im.castShadow = tall; // small plants stay out of the shadow pass
      if (clump) { // the meadow thins with distance, where the cards overlap most, and sinks into its ground
        const n = spots.length; im.onBeforeRender = (_, __, cam) => { const d = Math.hypot(cam.position.x - cx, cam.position.z - mid); im.count = d > GONE + long ? 0 : Math.ceil(n * THREE.MathUtils.clamp(full / (own ? Math.max(d - 9.5 - long / 2, 1) : d), full / 65, 1)); }; im.position.copy(lod.position); scene.add(im); // its own place, so near chunks are drawn first and hide the rest
      } else near.add(im);
    }
    lod.addLevel(near, 0); lod.addLevel(new THREE.Object3D(), BLOOM_FAR, 0.05); scene.add(lod);
  }
}

let turfPic;
/** Gives a ground shader `vec3 turf(vec2 xz, float n, float dist, float lod)`: a painted meadow from straight above (blades, clover, small flowers, dry stalks, bare earth with stones), so the ground between the cards is growth too. n = slow noise 0..1; lod = turfLod(xz), taken outside any branch. */
export function turfed(sh) {
  if (!turfPic) { turfPic = new THREE.TextureLoader().load(`${BASE}bake/turf.webp`); turfPic.colorSpace = THREE.SRGBColorSpace; turfPic.wrapS = turfPic.wrapT = THREE.RepeatWrapping; }
  sh.uniforms.uTurf = { value: turfPic };
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    uniform sampler2D uTurf;
    ${SWATH}
    float turfLod(vec2 p){ vec2 uv = p/2.4, dx = dFdx(uv), dy = dFdy(uv), side = 0.5*log2(max(vec2(dot(dx, dx), dot(dy, dy)), 1e-9)); return 9.6 + max(max(side.x, side.y) - 1., 0.5*(side.x + side.y)); }
    vec3 turf(vec2 p, float n, float dist, float lod){ // the picture jumps to a new place every few metres, so the tile never shows; the second place is read only where two meet
      vec2 uv = p/2.4; float k = n*6., i = floor(k), f = k - i;
      vec3 a = textureLod(uTurf, uv + sin(vec2(3., 7.)*i), lod).rgb; if (f > 0.75) a = mix(a, textureLod(uTurf, uv + sin(vec2(3., 7.)*(i + 1.)), lod).rgb, smoothstep(0.78, 0.97, f + 0.25*(a.g - 0.3)));
      a = mix(a, vec3(0.55,1.05,0.28)*a.g, smoothstep(0.95, 1.2, a.r/a.g)*max(smoothstep(4., 12., dist), smoothstep(0.62, 0.45, n))); // bare earth shows near the dog and in some places only
      a.r = min(a.r, a.g*1.35); // the light below is warm: keep the earth brown, not red
      float b_ = swath(p), g_ = smoothstep(0.02, 0.10, a.g - a.r + 0.03); vec3 deep = a*a*vec3(2.6,2.4,2.2) + a*0.46; // near you look between the blades: deep shade with a few lit ones
      return mix(a*1.25, mix(deep, a*vec3(1.55,1.75,0.95), smoothstep(5., 26., dist))*mix(vec3(0.62,0.80,0.86), vec3(1.18,1.07,0.84), b_), g_); }`); // far off you see the lit tips
}

/** Drawn bark: `barkAt(vec2(metres along the trunk, strips round it), lod)` reads the last row of wild.webp; every strip slides to its own place, a furrow hides the joint. `mossy(bark, place, height, how much)` lays moss on it. */
export function barked(sh) {
  sh.uniforms.uBark = { value: clumpMat(true, true).map };
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    uniform sampler2D uBark;
    float barkLod(vec3 p){ return clamp(log2(max(length(dFdx(p)), length(dFdy(p)))*640.) - 0.3, 0., 5.); }
    vec3 barkAt(vec2 q, float lod){ float s = floor(q.y), v = q.y - s; return textureLod(uBark, vec2(fract(q.x/3.2 + fract(sin(s*12.7 + 3.)*437.5)), 0.752 + 0.246*v), lod).rgb; }
    vec3 mossy(vec3 b, vec3 p, float h, float much){ float n = sin(p.x*5.1 + 2.*sin(p.y*2.3)) + sin(p.z*6.3 + 1.7*sin(p.y*3.1 + p.x*2.)) + 0.6*sin(p.y*9. + p.x*13.) + 0.5*sin(p.z*23. - p.y*17.), m = smoothstep(0.1, 0.5, 0.26*n + much + 0.75*exp(-h*1.1) - 0.55 + 0.7*(b.g - 0.2));
      return mix(b, mix(vec3(0.05,0.10,0.02), vec3(0.36,0.46,0.07), clamp(b.g*1.7 + 0.12*n, 0., 1.)), m); }`);
}

// one colour to a drift: [cell, hue of its spikes and small blooms]
const HEARTS = [[1, 0.2, 5], [2, 0.7, 5], [3, 0.2, 5], [1, 0.5, 2], [2, 0.7, 3], [11, 0.2, 1], [5, 0.9, 2], [1, 0.5, 3], [3, 0.9, 1]]; // and the few others that stand among them
/** The drift (x, z) lies in, some 6 m wide: mine = its [cell, hue] or null for quiet grass, heart = 0 on the border .. 1 well inside, id = 0..1. */
function drift(x, z, rich) {
  const W = 5.5, i0 = Math.floor(x / W), j0 = Math.floor(z / W), h = (i, j, n) => { const f = Math.sin(i * 127.1 + j * 311.7 + n * 74.7) * 43758.5453; return f - Math.floor(f); };
  let near = 9, next = 9, a = 0, b = 0; for (let i = i0 - 1; i < i0 + 2; i++) for (let j = j0 - 1; j < j0 + 2; j++) { const d = Math.hypot(i + 0.15 + 0.7 * h(i, j, 1) - x / W, j + 0.15 + 0.7 * h(i, j, 2) - z / W); if (d < near) { next = near; near = d; a = i; b = j; } else if (d < next) next = d; }
  return { mine: h(a, b, 3) < (rich ? 0.12 : 0.26) ? null : HEARTS[(h(a, b, 4) * HEARTS.length) | 0], heart: Math.min(1, (next - near) * 2.2), id: h(a, b, 5) };
}
/** Drifts of one colour some 6 m wide, thick in the middle and frayed at the edge, with quiet grass between them. rich = a dense meadow: flowers of other colours stand in every drift, and some in the grass between. Gives { s, cell, hue }. */
export function drifts(x, z, r, rich) {
  const { mine, heart } = drift(x, z, rich), t = r(), q = r();
  if (rich && q < (mine ? 0.66 + 0.26 * heart : 0.52)) { const v = luck({ x, z }, 10), o = !mine || v < 0.28 ? HEARTS[(luck({ x, z }, 4) * HEARTS.length) | 0] : mine; return { s: 0.36 + 0.22 * heart + t ** 3, cell: v < 0.08 ? 5 : o[0], hue: v < 0.08 ? 0.9 : o[1] }; }
  if (mine && q < 0.34 + 0.46 * heart) { const s = 0.30 + 0.22 * heart + 1.0 * t ** 3; return luck({ x, z }, 8) < 0.12 ? { s: s * 1.1, cell: mine[2], hue: 0.9 } : { s, cell: mine[0], hue: mine[1] }; }
  return q > 0.9 ? { s: 0.7 + 0.6 * t, cell: 4, hue: 0.9 } : !mine && q < 0.07 ? { s: 0.35 + 0.3 * t, cell: 5, hue: 0.9 } : { s: 0.34 + 0.6 * t * t, cell: q < 0.62 ? 6 : 7 };
}
/**
 * One plant of the wild meadow (cells of wild.webp: 0 mixed, 1 blue, 2 pink, 3 yellow, 4 seed grass, 5 white dots, 6 broad grass, 7 tall grass, 8 fern, 9 shade grass, 10 wood floor with mushrooms, 11 orange spikes).
 * The drifts above, with real blooms only in the heart of a drift of their colour, and dark 0..1 = how deep under the trees: there ferns stand in groups of all sizes on a low wood floor.
 * Gives { s, cell, hue } for plantMeadow, or null. Use it as it is: a level that mixes other colours in loses the drifts.
 */
export function beds(kind, x, z, r, dark = 0, rich) {
  if (kind === 'clump' && r() >= dark) return drifts(x, z, r, rich);
  const { mine, heart, id } = drift(x, z, rich), t = r(), q = r();
  if (kind !== 'clump') return dark > 0.5 || !mine || heart < 0.25 || (kind === 'daisy' && mine[0] !== 5 && mine[0] !== 3) || (kind === 'cosmos' && mine[0] !== 2) ? null : { s: 0.6 + t * t * 0.9 };
  return q < (id > 0.62 && heart > 0.3 ? 0.42 : 0.03) ? { s: 0.34 + 0.95 * t * t, cell: 8 } : q < 0.55 ? { s: 0.36 + 0.5 * t, cell: 9 } : q < 0.64 ? { s: 0.4 + 0.5 * t, cell: 7 } : q < 0.86 ? { s: 0.34 + 0.3 * t, cell: 10 } : { s: 0.3 + 0.3 * t, cell: q < 0.93 ? 6 : 5 };
}

// sunlight falling through leaves: soft planes that run down the sun's line from a crown (x, y, z) and turn round it to face the camera; one draw call
export function shafts(scene, from) {
  const pos = [], uv = [], idx = [];
  from.forEach(([x, y, z, w], i) => { for (const [a, b] of [[-w, 0], [w, 0], [-w, 1], [w, 1]]) { pos.push(x, y, z); uv.push(a, b + i * 2); } const n = i * 4; idx.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: wind },
    vertexShader: `varying vec2 vQ; varying float vI, vFar, vNear; const vec3 D = vec3(-0.203,-0.545,0.814); void main(){ vI = floor(uv.y*0.5); vQ = vec2(sign(uv.x), uv.y - vI*2.);
      vec3 p = position + D*vQ.y*(position.y + 0.3)/0.545, c = cameraPosition - p; p += normalize(cross(D, c))*uv.x*(1. + 0.5*vQ.y); vFar = distance(p, cameraPosition);
      vec3 o = cameraPosition - position; vNear = smoothstep(1., 3.8, length(o - D*clamp(dot(o, D), 0., (position.y + 0.3)/0.545))); // a whole beam fades as the camera walks up to it; it used to fill the page and go out in 3 frames
      gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }`,
    fragmentShader: `varying vec2 vQ; varying float vI, vFar, vNear; uniform float uTime; void main(){ float x = vQ.x, e = 1. - x*x, rays = 0.55 + 0.45*sin(x*7. + vI*2.3 + 0.25*uTime)*sin(x*3.1 - vI + 0.17*uTime);
      gl_FragColor = vec4(vec3(1.,0.90,0.62)*0.22*e*(0.35 + 0.65*e)*rays*smoothstep(0., 0.25, vQ.y)*smoothstep(1., 0.45, vQ.y)*smoothstep(2., 6., vFar)*vNear*smoothstep(70., 30., vFar), 1.); }` }));
  m.frustumCulled = false; m.renderOrder = 5; m.layers.set(1); scene.add(m); return m; // layer 1: not in the mirror
}

let shade;
export const treeShade = () => { // the shadow of cards that open toward the lens
  if (!shade) { shade = foliageDepth(treeMat().map); shade.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${OPEN}`); }; }
  return shade;
};
/** Boughs of a hand-made tree: list of { p, s: half size in metres, k: light, 0.2 deep shade .. 1.2 full sun, tint }; sprig = loose twigs instead of dense clumps, without a shadow. Three draw calls. */
export function leafMass(scene, list, sprig = false) {
  for (let c = 0; c < 3; c++) {
    const mine = list.filter((_, i) => i % 3 === c).sort((a, b) => b.p.z - a.p.z), g = new THREE.BufferGeometry().setIndex([0, 1, 2, 0, 2, 3]), u = c / 4, v = sprig ? 0.5 : 0, e = 0.004;
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute([0.40, 0.40, 1.14, 1.14].flatMap((r) => [r, 0.25, 0, 1]), 4));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([u + e, v + 0.5 - e, u + 0.25 - e, v + 0.5 - e, u + 0.25 - e, v + e, u + e, v + e], 2)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.42);
    const im = new THREE.InstancedMesh(g, treeMat(), mine.length); mine.forEach(({ p, s, k, tint = '#fff' }, i) => { im.setMatrixAt(i, M.compose(p, Q.identity(), S.setScalar(s))); im.setColorAt(i, hue(tint, k)); });
    im.computeBoundingSphere(); im.castShadow = !sprig; im.customDepthMaterial = treeShade(); im.name = sprig ? 'sprigs' : 'boughs'; im.renderOrder = sprig ? -2 : -1; scene.add(im);
  }
}

const GOLD = '#f2c23c', AMBER = '#ee9a34', LEMON = '#dfe65a', OLIVE = '#d6dc8c', SEA = '#a8d8c0', PLAIN = '#ffffff';
const luck = (p, n) => { const f = Math.sin(p.x * 12.9898 + p.z * 78.233 + n * 37.719) * 43758.5453; return f - Math.floor(f); }; // by place: takes nothing from the level's own random row
// near trees: model, its height, its share of the wood, its hues
const NEAR = [['oak', 10, 0.32, [PLAIN, OLIVE, SEA]], ['wide', 9, 0.18, [PLAIN, OLIVE]], ['pecan', 11, 0.18, [PLAIN, LEMON]], ['airy', 9, 0.16, [LEMON, GOLD, LEMON]], ['spruce', 12, 0.16, [SEA, PLAIN]]];
/** Trees to walk under: spots = [{ p, h, turn, k, tint, kind }] (k: light, below 1 for a dark tree). The place picks the kind unless `kind` names one (4 = spruce); a tinted one is an airy tree. */
export function nearTrees(scene, spots, bark = false, sunny = false) {
  const kinds = NEAR.map(() => []);
  for (const o of spots) { let q = luck(o.p, 1), c = 0; while (c < NEAR.length - 1 && (q -= NEAR[c][2]) > 0) c++; kinds[o.kind ?? (o.tint ? 3 : c)].push(o); }
  NEAR.forEach(([name, H,, hues], c) => {
    const mine = kinds[c]; if (!mine.length) return; const im = new THREE.InstancedMesh(model(name, H, 'trees'), treeMat(bark, sunny), mine.length);
    mine.forEach((o, i) => { const { p, h, turn, k = 1, tint } = o, s = h / H * (name === 'spruce' ? 1.15 : 1) * (o.kind == null ? [0.76, 0.86, 1, 1.16, 1.38] : [0.9, 0.98, 1.1, 1.26])[(luck(p, 2) * (o.kind == null ? 5 : 4)) | 0], w = 0.88 + 0.26 * luck(p, 6); im.setMatrixAt(i, M.compose(p, Q.setFromEuler(E.set(0, turn * 2 + luck(p, 5) * 6.28, 0)), S.set(s * w, s * (1.94 - 0.94 * w), s * w))); im.setColorAt(i, hue(tint || hues[(luck(p, 3) * hues.length) | 0], (0.6 + 0.4 * k) * (0.60 + 0.48 * luck(p, 4)) * (name === 'spruce' ? 1.05 : 1))); });
    im.computeBoundingSphere(); im.castShadow = true; im.customDepthMaterial = treeShade(); im.name = name; scene.add(im);
  });
}

/** One oak that leans out over the water toward `face` (radians, 0 = +x, a quarter = -z), `s` times its size. Gives the place on its longest limb where a rope hangs. */
export function leaningTree(scene, p, face, s) {
  const im = new THREE.InstancedMesh(model('oak' + LEAN, 10, 'trees'), treeMat(false, true), 1); im.setMatrixAt(0, M.compose(p, Q.setFromEuler(E.set(0, face, 0)), S.setScalar(s))); im.setColorAt(0, hue(PLAIN, 1.05));
  im.computeBoundingSphere(); im.castShadow = true; im.customDepthMaterial = treeShade(); im.name = 'leaning'; scene.add(im); return new THREE.Vector3(5.9, 4.0, 1.55).applyMatrix4(M);
}

// trees.webp, 4 x 4: [half width inside the cell, height factor, hues]
const OAKS = [PLAIN, OLIVE, SEA, PLAIN], FIRS = [SEA, SEA, PLAIN], LIGHT = [LEMON, LEMON, GOLD, PLAIN, AMBER];
const TREES = [[0.49, 0.95, OAKS], [0.48, 1.05, OAKS], [0.49, 0.84, OAKS], [0.43, 1.22, OAKS], [0.45, 1.2, OAKS], [0.29, 0.9, LIGHT], [0.45, 0.92, LIGHT], [0.28, 1.25, [PLAIN, LEMON]], [0.26, 1.3, FIRS], [0.32, 1.15, FIRS], [0.15, 1.35, FIRS], [0.49, 1.05, OAKS], [0.5, 1, [PLAIN, OLIVE, LEMON]], [0.5, 1, [PLAIN]], [0.48, 0.75, [PLAIN, SEA, LEMON, GOLD]], [0.5, 1, [OLIVE, PLAIN, LEMON]]];
const STANDS = [[0, 1, 2, 11, 0], [8, 9, 8, 10, 3], [3, 4, 11, 1, 5], [5, 6, 0, 3, 7], [1, 2, 9, 11, 4]], SHRUBS = [12, 12, 15, 14, 13, 15, 12, 14]; // like grows beside like
const FULL = { 3: 11 }; // in an open wood each tree is seen for itself: the picture with a hole and a bare trunk in its crown gives way to the closed one that trees-open.webp has in cell 11
const skyline = (p) => { const q = luck({ x: Math.round(Math.atan2(p.x, p.z) * 4.2), z: 3 }, 8); return q < 0.3 ? 0.5 : q > 0.82 ? 1.22 : 1; }; // by the direction from the middle of the level, so rows one behind the other part at the same place and the sky comes down there
/** True in the directions, seen from the middle of a level, where the wood stands open: there the far trees and the near crowns leave the sky free, and the hedge stays low. */
export const glade = (p) => luck({ x: Math.round(Math.atan2(p.x, p.z) * 4.2), z: 3 }, 8) < 0.56;
/** A line of whole trees (or bushes) between a and b, one card each, front row first so that it hides the rest early. Kinds stand in groups, with a stray among them. */
const clamp01 = (q) => Math.min(Math.max(q, 0), 1);
export function mixedTreeline(scene, a, b, { n = 40, h = [7, 13], depth = 8, bush = false, bark = false, r, lit = 1, veil, hole, open = false }) { // lit: light of the row; veil: the color of the air before it; hole(point): sky, nothing grows there; open: no trees and only a low hedge in a glade (their two rolls are still taken, so the rest of the level stays where it was)
  const back = new THREE.Vector3(b.z - a.z, 0, a.x - b.x).normalize(), long = a.distanceTo(b);
  const all = Array.from({ length: n }, (_, i) => {
    const i_ = (i + r()) / n, k = clamp01(i_ + 1.5 / long * Math.sin(i_ * long * 0.75 + a.x)), d = (r() - 0.5) * depth, q = r(), v = r(), at = new THREE.Vector3().lerpVectors(a, b, k).addScaledVector(back, d), g = { x: Math.floor((k * long + a.x + a.z) / 13), z: Math.round(a.x) }; // g: one stand is 13 m long
    const stand = STANDS[(luck(g, luck(at, 1) < 0.16 ? 9 : 1) * STANDS.length) | 0], c = bush ? SHRUBS[(q * SHRUBS.length) | 0] : FULL[open && stand[(q * stand.length) | 0]] ?? stand[(q * stand.length) | 0];
    return { k, d, c, at, H: (h[0] + (0.25 * luck(g, 2) + 0.75 * v) * (h[1] - h[0])) * TREES[c][1] * (bush ? (0.75 + 0.5 * luck(at, 7)) * (open && glade(at) ? Math.min(1, 2 / h[1]) : 1) : skyline(at) * [0.50, 0.62, 0.72, 0.95, 1.12, 1.42][(luck(at, 7) * 6) | 0]) }; // they crowd and part along the line; clear steps in height
  }).filter(({ at }) => !hole?.(at) && !(open && !bush && glade(at) && (r(), r(), true))).sort((p, q) => Math.abs(a.x + back.x * p.d) - Math.abs(a.x + back.x * q.d));
  if (!all.length) return; // nothing left of the row: a mesh without colors would spoil the shared material
  const im = new THREE.InstancedMesh(quad(all.map(({ c, at }) => { const q = cell(c, TREES[c][0], 0.03, 1, 4); r(); return SUN.offset[2] * at.x > SUN.offset[0] * at.z ? [q[1], q[0], q[2], q[3]] : q; })), farTreeMat(bark && !bush, open), all.length);
  all.forEach(({ k, c, H, at }, i) => {
    const w = TREES[c][0] * 2 * H * 1.06, hues = TREES[c][2]; im.setMatrixAt(i, M.compose(at.setY(a.y + (b.y - a.y) * k - H * 0.04), Q.identity(), S.set(w, H * 1.06 * 0.97, w))); im.setColorAt(i, hue(veil && luck(at, 6) < 0.8 ? veil : hues[(r() * hues.length) | 0], lit * (0.62 + 0.46 * luck(at, 4)) * (c > 7 && c < 11 ? 0.95 : 1)));
  });
  im.computeBoundingSphere(); im.name = bush ? 'bushes' : 'treeline'; scene.add(im);
}
