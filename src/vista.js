// The far world: three painted rings traced in Blender (tools/blender/vista.py), far valley, middle hills, near oaks. Each ring follows
// the camera, but less the nearer it is, so the rings slide against each other as you walk and no edge ever comes into view.
import * as THREE from 'three';

const ROWS = [[-13.5, 5, 0, 372], [-17, 4.5, 372, 716], [-38, 1, 716, 1012]]; // lowest and highest angle, first and last pixel row (vista.py)
const S = THREE.MathUtils.smoothstep, SEG = 72;
const across = [0]; // azimuth -> place in the picture: 20 pixels to the degree ahead, 5 behind (warp() in vista.py)
for (let i = 0; i < 720; i++) across.push(across[i] + 5 + 15 * (1 - S(Math.abs(i / 2 - 179.75), 62, 105)));

/** far = metres to each ring as the parallax feels it; turn = radians to swing the valley to the right; lift = degrees to raise it, for a view across level ground; three draw calls, 1300 triangles. */
export function vista(scene, { far = [9000, 1400, 420], turn = 0, lift = 0, radius = 250 } = {}) {
  const map = new THREE.TextureLoader().load(import.meta.env.BASE_URL + 'bake/vista.webp', () => rings.forEach((m) => { m.visible = true; }), undefined, () => console.warn('vista.webp'));
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, color: new THREE.Color().setScalar(0.8) }); // 0.8 = 1 / exposure: shown as painted
  const rings = ROWS.map(([lo, hi, top, bottom], k) => {
    const P = [], U = [], I = [], r = radius - k * 6;
    for (let i = 0; i <= SEG; i++) for (let j = 0; j < 4; j++) {
      const a = (i / SEG * 2 - 1) * Math.PI, e = THREE.MathUtils.degToRad(lo + (hi - lo) * j / 3);
      P.push(Math.sin(a) * r, Math.tan(e) * r, -Math.cos(a) * r); U.push(across[i * 720 / SEG] / across[720], 1 - (bottom - 2 + (top + 4 - bottom) * j / 3) / 1024);
      if (i && j) { const q = i * 4 + j; I.push(q - 5, q - 1, q, q - 5, q, q - 4); }
    }
    const g = new THREE.BufferGeometry().setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    const m = new THREE.Mesh(g, mat), c = new THREE.Vector3(), follow = 1 - r / far[k], rise = Math.tan(THREE.MathUtils.degToRad(lift)) * r;
    m.rotation.y = -turn; m.frustumCulled = m.visible = false; m.renderOrder = k - 9; m.name = 'vista'; m.userData.treatAsOpaque = true; // as in props.js horizon
    m.onBeforeRender = (_, __, cam) => { c.setFromMatrixPosition(cam.matrixWorld); m.position.set(c.x * follow, c.y + rise, c.z * follow); m.updateMatrixWorld(); };
    scene.add(m); return m;
  });
}
