// Summer trail: a small train on a low viaduct over the bay. It comes from behind the hill on the left and runs into a tunnel in the cape, or back.
import * as THREE from 'three';
import { seeded } from '../world.js';
import { kit, worn } from './trackside.js';

const WOOD = 0, ROCK = 1, SMOOTH = 2;

/** land(x, z) is the height of the cape, sea the height of the water. Returns { go(), tick(t, dt), running }. */
export function farTrain(scene, { land, sea }) {
  const r = seeded(211), rail = sea + 13, z0 = -230, mat = worn({ fog: false }); let x0 = -30; while (x0 < -8 && land(x0, z0) < rail + 8) x0 += 0.5; // where the flank of the cape stands high enough over the rails
  const turn = Math.atan2(-190 - x0, -262 - z0), L = Math.hypot(-190 - x0, -262 - z0), put = (m) => { m.position.set(x0, rail, z0); m.rotation.y = turn; scene.add(m); return m; }; // local z runs away from the cape
  const K = kit(r), bay = 11, n = Math.ceil(L / bay), deep = 15.5;
  const span = new THREE.Shape(); span.moveTo(0, -deep); span.lineTo(1.3, -deep); span.lineTo(1.3, -5.4); span.absarc(bay / 2, -5.4, bay / 2 - 1.3, Math.PI, 0, true); span.lineTo(bay - 1.3, -deep); span.lineTo(bay, -deep); span.lineTo(bay, 0); span.lineTo(0, 0); span.closePath();
  for (let i = 0; i < n; i++) { K.add(new THREE.ExtrudeGeometry(span, { depth: 3.6, bevelEnabled: false, curveSegments: 7 }).rotateY(-Math.PI / 2).translate(1.8, 0, 0), ['#cdbfa6', '#c2b49c', '#d6c9ae'][i % 3], ROCK, 0, 0, i * bay); for (const s of [-1, 1]) K.box(0.5, 1.0, bay - 0.1, s * 1.9, 0.35, (i + 0.5) * bay, '#dccfb2', ROCK); K.add(new THREE.CylinderGeometry(2.2, 3.1, 0.35, 10), '#eaf6f4', SMOOTH, 0, -12.95, i * bay); } // foam round every pier
  for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; K.box(1.5, 1.7, 2.2, 3.3 * Math.cos(a), 2.6 + 3.3 * Math.sin(a), -0.6, ['#cbbba0', '#b9aa93', '#d8c7a6'][i % 3], ROCK, 0, 0, a); } for (const s of [-1, 1]) K.box(1.6, 5, 2.2, s * 3.3, 0.2, -0.6, '#b9aa93', ROCK); K.add(new THREE.CircleGeometry(3.3, 16), '#1a1d24', SMOOTH, 0, 2.4, -0.3); K.box(6, 4, 0.1, 0, 0.6, -0.32, '#1a1d24', SMOOTH); // the mouth of the tunnel
  const way = put(K.done(mat)); way.name = 'viaduct';
  const T = kit(r), wheels = (z, k) => { for (let i = 0; i < k; i++) for (const s of [-1, 1]) T.add(new THREE.CylinderGeometry(0.62, 0.62, 0.2, 12), '#3b3432', SMOOTH, s * 1.05, 0.62, z + i * 1.5, 0, 0, Math.PI / 2); };
  T.add(new THREE.CylinderGeometry(1.0, 1.0, 5.2, 14), '#2f7f6a', SMOOTH, 0, 2.3, -3.0, Math.PI / 2); T.box(2.4, 0.4, 8.6, 0, 1.15, -1.9, '#b5432c', SMOOTH); T.box(2.6, 2.9, 2.4, 0, 2.7, 1.0, '#2f7f6a', SMOOTH); T.box(3.0, 0.25, 2.9, 0, 4.25, 1.0, '#c9503a', SMOOTH); T.box(2.64, 0.9, 1.2, 0, 3.2, 1.0, '#ffe9a8', SMOOTH); T.add(new THREE.CylinderGeometry(0.42, 0.3, 1.5, 10), '#33302f', SMOOTH, 0, 3.9, -4.7); T.add(new THREE.SphereGeometry(0.48, 10, 8), '#e9c860', SMOOTH, 0, 3.3, -2.7); T.add(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 12), '#fff2b0', SMOOTH, 0, 2.9, -5.7, Math.PI / 2); wheels(-4.6, 4);
  for (let c = 0; c < 4; c++) { const z = 8.2 + c * 10.4; T.box(2.7, 2.7, 9.4, 0, 2.6, z, ['#d8523c', '#f3e3bf', '#d8523c', '#3f8fb5'][c], SMOOTH); T.box(2.9, 0.35, 9.6, 0, 4.05, z, '#6b625c', SMOOTH); T.box(2.74, 0.35, 9.42, 0, 2.15, z, c % 2 ? '#d8523c' : '#f3e3bf', SMOOTH); for (let i = 0; i < 6; i++) T.box(2.76, 0.95, 0.95, 0, 3.1, z - 3.7 + i * 1.48, '#bfe4f2', SMOOTH); wheels(z - 3.6, 1); wheels(z + 3.6, 1); }
  const paint = worn({ fog: false }), base = paint.onBeforeCompile, uHead = { value: 0 }; paint.onBeforeCompile = (sh) => { base(sh); sh.uniforms.uHead = uHead; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uHead;').replace('#include <project_vertex>', 'transformed.z = max(transformed.z, -0.5 - uHead);\n#include <project_vertex>'); }; // what is in the tunnel folds up behind its mouth: the cape is thinner than the train is long
  const train = put(T.done(paint)), smoke = put(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.82, fog: false }), 16)), m = new THREE.Matrix4(); train.name = 'far train'; smoke.name = 'smoke'; smoke.frustumCulled = false; train.visible = smoke.visible = false;
  let at = 0, back = false, rest = 20, run = false; const puffs = Array.from({ length: 16 }, () => ({ z: 0, age: 9 })); let next = 0, puffT = 0, head = 0;
  const go = () => { if (run) return; run = true; at = 0; train.visible = smoke.visible = true; puffs.forEach((p) => (p.age = 9)); };
  return { go, get running() { return run; }, train, tick(t, dt) {
    if (!run) { if ((rest -= dt) < 0) go(); else return; }
    at += 19 * dt; head = back ? at - 50 : L - at; uHead.value = head; train.position.set(x0 + Math.sin(turn) * head, rail + 0.1, z0 + Math.cos(turn) * head); // the engine leads toward the cape; on the way back it pushes
    if ((puffT -= dt) < 0) { puffT = 0.22; puffs[next++ % 16] = { z: head - 4.7, age: 0 }; }
    puffs.forEach((p, i) => { p.age += dt; const k = p.age / 3.4, s = k < 1 && p.z > 1 ? (0.6 + 2.4 * k) * (1 - k ** 3) : 0; m.makeScale(s, s * 0.85, s).setPosition(0.8 * Math.sin(i * 2.3) * k, 5 + 5.5 * k, p.z + 3 * k); smoke.setMatrixAt(i, m); }); smoke.instanceMatrix.needsUpdate = true;
    if (at > L + 70) { run = false; back = !back; rest = 45; train.visible = smoke.visible = false; } } };
}
