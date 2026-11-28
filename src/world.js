// Shared engine for dog-controlled outdoor levels: renderer, sky, sun, water, player dog
// (swim / wade / walk), buddy AI, treats to collect, and a fetch race. Levels only build scenery.
import * as THREE from 'three';
import { createPainterlyRenderer, makeRiverbedMaterial } from './painterly.js';
import { createDog } from './dog.js';
import { gaitFrameMs, OLD_GAIT } from './gait.js';
import { BREED_ORDER } from './breeds.js';
import { placeTree, updateTrees } from './trees.js';
import { addDetail, TEX } from './textures.js';
import { shell, LEVEL_ORDER } from './shell.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { sound } from './audio.js';
export { addDetail, TEX, placeTree };

export { LEVEL_ORDER };
export const MISTY_GEAR = { type: 'scarf', color: '#d63b22', bag: '#a8672f' };
export const nextLevel = (cur) => LEVEL_ORDER[(LEVEL_ORDER.indexOf(cur) + 1) % LEVEL_ORDER.length];
export { THREE, makeRiverbedMaterial };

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

/** Grass tuft: a clump of curved, tapered blades (root dark -> tip light via vertex color). Unit height ~1. */
export function grassTuftGeometry({ blades = 7, segs = 3, width = 0.06, spread = 0.5, seed = 3 } = {}) {
  const r = seeded(seed), pos = [], col = [], idx = [];
  for (let b = 0; b < blades; b++) {
    const a = r() * Math.PI * 2, lean = 0.15 + r() * spread, h = 0.6 + r() * 0.4, w = width * (0.7 + r() * 0.6);
    const ox = (r() - 0.5) * 0.12, oz = (r() - 0.5) * 0.12, dx = Math.cos(a), dz = Math.sin(a), px = -dz, pz = dx;
    const start = pos.length / 3;
    for (let i = 0; i <= segs; i++) {
      const k = i / segs, y = h * k, out = lean * k * k * h, ww = w * (1 - k * 0.92) / 2, shade = 0.62 + 0.5 * k;
      for (const sgn of [-1, 1]) { pos.push(ox + dx * out + px * ww * sgn, y, oz + dz * out + pz * ww * sgn); col.push(shade, shade, shade * 0.9); }
    }
    for (let i = 0; i < segs; i++) { const q = start + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  // point normals up so blades light like a soft canopy instead of flickering per-face
  const N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, N.getX(i) * 0.3, 1, N.getZ(i) * 0.3);
  return g;
}
export const wind = { uTime: { value: 0 } };
/** Material for instanced grass/flowers: double-sided, vertex colors, sways in the wind by height. */
export function swayMaterial({ color = '#ffffff', strength = 0.12, roughness = 1 } = {}) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide, vertexColors: true });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWindT = wind.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWindT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec2 ip = instanceMatrix[3].xz;
        #else
          vec2 ip = vec2(0.);
        #endif
        float gust = sin(uWindT * 1.7 + ip.x * 0.35 + ip.y * 0.21) * 0.6 + sin(uWindT * 3.1 + ip.x * 1.3) * 0.25 + 0.35;
        float hk = position.y * position.y;
        transformed.x += gust * hk * ${strength.toFixed(3)};
        transformed.z += gust * hk * ${(strength * 0.5).toFixed(3)};`);
    // both sides of a blade light like the top (no dark undersides)
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        #ifdef DOUBLE_SIDED
          normal *= faceDirection;
        #endif`);
  };
  return mat;
}

/** Merge static meshes (added to `scene` after `before` was snapshotted) into one mesh per material + shadow flags.
 *  Anything under an object with userData.dynamic stays as is. Cuts hundreds of draw calls to a few dozen. */
export function mergeStatic(scene, before) {
  scene.updateMatrixWorld(true);
  const buckets = new Map(), victims = [];
  const visit = (o) => {
    if (o.userData.dynamic) return;
    if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && !o.customDepthMaterial && o.geometry.attributes.uv && o.geometry.attributes.normal) {
      const key = `${o.material.uuid}|${o.castShadow}|${o.receiveShadow}|${o.renderOrder}`;
      if (!buckets.has(key)) buckets.set(key, { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, order: o.renderOrder, geos: [] });
      const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
      g.clearGroups(); buckets.get(key).geos.push(g); victims.push(o);
    }
    o.children.forEach(visit);
  };
  scene.children.filter((c) => !before.has(c)).forEach(visit);
  let n = 0;
  for (const b of buckets.values()) {
    if (b.geos.length < 2) { continue; }
    const hasColor = b.geos.some((g) => g.attributes.color);
    const geos = b.geos.map((g) => { if (hasColor && !g.attributes.color) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; });
    const merged = mergeGeometries(geos, false); if (!merged) continue;
    const m = new THREE.Mesh(merged, b.mat); m.castShadow = b.cast; m.receiveShadow = b.recv; m.renderOrder = b.order; scene.add(m); n++;
    b.geos.forEach((g) => g.dispose());
  }
  const mergedKeys = new Set([...buckets.entries()].filter(([, b]) => b.geos.length >= 2).map(([k]) => k));
  victims.forEach((o) => { const key = `${o.material.uuid}|${o.castShadow}|${o.receiveShadow}|${o.renderOrder}`; if (mergedKeys.has(key)) o.removeFromParent(); });
  return n;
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
  const mat = material || new THREE.MeshStandardMaterial({ roughness: 1 });
  mat.vertexColors = true;
  if (detail) addDetail(mat, detail, { scale: 0.3, strength: 0.75 });
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
}

/** Live-oak style tree: curved trunk + clustered leaf blobs (instanced via a shared pool). */
export function makeForest(scene, rnd, max = 5000) {
  const blobs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 0.9 }), max);
  blobs.castShadow = blobs.receiveShadow = true; blobs.count = 0; scene.add(blobs);
  const bark = new THREE.MeshStandardMaterial({ color: '#6d5a44', roughness: 1 });
  const cols = ['#b9d04a', '#94b83b', '#6e9a34', '#d8dc5c', '#5a8a30', '#c7d84f', '#e2c94a'].map((c) => new THREE.Color(c));
  const blob = (x, y, z, s, c) => {
    if (blobs.count >= max) return;
    M.compose(SV.set(x, y, z), Q.setFromEuler(EU.set(rnd() * 3, rnd() * 3, rnd() * 3)), new THREE.Vector3(s * (1 + rnd() * 0.4), s * (0.6 + rnd() * 0.3), s * (1 + rnd() * 0.4)));
    blobs.setMatrixAt(blobs.count, M); blobs.setColorAt(blobs.count, c); blobs.count++;
    blobs.instanceMatrix.needsUpdate = true; if (blobs.instanceColor) blobs.instanceColor.needsUpdate = true;
  };
  return {
    blob,
    /** Real branching tree (EZ-Tree). base Vector3, height m; yellow 0..1 picks golden aspens. */
    tree(base, h = 7, lean = null, spread = 3.6, yellow = 0) {
      return placeTree(scene, base, { height: h * 1.25, rnd, variant: rnd() < yellow ? 5 : (rnd() * 5) | 0 });
    },
    bush(base, h = 1.2) { return placeTree(scene, base, { height: h, bush: true, rnd }); },
  };
}

/** Clear water plane with fresnel + ripple normals (same look as the swimming hole). */
export function makeWater(scene, { w, d, cx = 0, cz = 0, y = 0, color = '#138a80', clear = 0.38, opacity = 0.5 }) {
  const uniforms = { uTime: { value: 0 } };
  const mat = new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.08, depthWrite: false });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uniforms.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vW;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed.z += sin(position.x*0.8+uTime*1.3)*0.03 + cos(position.y*0.9+uTime)*0.03;`)
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW = (modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vW;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 q = vW.xz;
        float dx = cos(q.x*1.7+uTime*1.6)*0.5 + cos((q.x+q.y)*2.9-uTime*2.1)*0.3 + cos(q.y*0.6+q.x*4.1+uTime)*0.2;
        float dz = sin(q.y*1.9-uTime*1.4)*0.5 + sin((q.x-q.y)*3.3+uTime*1.8)*0.3 + sin(q.x*0.7+q.y*4.3-uTime)*0.2;
        normal = normalize(normal + (viewMatrix*vec4(dx*0.2,0.,dz*0.2,0.)).xyz);`)
      .replace('#include <opaque_fragment>', `
        vec3 V = normalize(cameraPosition - vW);
        float fres = pow(1.0 - max(dot(V, vec3(0.,1.,0.)), 0.0), 3.0);
        diffuseColor.a = mix(${clear.toFixed(2)}, 0.9, fres);
        outgoingLight = mix(outgoingLight, vec3(0.35,0.62,0.78), fres*0.45);
        #include <opaque_fragment>`);
  };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d, 1, 1).rotateX(-Math.PI / 2), mat);
  m.position.set(cx, y, cz); m.renderOrder = 2; scene.add(m);
  return { mesh: m, uniforms };
}

function makeBone() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#f6e7c3', emissive: '#6b4a10', emissiveIntensity: 0.6, roughness: 0.5 });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 10).rotateZ(Math.PI / 2), mat));
  for (const x of [-0.11, 0.11]) for (const z of [-0.035, 0.035]) {
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mat); k.position.set(x, 0, z); g.add(k);
  }
  g.children.forEach((c) => (c.castShadow = true));
  return g;
}

/**
 * Run a level. cfg:
 *  name, helpExtra, fog [color, near, far], groundH(x,z), waterY (null = no water),
 *  bounds {x0,x1,z0,z1}, start {x,z,heading}, player breed, buddies [breed...],
 *  build(ctx) -> builds scenery (ctx: scene, rnd, groundH, ...), treatSpot(rnd) -> {x,z}
 */
export function runLevel(cfg) {
  const canvas = document.getElementById('game');
  const hud = document.getElementById('hud');
  const help = document.getElementById('help');
  const R = createPainterlyRenderer(canvas);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(...(cfg.fog || ['#cfe0e8', 40, 160]));
  const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 400);
  // cfg.chase.hfov: a horizontal lens angle (art briefs give horizontal FOV); three.js wants vertical
  const fitLens = () => {
    camera.aspect = innerWidth / innerHeight;
    if (cfg.chase?.hfov) camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(cfg.chase.hfov) / 2) / camera.aspect));
    camera.updateProjectionMatrix();
  };
  fitLens(); addEventListener('resize', fitLens);
  const rnd = seeded(cfg.seed || 11);
  const groundH = cfg.groundH, waterY = cfg.waterY ?? null;

  // light
  scene.add(new THREE.HemisphereLight(cfg.skyTint || '#cfe8ff', cfg.groundTint || '#7a7a45', cfg.hemi ?? 0.95));
  const sun = new THREE.DirectionalLight(cfg.sunColor || '#fff1d0', cfg.sunIntensity ?? 2.5);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 120 });
  sun.shadow.bias = -0.0008;
  scene.add(sun, sun.target);

  // sky + clouds
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(320, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    uniforms: { cLow: { value: new THREE.Color(cfg.sky?.[0] || '#c2e0f7') }, cHigh: { value: new THREE.Color(cfg.sky?.[1] || '#2b78db') } },
    fragmentShader: 'uniform vec3 cLow, cHigh; varying vec3 vP; void main(){ float h = clamp(vP.y,0.,1.); gl_FragColor = vec4(mix(cLow, cHigh, pow(h,0.45)),1.); }',
  })));
  const cloudTex = softTexture((g, s) => {
    for (let i = 0; i < 16; i++) {
      const x = s * (0.15 + Math.random() * 0.7), y = s * (0.45 + Math.random() * 0.15), r = s * (0.07 + Math.random() * 0.12);
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, 'rgba(255,255,255,0.95)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 6.28); g.fill();
    }
  });
  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, fog: false, depthWrite: false }));
    const a = rnd() * 6.28; sp.position.set(Math.cos(a) * 220, 45 + rnd() * 60, Math.sin(a) * 220);
    sp.scale.set(80 + rnd() * 60, 38, 1); scene.add(sp);
  }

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
    const layers = [
      { d: st.farDist ?? 150, mesh: new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, fog: false, toneMapped: false })) },
      { d: st.nearDist ?? 40, mesh: new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, alphaMap: alphaTex, transparent: true, fog: false, toneMapped: false, depthWrite: false })) },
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
    R.painterly.uniforms.bleed.value = st.bleed ?? 0.7;         // soften the seam where 3D dogs meet the painting

    // time of day: ?hour= (default from the level). Noon = high white-gold sun; 17-18 = low, long, orange.
    const hour = parseFloat(new URLSearchParams(location.search).get('hour')) || st.hour || 12;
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

  // level hooks for quests: game.onBark(fn(pos)), game.onTick(fn(dt, t, dogPos)), game.waypoint(Vector3|null), game.dog
  const hooks = { bark: [], tick: [], wp: null };
  const camBlockers = []; // meshes the chase camera must not hide behind (levels add via game.blockCamera)
  const game = {
    onBark: (fn) => hooks.bark.push(fn), onTick: (fn) => hooks.tick.push(fn),
    waypoint: (v) => { hooks.wp = v ? v.clone() : null; }, get dog() { return dog; },
    get airborne() { return airY !== null; },
    blockCamera: (...objs) => { objs.forEach((o) => o.updateMatrixWorld(true)); camBlockers.push(...objs); },
  };
  const ctx = { scene, rnd, groundH, waterY, THREE, R, camera, sun, game, scatter: (...a) => scatter(scene, ...a), terrain: (o) => terrain(scene, o), forest: makeForest(scene, rnd), makeRiverbedMaterial };
  const water = waterY !== null && cfg.water !== false ? makeWater(scene, { y: waterY, ...(cfg.waterOpts || { w: 400, d: 400 }) }) : null;
  const animated = cfg.build(ctx) || [];

  // ---- dogs ----
  // the player is always Misty, the messenger: black lab, red scarf, leather saddlebag with a brass bell.
  // (a level's old `player` breed comes along as a companion.) Number keys still swap breeds for fun.
  const dress = (breed) => createDog({ breed, name: breed === 'lab' ? 'Misty' : undefined, gear: cfg.playerGear !== undefined ? cfg.playerGear : MISTY_GEAR });
  let dog = dress('lab'); dog.setGround(groundH);
  if (cfg.player && cfg.player !== 'lab' && !(cfg.buddies || []).includes(cfg.player)) cfg.buddies = [cfg.player, ...(cfg.buddies || [])];
  dog.group.position.set(cfg.start.x, groundH(cfg.start.x, cfg.start.z), cfg.start.z);
  scene.add(dog.group, dog.drops);
  const buddies = (cfg.buddies || []).map((b, i) => {
    const d = createDog(b); d.setGround(groundH);
    d.group.position.set(cfg.start.x + (i + 1) * 1.6, groundH(cfg.start.x + (i + 1) * 1.6, cfg.start.z + 1), cfg.start.z + 1);
    scene.add(d.group, d.drops);
    return { dog: d, heading: cfg.start.heading, vel: new THREE.Vector3(), off: new THREE.Vector3((i % 2 ? 1 : -1) * (1.4 + i * 0.6), 0, -1.2 - i * 0.8), wanderT: rnd() * 5, sniff: 0 };
  });

  // ---- ripples ----
  const ripples = [], rippleGeo = new THREE.RingGeometry(0.9, 1.0, 40).rotateX(-Math.PI / 2);
  function ripple(x, z, k = 1) {
    if (waterY === null) return;
    const m = new THREE.Mesh(rippleGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5 * k, depthWrite: false }));
    m.position.set(x, waterY + 0.03, z); m.renderOrder = 3; scene.add(m); ripples.push({ m, t: 0, k });
  }

  // ---- treats ----
  const TREATS = cfg.treats ?? 12;
  const treats = [];
  // cfg.collect: { make(i, spot) -> Object3D placed by the level, keep: stays in the world, radius, noun, icon,
  //                sound(n), onCollect(obj, n, total) }. Default: floating bone treats.
  const C = cfg.collect || {};
  for (let i = 0; i < TREATS; i++) {
    const spot = cfg.treatSpot(rnd, i);
    let b;
    if (C.make) { b = C.make(i, spot); b.userData.y = b.position.y; b.userData.custom = true; }
    else {
      const { x, z } = spot; b = makeBone();
      const gy = groundH(x, z), y = waterY !== null && gy < waterY ? waterY + 0.05 : gy + 0.25;
      b.position.set(x, y, z); b.userData.y = y;
    }
    scene.add(b); treats.push(b);
  }
  let got = 0, fetchScore = 0;

  // ---- fetch ball ----
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), new THREE.MeshStandardMaterial({ color: '#d4ef3a', roughness: 0.7 }));
  ball.castShadow = true; ball.visible = false; scene.add(ball);
  const ballV = new THREE.Vector3();
  let ballState = 'idle', carrier = null; // idle | flying | down | carried

  const toast = (m) => shell.toast(m);
  if (C.noun) shell.setGoal({ noun: C.noun, icon: C.icon, doneTitle: C.doneTitle, doneMsg: C.doneMsg, goalText: C.goalText, optional: C.optional, allText: C.allText });
  shell.setTreats(0, TREATS); shell.setFetch(0);

  // ---- juice: gold sparkle bursts (treat pickups, splashes) and soft light beacons over each treat ----
  const sparkTex = softTexture((g, s) => {
    const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0, 'rgba(255,255,240,1)'); grd.addColorStop(0.25, 'rgba(255,220,120,0.8)'); grd.addColorStop(1, 'rgba(255,180,60,0)');
    g.fillStyle = grd; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(255,255,230,0.9)'; g.lineWidth = s * 0.03; g.beginPath(); g.moveTo(s / 2, s * 0.05); g.lineTo(s / 2, s * 0.95); g.moveTo(s * 0.05, s / 2); g.lineTo(s * 0.95, s / 2); g.stroke();
  }, 64);
  const sparks = [];
  function burstFx(pos, n = 18, color = '#ffd76a', up = 2.2) {
    for (let i = 0; i < n; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      sp.position.copy(pos); const a = Math.random() * 6.28, r = 0.8 + Math.random() * 1.6;
      sp.userData = { v: new THREE.Vector3(Math.cos(a) * r, up + Math.random() * 2, Math.sin(a) * r), t: 0, life: 0.6 + Math.random() * 0.5, s: 0.12 + Math.random() * 0.16 };
      sp.renderOrder = 5; scene.add(sp); sparks.push(sp);
    }
  }
  const beaconTex = softTexture((g, s) => {
    const grd = g.createLinearGradient(0, s, 0, 0); grd.addColorStop(0, 'rgba(255,205,110,0.9)'); grd.addColorStop(1, 'rgba(255,205,110,0)');
    g.fillStyle = grd; const w = s * 0.5; g.fillRect((s - w) / 2, 0, w, s);
    const h = g.getImageData(0, 0, s, s); // soften the beam's sides
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const k = 1 - Math.abs(x - s / 2) / (w / 2); h.data[(y * s + x) * 4 + 3] *= Math.max(0, k) ** 1.5; }
    g.putImageData(h, 0, 0);
  }, 64);
  treats.forEach((b) => {
    if (b.userData.custom) return;
    const beam = new THREE.Sprite(new THREE.SpriteMaterial({ map: beaconTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 }));
    beam.center.set(0.5, 0); beam.scale.set(0.35, 1.3, 1); beam.position.copy(b.position).y -= 0.15; beam.renderOrder = 4;
    scene.add(beam); b.userData.beam = beam;
  });

  // ---- input ----
  const keys = {};
  help.textContent = `${cfg.name} · WASD/drag · Shift run · Space jump · F fetch · B bark · E shake · C sit · L next level · 1-0 breeds${cfg.helpExtra ? ' · ' + cfg.helpExtra : ''}`;
  addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'F3') { e.preventDefault(); hud.style.display = hud.style.display === 'block' ? 'none' : 'block'; }
    if (e.code === 'KeyE') { dog.shake(); sound.shake(); }
    if (e.code === 'KeyB' && !e.repeat) hooks.bark.forEach((f) => f(dog.group.position));
    if (e.code === 'Space' && !e.repeat) { e.preventDefault(); jump(); }
    if (e.code === 'KeyB' && !e.repeat) { sound.bark(dog.barkPitch || 1); dog.splash?.(); setTimeout(() => buddies.forEach((b, i) => setTimeout(() => sound.bark(1.15 + i * 0.1), i * 250)), 500); }
    if (e.code === 'KeyC') dog.setPose(dog.pose === 'sit' ? 'lie' : dog.pose === 'lie' ? 'auto' : 'sit');
    if (e.code === 'KeyF') throwBall();
    const dn = e.code.match(/^Digit(\d)$/);
    if (dn) {
      const old = dog; dog = dress(BREED_ORDER[(+dn[1] + 9) % 10]); dog.setGround(groundH);
      dog.group.position.copy(old.group.position); scene.remove(old.group); foamOf.get(old)?.removeFromParent(); foamOf.delete(old); old.dispose(); scene.add(dog.group, dog.drops);
      if (carrier === old) carrier = dog;
      toast(dog.name);
    }
  });
  addEventListener('keyup', (e) => (keys[e.code] = false));
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => (drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }));
  addEventListener('pointermove', (e) => { if (drag) { drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y; } });
  addEventListener('pointerup', () => (drag = null));
  canvas.addEventListener('dblclick', () => throwBall());

  function throwBall() {
    if (ballState === 'flying') return;
    if (carrier === dog) fetchScore++;
    carrier = null; ballState = 'flying'; ball.visible = true;
    const p = dog.group.position;
    ball.position.set(p.x, p.y + 1.2, p.z);
    const dist = 9 + Math.random() * 6, a = heading + (Math.random() - 0.5) * 0.5;
    ballV.set(Math.sin(a) * dist * 0.55, 6, Math.cos(a) * dist * 0.55);
    toast('Fetch!'); sound.whoosh(); shell.setFetch(fetchScore);
  }

  // ---- loop ----
  R.setup(scene, camera);
  const clock = new THREE.Clock();
  let heading = cfg.start.heading, speed = 0, t = 0, rippleT = 0;
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), tmp = new THREE.Vector3(), mouth = new THREE.Vector3();
  const inBounds = (x, z) => x > cfg.bounds.x0 && x < cfg.bounds.x1 && z > cfg.bounds.z0 && z < cfg.bounds.z1 && (!cfg.blocked || !cfg.blocked(x, z));

  // waterline foam: a soft ring where a wading or swimming dog's body meets the water
  const foamTex = softTexture((g, sz) => {
    const grd = g.createRadialGradient(sz / 2, sz / 2, sz * 0.18, sz / 2, sz / 2, sz / 2);
    grd.addColorStop(0, 'rgba(255,255,255,0)'); grd.addColorStop(0.45, 'rgba(255,255,255,0.85)'); grd.addColorStop(0.7, 'rgba(255,255,255,0.35)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, sz, sz);
  }, 128);
  const foamGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const foamOf = new Map();
  function waterline(d, depth, swim, dt) {
    let f = foamOf.get(d);
    if (!f) { f = new THREE.Mesh(foamGeo, new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, depthWrite: false, opacity: 0 })); f.renderOrder = 3; scene.add(f); foamOf.set(d, f); }
    const on = waterY !== null && depth > 0.08 && d.group.visible;
    f.material.opacity = THREE.MathUtils.lerp(f.material.opacity, on ? (swim ? 0.55 : 0.7) : 0, 1 - Math.exp(-dt * 6));
    f.visible = f.material.opacity > 0.01;
    if (!f.visible) return;
    const p = d.group.position, w = 1 + Math.sin(t * 2.2 + p.x) * 0.06;
    f.position.set(p.x, waterY + 0.012, p.z); f.rotation.y = d.group.rotation.y;
    f.scale.set(0.75 * w, 1, (swim ? 1.5 : 1.25) * w);
  }

  // swim if deeper than ~80% of leg height; wade otherwise
  // ---- jumping (Space): a ballistic hop; the dog can clear gaps and land on anything below its paws ----
  // walking off an edge is a fall (not a snap), with a short "coyote" window in which Space still jumps
  let airY = null, vy = 0, coyote = 0, jumped = false, lastFloor = null;
  let jumpBuffer = 0, landDip = 0, squash = 0;
  function jump() {
    if (shell.paused) return;
    if (dog.mode === 'swim' || (airY !== null && !(coyote > 0 && !jumped))) { jumpBuffer = 0.15; return; } // remember a slightly early press
    const p = dog.group.position; if (airY === null) airY = groundH(p.x, p.z);
    vy = 5.0 + Math.min(Math.abs(speed), 5) * 0.1; jumped = true; coyote = 0;
    dog.setAirborne(true); sound.whoosh(); if (Math.abs(speed) < 0.5) speed = 0;
  }
  function stepAir(dt) {
    const p = dog.group.position;
    jumpBuffer = Math.max(0, jumpBuffer - dt); // an early press counts for 0.15 s, then is forgotten
    if (airY === null) { // start a fall when the ground drops away under a walking dog
      const g = groundH(p.x, p.z);
      if (lastFloor !== null && dog.mode !== 'swim' && g < lastFloor - 0.35) { airY = lastFloor; vy = 0; coyote = 0.2; jumped = false; dog.setAirborne(true); }
      lastFloor = airY === null ? g : lastFloor;
      if (airY === null) return;
    }
    coyote = Math.max(0, coyote - dt);
    vy -= 13 * dt; airY += vy * dt;
    const floor = Math.max(groundH(p.x, p.z), waterY ?? -1e9);
    if (airY <= floor && vy < 0) { // land
      const wet = waterY !== null && groundH(p.x, p.z) < waterY - 0.05;
      airY = null; dog.setAirborne(false); lastFloor = groundH(p.x, p.z); jumped = false;
      if (!wet) { landDip = Math.min(1, -vy / 6); squash = 1; burstFx(tmp2.copy(p).setY(groundH(p.x, p.z) + 0.05), 8, '#d9c3a0', 0.6); }
      if (jumpBuffer > 0 && !wet) { jumpBuffer = 0; jump(); return; } // buffered press: jump again on touchdown
      if (wet) { sound.splash(1); burstFx(tmp2.copy(p).setY(waterY + 0.1), 14, '#e8fbff', 2); ripple(p.x, p.z, 1.4); } else { sound.thud(); sound.step('dirt', 1.4); }
    }
  }

  function stepDog(d, dt, spd) {
    const p = d.group.position, gy = d === dog && airY !== null ? airY : groundH(p.x, p.z);
    const depth = waterY === null ? 0 : waterY - gy;
    const swim = !(d === dog && airY !== null) && depth > 0.8 * (d === dog ? 0.66 : 0.6);
    waterline(d, depth, swim, dt);
    if (!swim && depth > 0.05) {
      d.wetten(dt * 0.6);
      if (Math.random() < dt * (Math.abs(spd) > 0.3 ? 4 : 1.1)) ripple(p.x + (Math.random() - 0.5) * 0.3, p.z + (Math.random() - 0.5) * 0.4, Math.abs(spd) > 0.3 ? 0.6 : 0.4);
    }
    const wasSwim = d.mode === 'swim';
    d.update(dt, spd, swim, gy, waterY ?? -1e9);
    if (swim && Math.random() < dt * (1 + Math.abs(spd))) ripple(p.x, p.z, 0.7);
    if (d === dog) { // player sounds: footfalls by distance travelled, paddles, splash on entering deep water
      if (swim && !wasSwim && Math.abs(spd) > 0.5) { sound.splash(0.8); burstFx(tmp2.copy(p).setY((waterY ?? 0) + 0.1), 10, '#e8fbff', 1.5); }
      stepDist += Math.abs(spd) * dt;
      const stride = swim ? 0.9 : Math.abs(spd) > 4.5 ? 0.75 : 0.42;
      if (stepDist > stride) { stepDist = 0; swim ? sound.paddle() : sound.step(depth > 0.05 ? 'water' : cfg.surface || 'dirt', Math.min(1.4, 0.5 + Math.abs(spd) * 0.18)); }
    }
    return swim;
  }

  let stepDist = 0, camInit = false, camBase = null; const tmp2 = new THREE.Vector3();
  const camRay = new THREE.Raycaster(), camSide = new THREE.Vector3();
  const wpMarker = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture((g, s) => { // a gold diamond: "go here"
    g.translate(s / 2, s / 2); g.rotate(Math.PI / 4); g.fillStyle = '#b06f12'; g.fillRect(-s * 0.3, -s * 0.3, s * 0.6, s * 0.6);
    g.fillStyle = '#f2b84a'; g.fillRect(-s * 0.24, -s * 0.24, s * 0.48, s * 0.48); g.fillStyle = '#fff3c4'; g.fillRect(-s * 0.24, -s * 0.24, s * 0.2, s * 0.2);
  }, 64), transparent: true, depthTest: false }));
  wpMarker.scale.set(0.45, 0.45, 1); wpMarker.renderOrder = 10; wpMarker.visible = false; scene.add(wpMarker);
  // ---- ?bench: a fixed 20 s run (after 3 s warm-up); records every frame's interval and the CPU time of tick ----
  const BENCH = new URLSearchParams(location.search).has('bench');
  const bench = BENCH ? { t: 0, frames: [], cpu: [], calls: 0, tris: 0, done: false } : null;
  if (BENCH) { R.lockScale(); R.renderer.info.autoReset = false; }
  let lastNow = 0;
  function benchDrive(dt) { // steering program: causeway, into the water toward the arcade, back across toward the bell
    bench.t += dt; const bt = bench.t - 3;
    keys.KeyW = bt < 20; heading = bt < 5 ? 0 : bt < 10 ? 1.0 : bt < 15 ? 2.5 : -1.5;
  }
  function benchRecord(now, cpuMs) {
    const bt = bench.t - 3; if (bench.done || bt < 0) return;
    if (lastNow) { bench.frames.push(now - lastNow); bench.cpu.push(cpuMs); }
    bench.calls = Math.max(bench.calls, R.renderer.info.render.calls); bench.tris = Math.max(bench.tris, R.renderer.info.render.triangles);
    if (bt >= 20) {
      bench.done = true;
      const pct = (a, q) => { const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(b.length * q))]; };
      const f = bench.frames, c = bench.cpu;
      const res = { level: cfg.id, frames: f.length, wallSec: +(f.reduce((a, b) => a + b, 0) / 1000).toFixed(1),
        frameMsMedian: +pct(f, 0.5).toFixed(2), frameMsP95: +pct(f, 0.95).toFixed(2), over16_7ms: +(f.filter((x) => x > 16.7).length / f.length * 100).toFixed(1) + '%',
        fpsAvg: +(f.length / (f.reduce((a, b) => a + b, 0) / 1000)).toFixed(1), cpuMsMedian: +pct(c, 0.5).toFixed(2), cpuMsP95: +pct(c, 0.95).toFixed(2),
        drawCallsMax: bench.calls, trianglesMax: bench.tris, renderScale: R.scale, canvas: `${R.renderer.domElement.width}x${R.renderer.domElement.height}`,
        gpu: (() => { try { const gl = R.renderer.getContext(), d = gl.getExtension('WEBGL_debug_renderer_info'); return d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'unknown'; } catch { return 'unknown'; } })() };
      window.__bench = res; console.log('BENCH', JSON.stringify(res));
      const el = document.createElement('pre'); el.textContent = 'BENCH RESULT (copy this)\n' + JSON.stringify(res, null, 1);
      el.style.cssText = 'position:fixed;top:60px;right:14px;z-index:50;background:#f7ecd4;color:#3b2a1a;padding:12px 16px;border-radius:12px;font:13px/1.35 ui-monospace,monospace;user-select:text;box-shadow:0 6px 20px #0004';
      document.body.appendChild(el);
    }
  }

  function tick(now = performance.now()) {
    requestAnimationFrame(tick);
    if (shell.paused) { clock.getDelta(); return; }
    const cpu0 = performance.now(); if (BENCH) R.renderer.info.reset();
    const dt = Math.min(clock.getDelta(), 0.05); t += dt;
    water && (water.uniforms.uTime.value = t);
    updateTrees(t); wind.uTime.value = t;
    animated.forEach((a) => a(t, dt));

    // player
    if (BENCH && !bench.done) benchDrive(dt);
    let turn = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
    let thrust = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 0.5 : 0);
    if (drag) { turn = THREE.MathUtils.clamp(-drag.dx / 120, -1, 1); thrust = THREE.MathUtils.clamp(-drag.dy / 120 + 0.6, -0.5, 1); }
    const swimming = dog.mode === 'swim';
    const top = swimming ? 2.6 : keys.ShiftLeft || keys.ShiftRight ? (cfg.speeds?.run ?? 7) : (cfg.speeds?.walk ?? 3.2);
    heading += turn * dt * (swimming ? 2.2 : 2.8);
    // responsive on land (≈0.19 s to 90% speed, ≈0.26 s to stop), heavier in water
    const want = thrust * top, gaining = Math.abs(want) > Math.abs(speed);
    speed = THREE.MathUtils.lerp(speed, want, 1 - Math.exp(-dt * (swimming ? 4 : gaining ? 12 : 9)));
    const p = dog.group.position;
    const nx = p.x + Math.sin(heading) * speed * dt, nz = p.z + Math.cos(heading) * speed * dt;
    // can't climb walls steeper than ~1:1 (keeps you off the bluff face)
    const rise = groundH(nx, nz) - (airY !== null ? airY : groundH(p.x, p.z));
    if (inBounds(nx, nz) && rise < Math.abs(speed * dt) * 1.2 + 0.05) { p.x = nx; p.z = nz; } else speed *= airY !== null ? 0.9 : 0.4;
    dog.group.rotation.y = heading;
    stepAir(dt);
    stepDog(dog, dt, speed);
    if (airY !== null) p.y = airY + dog.legH; // ride the arc (dog.update eases toward it; the jump wants it exact)
    if (squash > 0) { squash = Math.max(0, squash - dt * 6); const k = Math.sin(squash * Math.PI) * 0.08; dog.group.scale.set(1 + k * 0.5, 1 - k, 1 + k * 0.5); }
    else if (dog.group.scale.y !== 1) dog.group.scale.set(1, 1, 1);
    rippleT += dt;

    // buddies: follow, wander, chase the ball
    buddies.forEach((b, i) => {
      const bp = b.dog.group.position;
      let target;
      if (ballState === 'down' || (ballState === 'flying' && ballV.y < 0)) target = tmp.copy(ball.position);
      else if (carrier === b.dog) target = tmp.copy(p).addScaledVector(new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading)), 1.2);
      else {
        b.wanderT -= dt;
        if (b.wanderT < 0) { b.wanderT = 4 + rnd() * 6; b.off.set((rnd() - 0.5) * 6, 0, (rnd() - 0.5) * 6); b.sniff = rnd() < 0.4 ? 2 + rnd() * 2 : 0; }
        target = tmp.copy(p).add(b.off);
      }
      b.sniff = Math.max(0, b.sniff - dt); b.dog.sniff(b.sniff > 0 && ballState !== 'down');
      const want = target.sub(bp).setY(0), dist = want.length();
      const chasing = ballState === 'down' || carrier === b.dog;
      const maxV = b.sniff > 0 && !chasing ? 0 : chasing ? 5.5 : Math.min(4, dist * 0.9);
      b.vel.lerp(dist > 0.6 ? want.normalize().multiplyScalar(maxV) : tmp.set(0, 0, 0), 1 - Math.exp(-dt * 3));
      const bx = bp.x + b.vel.x * dt, bz = bp.z + b.vel.z * dt;
      if (inBounds(bx, bz) && groundH(bx, bz) - groundH(bp.x, bp.z) < 0.25) { bp.x = bx; bp.z = bz; } else b.vel.multiplyScalar(-0.3);
      const v = Math.hypot(b.vel.x, b.vel.z);
      if (v > 0.2) b.heading = Math.atan2(b.vel.x, b.vel.z);
      b.dog.group.rotation.y = b.heading;
      stepDog(b.dog, dt, v);
      // buddy drops the ball at your feet
      if (carrier === b.dog && dist < 1.4) { carrier = null; ballState = 'down'; ball.position.copy(bp).setY(groundH(bp.x, bp.z) + 0.06); ballState = 'atFeet'; toast(`${b.dog.name} brought it back!`); sound.bark(1.2); }
    });

    // ball physics + pickup
    if (ballState === 'flying') {
      ballV.y -= 9.8 * dt; ball.position.addScaledVector(ballV, dt);
      const floor = Math.max(groundH(ball.position.x, ball.position.z), waterY ?? -1e9) + 0.06;
      if (ball.position.y < floor) {
        ball.position.y = floor; ballState = 'down'; ripple(ball.position.x, ball.position.z, 1.2);
        waterY !== null && groundH(ball.position.x, ball.position.z) < waterY ? sound.splash(0.4) : sound.thud();
      }
    }
    if (ballState === 'down' || ballState === 'atFeet') {
      if (waterY !== null && groundH(ball.position.x, ball.position.z) < waterY) ball.position.y = waterY + 0.04 + Math.sin(t * 3) * 0.01;
      for (const d of [dog, ...buddies.map((b) => b.dog)]) {
        if (ballState === 'atFeet' && d !== dog) continue;
        if (d.group.position.distanceTo(ball.position) < 0.9) { carrier = d; ballState = 'carried'; if (d === dog) { toast('Got it! Press F to throw again'); sound.click(); } break; }
      }
    }
    if (ballState === 'carried' && carrier) ball.position.copy(carrier.mouthWorld(mouth));

    // treats
    treats.forEach((b) => {
      if (!b.visible || b.userData.done) return;
      if (b.userData.custom) {
        if (tmp2.set(b.position.x, p.y, b.position.z).distanceTo(p) < (C.radius || 1.0)) {
          b.userData.done = true; got++; shell.setTreats(got, TREATS);
          (C.sound || sound.treat)(got - 1); C.onCollect?.(b, got, TREATS);
          burstFx(tmp2.copy(b.position).setY(b.position.y + 0.4), 22);
          if (!C.keep) b.visible = false;
        }
        return;
      }
      b.rotation.y += dt * 1.5; b.position.y = b.userData.y + Math.sin(t * 2 + b.position.x) * 0.05;
      const bm = b.userData.beam, cd = b.position.distanceTo(camera.position);
      bm.material.opacity = THREE.MathUtils.clamp((cd - 5) / 10, 0, 1) * (0.28 + Math.sin(t * 2.5 + b.position.x) * 0.1);
      if (b.position.distanceTo(p) < 1.0) {
        b.visible = false; scene.remove(bm); sound.treat(got); got++; shell.setTreats(got, TREATS);
        burstFx(b.position, 22); if (got < TREATS) toast(['Treat!', 'Good dog!', 'Yum!', 'Nice nose!'][got % 4]);
      }
    });
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i], u = sp.userData; u.t += dt;
      u.v.y -= 4 * dt; u.v.multiplyScalar(1 - dt * 1.5); sp.position.addScaledVector(u.v, dt);
      const k = u.t / u.life; sp.material.opacity = 1 - k * k; sp.scale.setScalar(u.s * (1 + k * 0.5));
      if (k >= 1) { scene.remove(sp); sp.material.dispose(); sparks.splice(i, 1); }
    }

    // ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i]; r.t += dt; const s = 0.3 + r.t * 2 * r.k;
      r.m.scale.set(s, 1, s); r.m.material.opacity = Math.max(0, 0.45 * r.k * (1 - r.t / 2));
      if (r.t > 2) { scene.remove(r.m); r.m.material.dispose(); ripples.splice(i, 1); }
    }

    if (stationTick) stationTick(dt, t, Math.min(1, Math.max(0, Math.abs(speed) - 3.4) / 3.6));
    if (!st) {
      // chase camera, low like the paintings
      const ch = cfg.chase || {};
      // ground: heights measured from the ground under the dog (held at take-off height while airborne), eased
      const rawBase = ch.ground ? Math.max(airY !== null && lastFloor !== null ? lastFloor : groundH(p.x, p.z), waterY ?? -1e9) : Math.max(p.y, waterY ?? -1e9);
      camBase = camBase === null ? rawBase : THREE.MathUtils.lerp(camBase, rawBase, 1 - Math.exp(-dt * 5));
      const base = camBase;
      const back = ch.dist ?? 4.6, up = ch.height ?? 1.5, side = ch.side ?? 0, ahead = ch.ahead ?? 8;
      const o = THREE.MathUtils.degToRad(ch.orbit ?? 0);           // swing the camera round to the dog's right (3/4 rear view)
      const fx = Math.sin(heading), fz = Math.cos(heading), sx = -Math.cos(heading), sz = Math.sin(heading); // forward, dog's right
      camPos.set(p.x + (-fx * Math.cos(o) + sx * Math.sin(o)) * back + sx * side, base + up, p.z + (-fz * Math.cos(o) + sz * Math.sin(o)) * back + sz * side);
      if (groundH(camPos.x, camPos.z) + 0.6 > camPos.y) camPos.y = groundH(camPos.x, camPos.z) + 0.6;
      camLook.set(p.x + fx * ahead, base + (ch.lookH ?? 0.3), p.z + fz * ahead);
      if (camBlockers.length) { // pull the camera in front of anything solid between it and the dog
        // three rays (centre and ±0.35 m sideways at the camera end) so thin posts beside the line count too
        const eye = tmp2.set(p.x, base + (ch.height ?? 1.5), p.z), len = eye.distanceTo(camPos);
        let near = len;
        for (const off of [0, -0.35, 0.35]) {
          const end = tmp.copy(camPos).addScaledVector(camSide.set(Math.cos(heading), 0, -Math.sin(heading)), off);
          camRay.ray.origin.copy(eye); camRay.ray.direction.subVectors(end, eye).normalize(); camRay.far = len;
          const hit = camRay.intersectObjects(camBlockers, false)[0]; if (hit) near = Math.min(near, hit.distance - 0.35);
        }
        if (near < len) camPos.sub(eye).multiplyScalar(Math.max(0.6, near) / len).add(eye);
      }
      if (!camInit || camera.position.distanceTo(camPos) > 12) { camera.position.copy(camPos); camInit = true; } // first frame / teleport: snap, don't swoop
      else camera.position.lerp(camPos, 1 - Math.exp(-dt * 7));
      if (landDip > 0) { camera.position.y -= landDip * 0.12; landDip = Math.max(0, landDip - dt * 5); } // small dip on landing
      camera.lookAt(camLook);
      sun.position.copy(p).add(tmp.set(...(cfg.sunDir || [-16, 34, 12]))); sun.target.position.copy(p);
    }
    hooks.tick.forEach((f) => f(dt, t, p));
    if (hooks.wp) {
      wpMarker.visible = true; wpMarker.position.copy(hooks.wp); wpMarker.position.y += 2.7 + Math.sin(t * 3) * 0.12; wpMarker.material.rotation = Math.sin(t * 2) * 0.15;
      const v = tmp.copy(hooks.wp).setY(hooks.wp.y + 1.2).project(camera), W = innerWidth, H = innerHeight;
      const behind = v.z > 1, inside = !behind && Math.abs(v.x) < 0.92 && Math.abs(v.y) < 0.88;
      let sx = v.x, sy = v.y; if (behind) { sx = -sx; sy = -Math.abs(sy) - 0.5; }
      const k = 0.9 / Math.max(Math.abs(sx), Math.abs(sy), 1e-3);
      if (!inside) { sx *= Math.min(1, k); sy *= Math.min(1, k); }
      shell.waypoint((sx * 0.5 + 0.5) * W, (-sy * 0.5 + 0.5) * H, inside, Math.atan2(sx, sy));
    } else { wpMarker.visible = false; shell.waypoint(null); }
    for (const d of [dog, ...buddies.map((b) => b.dog)]) { const dist = d.group.position.distanceTo(camera.position); d.setFurDetail(dist < 10 ? 24 : dist < 25 ? 12 : 6); }
    R.render(dt);
    if (BENCH) { benchRecord(now, performance.now() - cpu0); lastNow = now; }

    if (hud.style.display === 'block') hud.textContent = `${(1 / dt).toFixed(0)} fps · ${dog.mode} · wet ${dog.wet.toFixed(2)} · gait ${OLD_GAIT ? 'old' : gaitFrameMs().toFixed(2) + 'ms'}`;
  }
  requestAnimationFrame(tick);
  window.__game = { scene, camera, R, get dog() { return dog; }, get speed() { return speed; }, get simT() { return t; }, buddies, keys, throwBall, jump, game, setHeading: (h) => (heading = h) };
}
