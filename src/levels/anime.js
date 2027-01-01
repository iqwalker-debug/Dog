// Shared by the summer versions of the levels: clear pale bed, flowers in drifts, the moving shadow box.
import * as THREE from 'three';
import { SUN } from '../cinema.js';
import { matte } from '../textures.js';

export const GREENS = ['#ffffff', '#e4ecc8', '#c8dcc4', '#fff2cc', '#d8ecd8']; // light tints over the baked trees

const N = 256, f32 = Math.fround;
/** The hash behind the shader noise, stored: one filtered read of this picture replaces four sines. It repeats after 256 cells. */
const grains = new THREE.DataTexture(Uint16Array.from({ length: N * N }, (_, k) => {
  const i = (k % N + N / 2) % N - N / 2, j = (Math.floor(k / N) + N / 2) % N - N / 2, v = f32(f32(Math.sin(f32(f32(i * f32(127.1)) + f32(j * f32(311.7))))) * f32(43758.5453));
  return THREE.DataUtils.toHalfFloat(v - Math.floor(v));
}), N, N, THREE.RedFormat, THREE.HalfFloatType, THREE.UVMapping, THREE.RepeatWrapping, THREE.RepeatWrapping, THREE.LinearFilter, THREE.LinearFilter);
grains.needsUpdate = true;
/** Put the stored noise in place of the value noise called `name` in a fragment shader. */
export function storedNoise(sh, name) {
  sh.uniforms.uGrains = { value: grains };
  sh.fragmentShader = sh.fragmentShader.replace(new RegExp(`float ${name}\\(vec2 p\\)\\{.*`), `uniform sampler2D uGrains; float ${name}(vec2 p){ vec2 i = floor(p), f = p - i; return textureLod(uGrains, (i + f*f*(3. - 2.*f) + 0.5)/${N}., 0.).r; }`);
}

/** The planes of a cut rock, painted like the cliff: cream top, bright broken edge, warm side, cool shade side. n = the normal of the facet (`facet(p)` from the world position), k = grain 0..1 that frays the borders. */
export const PLANES = `
    vec3 facet(vec3 p){ return normalize(cross(dFdx(p), dFdy(p))); }
    vec3 plane(vec3 n, float k){ float u = n.y + 0.10*(k - 0.5); vec3 side = mix(vec3(0.44,0.44,0.55), vec3(0.74,0.66,0.55), smoothstep(-0.25, 0.30, -n.x + 0.25*n.z + 0.3*(k - 0.5)));
      return mix(mix(side, vec3(1.22,1.13,0.95), smoothstep(0.28, 0.42, u)), vec3(0.98,0.93,0.82), smoothstep(0.80, 0.90, u)); }`;

/** Weathered limestone for a cliff: `stone(color, vec2(metres along the face, height), how much it faces up)`: warm and cool sheets, cracks, lichen, rain streaks, moss. Wants a stored noise `rk` declared before it. */
export const STONE = `
    vec3 stone(vec3 c, vec2 fp, float up){
      float a1 = rk(fp*vec2(0.35, 0.55)), a2 = rk(vec2(fp.x*1.7 + fp.y*0.5, fp.y*2.6) + 9.), a3 = rk(fp*vec2(7., 9.) + a2*2.), a4 = rk(fp*vec2(23., 27.)), run = rk(vec2(fp.x*1.5 + a2*0.9, fp.y*0.10 + 5.)); 
      c *= mix(vec3(0.74,0.78,0.95), vec3(1.16,1.06,0.86), smoothstep(0.3, 0.7, a1*0.6 + a2*0.4))*(0.66 + 0.30*a2 + 0.24*a3 + 0.18*a4)*(1. - 0.24*smoothstep(0.55, 0.85, run));
      vec2 cq = fp*vec2(0.62, 0.11) + (vec2(a2, a3) - 0.5)*vec2(0.24, 0.10); float w1 = abs(rk(cq + 40.) - 0.5), w2 = abs(rk(cq*2.7 + 70.) - 0.5), on = smoothstep(0.40, 0.58, a1*0.6 + run*0.4); // cracks run down the blocks, thin and broken, with a light lip
        c *= 1. - 0.62*on*max(smoothstep(0.020, 0.004, w1), 0.7*smoothstep(0.026, 0.006, w2)); c *= 1. + 0.18*on*smoothstep(0.055, 0.03, w1)*step(0.022, w1);
        if (a2 > 0.42) { float w3 = abs(rk(fp*vec2(0.16, 0.95) + a2*0.5 + 12.) - 0.5); c *= 1. - 0.45*smoothstep(0.42, 0.6, a2)*smoothstep(0.030, 0.006, w3); } // short level cracks between them
        float pw = rk(fp*vec2(0.30, 0.24) + 31. + a2*0.35), pc = rk(fp*vec2(0.26, 0.33) + 83. + a2*0.35); c = mix(c, c*vec3(1.15,0.95,0.74), smoothstep(0.54, 0.62, pw)); c = mix(c, c*vec3(0.76,0.85,1.0), smoothstep(0.56, 0.64, pc)); // sheets of warm and cool stone with an edge
        float li = rk(fp*1.35 + 55.)*0.62 + a3*0.26 + a4*0.12; if (li > 0.575) c = mix(c, mix(vec3(0.62,0.66,0.52), vec3(0.74,0.44,0.10), smoothstep(0.55, 0.62, rk(fp*0.6 + 91.)))*(0.55 + 0.6*a4), 0.72*smoothstep(0.575, 0.605, li)*smoothstep(0.40, 0.58, rk(fp*0.21 + 7.))); // lichen: pale rosettes, some orange
        c = mix(c, vec3(0.10,0.20,0.035)*(0.6 + a3), smoothstep(0.35, 0.8, up)*smoothstep(0.42, 0.58, a1*0.5 + a2*0.5)); // rain streaks, ochre, moss on the ledges
      return c; }`;

/** A picture that also glows by `emissive`: reads it once, where an emissiveMap would read it again. */
export function selfLit(mat) {
  mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb;'); };
  return mat;
}

/** Cut a wide mesh into tiles, so the view and the shadow box draw only the ones they hold. The vertices stay shared. */
export function tiled(mesh, size) {
  const g = mesh.geometry, P = g.attributes.position, I = g.index.array, cells = new Map(), v = new THREE.Vector3();
  for (let i = 0; i < I.length; i += 3) { const id = Math.floor(P.getX(I[i]) / size) + ',' + Math.floor(P.getZ(I[i]) / size); (cells.get(id) || cells.set(id, []).get(id)).push(I[i], I[i + 1], I[i + 2]); }
  for (const list of cells.values()) {
    const t = new THREE.BufferGeometry(), m = new THREE.Mesh(t, mesh.material), box = new THREE.Box3(); for (const k in g.attributes) t.setAttribute(k, g.attributes[k]); t.setIndex(list);
    for (const i of list) box.expandByPoint(v.fromBufferAttribute(P, i)); t.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    m.name = mesh.name; m.castShadow = mesh.castShadow; m.receiveShadow = mesh.receiveShadow; mesh.parent.add(m);
  }
  mesh.removeFromParent();
}

/** Riverbed material for clear water: white-aqua light net, and water that drinks the red (turquoise over pale sand). */
export function summerBed(rich) {
  const mat = matte({ color: rich.color }), inner = rich.onBeforeCompile; mat.userData = rich.userData;
  mat.onBeforeCompile = (sh, r) => {
    inner(sh, r); storedNoise(sh, 'nn');
    sh.fragmentShader = sh.fragmentShader.replace('vec3(1.0,0.86,0.45) * cs * 0.9', 'vec3(0.72,1.0,0.94) * cs')
      .replace('net(vWPos.xz, uTime) *', '(vWPos.y > 0.02 || vWPos.y < -2.2 || distance(vWPos, cameraPosition) > 32. ? 0. : net(vWPos.xz, uTime)) *') // no light net on dry land, in the deep or far off
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ndiffuseColor.rgb *= exp(max(-vWPos.y, 0.)*vec3(-1.6, -0.18, -0.25));');
  };
  return mat;
}

/** Which picture a meadow clump wears: mostly grass, flowers in drifts of one color. */
export const drift = (x, z, r) => { const k = Math.sin(x * 0.45 + z * 0.23) + Math.sin(z * 0.41 - x * 0.2) + (r() - 0.5) * 1.3; return r() < 0.6 ? (r() * 3) | 0 : k < -1 ? 3 : k < -0.3 ? 4 : k < 0.5 ? 5 : k < 1.2 ? 6 : 7; };

const X = new THREE.Vector3(SUN.offset[2], 0, -SUN.offset[0]).normalize(), Y = new THREE.Vector3(...SUN.offset).normalize().cross(X), T = new THREE.Vector3();
/** Keep the shadow box ahead of p and move it in whole shadow texels, so edges do not crawl. */
export function sunBox(sun, p, heading, half = 19) {
  T.set(p.x + Math.sin(heading) * half * 0.47, p.y, p.z + Math.cos(heading) * half * 0.47);
  const a = T.dot(X), b = T.dot(Y), k = half * 2 / 2048;
  T.addScaledVector(X, Math.round(a / k) * k - a).addScaledVector(Y, Math.round(b / k) * k - b);
  sun.target.position.copy(T); sun.position.set(...SUN.offset).add(T);
}
