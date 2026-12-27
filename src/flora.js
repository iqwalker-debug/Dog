// Summer planting (the default look): flowers, grass, broad leaves and ferns as real curved geometry near the camera,
// painted cards far away, and mixed tree lines. Every plant is a list of ribbons (petal, leaf or blade) with a color
// at the root and at the tip; everything is instanced and split along the bank into chunks that switch at LOD_FAR.
import * as THREE from 'three';
import { wind, paintTexture, makeGrass, makeLeafPool } from './scenery.js';

const LOD_FAR = 13.5, CHUNK = 6; // metres
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), col = (h) => new THREE.Color(h);
const leafW = (t) => Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.06) ** 0.62), petalW = (t) => Math.sin(Math.PI * (0.1 + t * 0.78)) ** 0.7, bladeW = (t) => (1 - t) ** 0.7;

/** Collects ribbons into one geometry. tint = how much of the instance color the ribbon takes (petals 1, green 0). */
class Plant {
  pos = []; nor = []; col = []; tint = []; idx = [];
  /** m: where it grows from (+Y is the axis); a: lean off the axis at the root, bend: extra lean at the tip; fold: raised edges; mid: brightness of the midrib; grad < 1: the root color stays near the root */
  ribbon(m, { len, w, shape = leafW, n = 4, a = 0.3, bend = 0.8, fold = 0.2, ruffle = 0, c0, c1, tint = 0, mid = 1, grad = 1, up = 0.6, flat = false }) {
    const b = this.pos.length / 3, xs = flat ? [-1, 1] : [-1, 0, 1], k = xs.length, p = new THREE.Vector3(), q = new THREE.Vector3(), nn = new THREE.Vector3(), c = new THREE.Color(), rot = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i <= n; i++) {
      const t = i / n, an = a + bend * t, hw = shape(t) * w / 2;
      if (i) p.y += Math.cos(an) * len / n, p.z += Math.sin(an) * len / n;
      for (const x of xs) {
        const lift = Math.abs(x) * (fold * hw + ruffle * len * (i % 2 ? 1 : -1) * t);
        q.set(x * hw, p.y + Math.sin(an) * lift, p.z - Math.cos(an) * lift).applyMatrix4(m); this.pos.push(q.x, q.y, q.z);
        nn.set(-x * fold, Math.sin(an), -Math.cos(an)).applyMatrix3(rot).normalize(); if (nn.y < 0) nn.negate(); nn.lerp(Y, up).normalize(); this.nor.push(nn.x, nn.y, nn.z);
        c.copy(c0).lerp(c1, t ** grad).multiplyScalar(x ? 1 : mid); this.col.push(c.r, c.g, c.b); this.tint.push(tint);
      }
      if (i < n) for (let j = 0; j < k - 1; j++) { const o = b + i * k + j; this.idx.push(o, o + 1, o + k); if (i < n - 1 || shape(1) > 0.05) this.idx.push(o + 1, o + k + 1, o + k); }
    }
    return m.clone().multiply(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)); // the tip, to hang the next part on
  }
  dome(m, r, h, c0, c1, n = 7) { // flower centre
    const b = this.pos.length / 3, q = new THREE.Vector3();
    const put = (x, y, z, c) => { q.set(x, y, z).applyMatrix4(m); this.pos.push(q.x, q.y, q.z); this.nor.push(0, 1, 0); this.col.push(c.r, c.g, c.b); this.tint.push(0); };
    for (const [R, y, c] of [[r, 0, c0], [r * 0.6, h * 0.8, c1]]) for (let i = 0; i < n; i++) put(Math.cos(i / n * 6.283) * R, y, Math.sin(i / n * 6.283) * R, c);
    put(0, h, 0, c0);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.idx.push(b + i, b + j, b + n + i, b + j, b + n + j, b + n + i, b + n + i, b + n + j, b + 2 * n); }
  }
  geometry() {
    const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.Float32BufferAttribute(a, k);
    g.setAttribute('position', f(this.pos, 3)); g.setAttribute('normal', f(this.nor, 3)); g.setAttribute('color', f(this.col, 3)); g.setAttribute('aTint', f(this.tint, 1)); g.setIndex(this.idx); return g;
  }
}
const Q = new THREE.Quaternion(), at = (x, y, z, turn = 0, dir = null) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), (dir ? new THREE.Quaternion().setFromUnitVectors(Y, dir) : new THREE.Quaternion()).multiply(Q.setFromAxisAngle(Y, turn)), new THREE.Vector3(1, 1, 1));
const spin = (m, a) => m.clone().multiply(new THREE.Matrix4().makeRotationY(a));
const tilt = (m, a) => m.clone().multiply(new THREE.Matrix4().makeRotationAxis(X, a));

const G = { root: col('#1d4a1c'), stem: col('#3f7d2a'), deep: col('#1f6b2e'), leaf: col('#4fa336'), lime: col('#a6d84a'), tip: col('#d8ef7c'), white: col('#ffffff'), gold: col('#ffc21a') };
const SPECIES = {
  grass(r) { // a tuft of single curved blades, light tip, dark root
    const g = new Plant();
    for (let i = 0; i < 13; i++) { const q = r() * 6.28, d = r() * 0.24; g.ribbon(at(Math.cos(q) * d, 0, Math.sin(q) * d, r() * 6.28), { len: 0.26 + r() * 0.34, w: 0.02 + r() * 0.013, shape: bladeW, n: 3, a: 0.05 + r() * 0.3, bend: 0.4 + r() * 1.1, flat: true, c0: G.root, c1: r() < 0.3 ? G.tip : G.lime, tint: 0.6, up: 0.85 }); }
    return g;
  },
  hibiscus(r) {
    const g = new Plant();
    for (let i = 0; i < 30; i++) { const q = i * 2.4, y = 0.1 + 0.5 * (i / 30), d = 0.12 + 0.26 * Math.sqrt(1 - (i / 30) ** 2); g.ribbon(at(Math.cos(q) * d, y, Math.sin(q) * d, Math.PI / 2 - q), { len: 0.2 + r() * 0.1, w: 0.12, n: 3, a: 0.9 - i / 45, bend: 0.8, fold: 0.35, c0: G.deep, c1: i > 13 ? G.leaf : G.deep, mid: i % 4 ? 1.7 : 2.4, up: 0.45 }); }
    for (let i = 0; i < 6; i++) {
      const q = i * 2.4 + 0.5, up = 0.45 + r() * 0.5, dir = new THREE.Vector3(Math.cos(q), up, Math.sin(q)).normalize(), m = at(dir.x * 0.38, 0.32 + dir.y * 0.36, dir.z * 0.38, r() * 6.28, dir);
      for (let k = 0; k < 5; k++) g.ribbon(tilt(spin(m, k * 1.2566), 0.06 * (k % 2)), { len: 0.17, w: 0.165, shape: petalW, n: 4, a: 0.75, bend: 0.95, fold: 0.1, ruffle: 0.022, c0: col('#8a1038'), c1: G.white, tint: 1, mid: 0.88, grad: 0.35, up: 0.55 });
      const tip = g.ribbon(m, { len: 0.15, w: 0.02, shape: () => 1, n: 1, a: 0.12, bend: 0, flat: true, c0: col('#ff9a9a'), c1: G.gold }); g.dome(tip, 0.017, 0.025, G.gold, G.gold, 4);
    }
    return g;
  },
  sunflower(r) {
    const g = new Plant(), top = g.ribbon(at(0, 0, 0), { len: 1.15, w: 0.035, shape: () => 1, n: 4, a: 0, bend: 0.12, c0: G.root, c1: G.stem });
    for (let i = 0; i < 7; i++) g.ribbon(at(0, 0.15 + i * 0.13, 0.01 * i, i * 2.4), { len: 0.34 - i * 0.02, w: 0.24 - i * 0.015, n: 4, a: 0.8, bend: 1.1, fold: 0.25, c0: G.deep, c1: G.lime, mid: 1.3 });
    const m = tilt(top, 0.95);
    for (let i = 0; i < 24; i++) g.ribbon(spin(m, i * 0.2618 + r() * 0.08), { len: (i % 2 ? 0.2 : 0.235) + r() * 0.02, w: 0.085, n: 2, a: i % 2 ? 1.0 : 1.3, bend: 0.35, fold: 0.25, c0: col('#f08a00'), c1: col('#ffd92e'), mid: 0.85, up: 0.35 });
    g.dome(m, 0.105, 0.045, col('#3a1d08'), col('#8a4d12'), 10);
    return g;
  },
  daisy(r) { // wide wildflowers on thin stems
    const g = new Plant();
    for (let i = 0; i < 3; i++) {
      const top = g.ribbon(at((r() - 0.5) * 0.2, 0, (r() - 0.5) * 0.2, i * 1.7), { len: 0.3 + i * 0.1, w: 0.008, shape: () => 1, n: 2, a: 0.05, bend: 0.35, flat: true, c0: G.root, c1: G.stem }), m = tilt(top, 0.15 + r() * 0.3);
      for (let k = 0; k < 8; k++) g.ribbon(spin(m, k * 0.785), { len: 0.062 + r() * 0.008, w: 0.042, shape: petalW, n: 2, a: 1.05, bend: 0.4, flat: true, c0: col('#c9b4a8'), c1: G.white, tint: 1, grad: 0.5, up: 0.6 });
      g.dome(m, 0.018, 0.014, col('#e08a00'), G.gold, 4);
    }
    for (let i = 0; i < 3; i++) g.ribbon(at(0, 0, 0, i * 2.1), { len: 0.17, w: 0.035, n: 2, a: 0.5, bend: 0.9, c0: G.root, c1: G.leaf });
    return g;
  },
  spray(r) { // a cloud of small five-petal flowers
    const g = new Plant();
    for (let i = 0; i < 11; i++) {
      const q = i * 2.4, m = at(0, 0, 0, q), top = g.ribbon(m, { len: 0.2 + r() * 0.2, w: 0.006, shape: () => 1, n: 1, a: 0.08 + 0.05 * i, bend: 0.25, flat: true, c0: G.root, c1: G.stem });
      for (let k = 0; k < 5; k++) g.ribbon(spin(top, k * 1.2566), { len: 0.034, w: 0.034, shape: () => 1, n: 1, a: 1.1, bend: 0.3, flat: true, c0: G.white, c1: G.white, tint: k ? 1 : 0.85, up: 0.5 });
      if (i % 3 === 0) g.ribbon(m, { len: 0.16, w: 0.045, n: 2, a: 0.6, bend: 0.8, c0: G.root, c1: G.leaf });
    }
    return g;
  },
  broad(r) { // big glossy leaves in a rosette
    const g = new Plant();
    for (let i = 0; i < 9; i++) g.ribbon(at(0, 0, 0, i * 2.4), { len: 0.34 + r() * 0.24, w: 0.2 + r() * 0.05, n: 4, a: 0.15 + 0.06 * i, bend: 1.2, fold: 0.3, c0: G.root, c1: i % 3 ? G.leaf : G.lime, mid: 1.5, tint: 0.4, up: 0.35 });
    return g;
  },
  fern(r) {
    const g = new Plant();
    for (let i = 0; i < 9; i++) {
      const m = at(0, 0, 0, i * 0.7 + r() * 0.3), L = 0.5 + r() * 0.25; let a = 0.25 + r() * 0.3, y = 0, z = 0;
      for (let k = 1; k <= 11; k++) { // leaflets in pairs down an arching rib
        a += 0.12; y += Math.cos(a) * L / 11; z += Math.sin(a) * L / 11;
        for (const s of [-1, 1]) g.ribbon(m.clone().multiply(new THREE.Matrix4().makeTranslation(0, y, z)).multiply(new THREE.Matrix4().makeRotationY(s * 1.25)), { len: 0.17 * Math.sin(Math.PI * (0.12 + k / 13)), w: 0.04, shape: (t) => 1 - t, n: 1, a: 1.35, bend: 0.25, flat: true, c0: G.deep, c1: k > 7 ? G.lime : G.leaf });
      }
    }
    return g;
  },
};

let plantMat;
/** Vertex colors, wind from the shared clock, light through the leaf; a plant about to touch the lens folds away. */
function plantMaterial() {
  if (plantMat) return plantMat;
  plantMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  plantMat.onBeforeCompile = (sh) => {
    sh.uniforms.uWindT = wind;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aTint; uniform float uWindT;')
      .replace('#include <color_vertex>', 'vColor = color * mix(vec3(1.), instanceColor, aTint);')
      .replace('#include <begin_vertex>', `vec3 transformed = position; vec3 ip = (modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
        transformed *= smoothstep(0.7, 1.3, distance(ip, cameraPosition));
        float gust = 0.6 + 0.4*sin(uWindT*0.7 + ip.x*0.15 + ip.z*0.1), bendK = transformed.y*transformed.y*0.22/(0.4 + transformed.y);
        transformed.x += sin(uWindT*1.9 + ip.x*0.9 + ip.z*0.6 + position.x*3.)*gust*bendK; transformed.z += cos(uWindT*1.5 + ip.z*0.8 + position.z*3.)*gust*bendK*0.7;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.22;');
  };
  return plantMat;
}

let farTex;
// far away: a painted card of grass with flower dabs
const meadowTexture = () => farTex ??= paintTexture(512, (g, s) => {
  for (let i = 0; i < 130; i++) {
    const x = s * (0.06 + Math.random() * 0.88), h = s * (0.35 + Math.random() * 0.4), bend = (Math.random() - 0.5) * s * 0.25, w = s * 0.011, grd = g.createLinearGradient(0, s, 0, s - h);
    grd.addColorStop(0, '#2c6426'); grd.addColorStop(1, Math.random() < 0.4 ? '#cdea6c' : '#86c443'); g.fillStyle = grd; g.beginPath(); g.moveTo(x - w, s); g.quadraticCurveTo(x - w, s - h * 0.6, x + bend, s - h); g.quadraticCurveTo(x + w, s - h * 0.6, x + w, s); g.fill();
  }
  const hues = ['#ff5f86', '#ffffff', '#ffd62b', '#5d86ff', '#ff7a2c', '#ffffff', '#ffd62b', '#c98cff'];
  for (let i = 0; i < 13; i++) {
    const x = s * (0.1 + Math.random() * 0.8), y = s * (0.2 + Math.random() * 0.5), R = s * (0.018 + Math.random() * 0.018); g.fillStyle = hues[i % 8];
    for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 1.257) * R, y + Math.sin(k * 1.257) * R * 0.7, R * 0.8, R * 0.6, 0, 0, 6.3); g.fill(); }
    g.fillStyle = '#ffb000'; g.beginPath(); g.arc(x, y, R * 0.45, 0, 6.3); g.fill();
  }
});

const TINTS = {
  grass: ['#ffffff', '#d8f0a0', '#b8e08c', '#f4ffb0'], hibiscus: ['#ff2f3f', '#ff4a6e', '#ff6a4a', '#ff5f9a'], sunflower: ['#ffffff'],
  daisy: ['#ffffff', '#ffffff', '#ff6fae', '#ffd21f', '#ff8a2a', '#ff8fc4'], spray: ['#3f6bff', '#5b8cff', '#8f6bff', '#ffffff', '#ff86c0'], broad: ['#ffffff', '#c8f0a8'], fern: ['#ffffff'],
};
const CARD = ['#ffffff', '#e2f0c0', '#c4dca0', '#fff2d8'];
const CAST = new Set(['hibiscus', 'sunflower']); // small plants stay out of the shadow pass

/**
 * Plant a bank. where(kind, z, r) -> { x, z, s } or null, called counts[kind] times per chunk;
 * extra = [{ kind, x, z, s, c, turn }] placed by hand.
 */
export function plantMeadow(scene, { z0, z1, ground, counts, where, extra = [], r }) {
  const geo = Object.fromEntries(Object.entries(SPECIES).map(([k, f]) => [k, f(r).geometry()])), M = new THREE.Matrix4(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), q = new THREE.Quaternion();
  const stats = { instances: 0, triangles: 0 };
  for (let z = z0; z < z1; z += CHUNK) {
    let cx = -1e4; const near = new THREE.Group(), lod = new THREE.LOD(), mid = z + CHUNK / 2, all = [];
    for (const kind in counts) {
      const spots = extra.filter((e) => e.kind === kind && e.z >= z && e.z < z + CHUNK);
      for (let i = 0; i < counts[kind]; i++) { const w = where(kind, z + r() * CHUNK, r); if (w) { spots.push(w); cx = Math.max(cx, w.x); } } // cx: the waterside edge, where the distance is measured
      if (!spots.length) continue;
      const im = new THREE.InstancedMesh(geo[kind], plantMaterial(), spots.length);
      all.push([im, spots, TINTS[kind]]); stats.instances += spots.length; stats.triangles += spots.length * geo[kind].index.count / 3;
      im.castShadow = CAST.has(kind); im.receiveShadow = true; near.add(im);
    }
    lod.position.set(cx, 0, mid);
    for (const [im, spots, T] of all) {
      spots.forEach((w, i) => {
        im.setMatrixAt(i, M.compose(P.set(w.x - cx, ground(w.x, w.z) - 0.02, w.z - mid), q.setFromEuler(E.set((r() - 0.5) * 0.2, w.turn ?? r() * 6.28, (r() - 0.5) * 0.2)), S.setScalar(w.s)));
        im.setColorAt(i, col(w.c || T[(r() * T.length) | 0]));
      });
      im.computeBoundingSphere();
    }
    const cards = new THREE.Group(), far = all.find(([im]) => im.geometry === geo.grass)[1].slice(-70); // the same meadow as cards
    makeGrass(cards, far.length, (i) => ({ p: new THREE.Vector3(far[i].x - cx, ground(far[i].x, far[i].z) - 0.03, far[i].z - mid), h: 0.4 + r() * r() * 0.7, w: 1.1, c: col(CARD[(r() * 4) | 0]) }), { map: meadowTexture(), sway: 0.08 }).computeBoundingSphere();
    lod.addLevel(near, 0); lod.addLevel(cards, LOD_FAR, 0.05); scene.add(lod);
  }
  return stats;
}

/**
 * A tree line of mixed crowns (round oak, tall poplar, cone-shaped cypress, wide pecan). Eight trees share one bounded
 * clump pool, so the lines behind the camera are culled; they stand outside the shadow box, so they cast none.
 */
export function mixedTreeline(scene, a, b, { n = 40, h = [7, 13], depth = 8, cols, r }) {
  const back = new THREE.Vector3(b.z - a.z, 0, a.x - b.x).normalize(), shapes = [[8, 0.32, 0.28, 0.45], [7, 0.19, 0.05, 0.3], [8, 0.24, 0.15, 0.55], [9, 0.27, 0.40, 0.3]]; // clumps, clump size, spread, taper
  let pool;
  for (let i = 0; i < n; i++) {
    if (i % 8 === 0) { pool?.mesh.computeBoundingSphere(); pool = makeLeafPool(scene, 8 * 9); pool.mesh.frustumCulled = true; }
    const k = (i + r()) / n, dd = (r() - 0.5) * depth, pick = r(), slim = pick >= 0.45 && pick < 0.74, [m, size, wide, taper] = shapes[pick < 0.45 ? 0 : pick < 0.58 ? 1 : pick < 0.74 ? 2 : 3];
    const H = (h[0] + r() * (h[1] - h[0])) * (slim ? 1.25 : 0.85 + r() * 0.2), c = col(cols[(r() * cols.length) | 0]);
    const x = a.x + (b.x - a.x) * k + back.x * dd, z = a.z + (b.z - a.z) * k + back.z * dd, y = a.y + (b.y - a.y) * k;
    for (let j = 0; j < m; j++) { const u = j / (m - 1), f = 1 - u * taper, q = j * 2.4 + i, off = H * wide * f * (j === m - 1 ? 0.2 : 1), s = H * size * f * (0.9 + r() * 0.3); pool.add(x + Math.cos(q) * off, y + H * (0.12 + u * 0.72), z + Math.sin(q) * off, s, s * 0.85, s, r() * 6.28, c.clone().multiplyScalar(0.82 + u * 0.3)); }
  }
  pool.mesh.computeBoundingSphere();
}
