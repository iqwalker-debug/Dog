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
    m.castShadow = mesh.castShadow; m.receiveShadow = mesh.receiveShadow; mesh.parent.add(m);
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

/** One plant of a meadow that grows as in nature: drifts of one color 5 m wide, a few tall plants in their hearts, open low grass between. Gives { s: size, cell } for plantMeadow, or null for a bare spot. */
export function beds(kind, x, z, r) {
  const f = Math.sin(x * 0.42 + z * 0.24 + 1.7) + Math.sin(z * 0.37 - x * 0.31) + 0.45 * Math.sin(x * 1.1 - z * 0.9); // -2.4 open .. 2.4 the heart of a drift
  const c = [3, 5, 4, 6, 5, 3, 4][Math.abs(Math.floor((x + 2 * Math.sin(z * 0.4)) / 6) * 3 + Math.floor((z + 2 * Math.sin(x * 0.5)) / 6) * 5) % 7];
  if (kind !== 'clump') return f < (kind === 'leafy' ? -0.6 : 0.2) || (kind === 'daisy' && c % 2) || (kind === 'cosmos' && c % 2 === 0) ? null : { s: 0.75 + r() * 0.5 };
  if (f < -0.3) return r() < 0.35 ? null : { s: 0.40 + r() * 0.25, cell: (r() * 1.15) | 0 };
  if (r() < 0.06) return { s: 1.15 + r() * 0.3, cell: f > 0.5 ? 6 : 1 };
  return r() < (f - 0.05) * 1.6 ? { s: 0.75 + r() * 0.35, cell: c } : { s: 0.65 + r() * 0.4, cell: r() < 0.12 ? 7 : (r() * 2) | 0 };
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
