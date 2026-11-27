// Storybook villagers for messenger quests: simple capsule figures with aprons, hats and hair, who turn their
// heads to watch Misty, wave when she comes near, gesture while talking, and wear a floating marker
// ("!" = has a job for you, envelope = waiting for a delivery).
import * as THREE from 'three';

const mat = (c, r = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: r });

function markerTexture(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#f7ecd4'; g.strokeStyle = '#b06f12'; g.lineWidth = 8;
  g.beginPath(); g.arc(64, 58, 46, 0, Math.PI * 2); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(50, 100); g.lineTo(64, 122); g.lineTo(78, 100); g.fill(); // speech tail
  if (kind === '!') { g.fillStyle = '#e8a93a'; g.font = 'bold 72px sans-serif'; g.textAlign = 'center'; g.fillText('!', 64, 84); }
  else { // envelope
    g.fillStyle = '#fffaf0'; g.strokeStyle = '#8a5a20'; g.lineWidth = 5; g.fillRect(34, 38, 60, 40); g.strokeRect(34, 38, 60, 40);
    g.beginPath(); g.moveTo(34, 38); g.lineTo(64, 62); g.lineTo(94, 38); g.stroke();
    g.fillStyle = '#d63b22'; g.beginPath(); g.arc(64, 62, 6, 0, 6.3); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const MARKERS = {};

/**
 * makeVillager({ name, skin, hair, top, apron, bottoms, hat: 'cap'|'straw'|'kerchief'|null, beard, height, long })
 * returns { name, group, head, update(dt, t, watchPos), wave(), talk(seconds), setMarker('!'|'mail'|null) }
 */
export function makeVillager({ name = 'Villager', skin = '#d7a27c', hair = '#3b2a1e', top = '#6f8fb0', apron = null, bottoms = '#4a4038',
  hat = null, hatColor = '#c9a24a', beard = false, height = 1, long = false, skirt = false } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); body.scale.setScalar(height);
  const add = (geo, m, x, y, z, parent = body) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
  // torso + skirt/legs
  add(new THREE.CapsuleGeometry(0.19, 0.42, 4, 12), mat(top), 0, 1.22, 0).scale.set(1.05, 1, 0.75);
  if (skirt) add(new THREE.CylinderGeometry(0.2, 0.36, 0.75, 14), mat(bottoms), 0, 0.62, 0);
  if (apron) { const a = add(new THREE.BoxGeometry(0.34, 0.75, 0.02), mat(apron), 0, 0.95, 0.16); a.rotation.x = -0.06; }
  // head, hair, face hints
  const head = new THREE.Group(); head.position.set(0, 1.68, 0); body.add(head);
  add(new THREE.SphereGeometry(0.13, 16, 12), mat(skin, 0.7), 0, 0.05, 0, head);
  add(new THREE.SphereGeometry(0.137, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(hair), 0, 0.07, -0.012, head);
  if (long) { const tail = add(new THREE.CapsuleGeometry(0.05, 0.22, 4, 8), mat(hair), 0, -0.08, -0.12, head); tail.rotation.x = 0.3; }
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.014, 6, 4), mat('#2a1d14', 0.4), s * 0.045, 0.07, 0.122, head); // eyes
  add(new THREE.SphereGeometry(0.02, 6, 4), mat(new THREE.Color(skin).multiplyScalar(0.9).getStyle(), 0.6), 0, 0.03, 0.13, head); // nose
  if (beard) add(new THREE.SphereGeometry(0.1, 12, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), mat(hair), 0, 0.02, 0.03, head).scale.set(1, 1.1, 1.05);
  if (hat === 'cap') { add(new THREE.CylinderGeometry(0.14, 0.145, 0.08, 14), mat(hatColor), 0, 0.15, 0, head); add(new THREE.BoxGeometry(0.16, 0.015, 0.1), mat(hatColor), 0, 0.115, 0.13, head); }
  if (hat === 'straw') { add(new THREE.CylinderGeometry(0.27, 0.27, 0.015, 20), mat(hatColor), 0, 0.13, 0, head); add(new THREE.CylinderGeometry(0.12, 0.14, 0.12, 16), mat(hatColor), 0, 0.19, 0, head); }
  if (hat === 'kerchief') add(new THREE.SphereGeometry(0.142, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(hatColor), 0, 0.075, -0.01, head);
  // legs (hidden under a skirt) and arms on shoulder pivots
  const limbs = [];
  for (const s of [-1, 1]) {
    if (!skirt) {
      const hip = new THREE.Group(); hip.position.set(s * 0.1, 0.92, 0); body.add(hip);
      add(new THREE.CapsuleGeometry(0.075, 0.72, 4, 8), mat(bottoms), 0, -0.44, 0, hip);
      add(new THREE.BoxGeometry(0.11, 0.07, 0.25), mat('#4a3426'), 0, -0.88, 0.04, hip);
    } else add(new THREE.BoxGeometry(0.11, 0.07, 0.25), mat('#4a3426'), s * 0.1, 0.04, 0.06);
    const sh = new THREE.Group(); sh.position.set(s * 0.25, 1.47, 0); body.add(sh);
    add(new THREE.CapsuleGeometry(0.055, 0.5, 4, 8), mat(top), 0, -0.28, 0, sh);
    add(new THREE.SphereGeometry(0.05, 8, 6), mat(skin, 0.7), 0, -0.6, 0, sh);
    limbs.push({ sh, s });
  }
  // floating marker
  const marker = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
  marker.scale.set(0.42, 0.42, 1); marker.position.y = 2.25 * height; marker.visible = false; marker.renderOrder = 6; g.add(marker);

  let waveT = 0, talkT = 0, near = false;
  const tmp = new THREE.Vector3(), q = new THREE.Quaternion();
  return {
    name, group: g, head,
    setMarker(kind) {
      if (!kind) { marker.visible = false; return; }
      marker.material.map = MARKERS[kind] ||= markerTexture(kind); marker.material.needsUpdate = true; marker.visible = true;
    },
    wave() { waveT = 1.6; },
    talk(sec = 3) { talkT = sec; },
    update(dt, t, watch) {
      body.position.y = Math.sin(t * 1.8) * 0.006; body.rotation.z = Math.sin(t * 0.9) * 0.01; // breathing sway
      marker.position.y = 2.25 * height + Math.sin(t * 3) * 0.06;
      if (watch) { // turn head (and a little of the body) toward Misty when she is close
        g.worldToLocal(tmp.copy(watch));
        const d = Math.hypot(tmp.x, tmp.z), yaw = Math.atan2(tmp.x, tmp.z);
        const isNear = d < 6;
        if (isNear && !near) waveT = 1.6;
        near = isNear;
        const want = isNear ? THREE.MathUtils.clamp(yaw, -1.1, 1.1) : 0;
        head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, want, 1 - Math.exp(-dt * 4));
        head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, isNear ? 0.25 : 0, 1 - Math.exp(-dt * 4)); // look down at the dog
        body.rotation.y = THREE.MathUtils.lerp(body.rotation.y, isNear ? THREE.MathUtils.clamp(yaw, -0.6, 0.6) * 0.5 : 0, 1 - Math.exp(-dt * 2));
      }
      waveT = Math.max(0, waveT - dt); talkT = Math.max(0, talkT - dt);
      limbs.forEach((l) => {
        let x = Math.sin(t * 1.8 + l.s) * 0.03, z = l.s * 0.08;
        if (l.s > 0 && waveT > 0) { x = -2.6; z = 0.3 + Math.sin(t * 12) * 0.35; }             // right arm waves
        else if (talkT > 0) { x = -0.5 - Math.abs(Math.sin(t * 4 + l.s)) * 0.5; z = l.s * 0.25; } // both arms gesture
        l.sh.rotation.x = THREE.MathUtils.lerp(l.sh.rotation.x, x, 1 - Math.exp(-dt * 10));
        l.sh.rotation.z = THREE.MathUtils.lerp(l.sh.rotation.z, z, 1 - Math.exp(-dt * 10));
      });
      void q;
    },
  };
}
