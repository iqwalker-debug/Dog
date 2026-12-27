// Shared by the summer versions of the levels: clear pale bed, trees that turn into plain crowns far away, the moving shadow box.
import * as THREE from 'three';
import { makeLeafPool } from '../scenery.js';
import { SUN } from '../cinema.js';

export const GREENS = ['#7cb63e', '#5a9c3e', '#93c44a', '#3f8546', '#68a840'];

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

let crown;
/** A placed tree (from forest.tree) keeps its branches up close and is one draw call of leaf clumps from `far` metres on. */
export function lodTree(scene, tree, h, far = 24) {
  crown ??= makeLeafPool(new THREE.Scene(), 1).mesh;
  const im = new THREE.InstancedMesh(crown.geometry, crown.material, 9), M = new THREE.Matrix4(), c = tree.children[1].material.color, lod = new THREE.LOD();
  for (let j = 0; j < 9; j++) {
    const u = j / 8, q = j * 2.4 + tree.rotation.y, off = h * 0.27 * (j === 8 ? 0.2 : 1 - u * 0.5), s = h * 0.27 * (1 - u * 0.25);
    im.setMatrixAt(j, M.makeRotationY(q).scale(new THREE.Vector3(s, s * 0.85, s)).setPosition(Math.cos(q) * off, h * (0.38 + u * 0.62), Math.sin(q) * off)); im.setColorAt(j, c.clone().multiplyScalar(0.85 + u * 0.3));
  }
  im.computeBoundingSphere();
  lod.position.copy(tree.position); tree.position.set(0, 0, 0); lod.addLevel(tree, 0); lod.addLevel(im, far, 0.08); scene.add(lod); return lod;
}

const X = new THREE.Vector3(SUN.offset[2], 0, -SUN.offset[0]).normalize(), Y = new THREE.Vector3(...SUN.offset).normalize().cross(X), T = new THREE.Vector3();
/** Keep the shadow box ahead of p and move it in whole shadow texels, so edges do not crawl. */
export function sunBox(sun, p, heading, half = 19) {
  T.set(p.x + Math.sin(heading) * half * 0.47, p.y, p.z + Math.cos(heading) * half * 0.47);
  const a = T.dot(X), b = T.dot(Y), k = half * 2 / 2048;
  T.addScaledVector(X, Math.round(a / k) * k - a).addScaledVector(Y, Math.round(b / k) * k - b);
  sun.target.position.copy(T); sun.position.set(...SUN.offset).add(T);
}
