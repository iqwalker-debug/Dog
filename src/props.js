// Golden River's solid things. Summer look: Blender-made boulders, ivy wall, dock, boat, horizon and riverbed (tools/blender/river_*.py).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const url = (f) => import.meta.env.BASE_URL + f;
const picture = (f, color = true, repeat = false) => {
  const t = new THREE.TextureLoader().load(url(f)); t.anisotropy = repeat ? 2 : 8; // the tiled ground pictures fill the screen: 8 made the ground most of the frame
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
const DRINK = 'exp(min(wY, 0.)*vec3(2.6, 0.25, 0.35)) * mix(0.62, 1., max(smoothstep(0.03, 0.12, wY), smoothstep(-0.02, -0.20, wY)))'; // water drinks the red; a dark wet band at the waterline

/** Cut an instanced scatter into n pieces along z, so that the view and the shadow box skip the ones they cannot see. Same picture. */
export function chunk(im, n = 6) {
  const M = im.instanceMatrix.array, order = Array.from({ length: im.count }, (_, i) => i).sort((a, b) => M[a * 16 + 14] - M[b * 16 + 14]), m = new THREE.Matrix4(), c = new THREE.Color();
  for (let k = 0; k < n; k++) {
    const part = order.slice(Math.round(k * im.count / n), Math.round((k + 1) * im.count / n)), q = new THREE.InstancedMesh(im.geometry, im.material, part.length);
    part.forEach((i, j) => { im.getMatrixAt(i, m); q.setMatrixAt(j, m); if (im.instanceColor) { im.getColorAt(i, c); q.setColorAt(j, c); } });
    q.castShadow = im.castShadow; q.receiveShadow = im.receiveShadow; im.parent.add(q);
  }
  im.removeFromParent(); im.dispose();
}

/**
 * Loads the props and calls build(add): add(name, x, y, z, { turn, tilt, s, c, big, live }) puts one down. big = casts a shadow and shows in the mirror water; live(set) gets a function that moves it: set(Matrix4).
 * Two draw calls in all: the pieces of a BatchedMesh are culled one by one. Nothing is shown until the files are here.
 */
export function placeProps(scene, build) {
  const map = picture('bake/river.webp'); map.flipY = false; // glTF's picture origin is the top left
  const mat = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, color: new THREE.Color(1.05, 1.05, 1.05) });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float wY;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q = vec4(transformed, 1.);
      #ifdef USE_BATCHING
        q = batchingMatrix*q;
      #endif
      wY = (modelMatrix*q).y; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float wY;').replace('#include <map_fragment>', `#include <map_fragment>\ndiffuseColor.rgb *= ${DRINK};`);
  };
  new GLTFLoader().load(url('models/river.glb'), ({ scene: file }) => {
    const geo = {}, lists = [[], []], E = new THREE.Euler(), Q = new THREE.Quaternion();
    file.traverse((o) => { if (o.isMesh) geo[o.name] = o.geometry; });
    build((name, x, y, z, { turn = 0, tilt = 0, s = 1, c = null, big = false, live } = {}) => {
      lists[+big].push({ name, c, live, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(tilt, turn, tilt * 0.6, 'YXZ')), new THREE.Vector3(...(s.length ? s : [s, s, s]))) });
    });
    lists.forEach((list, big) => {
      const names = [...new Set(list.map((q) => q.name))], sum = (f) => names.reduce((n, k) => n + f(geo[k]), 0);
      const b = new THREE.BatchedMesh(list.length, sum((g) => g.attributes.position.count), sum((g) => g.index.count), mat), id = {};
      names.forEach((k) => (id[k] = b.addGeometry(geo[k])));
      for (const { name, m, c, live } of list) { const i = b.addInstance(id[name]); b.setMatrixAt(i, m); b.setColorAt(i, c || new THREE.Color(1, 1, 1)); live?.((q) => b.setMatrixAt(i, q)); }
      b.sortObjects = false; b.castShadow = !!big; b.receiveShadow = true; b.name = big ? 'props' : 'pebbles'; scene.add(b);
    });
  }, undefined, (e) => console.warn('props not loaded', e));
}

/** The far city and a ring of blue-green hills: one mesh, one draw call, drawn over the sky and behind everything solid. */
export function horizon(scene, x, z) {
  const P = [], U = [], I = [], quad = (a, b, y0, y1, u0, u1, v0, v1) => {
    const i = P.length / 3; P.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]); U.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  const n = 48, at = (k) => [x + Math.sin(k / n * 6.2832) * 235, z - Math.cos(k / n * 6.2832) * 235];
  for (let k = 0; k < n; k++) quad(at(k), at(k + 1), -1, 36.5, (k % 8) / 8, (k % 8 + 1) / 8, 0.002, 0.3115); // the strip repeats 6 times
  quad([-45, -185], [75, -185], -1, 40.25, 0.001, 0.999, 0.3145, 0.999);
  const g = new THREE.BufferGeometry().setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: picture('bake/horizon.webp'), transparent: true, depthWrite: false, fog: false }));
  m.renderOrder = -1; m.name = 'horizon'; m.userData.treatAsOpaque = true; scene.add(m); // opaque to N8AO, which would draw it a second time only to keep occlusion off it
}

/** Riverbed, sand and meadow soil from two baked pictures; attribute green 0..1 = meadow. Returns { mat, time }. */
export function bedMaterial() {
  const time = { value: 0 }, mat = new THREE.MeshLambertMaterial({ color: '#c9c4bd' });
  const maps = { uBed: { value: picture('bake/bed.webp', true, true) }, uSand: { value: picture('bake/sand.webp', true, true) }, uNet: { value: picture('bake/net.webp', false, true) }, uTime: time };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, maps);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float green; varying float vGreen; varying vec3 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGreen = green; vW = (modelMatrix*vec4(position, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uBed, uSand, uNet; uniform float uTime; varying float vGreen; varying vec3 vW;
      float bh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
      float bn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(bh(i), bh(i+vec2(1,0)), f.x), mix(bh(i+vec2(0,1)), bh(i+vec2(1,1)), f.x), f.y); }
      vec3 strewn(sampler2D t, vec2 uv, float k, vec2 dx, vec2 dy){ // the picture jumps to a new place every few metres, so the tile never shows
        k *= 7.; float i = floor(k), f = k - i; vec3 a = vec3(0.), b = a; // two fetches only where the two places meet
        if (f < 0.9) a = textureGrad(t, uv + sin(vec2(3., 7.)*i), dx, dy).rgb;
        if (f > 0.1) b = textureGrad(t, uv + sin(vec2(3., 7.)*(i + 1.)), dx, dy).rgb;
        if (f <= 0.1) return a; if (f >= 0.9) return b;
        return mix(a, b, smoothstep(0.3, 0.7, f - 0.25*(dot(a - b, vec3(1.))))); }`)
      .replace('#include <map_fragment>', `
        float wY = vW.y, n1 = bn(vW.xz*0.37 + 5.), n2 = bn(vW.xz*2.7), dist = distance(vW, cameraPosition);
        vec2 uv = vW.xz/2.4, dx = dFdx(uv), dy = dFdy(uv);
        float stony = smoothstep(-0.02, -0.20, wY + (n2 - 0.5)*0.16) * smoothstep(0.16, 0.26, n1 + (n2 - 0.5)*0.12); // pebbles from the waterline down, with patches of sand
        float meadow = smoothstep(0.38, 0.56, vGreen + (n2 - 0.5)*0.5); vec3 bed = vec3(0.), sand = bed; // fetch only what shows here
        if (stony > 0. && meadow < 1.) bed = strewn(uBed, uv, n1, dx, dy);
        if (stony < 1. || meadow > 0.) sand = strewn(uSand, uv, n1, dx, dy);
        vec3 soil = vec3(0.155, 0.255, 0.050)*(0.55 + 1.1*n2)*(0.6 + sand.g*0.8);
        diffuseColor.rgb *= mix(mix(sand, bed, stony), soil, meadow) * ${DRINK.replaceAll('wY)', '(wY + (n2 - 0.6)*0.10))')};`)
      .replace('#include <emissivemap_fragment>', `
        float lit = smoothstep(-0.08, -0.40, wY)*smoothstep(-2.2, -0.3, wY)*smoothstep(34., 8., dist);
        vec2 q = vW.xz*0.55 + 0.05*n2; if (lit > 0.) totalEmissiveRadiance += vec3(0.72, 1., 0.94)*1.1*lit*min(textureGrad(uNet, q + vec2(0.013, 0.021)*uTime, dx*1.3, dy*1.3).r, textureGrad(uNet, q.yx*1.13 + vec2(-0.017, 0.011)*uTime, dx.yx*1.5, dy.yx*1.5).r);`);
  };
  return { mat, time };
}

/** Ground mesh whose columns follow the banks: fine where the shore is, coarse where nobody looks. xs(z) = x of each column, rows = z of each row. */
export function bankMesh(scene, mat, rows, xs, height, green) {
  const P = [], G = [], I = []; let w = 0;
  rows.forEach((z, j) => { const line = xs(z); w = line.length; line.forEach((x, i) => { const y = height(x, z); P.push(x, y, z); G.push(green(x, z, y)); if (i && j) { const a = j * w + i; I.push(a - w - 1, a - 1, a - w, a - w, a - 1, a); } }); });
  const g = new THREE.BufferGeometry().setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('green', new THREE.Float32BufferAttribute(G, 1)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.name = 'ground'; m.renderOrder = 1; scene.add(m); return m; // after the plants and dogs, so hidden ground is never painted
}
