// Level 8 — Shallow golden-bottom river wading with heavy sun sparkle (painting 16).
import { runLevel, THREE, seeded, makeRiverbedMaterial, addDetail, TEX } from '../world.js';
import { foliageMaterial, leafTexture } from '../scenery.js';

const rnd = seeded(81);
const bankL = (z) => -14 + Math.sin(z * 0.04) * 3;   // rocky beach side
const bankR = (z) => 26 + Math.sin(z * 0.03 + 1) * 2; // retaining wall side

function groundH(x, z) {
  const l = bankL(z), r = bankR(z);
  // golden shelf along the beach (wide where you start), then a quick drop to the channel
  const shelf = l + 7 + Math.sin(z * 0.17) * 2 + 4 * Math.exp(-(((z - 21) / 7) ** 2));
  let h = -0.28 - THREE.MathUtils.smoothstep(x, shelf - 2, shelf + 7) * 1.35 + Math.sin(x * 1.3 + z * 0.8) * 0.04 + Math.sin(x * 0.3 - z * 0.2) * 0.06;
  h = THREE.MathUtils.lerp(h, 0.5 + (l - x) * 0.12, THREE.MathUtils.smoothstep(l - x, -1.5, 1.5));
  h = THREE.MathUtils.lerp(h, 1.6, THREE.MathUtils.smoothstep(x - r, -0.5, 0.5));
  return h;
}

runLevel({
  id: 'river', name: 'Golden River', seed: 82,
  sky: { cover: 0.12 }, fog: ['#a9cbd2', 60, 330], groundTint: '#a39556',
  groundH, waterY: 0, waterOpts: { w: 400, d: 400, color: '#2f8f78', deep: '#0b5064', clear: 0.16, maxDepth: 1.7, trees: '#4f8a2e' },
  bounds: { x0: -26, x1: 25, z0: -70, z1: 40 },
  start: { x: -9, z: 24, heading: Math.PI * 0.92 },
  player: 'lab', buddies: ['whiteDoodle', 'doodle'],
  treatSpot: (r) => { const z = -60 + r() * 90; return { x: bankL(z) - 3 + r() * 22, z }; },
  build({ scene, terrain, scatter, forest, grass: grassTufts, rnd: R }) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z), C = (...c) => new THREE.Color(c[(R() * c.length) | 0]), at = (x, z, dy = 0) => V(x, groundH(x, z) + dy, z);
    const gold = new THREE.Color('#c99a3a'), ochre = new THREE.Color('#8f7434'), teal = new THREE.Color('#3f7f66'), beach = new THREE.Color('#fff0cf'), grass = new THREE.Color('#9fb54a');
    const bedMat = makeRiverbedMaterial(new THREE.Color('#ffffff'));
    const bedShader = bedMat.onBeforeCompile;
    bedMat.onBeforeCompile = (sh) => { // finer light net than the shared one, and mottled cobbles under it
      bedShader(sh);
      sh.fragmentShader = sh.fragmentShader.replace('caustic(vWPos.xz*0.42 + vWPos.zx*vec2(0.05,-0.05), uTime*0.45)', 'net(vWPos.xz, uTime)')
        .replace('float caustic(', `float nh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
        float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(nh(i), nh(i+vec2(1,0)), f.x), mix(nh(i+vec2(0,1)), nh(i+vec2(1,1)), f.x), f.y); }
        float net(vec2 p, float t){ // thin bright threads where two drifting ripple fields fold
          p = p*2.1 + 0.5*vec2(nn(p*2.1 + t*0.3), nn(p*2.1 - t*0.25 + 9.));
          float a = 1.-abs(2.*nn(p*vec2(1.5,2.3) + t*0.22)-1.), b = 1.-abs(2.*nn(p.yx*vec2(3.1,2.1) - t*0.28 + 5.)-1.);
          return (pow(a, 14.)*0.42 + pow(b, 14.)*0.36) * (0.35 + 0.9*nn(p*0.35 + 3.)) // brighter in some patches,
            * smoothstep(-1.1, -0.4, vWPos.y) * smoothstep(32., 8., distance(vWPos, cameraPosition)); } // gone in deep water and far off
        float caustic(`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 cp = vWPos.xz*vec2(5.5, 6.5) + 1.6*vec2(nn(vWPos.xz*2.3), nn(vWPos.zx*2.3 + 4.)), ci = floor(cp); float c1 = 9., c2 = 9., ch = 0.; // nearest two cobble centres
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = ci + vec2(i, j); float k = fract(sin(dot(g, vec2(127.1, 311.7)))*43758.5453);
          float dd = length(g + 0.2 + 0.6*vec2(k, fract(k*57.3)) - cp); if (dd < c1) { c2 = c1; c1 = dd; ch = k; } else c2 = min(c2, dd); }
        diffuseColor.rgb *= mix(vec3(1.), mix(vec3(0.80,0.86,0.88), mix(vec3(0.62,0.70,0.72), vec3(1.30,1.18,0.95), ch*0.45 + nn(vWPos.xz*0.9)*0.35 + nn(vWPos.xz*7.)*0.35), smoothstep(0.0, 0.35, c2 - c1)), smoothstep(0.05, -0.1, vWPos.y));`);
    };
    terrain({
      w: 130, d: 190, cx: 5, cz: -25, seg: 1.6, height: groundH, material: bedMat, detail: TEX.pebbles,
      color: (x, z, y) => {
        const n = Math.sin(x * 3.1) * Math.cos(z * 2.6) * 0.5 + 0.5;
        if (y < 0) return gold.clone().lerp(ochre, n * 0.6).lerp(teal, THREE.MathUtils.clamp(-y - 0.5, 0, 1) * 0.7);
        if (x < 0) return beach.clone().lerp(grass, THREE.MathUtils.smoothstep(bankL(z) - x + n * 2, 6, 11) * 0.85);
        return grass;
      },
    });
    // big stones on the bed, then the pale rocky beach, the rubble under the wall and a stone bar downstream
    const rock = addDetail(new THREE.MeshStandardMaterial({ roughness: 1 }), TEX.boulder, { scale: 0.5 }), boulder = new THREE.DodecahedronGeometry(1, 1);
    const stones = (n, place) => scatter(boulder, rock, n, () => { const { p, r, c } = place(); return { p, s: V(r * (1 + R() * 0.5), r * (0.5 + R() * 0.3), r), c }; }, { cast: true });
    stones(260, () => { const z = -80 + R() * 130, x = bankL(z) + 2 + R() * 16; return { p: at(x, z), r: 0.08 + R() * R() * 0.3, c: C('#a98a45', '#8c7a48', '#b99a55', '#77724e') }; });
    stones(620, () => { const z = -100 + R() * 150, x = bankL(z) + 0.6 - R() * R() * 9, r = 0.12 + R() ** 3 * 0.55; return { p: at(x, z, r * 0.1), r, c: C('#efe5cd', '#ddd0b2', '#cbbfa6', '#e8d8b4') }; });
    stones(420, () => { const z = -100 + R() * 150, x = bankR(z) - 0.2 - R() * 1.6, r = 0.2 + R() * 0.4; return { p: V(x, 0.05 + R() * 0.15, z), r, c: C('#d9cfb8', '#c3baa4', '#b0a88f') }; });
    stones(46, () => { const k = R(), x = -6 + k * 22; return { p: V(x, 0, -44 - k * 9 + R() * 2.4), r: 0.18 + R() * 0.4, c: C('#e6dcc4', '#cfc4a8') }; });
    // low stone wall on the far bank
    scatter(new THREE.BoxGeometry(0.8, 1.7, 2.7), rock, 62, (i) => { const z = -102 + i * 2.5; return { p: V(bankR(z) + 0.6, 1.25, z), rot: new THREE.Euler(0, 0, 0), c: C('#ded8c8', '#cfc8b6', '#e6dfcd') }; }, { cast: true });
    // golden cottonwoods lean over the beach: the shared oaks with yellow leaves
    const yellow = foliageMaterial({ map: leafTexture(), sway: 0.04 }); yellow.color.setRGB(1.7, 1.02, 0.09);
    for (let i = 0; i < 15; i++) { const z = 24 - i * 7.5 + R() * 3, x = bankL(z) - 10 - R() * 3; forest.tree(at(x, z), 8 + R() * 3).children[1].material = yellow; }
    // green behind them, and a dense green wall of trees along the far bank with a few tall oaks in it
    forest.treeline(V(-34, 1.5, 62), V(-36, 1.5, -105), { n: 46, h: [6, 11], depth: 7, cols: ['#a9bf4e', '#c9c24a', '#7fa63e', '#8fb04a'] });
    const greens = ['#6f9150', '#4c7a56', '#8aa252', '#44705a', '#a8b257'];
    forest.treeline(V(33, 1.2, 48), V(33, 1.2, -106), { n: 80, h: [7, 13], depth: 5, cols: greens });
    forest.treeline(V(39, 1.2, 48), V(39, 1.2, -106), { n: 50, h: [12, 17], depth: 6, cols: greens });
    for (let i = 0; i < 9; i++) { const z = 30 - i * 13 + R() * 6; forest.tree(V(bankR(z) + 3.5, 1.5, z), 8 + R() * 4); }
    // the river bends away behind trees at both ends; the skyline just clears them
    forest.treeline(V(-40, 0, 64), V(45, 0, 62), { n: 44, h: [8, 13], depth: 8, cols: greens });
    forest.treeline(V(-40, 0, -106), V(45, 0, -120), { n: 56, h: [8, 14], depth: 10, cols: ['#8fae4c', '#a9ba50', '#6d9a4a', '#5c8c4c'] });
    [[-14, 25, 6], [3, 30, 7], [11, 22, 5]].forEach(([x, h, w]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshStandardMaterial({ color: '#5f86a8', roughness: 1 })); b.position.set(x, h / 2, -185); scene.add(b); });
    grassTufts(1100, () => { const z = -95 + R() * 140, x = bankL(z) - 3.5 - R() * 9; return { p: at(x, z), h: 0.25 + R() * 0.4, c: C('#9fb845', '#b9c455', '#7fa33c') }; });
    return [(t) => (bedMat.userData.uniforms.uTime.value = t)];
  },
});

// heavier sun sparkle on this river
requestAnimationFrame(() => { const g = window.__game; if (g) g.R.painterly.uniforms.glint.value = 1.6; });
