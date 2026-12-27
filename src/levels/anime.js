// Shared by the summer versions of the levels: clear pale bed, flowers in drifts, the moving shadow box.
import * as THREE from 'three';
import { SUN } from '../cinema.js';

export const GREENS = ['#ffffff', '#e4ecc8', '#c8dcc4', '#fff2cc', '#d8ecd8']; // light tints over the baked trees

/** Riverbed material for clear water: white-aqua light net, and water that drinks the red (turquoise over pale sand). */
export function summerBed(mat) {
  const inner = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    inner(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('vec3(1.0,0.86,0.45) * cs * 0.9', 'vec3(0.72,1.0,0.94) * cs')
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
