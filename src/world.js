// Shared engine for dog-controlled outdoor levels: renderer, sky, sun, water, player dog
// (swim / wade / walk), buddy AI, treats to collect, and a fetch race. Levels only build scenery.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createPainterlyRenderer, makeRiverbedMaterial } from './painterly.js';
import { createDog } from './dog.js';
import { makePals } from './alive.js';
import { gaitFrameMs, OLD_GAIT } from './gait.js';
import { BREED_ORDER } from './breeds.js';
import { placeTree, updateTrees } from './trees.js';
import { addDetail, matte, TEX, WET } from './textures.js';
import { CINEMA, LENS, SUMMER, SUN } from './cinema.js';
import { makeAir } from './air.js';
import { mirrorWater } from './mirror.js';
import { makeSky, makeLeafPool, makeGrass, updateBrush } from './scenery.js';
import { clearWay, openSight, updateSight } from './sight.js';
import { createSound, createSpecks } from './feel.js';
import { touchButtons, steer, farUp, BREED_KEYS } from './touch.js';
import { createMarks } from './marks.js';
import { createCombat } from './combat.js';
import { inSight, trodden } from './flora.js';
import { createGuide, phone } from './guide.js';
import { createScent, SCENT } from './scent.js';
import { createThings } from './things.js';
export { addDetail, matte, TEX, placeTree };

export const LEVEL_ORDER = ['swimhole', 'trail', 'bluff', 'creek', 'river', 'station', 'swimstation'];
export const nextLevel = (cur) => LEVEL_ORDER[(LEVEL_ORDER.indexOf(cur) + 1) % LEVEL_ORDER.length];
export { THREE, makeRiverbedMaterial };

/** 0 on a wide window, 1 on a phone held upright: the camera steps back so the dogs do not hide the way. */
export const upright = () => THREE.MathUtils.clamp((1.1 - innerWidth / innerHeight) / 0.6, 0, 1);

export function seeded(seed = 7) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

export function softTexture(draw, size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Instanced scatter: place(i) -> { p: Vector3, s: Vector3|number, c?: Color, rot?: Euler } */
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), SV = new THREE.Vector3(), EU = new THREE.Euler();
export function scatter(scene, geo, mat, n, place, { cast = false, receive = true } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, n);
  for (let i = 0; i < n; i++) {
    const { p, s = 1, c, rot } = place(i);
    M.compose(p, Q.setFromEuler(rot || EU.set(0, Math.random() * 6.28, 0)), typeof s === 'number' ? SV.setScalar(s) : s);
    im.setMatrixAt(i, M); if (c) im.setColorAt(i, c);
  }
  im.castShadow = cast; im.receiveShadow = receive; scene.add(im); return im;
}

/** Ground mesh from a height function with per-vertex colors. */
export function terrain(scene, { w, d, cx = 0, cz = 0, seg = 1.6, height, color, material, detail = null }) {
  const g = new THREE.PlaneGeometry(w, d, Math.round(w * seg), Math.round(d * seg)).rotateX(-Math.PI / 2).translate(cx, 0, cz);
  const P = g.attributes.position, col = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), y = height(x, z);
    P.setY(i, y);
    const c = color(x, z, y); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const mat = material || matte();
  mat.vertexColors = true;
  if (detail) addDetail(mat, detail, { scale: 0.3, strength: 0.75 });
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.name = 'ground'; scene.add(m); return m;
}

/** Trees, bushes, leaf clumps and far tree lines (clumps share one instanced pool). */
export function makeForest(scene, rnd, max = 5000) {
  const pool = makeLeafPool(scene, max);
  const blob = (x, y, z, s, c) => pool.add(x, y, z, s * (1 + rnd() * 0.4), s * (0.7 + rnd() * 0.3), s * (1 + rnd() * 0.4), rnd() * 6.28, c);
  return {
    blob, mesh: pool.mesh,
    /**
     * Far bank of trees that closes the horizon: n rounded crowns between points a and b (Vector3, feet on the ground).
     * h = [min, max] height m, depth = how far the band goes back, cols = hex list,
     * ground(x, z) = plants each crown on the terrain instead of on the straight line a-b.
     */
    treeline(a, b, { ground = null, n = 30, h = [7, 12], depth = 8, cols = ['#8fb04a', '#6f9a3c', '#a9bf4e', '#57853a', '#c2c552'] } = {}) {
      const back = new THREE.Vector3(b.z - a.z, 0, a.x - b.x).normalize();
      for (let i = 0; i < n; i++) {
        const k = (i + rnd()) / n, dd = (rnd() - 0.5) * depth, H = h[0] + rnd() * (h[1] - h[0]), c = new THREE.Color(cols[(rnd() * cols.length) | 0]);
        const x = a.x + (b.x - a.x) * k + back.x * dd, z = a.z + (b.z - a.z) * k + back.z * dd, y = ground ? ground(x, z) : a.y + (b.y - a.y) * k;
        for (let j = 0; j < 7; j++) { // a skirt of low clumps, then a dome
          const u = j / 6, r = H * 0.3 * (1 - u * 0.45), q = rnd() * 6.28, off = H * 0.24 * (1 - u);
          blob(x + Math.cos(q) * off, y + H * (0.16 + u * 0.66), z + Math.sin(q) * off, r, c.clone().multiplyScalar(0.8 + u * 0.35));
        }
      }
    },
    /** Real branching tree (EZ-Tree). base Vector3, height m; yellow 0..1 picks golden aspens. */
    tree(base, h = 7, lean = null, spread = 3.6, yellow = 0) {
      return placeTree(scene, base, { height: h * 1.25, rnd, variant: rnd() < yellow ? 5 : (rnd() * 5) | 0 });
    },
    bush(base, h = 1.2) { return placeTree(scene, base, { height: h, bush: true, rnd }); },
  };
}

/**
 * Clear painted water. With ground(x, z) the bed depth is baked into a small texture, so the color runs
 * gold shallows -> jade -> deep teal and fades out at the shore, as in the paintings.
 * area {x0,x1,z0,z1} = where the bed is sampled; outside it the edge value repeats.
 */
export function makeWater(scene, { w, d, cx = 0, cz = 0, y = 0, color = '#138a80', clear = 0.38, opacity = 0.5, ground = null, area = null, deep = '#0b4f58', maxDepth = 2.2, trees = '#5f8a34', toSun = SUN.offset, mirror = false, reef = null, wake = false }) {
  const N = 256, A = area || { x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2 };
  const data = new Uint8Array(N * N * 4).fill(128);
  if (ground) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const dep = y - ground(A.x0 + (i + 0.5) / N * (A.x1 - A.x0), A.z0 + (j + 0.5) / N * (A.z1 - A.z0));
    data[(j * N + i) * 4] = THREE.MathUtils.clamp(dep / maxDepth, 0, 1) * 255; data[(j * N + i) * 4 + 1] = THREE.MathUtils.clamp(dep + 0.5, 0, 1) * 255; // green: finer, and signed, for the shoreline
  }
  const depthTex = new THREE.DataTexture(data, N, N); depthTex.magFilter = depthTex.minFilter = THREE.LinearFilter; depthTex.needsUpdate = true;
  const uniforms = { uTime: { value: 0 }, uDepth: { value: depthTex }, uArea: { value: new THREE.Vector4(A.x0, A.z0, A.x1 - A.x0, A.z1 - A.z0) }, uDeep: { value: new THREE.Color(deep) }, uTrees: { value: new THREE.Color(trees) }, uToSun: { value: new THREE.Vector3(...toSun) }, uDogs: { value: Array.from({ length: 4 }, () => new THREE.Vector3(1e4, 0, 1e4)) }, uWake: { value: Array.from({ length: 4 }, () => new THREE.Vector2()) } };
  const v = new THREE.Vector2();
  const follow = (dogs, dt) => dogs.slice(0, 4).forEach((d, i) => { // where the dogs are and how fast they move, for clear water over legs and for foam
    const p = d.group.position, q = uniforms.uDogs.value[i];
    if (dt > 0) { v.set(p.x - q.x, p.z - q.z).divideScalar(dt); if (v.length() > 12) v.set(0, 0); uniforms.uWake.value[i].lerp(v, 1 - Math.exp(-dt * 5)); }
    q.copy(p);
  });
  if (mirror) return mirrorWater(scene, { w, d, cx, cz, y, ground, uniforms, follow, reef, wake });
  const mat = new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.12, depthWrite: false });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW = (modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uTime; uniform sampler2D uDepth; uniform vec4 uArea; uniform vec3 uDeep, uTrees, uToSun, uDogs[4]; uniform vec2 uWake[4]; varying vec3 vW;
        float w_h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float w_n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(w_h(i),w_h(i+vec2(1,0)),f.x),mix(w_h(i+vec2(0,1)),w_h(i+vec2(1,1)),f.x),f.y); }
        vec3 w_d(vec2 p){ // noise value and its slope in one go
          vec2 i=floor(p), f=fract(p), u=f*f*(3.-2.*f), du=6.*f*(1.-f);
          float a=w_h(i), b=w_h(i+vec2(1,0)), c=w_h(i+vec2(0,1)), k=a-b-c+w_h(i+vec2(1,1));
          return vec3(a+(b-a)*u.x+(c-a)*u.y+k*u.x*u.y, du*(vec2(b-a,c-a)+k*u.yx)); }
        vec3 w_oct(vec2 p, mat2 m, vec2 v, float a){ vec3 n = w_d(m*p + v*uTime); return vec3(n.x-0.5, n.yz*m)*a; }
        float w_dep(vec2 p){ return texture2D(uDepth, (p-uArea.xy)/uArea.zw).r; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float wDist = length(cameraPosition - vW);
        // long ripples lying across the current, three sizes; the small ones fade out with distance
        vec3 wv = w_oct(vW.xz, mat2(0.24,0.12,-0.08,0.80), vec2(0.05,0.30), 0.42)
                + w_oct(vW.xz, mat2(0.70,-0.38,0.22,2.10), vec2(-0.12,0.55), 0.20)
                + w_oct(vW.xz, mat2(1.90,0.90,-0.50,5.20), vec2(0.30,-0.80), 0.11) / (1.0 + wDist*0.06);
        float w0 = clamp(0.5 + wv.x*1.5, 0., 1.);
        vec3 wN = normalize(vec3(-wv.yz*0.75/(1.0 + wDist*0.10), 1.0).xzy);
        normal = normalize((viewMatrix*vec4(wN,0.)).xyz);`)
      .replace('#include <opaque_fragment>', `
        vec3 V = normalize(cameraPosition - vW);
        float dep = ${ground ? 'w_dep(vW.xz)' : '0.55'};
        float fres = 0.03 + 0.97*pow(1.0 - clamp(dot(V, wN), 0., 1.), 4.0);
        vec3 body = mix(diffuse, uDeep, smoothstep(0.30, 0.85, dep)) * (0.45 + 1.1*w0);
        float see = ${ground ? `mix(${clear.toFixed(2)}*0.4, ${clear.toFixed(2)}+0.62, smoothstep(0.12, 0.75, dep))` : clear.toFixed(2)};
        // a wading dog's legs are just under the surface, so little water color lies over them
        for (int i = 0; i < 4; i++) see *= mix(0.25, 1.0, smoothstep(0.75, 1.35, distance(vW.xz, uDogs[i].xz)));
        // reflection: sky, or trees where the mirrored ray meets a bank; the ripples break it into strokes
        vec3 Rf = reflect(-V, wN); float ry = abs(Rf.y);
        ${ground ? `vec2 Rd = normalize(Rf.xz); float slope = ry/length(Rf.xz), band = smoothstep(0.10, 0.05, slope), rs = 4.0;
        for (int i = 0; i < 5; i++) { band = max(band, smoothstep(0.012, 0.0, w_dep(vW.xz + Rd*rs)) * smoothstep(11.0, 7.0, slope*rs)); rs *= 2.1; }`
    : 'float band = smoothstep(0.42, 0.16, ry + (w_n(vec2(atan(Rf.x,Rf.z)*14., 1.))-0.5)*0.22);'}
        float tone = w_n(vec2(atan(Rf.x,Rf.z)*16., ry*3.)); // upright light and dark trunks of color
        vec3 refl = mix(mix(${CINEMA ? 'vec3(1.0,0.66,0.38), vec3(0.16,0.32,0.60)' : 'vec3(0.42,0.68,0.88), vec3(0.08,0.32,0.70)'}, smoothstep(0.05,0.7,ry)), uTrees*(0.18+0.75*tone*tone+0.25*w0), band*0.92);
        fres *= ${CINEMA ? 'smoothstep(1.5, 9.0, wDist)' : '1.0'};
        outgoingLight = mix(body, refl, clamp(fres*${CINEMA ? '1.7' : '1.15'}, 0., 0.85));
        ${CINEMA ? `outgoingLight += vec3(1.0,0.72,0.40)*pow(max(dot(Rf, normalize(uToSun)), 0.), 42.)*2.6; // glitter path under the low sun` : ''}
        // thin pale strokes on the crests nearby
        float crest = smoothstep(0.66, 0.80, w0) * smoothstep(60., 5., wDist);
        outgoingLight += vec3(0.42,0.62,0.66)*crest*0.16;
        float foam = 0.0;
        ${CINEMA ? `for (int i = 0; i < 4; i++) { // a moving dog trails foam: two arms opening behind the shoulders and a churned middle
          float sp = length(uWake[i]); if (sp < 0.15) continue;
          vec2 fw = uWake[i]/sp, rel = vW.xz - uDogs[i].xz; float back = 0.35 - dot(rel, fw), side = abs(rel.x*fw.y - rel.y*fw.x);
          float arm = smoothstep(0.10 + back*0.05, 0.0, abs(side - 0.22 - back*0.30)), churn = smoothstep(0.30 + back*0.08, 0.0, side)*0.8*smoothstep(0.5, 1.2, back);
          foam = max(foam, max(arm, churn) * step(0., back) * exp(-back*0.55) * smoothstep(0.2, 1.8, sp)); }
        foam *= smoothstep(0.30, 0.62, w_n(vW.xz*9. + uTime*0.4)*0.6 + w_n(vW.xz*23. - uTime*0.3)*0.4 + foam*0.25);
        outgoingLight = mix(outgoingLight, vec3(0.98,0.90,0.78), foam*0.85);` : ''}
        // sun sparks: drifting clusters, thicker toward the sun (bright enough for the paint pass to star them)
        vec2 sunD = normalize(vec2(-0.42, 0.30)), look = normalize(V.xz), sq = vW.xz*7., si = floor(sq), sc = fract(sq)-0.5;
        float toSun = smoothstep(-1.0, 0.9, dot(-look, sunD)), sh1 = w_h(si);
        float spark = step(0.62 - 0.25*toSun, sh1) * smoothstep(0.52, 0.62, w_n(vW.xz*0.5 + vec2(uTime*0.06, 7.)) + 0.18*toSun)
          * step(0.35, sin(uTime*(1.5+3.*w_h(si+3.)) + sh1*60.)) * smoothstep(1.0, 0.5, length(vec2(dot(sc, look)*0.45, dot(sc, vec2(-look.y, look.x))))/clamp(wDist*0.026, ${CINEMA ? '0.07' : '0.14'}, 0.32)) * smoothstep(20., 7., wDist)${CINEMA ? ' * smoothstep(5., 10., wDist)' : ''};
        ${ground ? '' : 'spark = 0.0;'} // painted stations carry their own sparkle
        outgoingLight += vec3(1.9,1.8,1.5)*spark;
        diffuseColor.a = clamp(max(see, fres*0.95) + crest*0.08 + spark + foam, 0., 0.97) ${ground ? '* smoothstep(0.0, 0.03, dep)' : ''};
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'water' + !!ground + clear;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d, 1, 1).rotateX(-Math.PI / 2), mat);
  m.position.set(cx, y, cz); m.renderOrder = 2; scene.add(m);
  return { mesh: m, uniforms, follow };
}

let bone = null;
export function makeBone() { // one shared mesh: a shaft and four knobs
  if (!bone) {
    const parts = [new THREE.CylinderGeometry(0.035, 0.035, 0.22, 10).rotateZ(Math.PI / 2)];
    for (const x of [-0.11, 0.11]) for (const z of [-0.035, 0.035]) parts.push(new THREE.SphereGeometry(0.045, 10, 8).translate(x, 0, z));
    bone = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ color: '#f6e7c3', emissive: '#6b4a10', emissiveIntensity: 0.6, roughness: 0.5 }));
  }
  const m = bone.clone(); m.castShadow = true; return m;
}

/**
 * Run a level. cfg:
 *  name, helpExtra, fog [color, near, far], groundH(x,z), waterY (null = no water),
 *  bounds {x0,x1,z0,z1}, start {x,z,heading}, player breed, buddies [breed...],
 *  lift (metres the upright-phone camera stands higher, to look down on the water),
 *  feel (true = sounds, specks, hit pause and run zoom from feel.js),
 *  marks, poops (optional: pee checkpoints and power-ups, see marks.js),
 *  camps (optional: bandits to chase off, see combat.js; needs feel and marks),
 *  places, things (optional: more to do, summer look only, see things.js; needs feel),
 *  breeze (true = wind instead of a stream under the sounds; needs feel),
 *  petals(x, z) (true where a running paw kicks up petals instead of dust; needs feel),
 *  build(ctx) -> builds scenery (ctx: scene, rnd, groundH, ...), treatSpot(rnd) -> {x,z}
 */
export function runLevel(cfg) {
  const canvas = document.getElementById('game');
  const hud = document.getElementById('hud');
  const help = document.getElementById('help');
  const R = createPainterlyRenderer(canvas);
  const scene = new THREE.Scene();
  scene.fog = SUMMER ? new THREE.Fog('#8cc0f2', 40, 480) : new THREE.Fog(...(cfg.fog || ['#cfe0e8', 40, 160]));
  const camera = new THREE.PerspectiveCamera(CINEMA ? LENS : 70, innerWidth / innerHeight, 0.05, 400);
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
  const rnd = seeded(cfg.seed || 11);
  const groundH = cfg.groundH, waterY = cfg.waterY ?? null;
  WET.value = waterY ?? -1e4; R.painterly.uniforms.mistY && (R.painterly.uniforms.mistY.value = waterY ?? 0); R.painterly.uniforms.pool && (R.painterly.uniforms.pool.value = (waterY ?? -1e4) - 0.02);

  // light
  scene.add(SUMMER ? new THREE.HemisphereLight('#a6c3ff', '#a8b090', 2.2) : new THREE.HemisphereLight('#cfe8ff', cfg.groundTint || '#7a7a45', 0.95));
  const sun = new THREE.DirectionalLight('#fff1d0', 2.5);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 120 });
  sun.shadow.bias = -0.0008;
  if (SUMMER) Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, far: 110 }), sun.shadow.normalBias = 0.04; // a tighter box: crisper edges
  const toSun = (!SUMMER && cfg.sun) || SUN.offset; // golden look: direction toward the low sun
  if (CINEMA) { sun.color.set(SUN.color); sun.intensity = SUN.power; R.painterly.toSun = toSun; }
  scene.add(sun, sun.target);

  if (!cfg.station) makeSky(scene, cfg.sky);

  // ---- painted station (step 9): fixed camera, a painting as the backdrop, a shadow-only floor ----
  const st = cfg.station;
  let stationTick = null;
  if (st) {
    // step 11: the painting lives in world space as two layers (far: everything; near: ground below the horizon,
    // faded in over a soft band) so a gently drifting camera gets parallax; sun is a spotlight with an animated
    // leaf-dapple cookie; time of day (?hour=) sets sun height and warmth; FOV pushes in when the dog runs.
    const basePos = new THREE.Vector3(...st.pos), baseLook = new THREE.Vector3(...st.look);
    const dir = baseLook.clone().sub(basePos).normalize();
    camera.fov = st.fov; camera.near = 0.1; camera.far = 500; camera.updateProjectionMatrix();
    camera.position.copy(basePos); camera.lookAt(baseLook);
    const tex = new THREE.TextureLoader().load(st.image); tex.colorSpace = THREE.SRGBColorSpace;
    const horizon = st.horizon ?? 0.43, band = st.band ?? 0.1;
    const alphaTex = softTexture((g, size) => { // 0 above the horizon, 1 below it (canvas y runs top->bottom like the image)
      const grd = g.createLinearGradient(0, size * (horizon - band / 2), 0, size * (horizon + band / 2));
      grd.addColorStop(0, '#000'); grd.addColorStop(1, '#fff'); g.fillStyle = grd; g.fillRect(0, 0, size, size);
    });
    alphaTex.colorSpace = THREE.NoColorSpace;
    const paint = new THREE.Color().setScalar(1 / R.renderer.toneMappingExposure); // cancel the exposure: show the painting as painted
    const layers = [
      { d: st.farDist ?? 150, mesh: new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, color: paint, fog: false, toneMapped: false })) },
      { d: st.nearDist ?? 40, mesh: new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, color: paint, alphaMap: alphaTex, transparent: true, fog: false, toneMapped: false, depthWrite: false })) },
    ];
    const fitBackdrop = () => { // each layer covers the viewport from the base camera, with margin for the drift
      const margin = 1.12;
      layers.forEach((L, i) => {
        const h = 2 * L.d * Math.tan(THREE.MathUtils.degToRad(st.fov) / 2), w = h * camera.aspect;
        const k = Math.max(w / st.aspect, h) * margin;
        L.mesh.scale.set(k * st.aspect, k, 1);
        L.mesh.position.copy(basePos).addScaledVector(dir, L.d); L.mesh.lookAt(basePos); L.mesh.renderOrder = -10 + i;
        // cropY: which row of the painting sits at screen centre (0.5 = middle). Lets a portrait painting show its upper band.
        if (st.cropY !== undefined) L.mesh.position.addScaledVector(camera.up, -(0.5 - st.cropY) * k * (L.d / L.d));
      });
    };
    layers.forEach((L) => scene.add(L.mesh)); fitBackdrop(); addEventListener('resize', fitBackdrop);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#2b2416', opacity: st.shadow ?? 0.4 }));
    floor.position.y = st.floorY ?? 0; floor.receiveShadow = true; scene.add(floor);
    scene.add(new THREE.HemisphereLight('#fff6e0', '#d8c79a', st.fill ?? 0.9)); // paintings are high-key: lift the dogs to match
    R.painterly.uniforms.saturation.value = st.saturation ?? 1.0; // the painting already carries the palette
    R.painterly.uniforms.glint.value = st.glint ?? 0;            // no stars on the painting's white clouds
    R.painterly.uniforms.bleed.value = st.bleed ?? 0.7;         // soften the seam where 3D dogs meet the painting
    if (CINEMA) R.painterly.setFlat(...(st.sunUv || [0.3, 0.98]));

    // time of day: ?hour= (default from the level). Noon = high white-gold sun; 17-18 = low, long, orange.
    const hour = parseFloat(new URLSearchParams(location.search).get('hour')) || (CINEMA ? 17 : st.hour || 12);
    const elev = THREE.MathUtils.degToRad(THREE.MathUtils.clamp(78 - Math.abs(hour - 12.5) * 11, 8, 78));
    const warm = THREE.MathUtils.clamp((Math.abs(hour - 12.5) - 2.5) / 3.5, 0, 1); // 0 at midday -> 1 at golden hour
    const sunColor = new THREE.Color('#fff1d0').lerp(new THREE.Color('#ffb466'), warm);
    const [sx, , sz] = st.sun; const horiz = Math.hypot(sx, sz) || 1;
    const sunDir = new THREE.Vector3(sx / horiz * Math.cos(elev), Math.sin(elev), sz / horiz * Math.cos(elev));
    sun.castShadow = false; sun.intensity = 0.7; sun.color.copy(sunColor); sun.position.copy(sunDir).multiplyScalar(30).add(new THREE.Vector3(0, 0, 8)); sun.target.position.set(0, 0, 8);

    // leaf dapple: a spotlight cookie, slowly turning
    const dapple = softTexture((g, size) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, size, size);
      for (let i = 0; i < 90; i++) {
        const x = Math.random() * size, y = Math.random() * size, r = size * (0.03 + Math.random() * 0.07);
        const grd = g.createRadialGradient(x, y, 0, x, y, r); grd.addColorStop(0, 'rgba(60,45,20,0.55)'); grd.addColorStop(1, 'rgba(60,45,20,0)');
        g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 6.28); g.fill();
      }
    });
    dapple.center.set(0.5, 0.5); dapple.wrapS = dapple.wrapT = THREE.RepeatWrapping;
    const spot = new THREE.SpotLight(sunColor, 2.4 * (1 - warm * 0.25), 0, 0.42, 0.7, 0);
    spot.position.copy(sunDir).multiplyScalar(26).add(new THREE.Vector3(0, 0, 8)); spot.target.position.set(0, 0, 7);
    spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0006; spot.shadow.camera.near = 4; spot.shadow.camera.far = 70;
    spot.map = st.dapple === false ? null : dapple; scene.add(spot, spot.target);

    let fovK = 0;
    stationTick = (dt, t, run) => {
      camera.position.set(basePos.x + Math.sin(t * 0.13) * 0.12, basePos.y + Math.sin(t * 0.21) * 0.04, basePos.z + Math.sin(t * 0.09) * 0.06);
      tmp.copy(baseLook); tmp.x += Math.sin(t * 0.07) * 0.18; camera.lookAt(tmp);
      fovK = THREE.MathUtils.lerp(fovK, run, 1 - Math.exp(-dt * 1.5));
      camera.fov = st.fov - 2.5 * fovK; camera.updateProjectionMatrix();
      dapple.rotation = t * 0.012; dapple.offset.set(Math.sin(t * 0.25) * 0.008, Math.cos(t * 0.19) * 0.006);
    };
  }

  const ctx = { scene, rnd, groundH, waterY, THREE, scatter: (...a) => scatter(scene, ...a), grass: (...a) => makeGrass(scene, ...a), terrain: (o) => terrain(scene, o), forest: makeForest(scene, rnd), makeRiverbedMaterial };
  const water = waterY !== null && cfg.water !== false ? makeWater(scene, { y: waterY, toSun, mirror: SUMMER && !st, wake: SUMMER && !st, ground: st ? null : cfg.bedH || groundH, area: { x0: cfg.bounds.x0 - 20, x1: cfg.bounds.x1 + 20, z0: cfg.bounds.z0 - 30, z1: cfg.bounds.z1 + 20 }, ...(cfg.waterOpts || { w: 400, d: 400 }) }) : null;
  inSight.push(...(cfg.marks || []).map(({ x, z }) => ({ x, z, r: 3.2 })), ...(cfg.poops || []).map(({ x, z }) => ({ x, z, r: 1.8 })));
  trodden.push(...(cfg.camps || []));
  const more = SUMMER && (cfg.places || cfg.things) ? { places: cfg.places, ...cfg.things } : null; // the older looks keep the smaller map, where some spots cannot be reached
  if (more) inSight.push(...[...(more.digs || []), ...(more.piles || []), ...(more.race?.gates || []), ...(more.flock ? [more.flock.home, ...more.flock.at] : [])].map(({ x, z }) => ({ x, z, r: 2 })));
  const animated = cfg.build(ctx) || [];

  const air = SUMMER && !st ? makeAir(scene, cfg.clearAir) : null;

  // ---- dogs ----
  let dog = createDog(cfg.player || 'golden'); dog.setGround(groundH);
  dog.group.position.set(cfg.start.x, groundH(cfg.start.x, cfg.start.z), cfg.start.z);
  scene.add(dog.group, dog.drops);
  if (cfg.feel) dog.onStep = (q) => onPaw(q); // onPaw is defined below
  const buddies = (cfg.buddies || []).map((b, i) => {
    const d = createDog(b); d.setGround(groundH);
    d.group.position.set(cfg.start.x + (i + 1) * 1.6, groundH(cfg.start.x + (i + 1) * 1.6, cfg.start.z + 1), cfg.start.z + 1);
    scene.add(d.group, d.drops);
    return { dog: d, heading: cfg.start.heading, vel: new THREE.Vector3(), off: new THREE.Vector3((i % 2 ? 1 : -1) * (1.4 + i * 0.6), 0, -1.2 - i * 0.8), wanderT: rnd() * 5, sniff: 0 };
  });

  // ---- ripples ----
  const ripples = [], rippleGeo = new THREE.RingGeometry(0.95, 1.0, 48).rotateX(-Math.PI / 2);
  function ripple(x, z, k = 1) {
    if (waterY === null) return;
    if (water?.ring) return water.ring(x, z, k);
    const m = new THREE.Mesh(rippleGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5 * k, depthWrite: false }));
    m.position.set(x, waterY + 0.03, z); m.renderOrder = 3; scene.add(m); ripples.push({ m, t: 0, k });
  }

  // ---- treats ----
  const inBounds = (x, z) => x > cfg.bounds.x0 && x < cfg.bounds.x1 && z > cfg.bounds.z0 && z < cfg.bounds.z1 && (!cfg.blocked || !cfg.blocked(x, z));
  const steps = []; let viaT = 0, viaI = 0;
  const noWall = (a, b) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.35); for (let i = 1; i <= n; i++) if (!inBounds(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false; return true; };
  /** Where buddy b goes when it cannot walk straight to the player: the newest of the player's steps with a clear way to it. */
  function findVia(b, p) {
    const q = b.dog.group.position, far = Math.hypot(p.x - q.x, p.z - q.z); if (far < 4.5 || noWall(q, p)) { b.via = far > 8 ? p : null; b.lost = 0; return; } // from far away straight to the player: a place beside the player can lie behind a rock
    b.via = null; for (let i = steps.length - 1; i >= 0 && !b.via; i -= 2) if (noWall(q, steps[i])) b.via = steps[i];
    b.lost = (b.lost || 0) + 1; const back = steps[steps.length - 10];
    if (b.lost > 22 && back && Math.hypot(p.x - q.x, p.z - q.z) > 11 && (back.x - p.x) * Math.sin(heading) + (back.z - p.z) * Math.cos(heading) < -6) { q.set(back.x, groundH(back.x, back.z), back.z); b.vel.set(0, 0, 0); b.via = null; b.lost = 0; } // lost for good: it comes from behind the camera
  }
  const TREATS = cfg.treats ?? 12;
  const treats = [];
  for (let i = 0; i < TREATS; i++) {
    let { x, z } = cfg.treatSpot(rnd); while (!inBounds(x, z)) ({ x, z } = cfg.treatSpot(rnd)); // only where a dog can go
    const b = makeBone();
    const gy = groundH(x, z), y = waterY !== null && gy < waterY ? waterY + 0.05 : gy + 0.25;
    b.position.set(x, y, z); b.userData.y = y; scene.add(b); treats.push(b);
  }
  let got = 0, fetchScore = 0;
  const scent = createScent(scene, (x, z) => Math.max(groundH(x, z), waterY ?? -1e9)); let noseT = 0, sniffs = 0; // noseT: seconds the nose stays down

  // ---- feel (opt-in per level) ----
  const sound = cfg.feel ? createSound(cfg.breeze) : null, specks = cfg.feel ? createSpecks(scene) : null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const baseFov = camera.fov;
  let hold = 0, wasShaking = false, paddleT = 0; // hold: seconds of hit pause left
  const cue = (name, k) => sound && sound.play(name, k);
  const burst = (p, o) => specks && specks.burst(p.x, p.y, p.z, o);
  const inWaterAt = (p) => waterY !== null && groundH(p.x, p.z) < waterY - 0.03;
  function onPaw(p) {
    const k = Math.min(1, Math.abs(speed) / 7);
    if (inWaterAt(p)) { cue('wade', k); specks.burst(p.x, waterY, p.z, { n: 4 + Math.round(k * 8), speed: 0.5 + k, up: 1 + k * 1.6 }); }
    else { cue('step', k); if (k > 0.5 && cfg.petals?.(p.x, p.z)) burst(p, { n: 2, color: ['#ff9db0', '#ffe3e8', '#ffc83d'][(Math.random() * 3) | 0], speed: 0.9, up: 3.4, life: 0.9 }); else if (k > 0.5) burst(p, { n: 4, color: '#d9c79c', speed: 0.5, up: 0.9, life: 0.4 }); }
  }

  // ---- fetch ball ----
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), new THREE.MeshStandardMaterial({ color: '#d4ef3a', roughness: 0.7 }));
  ball.castShadow = true; ball.visible = false; scene.add(ball);
  const ballV = new THREE.Vector3();
  let ballState = 'idle', carrier = null; // idle | flying | down | carried

  const narrow = matchMedia('(max-width: 600px)'); // a slim window has room for as much as a phone
  const toastEl = Object.assign(document.createElement('div'), { style: 'position:fixed;top:10px;right:10px;max-width:calc(100vw - 166px);box-sizing:border-box;padding:5px 12px;border-radius:15px;background:#0b2e3a80;font:600 15px system-ui;color:#fff;text-shadow:0 1px 3px #0009;text-align:right' });
  document.body.appendChild(toastEl);
  let toastMsg = '', toastT = 0;
  const toast = (m) => { toastMsg = m; toastT = 2.5; };

  // ---- input ----
  const keys = {};
  help.textContent = `${cfg.name} · WASD/drag · Shift run · Q sniff${cfg.camps ? ' · Space pounce · B bark' : ''} · F throw ball · E shake · C sit${cfg.marks ? ' · stop at a hydrant or cone to save · R go back' : ''} · L next level · 1-0 breeds${cfg.feel ? ' · M sound' : ''}${cfg.helpExtra ? ' · ' + cfg.helpExtra : ''}`;
  addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'F3') { e.preventDefault(); hud.style.display = hud.style.display === 'block' ? 'none' : 'block'; }
    if (e.code === 'KeyE') dog.shake();
    if (e.code === 'KeyC') dog.setPose(dog.pose === 'sit' ? 'lie' : dog.pose === 'lie' ? 'auto' : 'sit');
    if (e.code === 'KeyL') location.search = '?level=' + nextLevel(cfg.id);
    if (e.code === 'KeyF') throwBall();
    if (e.code === 'KeyQ' && !e.repeat) sniffOut();
    const dn = e.code.match(/^Digit(\d+)$/);
    if (dn) {
      const old = dog; dog = createDog(BREED_ORDER[(+dn[1] || 10) - 1]); dog.setGround(groundH);
      dog.group.position.copy(old.group.position); scene.remove(old.group); old.dispose(); scene.add(dog.group, dog.drops);
      if (cfg.feel) dog.onStep = onPaw;
      if (carrier === old) carrier = dog;
      toast(dog.name);
    }
  });
  touchButtons([['Sniff', 'KeyQ'], ['Throw', 'KeyF'], ['Run', 'ShiftLeft', true], ['Sit', 'KeyC'], ['Shake', 'KeyE'], ['Dog', BREED_KEYS]]);
  addEventListener('keyup', (e) => (keys[e.code] = false));
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => (drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }));
  addEventListener('pointermove', (e) => { if (drag) { drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y; } });
  for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => (drag = null)); // iOS cancels a drag it takes over
  canvas.addEventListener('dblclick', () => throwBall());

  function sniffOut() { // costs a moment of speed, shows the way to the nearest treat
    if (noseT > 0) return;
    const p = dog.group.position, left = treats.filter((b) => b.visible).sort((a, b) => a.position.distanceToSquared(p) - b.position.distanceToSquared(p));
    if (!left.length) return toast('No treats left to smell');
    noseT = SCENT.nose; sniffs++; cue('sniff');
    scent.start(p, left[0], heading);
  }

  function throwBall() {
    if (ballState === 'flying') return;
    carrier = null; ballState = 'flying'; ball.visible = true;
    const p = dog.group.position;
    ball.position.set(p.x, p.y + 1.2, p.z);
    const dist = 9 + 6 * THREE.MathUtils.clamp((Math.abs(speed) - 3) / 4, 0, 1), a = heading; // where the dog looks; a running dog's ball flies further, so the player aims it
    ballV.set(Math.sin(a) * dist * 0.55, 6, Math.cos(a) * dist * 0.55);
    toast('Fetch! Race the pack to it 🎾'); cue('throw');
  }

  // ---- loop ----
  R.setup(scene, camera);
  if (SUMMER && R.painterly.ao) R.painterly.ao.configuration.color.set('#1c2560'); // blue-violet creases, not umber
  if (SUMMER && !st && R.painterly.ao) R.painterly.ao.configuration.transparencyAware = false; // no second drawing of the water, motes and drops to keep creases off them
  const clock = new THREE.Clock();
  const pals = SUMMER && !st ? makePals(() => dog, buddies, { groundH, waterY, inBounds }) : null; // what the buddies do on their own (alive.js)
  let fightK = 0, dodged = 0, unhurt = true, odd = false, turnV = 0, heading = cfg.start.heading, speed = 0, t = 0, rippleT = 0, settled = false; // settled: the camera has its place behind the dog
  const camPos = new THREE.Vector3(), aim = new THREE.Vector3(), camLook = new THREE.Vector3(), tmp = new THREE.Vector3(), mouth = new THREE.Vector3();
  const sunX = new THREE.Vector3(toSun[2], 0, -toSun[0]).normalize(), sunY = new THREE.Vector3(...toSun).normalize().cross(sunX); // the shadow map's own axes

  // a dog that stops does not stay with half its paws on a step: it goes on, or back, to where the ground is more level
  function offStep({ position: p, rotation }, dt) {
    const sn = Math.sin(rotation.y), cs = Math.cos(rotation.y), step = (at) => Math.abs(groundH(p.x + sn * (at + 0.32), p.z + cs * (at + 0.32)) - groundH(p.x + sn * (at - 0.32), p.z + cs * (at - 0.32))), now = step(0);
    if (now < 0.22) return 0;
    const fits = (at) => step(at) < now * 0.6 && inBounds(p.x + sn * at, p.z + cs * at) && (waterY === null || waterY - groundH(p.x + sn * at, p.z + cs * at) < 0.45);
    for (const at of [0.2, -0.2, 0.4, -0.4, 0.6, -0.6]) if (fits(at)) { const v = Math.sign(at) * 0.8; p.x += sn * v * dt; p.z += cs * v * dt; return v; }
    return 0;
  }

  let dodge = 1, guide = null, combat = null, campsDone = [], things = null; // made below, once the goals are known
  // ---- pee checkpoints and poop (opt-in per level) ----
  const marks = cfg.marks ? createMarks(scene, {
    id: cfg.id, marks: cfg.marks, poops: cfg.poops, groundH, cue, toast,
    snapshot: () => ({ x: dog.group.position.x, z: dog.group.position.z, heading, fetchScore, treats: treats.map((b) => +!b.visible), camps: combat ? combat.camps.filter((c) => c.clear).map((c) => c.i) : [] }),
    restore(s) {
      const { x, z, heading: h } = s || cfg.start; heading = h; speed = 0; settled = false;
      dog.group.position.set(x, groundH(x, z), z);
      buddies.forEach((b, i) => { const bx = x + (i + 1) * 1.6 * (inBounds(x + (i + 1) * 1.6, z + 1) ? 1 : -1); b.dog.group.position.set(bx, groundH(bx, z + 1), z + 1); b.vel.set(0, 0, 0); b.heading = h; });
      treats.forEach((b, i) => (b.visible = !s || !s.treats[i])); got = treats.filter((b) => !b.visible).length; fetchScore = s ? s.fetchScore : 0;
      ballState = 'idle'; carrier = null; ball.visible = false; campsDone = s?.camps || []; combat?.reset(campsDone); things?.reset(!s); if (guide) guide.again();
    },
  }) : null;

  // ---- bandits (opt-in per level) ----
  let steering = false;
  const dry = (x, z) => waterY === null || groundH(x, z) > waterY - 0.12;
  const me = { get dog() { return dog; }, get heading() { return heading; }, set heading(h) { heading = h; }, get speed() { return speed; }, set speed(s) { speed = s; }, get steering() { return steering; }, get busy() { return !!marks?.state.peeing; }, say: (text) => toast(text), // busy: it marks a checkpoint
      place(w) { heading = w.heading; speed = 0; settled = false; dog.group.position.set(w.x, groundH(w.x, w.z), w.z); buddies.forEach((b, i) => { const bx = w.x + (i + 1) * 1.6 * (inBounds(w.x + (i + 1) * 1.6, w.z + 1) ? 1 : -1); b.dog.group.position.set(bx, groundH(bx, w.z + 1), w.z + 1); b.vel.set(0, 0, 0); }); } };
  combat = cfg.camps ? createCombat(scene, {
    camps: cfg.camps, buddies, treats, groundH, cue, cleared: campsDone, strong: () => !!marks && marks.power > 1,
    me, canGo: (x, z, x0, z0) => inBounds(x, z) && dry(x, z) && groundH(x, z) - groundH(x0, z0) < Math.max(0.04, Math.hypot(x - x0, z - z0) * 1.2),
    wakeAt() { const s = marks && marks.state.saved >= 0 && marks.spots[marks.state.saved]; return s ? { x: s.x, z: s.z + 1.5, heading: heading } : cfg.start; },
    freeze(s) { if (!calm.matches) hold = Math.max(hold, s); },
  }) : null;
  things = more && createThings(scene, { id: cfg.id, ...more, groundH, waterY, inBounds, me, buddies, marks, combat, burst, cue, toast, calm, rnd });

  // swim if deeper than ~80% of leg height; wade otherwise
  function stepDog(d, dt, spd) {
    const p = d.group.position, gy = groundH(p.x, p.z);
    const depth = waterY === null ? 0 : waterY - gy;
    const swim = depth > 0.8 * (d === dog ? 0.66 : 0.6);
    if (!swim && depth > 0.05) {
      d.wetten(dt * 0.6);
      if (Math.abs(spd) > 0.3 && Math.random() < dt * 4) ripple(p.x, p.z, 0.6);
    }
    if (SUMMER && !swim && Math.abs(spd) < 0.15) spd = offStep(d.group, dt) || spd;
    d.watch(ballState === 'flying' || ballState === 'down' ? ball.position : d.eye ?? null); if (d.alive) d.alive.busy = !!(combat?.fighting || combat?.down || things?.racing); d.update(dt, spd, swim, gy, waterY ?? 0);
    if (swim && Math.random() < dt * (1 + Math.abs(spd))) ripple(p.x, p.z, 0.7);
    return swim;
  }

  // ---- goals, hints, menu ----
  const nearMark = () => marks && marks.spots.some((q, i) => !marks.state.used.includes(i) && Math.hypot(q.x - dog.group.position.x, q.z - dog.group.position.z) < 9);
  const bandits = combat && { icon: '🦝', text: 'Chase off the bandits', done: () => combat.done === combat.camps.length, count: () => `${combat.done}/${combat.camps.length}` };
  const goals = [
    { icon: '🦴', text: 'Find every treat', done: () => got === TREATS, count: () => `${got}/${TREATS}` },
    ...(marks ? [{ icon: '💧', text: 'Mark every hydrant and cone', done: () => marks.state.used.length === marks.spots.length, count: () => `${marks.state.used.length}/${marks.spots.length}` }] : []),
    { icon: '🎾', text: 'Beat the pack to the ball', done: () => fetchScore >= 3, count: () => `${Math.min(3, fetchScore)}/3` },
    ...(things ? things.goals : []),
    ...(combat?.on ? [bandits] : []),
  ];
  if (combat) combat.onToggle = (on) => { if (on) goals.push(bandits); else goals.splice(goals.indexOf(bandits), 1); guide.redraw(); combat.toggle.focus(); };
  guide = createGuide({
    id: cfg.id, extra: [...(marks ? [marks.box] : []), ...(combat ? [combat.toggle] : [])], busy: () => (marks && marks.state.peeing ? 'Stay still to mark it 💧' : ''),
    goals,
    hints: [
      { id: 'dodge', text: 'Red ground is about to hurt. Run or pounce out of it', when: () => combat?.danger, done: () => dodged > 1 },
      { id: 'pounce', text: `${phone ? 'Tap Pounce' : 'Press Space'} to jump at a bandit. Jump at ❗ for a counter`, when: () => combat?.fighting, done: () => combat && combat.state.hits > 1 },
      { id: 'bark', text: `${phone ? 'Tap Bark' : 'Press B'} to stun every bandit near you`, when: () => combat?.fighting, done: () => combat && (combat.state.barks > 0 || combat.full) },
      { id: 'pack', text: `${phone ? 'Tap PACK!' : 'Press B'} now: all the dogs attack together`, when: () => combat?.fighting && combat.full, done: () => combat && combat.state.pack > 0 },
      { id: 'walk', text: phone ? 'Drag up to walk, sideways to turn' : 'W to walk, A and D to turn', done: () => walked > 4 },
      ...(things ? things.hints : []), // what stands in front of the dog comes before the general ones
      { id: 'sniff', when: () => !things?.busy, text: `Find all ${TREATS} treats. ${phone ? 'Tap Sniff' : 'Press Q'} to smell the nearest`, done: () => sniffs > 0 },
      { id: 'pee', text: 'Stop beside the hydrant or cone to mark it and save', when: nearMark, done: () => marks && marks.state.saved >= 0 },
      { id: 'run', text: phone ? 'Drag further up to run' : 'Hold Shift to run', when: () => got > 0 && dog.mode === 'land', done: () => ran > 1 },
      { id: 'throw', text: `${phone ? 'Tap Throw' : 'Press F'}, then beat the pack to the ball`, when: () => got > 1, done: () => fetchScore > 0 },
    ].map((h) => (['dodge', 'pounce', 'bark', 'pack'].includes(h.id) ? h : { ...h, when: () => !combat?.fighting && !things?.racing && (!h.when || h.when()) })),
  });
  let walked = 0, ran = 0;

  function tick() {
    const real = Math.min(clock.getDelta(), 0.05);
    if (guide.open) { R.render(real); requestAnimationFrame(tick); return; } // the menu holds the level still
    const dt = hold > 0 ? real * 0.1 : real; // a catch slows the world for a moment
    hold -= real; t += dt;
    if (water) { water.uniforms.uTime.value = t; water.follow([dog, ...buddies.map((b) => b.dog)], dt); }
    updateTrees(t); if (SUMMER) updateBrush([dog, ...buddies.map((b) => b.dog)], dt);
    animated.forEach((a) => a(t, dt));

    // player
    let turn = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
    let thrust = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 0.5 : 0);
    if (drag) { turn = -steer(drag.dx, 120); thrust = THREE.MathUtils.clamp(-drag.dy / 120 + 0.6, -0.5, 1); }
    const swimming = dog.mode === 'swim'; steering = turn !== 0 || thrust !== 0; const sprung = combat ? combat.drive(dt) : false; if (sprung) turn = 0; // a pounce or a knock-out moves the dog now
    const power = marks ? marks.power : 1, running = !swimming && thrust > 0 && (!marks || marks.canRun) && (keys.ShiftLeft || keys.ShiftRight || farUp(drag));
    const top = (swimming ? 2.6 : running ? 7 : 3.2) * power * (noseT > 0 ? 0.4 : 1);
    turnV = !SUMMER || sprung ? turn : turnV + (turn - turnV) * (1 - Math.exp(-dt * 14)); dog.alive?.steer(turn); heading += turnV * dt * 2; pals?.tick(dt, Math.max(Math.abs(speed), Math.abs(turn))); // the head turns first, then the dog
    if (!sprung) speed = THREE.MathUtils.lerp(speed, thrust * top, 1 - Math.exp(-dt * (swimming ? 2 : 4) * power));
    const p = dog.group.position;
    const nx = p.x + Math.sin(heading) * speed * dt, nz = p.z + Math.cos(heading) * speed * dt;
    // a wall in front of the forepaws (or behind the hind ones) stops the dog before it stands up against it; away from one it may always go
    const steep = (x, z) => { const dx = x - p.x, dz = z - p.z, k = 0.4 / (Math.hypot(dx, dz) || 1), up = (a, b) => groundH(a + dx * k, b + dz * k) - groundH(a, b), now = up(x, z); return SUMMER && now > 0.66 && now > up(p.x, p.z) - 1e-3; };
    const free = (x, z) => Math.hypot(x - p.x, z - p.z) > Math.abs(speed * dt) * 0.25 && inBounds(x, z) && groundH(x, z) - groundH(p.x, p.z) < Math.hypot(x - p.x, z - p.z) * 1.2 && !steep(x, z);
    // straight against something narrow (a cactus, the end of a slab): step to the side on which the way ahead opens first
    const round = () => { const s = Math.sin(heading), c = Math.cos(heading), f = Math.sign(speed) * 0.6, go = (x, z) => inBounds(x, z) && groundH(x, z) - groundH(p.x, p.z) < 0.3 && !steep(x, z);
      for (let d = 0.3; d < 1.6; d += 0.3) for (const k of [dodge, -dodge]) if (go(p.x + c * k * d + s * f, p.z - s * k * d + c * f) && free(p.x + c * k * Math.abs(speed) * dt, p.z - s * k * Math.abs(speed) * dt)) { dodge = k; return true; } return false; };
    // can't climb walls steeper than ~1:1 (keeps you off the bluff face)
    const rise = groundH(nx, nz) - groundH(p.x, p.z);
    if (inBounds(nx, nz) && rise < Math.abs(speed * dt) * 1.2 * power + 0.05 && !steep(nx, nz)) { p.x = nx; p.z = nz; }
    else if (SUMMER && free(nx, p.z)) p.x = nx, speed *= 0.97; // along the rock or the bank, not stuck on it
    else if (SUMMER && free(p.x, nz)) p.z = nz, speed *= 0.97;
    else if (SUMMER && round()) { p.x += Math.cos(heading) * dodge * Math.abs(speed) * dt; p.z -= Math.sin(heading) * dodge * Math.abs(speed) * dt; }
    else speed *= 0.4;
    if (marks) { marks.keepOut(p); marks.update(dt, t, { dog, speed, heading, running, steering: thrust !== 0 || turn !== 0 || sprung }); }
    dog.group.rotation.y = heading + (marks ? marks.yaw : 0);
    stepDog(dog, dt, speed);
    walked += Math.abs(speed) * dt; if (running) ran += dt; guide.update(dt);
    scent.update(dt); if (noseT > 0) { noseT -= dt; dog.sniff(noseT > 0); }
    rippleT += dt;
    if (cfg.feel) {
      if (dog.shaking && !wasShaking) cue('shake');
      wasShaking = dog.shaking;
      paddleT -= dt * Math.min(1, Math.abs(speed));
      if (swimming && paddleT < 0) { paddleT = 0.5; cue('paddle', Math.min(1, Math.abs(speed) / 2.6)); }
      specks.update(dt);
    }

    // buddies: follow, wander, chase the ball
    if (SUMMER) { // the player's own steps, 1 m apart: a buddy with something in its way walks those
      const l = steps[steps.length - 1], d = l ? Math.hypot(p.x - l.x, p.z - l.z) : 9;
      if (d > 8) { steps.length = 0; for (const b of buddies) b.via = null; }
      if (d > 1) { steps.push({ x: p.x, z: p.z }); if (steps.length > 90) steps.shift(); }
      if ((viaT -= dt) < 0 && buddies.length) { viaT = 0.12; findVia(buddies[viaI++ % buddies.length], p); }
    }
    buddies.forEach((b, i) => {
      const bp = b.dog.group.position;
      let target, hurry = false, pace = null;
      const foe = combat?.help(b);
      if (foe) { target = tmp.copy(foe); hurry = true; b.sniff = 0; }
      else if (ballState === 'down' || (ballState === 'flying' && ballV.y < 0)) target = tmp.copy(ball.position);
      else if (carrier === b.dog) target = tmp.copy(p).addScaledVector(new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading)), 1.2);
      else {
        b.wanderT -= dt;
        if (b.wanderT < 0) { b.wanderT = 4 + rnd() * 6; b.off.set((rnd() - 0.5) * 6, 0, (rnd() - 0.5) * 6); b.sniff = rnd() < 0.4 ? 2 + rnd() * 2 : 0; }
        target = tmp.copy(p).add(b.off);
        if (!st) { // stay out of the lane between the chase camera and the player's dog
          const sn = Math.sin(heading), cs = Math.cos(heading);
          const inLane = (q, w) => { const a = (q.x - p.x) * sn + (q.z - p.z) * cs; return a > -5.4 && a < 0.8 && Math.abs((q.x - p.x) * cs - (q.z - p.z) * sn) < w; };
          if (!combat?.fighting && !b.via) pace = pals?.move(b, dt, target, heading, inLane) ?? null;
          if (inLane(bp, 1.4)) b.sniff = 0;
          const lat = (q) => (q.x - p.x) * cs - (q.z - p.z) * sn, by = lat(bp) < 0 ? -1 : 1, ahead = (bp.x - p.x) * sn + (bp.z - p.z) * cs;
          if (SUMMER && inLane(bp, 1.4)) { const out = by * 2.6 - lat(bp); hurry = true; target.set(bp.x + cs * out + sn, bp.y, bp.z - sn * out + cs); } // straight out to its own side
          else if (SUMMER && ahead < 1 && lat(target) * by < 0) target.set(p.x + cs * by * 2.2 + sn * 3, p.y, p.z - sn * by * 2.2 + cs * 3); // to the other side only round the front
          else if (inLane(target, 1.9)) { const side = ((bp.x - p.x) * cs - (bp.z - p.z) * sn < 0 ? -1 : 1) * 2.2; target.set(p.x + cs * side + sn * 1.5, p.y, p.z - sn * side + cs * 1.5); }
        }
      }
      if (b.via && !foe && ballState !== 'down' && ballState !== 'flying') { target.set(b.via.x, bp.y, b.via.z); hurry = true; b.sniff = 0; }
      if (cfg.way) cfg.way(bp, target);
      if (pace !== null) b.sniff = 0;
      b.sniff = Math.max(0, b.sniff - dt); b.dog.sniff(b.sniff > 0 && ballState !== 'down');
      const want = target.sub(bp).setY(0), dist = want.length();
      const chasing = ballState === 'down' || carrier === b.dog; if (chasing || foe || b.via || combat?.fighting) pals?.off(b);
      const maxV = b.sniff > 0 && !chasing ? 0 : chasing ? 5.5 : hurry ? 4 : pace ?? Math.min(4, dist * 0.9);
      b.vel.lerp(dist > 0.6 ? want.normalize().multiplyScalar(maxV) : tmp.set(0, 0, 0), 1 - Math.exp(-dt * 3));
      let bx = bp.x + b.vel.x * dt, bz = bp.z + b.vel.z * dt;
      for (const o of [dog, ...buddies.map((q) => q.dog)]) if (o !== b.dog) { // bodies do not pass through each other
        const ox = bx - o.group.position.x, oz = bz - o.group.position.z, l = Math.hypot(ox, oz) || 1e-3, push = Math.max(0, 1.2 - l) * Math.min(1, dt * 8) / l;
        bx += ox * push; bz += oz * push;
      }
      if (inBounds(bx, bz) && groundH(bx, bz) - groundH(bp.x, bp.z) < 0.25) { bp.x = bx; bp.z = bz; }
      else if (SUMMER && Math.abs(b.vel.x) > 0.3 && inBounds(bx, bp.z) && groundH(bx, bp.z) - groundH(bp.x, bp.z) < 0.25) bp.x = bx; // along it, as the player
      else if (SUMMER && Math.abs(b.vel.z) > 0.3 && inBounds(bp.x, bz) && groundH(bp.x, bz) - groundH(bp.x, bp.z) < 0.25) bp.z = bz;
      else if (!pals?.round(b, dt, want, (x, z) => inBounds(x, z) && groundH(x, z) - groundH(bp.x, bp.z) < 0.25)) b.vel.multiplyScalar(-0.3);
      marks?.keepOut(bp);
      const v = Math.hypot(b.vel.x, b.vel.z);
      if (v > 0.2) {
        const to = Math.atan2(b.vel.x, b.vel.z), left = Math.atan2(Math.sin(to - b.heading), Math.cos(to - b.heading)); // the short way round
        b.heading += SUMMER ? THREE.MathUtils.clamp(left * (1 - Math.exp(-dt * 8)), -4.5 * dt, 4.5 * dt) : left; // a dog setting off turns, it does not flip round in one frame
      }
      b.dog.group.rotation.y = b.heading;
      stepDog(b.dog, dt, v);
      // buddy drops the ball at your feet
      if (carrier === b.dog && dist < 1.4) { carrier = null; ballState = 'down'; ball.position.copy(bp).setY(groundH(bp.x, bp.z) + 0.06); ballState = 'atFeet'; toast(`${b.dog.name} brought it back!`); }
    });

    if (combat) { const was = combat.danger, h = combat.hearts; combat.update(dt, t); if (combat.hearts < h) unhurt = false; if (!was && combat.danger) unhurt = true; if (was && !combat.danger && unhurt) dodged++; }
    if (things) things.update(dt, t);

    // ball physics + pickup
    if (ballState === 'flying') {
      ballV.y -= 9.8 * dt; ball.position.addScaledVector(ballV, dt);
      const floor = Math.max(groundH(ball.position.x, ball.position.z), waterY ?? -1e9) + 0.06;
      if (ball.position.y < floor) { ball.position.y = floor; ballState = 'down'; ripple(ball.position.x, ball.position.z, 1.2); const wet = inWaterAt(ball.position); cue(wet ? 'splash' : 'thud'); burst(ball.position, wet ? { n: 26, speed: 1.6, up: 3.2, life: 0.8 } : { n: 8, color: '#d9c79c', speed: 0.8, up: 1.2 }); }
    }
    if (ballState === 'down' || ballState === 'atFeet') {
      if (waterY !== null && groundH(ball.position.x, ball.position.z) < waterY) ball.position.y = waterY + 0.04 + Math.sin(t * 3) * 0.01;
      for (const d of [dog, ...buddies.map((b) => b.dog)]) {
        if (ballState === 'atFeet' && d !== dog) continue;
        if (d.group.position.distanceTo(ball.position) < 0.9) { const won = ballState === 'down'; carrier = d; ballState = 'carried'; if (d === dog) { if (won) fetchScore++; /* not for a ball that a buddy brought back */ toast(`Got it! ${phone ? 'Tap Throw' : 'Press F'} to throw again`); cue('catch'); burst(ball.position, { n: 14, color: '#fff3a8', speed: 1.4, up: 2 }); if (cfg.feel && !calm.matches) hold = 0.07; } break; }
      }
    }
    if (ballState === 'carried' && carrier) ball.position.copy(carrier.mouthWorld(mouth));

    // treats
    treats.forEach((b) => {
      if (!b.visible) return;
      b.rotation.y += dt * 1.5; b.position.y = b.userData.y + Math.sin(t * 2 + b.position.x) * 0.05;
      if (b.position.distanceTo(p) < 1.0) { b.visible = false; got++; combat?.heal(1); if (got === TREATS) marks?.finish(); cue(got === TREATS ? 'win' : 'treat'); burst(b.position, { n: 12, color: '#ffe9a0', speed: 1, up: 2 }); toast(got === TREATS ? 'All treats found! 🏆 ' : `Treat! ${got}/${TREATS}`); }
    });

    // ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i]; r.t += dt; const s = 0.3 + r.t * 2 * r.k;
      r.m.scale.set(s, 1, s); r.m.material.opacity = Math.max(0, 0.3 * r.k * (1 - r.t / 2));
      if (r.t > 2) { scene.remove(r.m); r.m.material.dispose(); ripples.splice(i, 1); }
    }

    if (stationTick) stationTick(dt, t, Math.min(1, Math.max(0, Math.abs(speed) - 3.4) / 3.6));
    if (!st) {
      // chase camera, low like the paintings
      const base = Math.max(p.y, waterY ?? -1e9);
      fightK += ((combat?.fighting ? 1 : 0) - fightK) * (1 - Math.exp(-dt * 2)); const up = upright(), back = 4.6 + up * 1.4 + fightK * 1.1; // a step back and up in a fight, to see who stands round the dog
      camPos.set(p.x - Math.sin(heading) * back, base + 1.5 + fightK * 1.5 + up * (0.7 + (cfg.lift || 0)), p.z - Math.cos(heading) * back);
      if (groundH(camPos.x, camPos.z) + 0.6 > camPos.y) camPos.y = groundH(camPos.x, camPos.z) + 0.6;
      const ahead = 8 - fightK * 4; camLook.set(p.x + Math.sin(heading) * ahead, base + (SUMMER ? 0.95 : 0.3) - fightK * 0.6, p.z + Math.cos(heading) * ahead); // summer looks up a little, into the clouds
      const mid = fightK > 0.05 && combat.middle(tmp); const f = mid ? fightK * 0.4 * Math.min(1, 9 / Math.max(1, mid.distanceTo(p))) : 0, ease = 1 - Math.exp(-dt * 3); aim.x += ((mid ? mid.x - camLook.x : 0) * f - aim.x) * ease; aim.z += ((mid ? mid.z - camLook.z : 0) * f - aim.z) * ease; camLook.x += aim.x; camLook.z += aim.z; // eased: a bandit that drops out must not throw the picture round
      if (SUMMER) clearWay(camPos, camLook, camera, p, base, heading, back, groundH, settled ? dt : 9, cfg.posts, cfg.low);
      camera.position.lerp(camPos, settled ? 1 - Math.exp(-dt * 4) : 1); // start behind the dog, not gliding in from the origin
      if (SUMMER) camera.position.y = Math.max(camera.position.y, groundH(camera.position.x, camera.position.z) + 0.4); // on its way too
      camera.lookAt(camLook);
      const zoom = cfg.feel && !calm.matches ? baseFov * 0.1 * THREE.MathUtils.clamp((Math.abs(speed) - 3.4) / 3.6, 0, 1) : 0; // run zoom, relative to the level lens
      camera.fov = THREE.MathUtils.lerp(camera.fov, baseFov + up * 14 + zoom, settled ? 1 - Math.exp(-dt * 3) : 1); camera.updateProjectionMatrix(); settled = true;
      sun.position.copy(p).add(CINEMA ? tmp.set(...toSun) : tmp.set(-16, 34, 12)); sun.target.position.copy(p);
      if (SUMMER) { // the box reaches ahead of the player and moves in whole shadow texels, so edges do not crawl
        tmp.set(p.x + Math.sin(heading) * 9, p.y, p.z + Math.cos(heading) * 9);
        const a = tmp.dot(sunX), b = tmp.dot(sunY), k = 38 / 2048;
        tmp.addScaledVector(sunX, Math.round(a / k) * k - a).addScaledVector(sunY, Math.round(b / k) * k - b);
        sun.target.position.copy(tmp); sun.position.set(...toSun).add(tmp);
      }
      if (air) air(t, camera, p);
      if (SUMMER) { openSight(scene, [dog, ...buddies.map((b) => b.dog), ...(combat ? combat.all.map((f) => f.dog) : [])]); updateSight(camera, p); }
    }
    for (const d of [dog, ...buddies.map((b) => b.dog), ...(combat ? combat.dogs : [])]) { const dist = d.group.position.distanceTo(camera.position); d.setFurDetail(dist < 10 ? 24 : dist < 25 ? 12 : 6); }
    water?.render?.(R.renderer, camera, dt);
    if (SUMMER && !water && !st) { R.renderer.shadowMap.autoUpdate = false; R.renderer.shadowMap.needsUpdate = (odd = !odd); } // shadows every second frame, as on the water levels
    R.render(dt);

    toastT -= dt;
    const slim = phone || narrow.matches, gap = slim ? '  ' : '  ·  ', foes = combat?.on ? `🦝 ${combat.done}/${combat.camps.length}` : '';
    const treatsNow = `🦴 ${got}/${TREATS}`, doing = things ? things.now() : '', playing = ballState !== 'idle' && `🎾 ${fetchScore}`; // a phone shows the treats and what the player does now; the menu has the rest
    toastEl.textContent = [combat?.fighting ? foes : (slim ? [treatsNow, doing || (nearMark() && marks.count) || playing] : [treatsNow, `🎾 ${fetchScore}`, marks?.count, foes, doing]).filter(Boolean).join(gap), toastT > 0 && toastMsg, scent.say(dog.group.position, heading)].filter(Boolean).join('\n');
    toastEl.style.whiteSpace = 'pre-wrap';
    if (hud.style.display === 'block') hud.textContent = `${(1 / dt).toFixed(0)} fps · drawn at ${R.size().join('×')} of ${canvas.width}×${canvas.height} · ${dog.mode} · wet ${dog.wet.toFixed(2)} · gait ${OLD_GAIT ? 'old' : gaitFrameMs().toFixed(2) + 'ms'}`;
    requestAnimationFrame(tick);
  }
  tick();
  window.__game = { scene, camera, R, water, sound, specks, ball, treats, marks, combat, things, guide, scent, sniffOut, inBounds, groundH, get speed() { return speed; }, get hold() { return hold; }, get ballState() { return ballState; }, get dog() { return dog; }, buddies, pals, keys, throwBall, setHeading: (h) => (heading = h) };
}
