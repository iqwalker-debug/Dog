// The summer swimming hole: a spring pool on a hillside. Flower banks left, right and behind, the painted wall ahead on the left,
// and beside it a low stone lip where the water runs over and the valley opens. Wall and reef are one picture (tools/blender/swimhole.py).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bankMesh, placeProps } from '../props.js';
import { seeded } from '../world.js';
import { beds, drifts, glade, mixedTreeline, nearTrees, plantMeadow, turfed } from '../flora.js';
import { farmland, vista } from '../vista.js';
import { SUN } from '../cinema.js';
import { REEF_SKIN, stoneYard } from './stones.js';
import { storedNoise, tiled } from './anime.js';

const sm = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp;
const WALL = { x: -15.5, w: 13.5, z: -20 }, GAP = [-2, 8.5]; // the wall's left end, and the open lip beside it
const left = (z) => -8.3 - 9 * sm(-z, -3, 20) + 1.2 * sm(z, 2, 5) - 3 * sm(z, 8, 14) + 2.6 * sm(-z, 17, 19.4) + 1.0 * Math.exp(-(((z - 5.2) / 1.9) ** 2)) + Math.sin(z * 0.9) * 0.25 + Math.sin(z * 0.37 + 2) * 0.4;
const right = (z) => 21 + Math.sin(z * 0.3) * 0.9 + Math.sin(z * 0.83 + 1) * 0.35;
const south = (x) => 16.5 + Math.sin(x * 0.4) * 0.8;
const north = (x) => -20.5 + 6 * sm(x, GAP[1], 21) + Math.sin(x * 0.9) * 0.4; // right of the lip
const ISLES = [[1.6, -9.6, 1.9, 0.75], [-3.3, 3.9, 0.75, 0.42]]; // rocks a dog can climb: x, z, reach, height
/** Metres inland from the nearest waterline; negative in the pool. */
export const inland = (x, z) => Math.max(left(z) - x, x - right(z), z - south(x), x > GAP[1] ? Math.min(north(x) - z, (x - GAP[1]) * 1.2) : -9);

export function groundHeight(x, z) {
  const d = inland(x, z), wob = Math.sin(x * 1.3 + z * 0.8) * 0.05 + Math.sin(x * 0.5 - z * 0.7) * 0.08;
  let h = d < 0 ? -0.60 * sm(-d, -0.1, 1.4) - 1.15 * sm(-d, 1.4, 11) + wob * sm(-d, 0, 1) : // nearly flat: the ledges on it are painted, and a slope seen from the side would smear them
    0.12 + 1.5 * (1 - Math.exp(-d / 3.5)) + d * 0.07 + wob;
  for (const [ix, iz, r, top] of ISLES) h = Math.max(h, lerp(-1.9, top, sm(r * 1.5 - Math.hypot(x - ix, z - iz), 0, r * 1.1)));
  if (x < WALL.x + 0.3) h = lerp(h, 2.05, sm(-z, 17.4, 20.3) * sm(d, 0, 1.4)); // the bank climbs to meet the wall
  const back = -20.35 - z; // behind the wall: a flower slope; behind the lip: nothing but air
  if (back > 0) {
    const open = sm(x, GAP[0] - 2.6 - back * 0.7, GAP[0] + 0.2) * sm(-x, -GAP[1] - 2 - back * 0.7 - Math.max(0, back - 12) * 2.2, -GAP[1] + 0.4); // past the last flowers the right side falls away to the sea
    const hill = x < 3 ? Math.max(h, 2.05 + 4.6 * sm(back, 0.5, 13) + wob * 2) : Math.max(h, 1 + 5 * sm(back, -2, 12));
    h = lerp(hill, -0.10 - sm(back, 0.7, 14) * 24, open);
  } else if (x > GAP[0] - 3 && x < GAP[1] + 2) h = Math.max(h, lerp(-1.75, -0.10, sm(-z + 0.7 * Math.sin(x * 0.8) + 0.35 * Math.sin(x * 2.1 + 1), 18.3, 20.2) * sm(-z, 18.2, 19.9) + 0.0001) );
  return h - 0.012 * (Math.max(z - 23, 0) ** 2 + Math.max(x - 33, 0) ** 2); // beyond the lawn the land falls into the valley of farmland()
}
const BOATS = [[23.3, 6.6, 2.5, 0.10], [6.5, 15.4, 1.25, 0.03]]; // x, z, turn, tilt: one drawn up on the beach, one at the south shore
const HOUSE = { x: right(-7.5) + 4, z: -7.5 }; // the boathouse of the river: its steps go down into the water, its deck lies on the bank
// the jumping stone in the south-west corner: a ramp of slabs from the bank, 1.2 m over deep water. u = metres along it, v = across
const JUMP = { x: -10.2, z: 16.2, dx: 0.8, dz: -0.6, top: 1.2, end: 4.7, wide: 0.95 }, onJump = (x, z) => [(x - JUMP.x) * JUMP.dx + (z - JUMP.z) * JUMP.dz, (x - JUMP.x) * JUMP.dz - (z - JUMP.z) * JUMP.dx];
// the rock to slide down (tools/blender/beach.py): up its back from the lawn, down the wet run into the pool. u = metres along it, toward -z
const SLIDE = { x: 11.5, z: 18.4, y: 0.08 }, slideTop = (u) => SLIDE.y + (u < 1.7 ? 0.95 + sm(u, 0, 1.3) : 1.95 - 2.45 * sm(u, 1.7, 6) ** 0.92);
/** On the run of the slide, where wet stone carries a dog down whether it wants or not. */
export const sliding = (x, z) => Math.abs(x - SLIDE.x) < 0.62 && SLIDE.z - z > 1.7 && SLIDE.z - z < 5.6;
const BEDS = [[23.6, 20.4, 1.15], [18.9, 23.4, 1.25], [9.0, 21.6, 1.3], [27.4, 15.0, 1.1], [-1.2, 20.6, 1.2]], TOWELS = [[23.4, 0.4, 0.25], [23.2, 2.4, -0.15]], PARASOL = [22.9, -2.5], COOLER = [24.7, 2.9, -0.5], MAST = [-10.9, -3.2]; // x, z, turn
const taken = (x, z) => (Math.abs(x - SLIDE.x) < 1.5 && z > 12.4 && z < 19.4) || TOWELS.some(([a, b]) => Math.hypot(x - a, z - b) < 1.1) || Math.hypot(x - COOLER[0], z - COOLER[1]) < 0.7; // no plants there
/** Where a dog stands: the ground, the jumping stone, the slide, or the steps and the deck of the boathouse. */
export function footing(x, z) {
  const [a, b] = onJump(x, z); if (a > -0.6 && a < JUMP.end && Math.abs(b) < JUMP.wide) return Math.max(groundHeight(x, z), JUMP.top * sm(a, -0.4, 2.4));
  const u = x - HOUSE.x, v = Math.abs(z - HOUSE.z), h = groundHeight(x, z), k = SLIDE.z - z; if (Math.abs(x - SLIDE.x) < 0.75 && k > -0.1 && k < 6) return Math.max(h, slideTop(k));
  return u > -3.3 && u < 0.6 && v < 4.3 ? Math.max(h, 1.46) : u > -5.4 && u <= -3.3 && v < 1.15 ? Math.max(h, lerp(-0.45, 1.46, (u + 5.4) / 2.1)) : h;
}
const inHouse = (x, z) => { const u = x - HOUSE.x, v = Math.abs(z - HOUSE.z); return (u > -3.7 && u < -2.9 && v > 0.95 && v < 4.6) || (u > -3.7 && u < -1 && v > 3.9 && v < 4.7) || (u > -5.4 && u < -3.3 && v > 0.95 && v < 1.4) || (u > -2.8 && u < -1.3 && z < HOUSE.z && v > 3) || (Math.abs(u) < 0.5 && z > HOUSE.z && v > 3.1 && v < 4.1); }; // rails and barrels
/** With the dog in the water before the deck, the lens would look through the rails: it swings along the deck's front instead, away from the steps. Moves cam, returns 1 if it did. */
export function pastRails(p, cam) {
  const front = HOUSE.x - 4.1, v = p.z - HOUSE.z, w = cam.z - HOUSE.z; if (p.x > HOUSE.x - 3.3 || cam.x < front || Math.abs(v) > 4.9 || (Math.abs(v) < 0.95 && Math.abs(w) < 1)) return 0;
  let over = false; for (let k = 0.1; k <= 1; k += 0.1) over ||= lerp(p.x, cam.x, k) > HOUSE.x - 3.9 && Math.abs(lerp(v, w, k)) < 5.3; if (!over) return 0; // the line from dog to lens crosses the deck
  cam.x = front; cam.z = p.z + (v < 0 ? -1 : 1) * Math.sqrt(Math.max(14 - (front - p.x) ** 2, 1)); return 1;
}
const lane = (z) => 13 + 0.75 * (z - 17) + 1.3 * Math.sin(z * 0.45), trod = (x, z) => z > 16 && (Math.abs(x - lane(z)) < 1.05 || Math.hypot(x - lane(27.2), z - 27.2) < 2.1); // the path over the south lawn, drawn by the ground shader, and the place before the gate
const meadowAt = (x, z) => { if (ISLES.some(([a, b, q]) => Math.hypot(x - a, z - b) < q)) return 1; const d = inland(x, z), beach = 3.2 * Math.exp(-(((z - 2) / 6) ** 2)) * (x > 10 ? 1 : 0); return z < -20.4 ? 1 : sm(d, 0.5 + beach, 1.5 + beach); }; // a sandy beach on the right, where the dogs climb out

/** Clear water over the reef: less body than on the river, a mirror only where a ray meets the wall, and foam torn into lace along the coral. */
export function reefWater(water) {
  const m = water.mesh.material, swap = (a, b) => { if (!m.fragmentShader.includes(a)) console.warn('reefWater', a); m.fragmentShader = m.fragmentShader.replace(a, b); };
  const draw = water.render; let n = -1; // the mirror picture is redrawn every fourth frame, the shadows every second
  water.render = (r, cam, dt) => { n = (n + 1) % 4; if (n < 2) draw(r, cam, dt * 2); else { r.shadowMap.needsUpdate = n === 3; water.wakes?.(); } };
  m.fragmentShader = m.fragmentShader.replaceAll('i < 4;', 'i < 3;'); // three dogs swim here
  Object.assign(m.uniforms, { uPlates: { value: plates }, uCoral: { value: coral }, uDabs: { value: dabs }, uSlope: { value: slopes() } });
  const noise = m.fragmentShader.indexOf('vec3 w_d(vec2 p){ // noise value'), end = m.fragmentShader.indexOf('#define w_n', noise);
  if (noise < 0 || end < 0) console.warn('reefWater: w_d'); // the noise comes from a small picture: working it out took a third of the water's time
  else m.fragmentShader = `${m.fragmentShader.slice(0, noise)}uniform sampler2D uSlope, uPlates, uCoral, uDabs;
  vec3 w_d(vec2 p){ vec3 t = textureLod(uSlope, p/16., 0.).rgb; return vec3(t.x, (t.yz - 0.5)*4.); }
  ${m.fragmentShader.slice(end)}`;
  swap('for (int i = 0; i < 3; i++) { rel = uDogs[i].xz - p; float along = dot(rel, vd), t = max(along, 0.);', `bool seen = dist > 5. || p.y < -12.; // right under the camera the mirror is about 1% strong: leave it out, except by the wall
    if (seen) for (int i = 0; i < 3; i++) { rel = uDogs[i].xz - p; float along = dot(rel, vd), t = max(along, 0.);`);
  swap('vec3 refl = w_mirror(V, 30., sway);', 'vec3 refl = vec3(0.2, 0.5, 0.8); if (seen) refl = w_mirror(V, 30., sway);');
  swap('if (dist < 16.) { mat2 m', 'if (dist < 16. && (dist > 5. || p.y < -12.)) { mat2 m'); // the finest shiver only bends the mirror, which is left out under the camera
  swap('for (int i = 0; i < 3; i++) { // a moving dog trails foam', 'for (int i = 0; i < 0; i++) { // (the ribbon of wakeTrail draws the wake)');
  swap('float low = 0.;', 'float low = smoothstep(0.31, 0.15, V.y);');
  swap('s /= 1. + dist*0.05;', 's *= (1. - 0.45*low)/(1. + dist*0.05);');
  swap('thick *= wade;', `thick = mix(0.10, 0.97, low)*wade; body = mix(body, vec3(0.02,0.36,0.46), low); { // the reef shows all the way; the wall lies in its own reflection, found by following the mirrored ray to it
      float t = (p.y - (${WALL.z.toFixed(1)}))/max(V.z, 0.02), x = p.x - V.x*t, y = V.y*t, wall = step(0., V.z)*smoothstep(${(WALL.x - 1).toFixed(1)}, ${(WALL.x + 0.5).toFixed(1)}, x)*smoothstep(${(WALL.x + WALL.w + 0.8).toFixed(1)}, ${(WALL.x + WALL.w - 1).toFixed(1)}, x)*smoothstep(3.4, 2.1, y);
      fres = mix(fres*(0.10 + 0.30*smoothstep(6., 26., dist)), max(fres, 0.35)*0.92, wall); fres = mix(fres, 0.90, low); } // near and below: the bed; where the eye skims the water, from about 7 m: a calm mirror`);
  swap('// a soft line at the edge', `if (low < 1. || p.y < -17. || shore < 0.34) { vec2 o = p - V.xz/max(V.y, 0.15)*max(bed.r*3.2 - ${HIGH}, 0.) + s*0.6; /* the plate seen through this spot, so the foam lies on its rim */ float torn = smoothstep(0.34, 0.50, n1*0.60 + n4*0.40)*(1. - low)*nearDog, k = 0.;
      if (torn > 0.02) { vec4 r = ${plateAt('o', '1.8')}; torn *= smoothstep(0.38, 0.56, r.b)*step(r.b, 0.93)*step(abs(r.a - 0.47), 0.17); // the high plates come close to the surface: the water breaks along their rims
        if (torn > 0.02) { float e = (r.a - 0.5)*1.2 + (textureLod(uDabs, o*0.19, log2(max(dist*sqrt(dist)*0.11, 1.))).r - 0.5)*0.16 + 0.03 + 0.03*sin(uTime*0.5 + p.x*0.6 + p.y*0.8), thin = 0.022 + 0.0045*dist; // the same rim as in reefAt: one bright line that swells and tears
          k = torn*smoothstep(thin, 0.3*thin, abs(e)); } }
      { float e = shore - 0.11 - 0.035*sin(uTime*0.45 + n1*7.), e2 = shore - 0.25 - 0.05*sin(uTime*0.38 + 2. + n1*9.), w = 0.022 + 0.0030*dist, gap = 0.55*n1 + 0.45*n4; // two broken lines that run along the shore and breathe
        k = max(k, max(smoothstep(w, 0.3*w, abs(e))*smoothstep(0.22, 0.32, gap), 0.75*smoothstep(w, 0.3*w, abs(e2))*smoothstep(0.46, 0.54, gap))*nearDog); }
      float over = 0.9*smoothstep(0.55, 0.05, abs(p.y + 20.1 + 0.4*n1))*step(-4., p.x)*step(p.x, 9.); if (over > 0.05) k = max(k, smoothstep(0., 0.25, over*0.95 + 0.95*textureLod(uCoral, o*0.62, log2(max(dist*0.9, 1.))).g - 1.35)); // and where it runs over the lip
      foam = max(foam, 0.90*k*mix(0.5, 1., smoothstep(3., 6., dist))); }
    // a soft line at the edge`);
}
/** A picture of smooth noise that repeats every 16 cells: its value, and its slope along both axes. */
function slopes() {
  const N = 256, C = 16, d = new Uint8Array(N * N * 4), h = (i, j) => { const v = Math.sin((i % C) * 127.1 + (j % C) * 311.7) * 43758.5453; return v - Math.floor(v); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = (x + 0.5) / N * C, Y = (y + 0.5) / N * C, i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), k = a - b - c + h(i + 1, j + 1);
    d.set([a + (b - a) * u + (c - a) * v + k * u * v, 6 * f * (1 - f) * (b - a + k * v) / 4 + 0.5, 6 * g * (1 - g) * (c - a + k * u) / 4 + 0.5, 1].map((q) => q * 255), (y * N + x) * 4);
  }
  return Object.assign(new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType, THREE.UVMapping, THREE.RepeatWrapping, THREE.RepeatWrapping, THREE.LinearFilter, THREE.LinearFilter), { needsUpdate: true });
}
const plateAt = (p, lod) => `textureLod(uPlates, vec2((${p}.x + 21.)/48., 1. - (${p}.y + 22.)/40.), ${lod})`; // the reef map of tools/plates.py covers x -21..27, z -22..18
const SKY = 'mix(vec3(0.62, 0.86, 1.05), vec3(0.06, 0.26, 0.85), smoothstep(0.05, 0.6, abs(E.y)))'; // what a wet thing mirrors, E = the sight line
const DEEP = -0.62, HIGH = '0.25', SUNLIT = 'vec3(0.98, 1.02, 1.24)'; // HIGH: how far a plate stands above the sand; DEEP: below this the bed is drawn unlit; SUNLIT: what sky and sun of swimhole.js give flat ground
// The reef seen from above.
const REEF = /* glsl */`uniform sampler2D uPlates, uCoral, uNet; uniform float uTime; uniform vec2 uCalm; ${REEF_SKIN}
      vec3 reefAt(vec2 p, float dist){ // plates of coral on pale sand and deep blue: tools/plates.py drew the whole pool, uReef holds the brush marks
        vec2 d = cameraPosition.xz - p; float h = cameraPosition.y - vW.y, vy = h/dist; if (vy < 0.13) return vec3(0.02,0.30,0.40); // the water is a mirror there (low in reefWater)
        vec2 q = p + d*min(${HIGH}/h, 0.55/max(length(d), 0.1)); float far = dist*sqrt(dist), l1 = log2(max(far*0.020, 1.)), l2 = log2(max(far*0.11, 1.)); // q: a plate stands a foot above the sand, so its top lies nearer to the lens than the sand in the same line. The levels follow the width of a pixel, not its length on the ground: a little grain is better than smear
        vec3 t = textureLod(uReef, q*0.19, l2).rgb; vec4 m = ${plateAt('q', 'l1')}, f = m; if (m.a < 0.60 && dist < 13.) f = ${plateAt('p', 'l1')};
        if (dist < 5. && m.a > 0.49) t = mix(t, t + (textureLod(uReef, q*0.83 + 0.3, l2 + 1.).rgb - vec3(0.5, 0.2, 0.5))*vec3(0.95, 0.8, 0.25), smoothstep(5., 3.5, dist)); // small growth, close to the lens
        float mark = t.r - 0.5, soft = 0.006 + 0.0020*dist, e = (m.a - 0.5)*1.2 + mark*0.10, top = smoothstep(-soft, soft, e); // e = metres inside the rim, which follows the growth
        vec3 c = vec3(0.); if (top < 1.) { float z = f.r + mark*0.07, w = 0.006 + 0.0012*dist, foot = (f.a - 0.5)*1.2 + mark*0.10; vec3 bed = mix(vec3(0.42,0.83,0.70), vec3(0.06,0.62,0.71), smoothstep(0.15 - w, 0.15 + w, z)); bed = mix(bed, vec3(0.01,0.36,0.66), smoothstep(0.40 - w, 0.40 + w, z)); bed = mix(bed, vec3(0.005,0.15,0.50), smoothstep(0.62 - w, 0.62 + w, z)); // the floor falls in steps, each with a clean border
          bed *= (0.90 + 0.20*t.r)*mix(vec3(0.16,0.34,0.52), vec3(1.06), smoothstep(0.12, 0.50, f.g))*mix(vec3(1.), vec3(0.42,0.60,0.70), smoothstep(-0.11, 0., foot)); // the shadow a plate throws, and the dark at its foot
          float down = clamp(-e/max(foot - e, 0.02), 0., 1.); vec3 side = mix(vec3(0.05,0.26,0.27), vec3(0.01,0.12,0.24), smoothstep(0.05, 0.60, down + mark*0.5))*(0.70 + 0.60*t.r); // between the top and the foot the lens sees the side of the plate: dark, darkest below
          c = mix(bed, side, smoothstep(-soft, soft, foot)); }
        if (top > 0.) { float g = m.b + 0.07 + (t.b - 0.5)*0.50 + (m.g - 0.5)*0.12; if (m.b > 0.93) g = 1.; else g = clamp(g, 0., 0.86); // every head has its own color
          vec3 live = g < 0.35 ? mix(vec3(0.03,0.36,0.31), vec3(0.09,0.29,0.10), g/0.35) : g < 0.55 ? mix(vec3(0.09,0.29,0.10), vec3(0.28,0.32,0.05), (g - 0.35)*5.) : g < 0.87 ? mix(vec3(0.28,0.32,0.05), vec3(0.50,0.32,0.06), (g - 0.55)*4.) : mix(vec3(0.55,0.24,0.26), vec3(0.34,0.24,0.46), step(0.5, t.b));
          float v = 0.5 + 0.04 + (m.g - 0.5)*0.90 + mark*0.34; live *= mix(vec3(0.32,0.46,0.54), vec3(1.0), smoothstep(0.14, 0.46, v)); live = mix(live, live*vec3(1.95,1.80,1.35) + vec3(0.05,0.05,0.02), smoothstep(0.52, 0.86, v)); live *= 1. - vec3(0.30,0.25,0.21)*t.g; // the shade side, the sunny side, and the dark between the heads
          live = mix(live, vec3(0.74,0.78,0.46), 0.75*smoothstep(0.07, 0.03, e)*smoothstep(0.50, 0.72, v)); // a rim that catches the light, on the sunny side only
          c = mix(c, mix(live, live*vec3(0.60,0.88,1.05), 0.45*smoothstep(0.35, 1.0, m.r)), top); }
        float calm = smoothstep(2.2, 1.0, distance(p, uCalm) + mark*0.9)*(1. - smoothstep(0.50, 0.78, f.r)); if (calm > 0.) c = mix(c, vec3(0.50,0.80,0.66)*(0.88 + 0.24*t.r), 0.88*calm); // behind the dog, as the lens sees it, pale sand, but not over the deep
        if (dist < 10. && (top < 1. || calm > 0.)) c *= 1. + (1.2 + 0.9*calm)*max(1. - top, calm)*netLight(p, dist); // the net of light, on the open floor: the plates have light and shade of their own
        return drowned(c, vW.y, vy); } // the more water in the way, the bluer
      vec3 rockAt(vec3 p, vec3 n, float dist, float under){ // the sides of the pool: worn layers of limestone, painted from the side, so nothing stretches
        vec2 q = vec2(abs(n.x) > abs(n.z) ? p.z : p.x, p.y); float lod = log2(max(dist*0.35, 1.)), a = textureLod(uCoral, q*vec2(0.21, 0.55), lod).r, b = textureLod(uCoral, q.yx*vec2(1.3, 0.62) + 0.37, lod).r;
        float wide = textureLod(uCoral, q*vec2(0.045, 0.09) + 0.6, 0.).r, layer = abs(fract(p.y*0.95 + wide*2.6 + a*0.35) - 0.5)*2., crack = smoothstep(0.72, 0.98, layer)*smoothstep(0.25, 0.6, a*0.5 + wide*0.6), lump = 0.30 + 0.55*a + 0.35*b + 0.45*wide; // a dark joint under every ledge, light on its top
        vec3 dry = mix(vec3(0.30,0.23,0.15), vec3(0.78,0.65,0.44), smoothstep(0.25, 0.75, a*0.4 + b*0.2 + wide*0.4)), wet = mix(vec3(0.03,0.22,0.28), mix(mix(vec3(0.13,0.51,0.47), vec3(0.62,0.42,0.42), smoothstep(0.42, 0.56, wide)), vec3(0.42,0.42,0.62), smoothstep(0.52, 0.64, b)), smoothstep(0.25, 0.70, a*0.6 + b*0.4)); // the water drinks the red
        vec3 c = mix(dry, mix(wet, vec3(0.0,0.10,0.42), smoothstep(-0.7, -1.9, p.y)*0.7), under); c = mix(c, c*vec3(0.55,0.95,0.45), smoothstep(0.55, 0.8, b)*0.6); // weed in the hollows
        return c*lump*(1. - 0.65*crack)*(1. + 0.35*smoothstep(0.35, 0.05, layer)); }
      float steep(vec3 n){ return smoothstep(0.955, 0.86, normalize(n).y); }`;
let picture = null, coral = null, plates = null, dabs = null;

export function buildPool(scene, rnd) {
  picture = new THREE.TextureLoader().load(import.meta.env.BASE_URL + 'bake/swimhole.webp', () => { wall.visible = true; }, undefined, () => console.warn('swimhole.webp'));
  picture.colorSpace = THREE.SRGBColorSpace; picture.anisotropy = 2;
  const at = (x, z, dy = 0) => new THREE.Vector3(x, groundHeight(x, z) + dy, z), R = rnd;

  // ground: sand and turf on the banks, pebbles in the shallows, the painted reef from knee depth down
  const time = { value: 0 }, steps = (a, b, d) => Array.from({ length: Math.round((b - a) / d) }, (_, i) => a + i * d), mat = new THREE.MeshLambertMaterial({ color: '#c9c4bd' });
  const tile = (f, color) => { const t = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}bake/${f}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (color) t.colorSpace = THREE.SRGBColorSpace; return t; };
  coral = tile('rock'); // painted grain of tools/rock.py: the river's reef.webp is all cells
  coral.anisotropy = 2; plates = tile('plates'); plates.premultiplyAlpha = false; plates.wrapS = plates.wrapT = THREE.ClampToEdgeWrapping;
  const maps = { uPlates: { value: plates }, uCoral: { value: coral }, uReef: { value: dabs = tile('dabs') }, uBed: { value: tile('bed', true) }, uSand: { value: tile('sand', true) }, uNet: { value: tile('net') }, uTime: time, uCalm: { value: new THREE.Vector2() } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, maps);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float green; varying float vGreen; varying vec3 vW, vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGreen = green; vW = (modelMatrix*vec4(position, 1.)).xyz; vN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uBed, uSand; varying float vGreen; varying vec3 vW, vN;
      float bn(vec2 p){ return 0.; }
      ${REEF}`)
      .replace('#include <map_fragment>', `
        float wY = vW.z < -20.9 ? max(vW.y, 0.5) : vW.y, n2 = bn(vW.xz*2.7), dist = distance(vW, cameraPosition), lit = 0.; // beyond the lip it is dry
        vec2 uv = vW.xz/2.4;
        float deep = smoothstep(-0.10, -0.38, wY + (n2 - 0.5)*0.2), meadow = smoothstep(0.38, 0.56, vGreen + (n2 - 0.5)*0.5); vec3 c = vec3(0.); bool hill = vW.z < -20.7; float side = steep(vN)*(hill ? 0.6*smoothstep(0.30, 0.62, bn(vW.xz*0.55 + 4.) + 0.25*steep(vN)) : max(smoothstep(0.10, -0.12, wY), smoothstep(0.86, 0.74, normalize(vN).y))); if (deep > 0. && side < 1.) c = reefAt(vW.xz, dist); if (side > 0.) c = mix(c, rockAt(vW, vN, dist, hill ? 0. : smoothstep(0.0, -0.25, wY)), side); deep = max(deep, side); // bare rock breaks out of the turf on the hill beside the lip
        float lodS = log2(max(dist*sqrt(dist)*0.18, 1.)), gl = 0.; gl = turfLod(vW.xz);
        if (deep < 1.) {
          float stony = smoothstep(-0.02, -0.20, wY + (n2 - 0.5)*0.16); vec2 us = mat2(0.80, 0.60, -0.60, 0.80)*uv*0.71 + 0.3; vec3 sand = mix(textureLod(uSand, uv, lodS).rgb, textureLod(uSand, us, lodS).rgb, smoothstep(0.35, 0.65, bn(vW.xz*0.9 + 7.))); sand = mix(vec3(0.86, 0.72, 0.50), sand, 0.45 + 0.35*bn(vW.xz*0.6)); sand *= (0.5 + 0.5*sand.g/0.88)*(0.90 + 0.22*bn(vW.xz*1.7 + 3.)); /* two lays of ripples that fade in and out, over soft dunes */ if (dist < 7.) sand *= mix(1., 0.40 + 2.4*textureLod(uBed, uv*2.2, log2(1. + dist*0.8)).g, smoothstep(7., 3., dist)*(1. - meadow)); vec3 shore = sand; /* gravel underfoot */ if (stony > 0.) shore = mix(sand, textureLod(uBed, uv, lodS).rgb, stony*0.6);
          totalEmissiveRadiance += shore*vec3(0.42, 0.30, 0.12)*smoothstep(0.02, 0.2, wY)*(1. - meadow); // warm light bounced off dry sand
          if (meadow > 0.) shore = mix(shore, turf(vW.xz, bn(vW.xz*0.13 + 9.), dist, gl)*mix(vec3(1.), vec3(1.75,1.62,1.15), max(smoothstep(14., 17., vW.z), 0.7*max(smoothstep(20., 23., vW.x), smoothstep(-9., -12., vW.x)))), meadow); // so do the banks under their trees
          if (vW.z > 16.) { float off = abs(vW.x - (13. + 0.75*(vW.z - 17.) + 1.3*sin(vW.z*0.45))) + (bn(vW.xz*0.9) - 0.5)*0.35 + (n2 - 0.5)*0.30; shore = mix(shore, sand*vec3(0.92,0.80,0.66)*(1. - 0.25*smoothstep(0.35, 0.5, off)), meadow*smoothstep(0.62, 0.48, off)); } // a trodden path over the lawn to the sea
          // the south lawn lies open to the sun
          float y = wY + (n2 - 0.6)*0.10; shore *= exp(min(y, 0.)*vec3(2.6, 0.25, 0.35))*mix(0.62, 1., max(smoothstep(0.03, 0.12, y), smoothstep(-0.02, -0.20, y))); // water drinks the red; a dark wet band at the waterline
          c = mix(diffuseColor.rgb*shore, c, deep); }
        { float damp = smoothstep(0.17, 0.05, wY + (n2 - 0.5)*0.10)*smoothstep(-0.06, 0.0, wY)*(1. - meadow); vec3 E = normalize(vW - cameraPosition); float f = damp*(0.08 + 0.55*pow(1. - min(abs(E.y) + (n2 - 0.5)*0.12, 1.), 3.)); // wet sand is a mirror of the sky
          c *= 1. - 0.35*damp; totalEmissiveRadiance += ${SKY}*f; }
        diffuseColor.rgb = c;`)
      .replace('#include <emissivemap_fragment>', `
        lit = smoothstep(-0.06, -0.25, wY)*(1. - deep)*smoothstep(10., 5., dist); // the light net, where the reef does not bring its own
        if (lit > 0.03) { vec2 q = vW.xz*0.55 + 0.05*n2; float lod = log2(1. + dist*0.25); totalEmissiveRadiance += vec3(0.72, 0.95, 0.88)*0.4*lit*smoothstep(0.25, 0.8, min(textureLod(uNet, q + vec2(0.013, 0.021)*uTime, lod).r, textureLod(uNet, q.yx*1.13 + vec2(-0.017, 0.011)*uTime, lod).r)); }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight = mix(outgoingLight, diffuseColor.rgb*${SUNLIT}, smoothstep(-0.40, -0.60, wY));\n#include <opaque_fragment>`);
    storedNoise(sh, 'bn'); turfed(sh);
  };
  const low = new THREE.MeshBasicMaterial(); // the bed below DEEP: the reef picture has its own light and shade, so no lamps and no shadow map; the lit shader fades into it
  low.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, maps);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix*vec4(position, 1.)).xyz; vN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW, vN; ${REEF}`)
      .replace('#include <map_fragment>', `float dist = distance(vW, cameraPosition), side = steep(vN), gl = turfLod(vW.xz); vec3 c = vec3(0.);
        if (vW.z < -20.7) c = mix(turf(vW.xz, 0.5, dist, gl), rockAt(vW, vN, dist, 0.), side); else { if (side < 1.) c = reefAt(vW.xz, dist); if (side > 0.) c = mix(c, rockAt(vW, vN, dist, smoothstep(0.0, -0.25, vW.y)), side); }
        diffuseColor.rgb = c*${SUNLIT};`); turfed(sh);
  };
  const cols = [-62, -50, -40, -32, ...steps(-27, -20, 1), ...steps(-20, -2, 0.45), ...steps(-2, 18, 0.7), ...steps(18, 26, 0.5), 26, 28, 31, 35, 40, 48, 62];
  const from = scene.children.length; tiled(bankMesh(scene, mat, [-58, -50, -44, -39, -35, ...steps(-32, -23, 1), ...steps(-23, -18, 0.35), ...steps(-18, 9, 0.6), ...steps(9, 22, 0.8), 22, 25, 29, 34, 40, 48], () => cols, groundHeight, meadowAt, DEEP), 30); // in tiles: the small ones also show in the mirror water
  for (const m of scene.children.slice(from)) { m.renderOrder = 1; if (m.name === 'deep') { m.material = low; m.geometry.computeVertexNormals(); } }

  // the painted wall: a picture with its own light, on a rough stone core that shows from the side
  const pale = new THREE.MeshLambertMaterial({ color: '#b9ad98' }), core = [];
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(WALL.w, 3.375).translate(WALL.x + WALL.w / 2, 3.375 / 2 - 0.35, WALL.z), new THREE.MeshBasicMaterial({ map: picture, alphaTest: 0.5, color: new THREE.Color().setScalar(1.12) }));
  { const U = wall.geometry.attributes.uv; for (let i = 0; i < U.count; i++) U.setY(i, 0.6005 + U.getY(i) * 0.399); } wall.visible = false; wall.name = 'wall'; scene.add(wall);
  for (const [a, b, top] of [[0, 11.2, 2.15]]) core.push(new THREE.BoxGeometry(b - a, top + 1, 0.55).translate(WALL.x + (a + b) / 2, (top - 1) / 2, WALL.z - 0.55)); // well behind the picture: the pool's mirror has little depth to tell them apart
  const inside = new THREE.Mesh(mergeGeometries(core), pale); inside.castShadow = inside.receiveShadow = true; scene.add(inside);

  // stones: rough above the water, overgrown with coral below it
  const D = seeded(91), yard = stoneYard(maps, SKY, wetStone), tufts = [], pick = (l) => l[(D() * l.length) | 0], HUES = ['#ff8a3c', '#f0608c', '#a070e0', '#f4b050', '#ff7a66', '#3cc0b0', '#d850a0'];
  const stone = (x, z, s, dy = 0, y = Math.max(groundHeight(x, z), -0.5) + dy) => { const k = [s * (0.95 + D() * 0.35), s * (0.75 + D() * 0.4), s]; yard.add(s > 0.34 && z > -18 && Math.abs(Math.round(x * 7)) % 5 < 3 ? 'crag' : 'stone', x, y, z, { s: k, c: pick(['#ffffff', '#f2e6d6', '#e2e0ea', '#fff0dc']) }); return y + k[1] * 0.7; };
  const tuft = (x, z, y, s, cell) => tufts.push({ kind: 'clump', x, z, y, s, cell });
  const table = (x, z, s, g = groundHeight(x, z)) => g < -0.42 && yard.add('table', x, Math.min(g + s * (0.25 + D() * 0.3), -0.22 - s * 0.3), z, { s: [s * (1 + D() * 0.4), s * (0.6 + D() * 0.5), s], c: new THREE.Color(pick(HUES)).lerp(new THREE.Color('#ffffff'), 0.45) });
  const grow = (x, z, y, k = 1) => { if (D() < 0.33) yard.add('weed', x, y, z, { s: (0.35 + D() * 0.4) * k, c: pick(['#7fc05a', '#b4c84a', '#c07ab0', '#5fc0a0']) }); else yard.add('stag', x, y, z, { s: (0.22 + D() * 0.22) * k, c: pick(HUES) }); };
  for (let x = GAP[0] - 0.3; x < GAP[1] + 1; x += 0.55 + D() * 1.1) stone(x, -20.5 + (D() - 0.5) * 0.5, 0.18 + D() * D() * 0.4, -0.08);          // the lip
  for (const [x, z, s] of [[-2.1, -20.2, 0.75], [-1.3, -19.8, 0.45], [-3.1, -19.5, 0.4], [-15.7, -19.6, 0.95], [-16.6, -18.6, 0.8], [9, -20.2, 1.1], [10.4, -19.4, 0.8], [8.1, -19.6, 0.5]]) { const top = stone(x, z, s); tuft(x + 0.2, z - 0.1, top - 0.12, 0.55, pick([0, 6, 8])); } // where wall and lip end
  for (const [x, z, r, h] of ISLES) {
    for (let i = 0; i < 11; i++) { const a = i * 0.58 + D() * 0.3, q = r * (0.80 + D() * 0.22), s = r * (0.34 + D() * 0.24), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q, top = stone(X, Z, s, 0, h * 0.25 - s * 0.45); if (i % 2) tuft(X + Math.cos(a) * s * 0.3, Z + Math.sin(a) * s * 0.3, top - 0.16, 0.35 + D() * 0.25, pick([0, 2, 6, 8])); }
    for (let i = 0; i < 6 + r * 5; i++) { const a = i * 6.28 / (6 + r * 5) + D() * 0.3, q = r * (1.0 + D() * 0.75), s = r * (0.18 + D() * 0.26), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q, y = groundHeight(X, Z) + s * 0.25, top = Math.min(stone(X, Z, s, 0, Math.min(y, -0.35 - s)), -0.4); // broken blocks step down to the reef, coral on them
      for (let k = 0; k < (r > 1 ? 4 : 2); k++) grow(X + (D() - 0.5) * s * 1.3, Z + (D() - 0.5) * s * 1.3, top - 0.12, Math.min(1, -top / 0.5)); }
  }
  for (const [u, top, s] of [[0.9, 0.62, 1.15], [2.2, 1.14, 1.35], [3.75, JUMP.top, 1.4]]) yard.add('slab', JUMP.x + JUMP.dx * u, top - 0.55 * 1.75, JUMP.z + JUMP.dz * u, { s: [s, 1.75, s * 0.95], turn: u * 1.3, tilt: 0, c: '#fff0dc' });
  for (const [u, v, y] of [[0.4, 1.25, 0.1], [1.6, -1.35, -0.2], [2.9, 1.5, -0.35], [4.3, -1.5, -0.5], [5.0, 0.9, -0.7]]) stone(JUMP.x + JUMP.dx * u + JUMP.dz * v, JUMP.z + JUMP.dz * u - JUMP.dx * v, 0.45 + D() * 0.25, 0, y);
  const edge = [...steps(-19, 16, 0.8).map((z) => [left(z), z, -1]), ...steps(-13, 16, 1.1).map((z) => [right(z), z, 1]), ...steps(-9, 20, 1.2).map((x) => [x, south(x), 0]), ...steps(10, 21, 0.9).map((x) => [x, north(x), 0])];
  for (const [x, z, side] of edge) {
    if ((side > 0 && Math.abs(z - 2) < 6 && D() < 0.75) || (side < 0 && z > 1) || (side > 0 && Math.abs(z - HOUSE.z) < 1.8)) continue; const n = D() < 0.4 ? 4 : 1;
    for (let i = 0; i < n; i++) { const X = x + (D() - 0.5) * 1.1, Z = z + (D() - 0.5) * 1.1, s = i ? 0.12 + D() * 0.2 : 0.20 + D() ** 2 * 0.75, top = stone(X, Z, s, -s * 0.1); if (s > 0.3 && D() < 0.6) tuft(X + (D() - 0.5) * s, Z + 0.15, top - 0.14, 0.4 + D() * 0.3, pick([4, 6, 7, 8])); }
    if (D() < 0.55) for (let i = 0; i < 2; i++) { const X = x + (D() - 0.5) * 1.4, Z = z + (D() - 0.5) * 1.4, y = groundHeight(X, Z); if (y > -0.45 && y < 0.2) tuft(X, Z, y - 0.04, 0.6 + D() * 0.6, D() < 0.6 ? 7 : 4); } // reeds with their feet in the water
  }
  for (let i = 0; i < 88; i++) { const e = 0.9 + D() * 5, side = i % 6, z = side < 3 ? 9 - D() * 24 : side === 5 ? south(-6 + D() * 24) - e : -11 + D() * 24, x = side < 3 ? left(z) + e : side === 5 ? -6 + D() * 24 : right(z) - e, y = groundHeight(x, z); if (y > -0.42 || inland(x, z) > -0.6 || Math.hypot(x + 6, z - 1) < 2.4) continue; // gardens on the ledges
    const s = 0.10 + D() * D() * 0.4; if (i % 3 === 1) table(x, z, s * 1.2); else if (i % 3) stone(x, z, s, 0, Math.min(y + s * 0.2, -0.32 - s)); for (let k = 0; k < 2; k++) { const X = x + (D() - 0.5) * 0.9, Z = z + (D() - 0.5) * 0.9, g = groundHeight(X, Z); if (g < -0.42) grow(X, Z, g - 0.04, Math.min(1, -g / 0.8)); } }
  for (let i = 0; i < 40; i++) { const z = 5.5 - D() ** 1.4 * 15, x = left(z) + 1.0 + D() ** 1.3 * 8.5, y = groundHeight(x, z), s = 0.14 + D() * D() * 0.42; if (y > -0.48 || (Math.hypot(x + 6, z - 1) < 2.4)) continue; // the coral garden where the swim starts: a head, tables beside it, branches between
    stone(x, z, s, 0, Math.min(y + s * 0.1, -0.24 - s)); for (let k = 0; k < 2; k++) { const a = D() * 6.28, q = s + 0.12 + D() * 0.3; table(x + Math.cos(a) * q, z + Math.sin(a) * q, 0.12 + D() * D() * 0.36); }
    if (i % 2) { const X = x + (D() - 0.5) * (s + 0.5) * 2, Z = z + (D() - 0.5) * (s + 0.5) * 2, g = groundHeight(X, Z); if (g < -0.45) grow(X, Z, g - 0.04, Math.min(1, -g / 0.8)); } }
  for (let i = 0; i < 76; i++) { const near = i < 30, z = near ? 1.5 + D() * 6 : -12 + D() * 27, x = near ? left(z) - 1.1 + D() * 1.7 : i % 2 ? left(z) + 0.4 - D() * 0.9 : right(z) - 0.4 + D() * 1.6, s = 0.05 + D() * D() * 0.13; yard.add('stone', x, groundHeight(x, z), z, { s: [s * 1.25, s * 0.8, s], c: new THREE.Color(2.1, 1.9, 1.65).multiplyScalar(0.75 + D() * 0.4) }); } // cobbles on the beaches
  for (const [a, b, rows] of [[11.2, 12.2, 4], [12.2, 13.3, 2]]) for (let k = -1; k < rows; k++) { const y = (k + 0.5) * 0.36, m = k % 2 ? 0.42 : 0.6; for (const [u, v] of [[a, a + (b - a) * m], [a + (b - a) * m, b]]) yard.add('step', WALL.x + (u + v) / 2, y, WALL.z - 0.32, { s: [0.28, 0.19, (v - u) / 2 - 0.005], turn: Math.PI / 2 + (D() - 0.5) * 0.05, tilt: 0, c: new THREE.Color(pick(['#efe6d6', '#fff4e2', '#ddd6cc'])).multiplyScalar(1.55) }); } // the wall steps down to the lip in blocks
  for (let k = 0; k < 5; k++) { let v = -1.25; const cut = [[0.98, 0.50, 1.00], [0.60, 0.84, 0.42, 0.62], [1.16, 1.32], [0.46, 1.10, 0.90], [0.84, 0.60, 1.02]][k]; for (const w of cut) { const high = 0.17 + D() * 0.06; yard.add('step', HOUSE.x - 3.45 - k * 0.32 + (D() - 0.5) * 0.13, 1.29 - k * 0.28 - high + (D() - 0.5) * 0.05, HOUSE.z + v + w / 2, { s: [0.23 + D() * 0.06, high, w / 2 - 0.004 - D() * 0.02], turn: (D() - 0.5) * 0.16, tilt: (D() - 0.5) * 0.09, c: new THREE.Color(pick(['#ffffff', '#ffeccc', '#dfe2ea', '#f4dcb8', '#c9c6c4'])).multiplyScalar(2.1 + D() * 0.35) }); v += w; } for (const e of [-1, 1]) if (k < 4) tuft(HOUSE.x - 3.5 - k * 0.36, HOUSE.z + e * (1.42 + D() * 0.25), Math.max(groundHeight(HOUSE.x - 3.5 - k * 0.36, HOUSE.z + e * 1.5), -0.1) - 0.05, 0.55 + D() * 0.4, pick([0, 1, 4, 6, 7])); } // plants on both sides; the boathouse steps: courses of broken blocks, no two alike, in place of the white boxes of the model
  const G = seeded(137), garden = []; for (const [x, z, s] of [[-13.6, -22.4, 1.15], [-11.2, -23.6, 1.4], [-8.7, -22.1, 0.9], [-8.7, -24.6, 1.1], [-6.7, -21.8, 0.65], [-14.6, -25.8, 1.4], [-11.8, -27.3, 1.3], [-17.2, -23.6, 1.3], [-16.6, -28.6, 1.5]]) { for (const [u, v, k] of [[0, 0, 1], [0.95, 0.35, 0.5], [-0.75, 0.6, 0.36]]) { const X = x + u * s, Z = z + v * s, q = s * k; yard.add('crag', X, groundHeight(X, Z) - q * 0.12, Z, { s: [q * (1.1 + G() * 0.35), q * (0.85 + G() * 0.35), q], tilt: (G() - 0.5) * 0.3, c: new THREE.Color(1.75, 1.60, 1.36) }); } garden.push([x, z, s]); for (let k = 0; k < 4; k++) tuft(x + (G() - 0.5) * s * 1.1, z + (G() - 0.6) * s * 0.7, groundHeight(x, z) + s * (0.48 + G() * 0.08), 0.45 + G() * 0.3, k ? 6 : 8); } // the garden above the wall: broken rocks, each with two pieces that fell off it
  for (const [x, z, s, turn] of [[16.6, 23.4, 0.85, 0.4], [17.9, 23.0, 0.42, 1.9], [24.6, 25.6, 0.7, 2.6]]) yard.add('stone', x, groundHeight(x, z) + s * 0.1, z, { s: [s * 1.35, s * 0.8, s], turn, c: new THREE.Color(1.25, 1.12, 0.98) }); // beside the path on the south lawn
  { const Q = seeded(177); for (const [u, v, q] of [[0.3, -1.75, 0.42], [0.9, 1.7, 0.5], [1.9, -1.6, 0.62], [2.4, 1.75, 0.7], [3.6, -1.7, 0.5], [3.9, 1.6, 0.42], [-0.1, 1.45, 0.42], [-0.35, -1.2, 0.36], [0.35, 1.5, 0.5]]) { const x = SLIDE.x + v, z = SLIDE.z - u; yard.add('crag', x, Math.max(groundHeight(x, z), -0.4) + q * 0.05, z, { s: [q * (1 + Q() * 0.4), q * (0.8 + Q() * 0.4), q], tilt: (Q() - 0.5) * 0.3, c: new THREE.Color(1.5, 1.38, 1.2) }); }
    for (const [u, e] of [[0.05, 1.05], [0.75, 1.0]]) yard.add('slab', SLIDE.x + (Q() - 0.5) * 0.2, slideTop(u) + 0.02 - 0.55 * 1.2, SLIDE.z - u, { s: [e * 1.25, 1.2, e * 0.8], turn: Q() * 0.5, tilt: 0, c: '#fff0dc' });
    for (const [x, z, q] of BEDS) for (let i = 0; i < 11; i++) { const a = i * 0.571 + Q() * 0.3, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q * 0.85, k = 0.15 + Q() * 0.13; yard.add('crag', X, groundHeight(X, Z) + k * 0.2, Z, { s: [k * 1.4, k * 0.9, k], turn: Q() * 6, tilt: (Q() - 0.5) * 0.4, c: new THREE.Color(1.6, 1.46, 1.25) }); } } // blocks at the foot of the slide, steps up its back; rings of stones round the flower islands
  const reefTick = yard.finish(scene);
  placeProps(scene, (add) => {
    const warm = new THREE.Color(1.45, 1.35, 1.2);
    for (const [x, z, a, tilt] of BOATS) add('boat', x, Math.max(groundHeight(x, z), -0.12) + 0.14, z, { turn: a, tilt, c: warm, big: true });
  });
  placeProps(scene, (add) => add('house', HOUSE.x, 0, HOUSE.z, { c: new THREE.Color(1.9, 1.75, 1.5), big: true }), 'boathouse');
  const play = beach(scene);
  placeProps(scene, (add) => { const W = seeded(163), put = (x, z, turn, long) => { const a = groundHeight(x, z), b = groundHeight(x + Math.cos(turn) * long, z - Math.sin(turn) * long); add(W() < 0.5 ? 'wall0' : 'wall1', x, Math.min(a, b) - 0.12, z, { turn, s: [long / 8, 0.46 + W() * 0.05, 1.7], c: new THREE.Color(1.9, 1.6, 1.25) }); };
    for (const e of [-1, 1]) for (let k = 0; k < 4; k++) { const q = (r) => [lane(27.5) + e * r * 0.96, 27.5 - e * r * 0.28 + 0.010 * r * r]; const [a, b] = q(1.7 + k * 4), [c, d] = q(1.7 + (k + 1) * 4); if (e > 0) put(a, b, Math.atan2(b - d, c - a), Math.hypot(c - a, d - b) + 0.1); else put(c, d, Math.atan2(d - b, a - c), Math.hypot(c - a, d - b) + 0.1); } }); // a low field wall on both sides of the gate
  banners(scene, time);
  // woods: dark crowns that frame the pool, bushes under them, tree lines closing every horizon but the valley
  TALL.push([-13.5, -3.6, 7.5], [-19, -10.5, 10.5], [-21, -5, 9], [-20, -17, 8], [-17, 6, 8.5], [-22, 13, 9], [-14.5, -29, 10], [-23, -27, 11], [-8.5, -35, 8], [12, -25.5, 9], [16.5, -21.5, 9.5], [22, -19, 9], [27.5, -15, 9.5], [30, 1.5, 9], [25, 28, 9], [12.5, 28, 8.5], [-7, 28.5, 9], [-18, 25, 8]);
  const crowns = TALL.map(([x, z, h]) => ({ p: at(x, z, -0.1), h, turn: (R() - 0.5) * 1.6, k: 1.1 + R() * 0.3, kind: x > -21 && x < 30 && z > -20 ? [0, 1, 2, 0, 3][(R() * 5) | 0] : x === 30 ? 3 : undefined })); // k: in full sun; no spruce where the dogs walk, its skirt fills the lens
  for (let k = 0; k < 6; k++) nearTrees(scene, crowns.filter(({ p }) => !(p.z > 20 && glade(p)) && Math.floor((Math.atan2(p.x - 2, -p.z) / Math.PI + 1) * 3) % 6 === k), false, true); // in wedges round the pool, so those out of view and out of the sun's box are skipped
  const vale = ({ x, z }) => { const a = Math.atan2(x - 12, z - 12); return Math.hypot(x - 12, z - 12) > 14 && a > 0.10 && a < 1.75; }; // the side where the valley shows, seen from the lawn
  nearTrees(scene, [[36.5, 15, 8.4, 1], [41, 7, 9.2, 3], [38.5, 23.5, 7.6, 0]].map(([x, z, h, kind], i) => ({ p: at(x, z, -0.1), h, turn: i * 0.9, k: 1.4, kind })), false, true); // three single trees where a wall of leaves stood
  const line = (ax, az, bx, bz, runs, o) => { for (let k = 0; k < runs; k++) { const p = (q) => at(lerp(ax, bx, q / runs), lerp(az, bz, q / runs), -0.3); mixedTreeline(scene, p(k), p(k + 1), { r: R, open: true, hole: (q) => (vale(q) || (q.x > 25 && q.y > groundHeight(q.x, q.z))) && (R(), R(), true), ...o }); } }; // (none hangs in the air where the land falls away; the rolls of a tree left out are taken, so the others stay where they were)
  line(-56, -42, -16, -42, 2, { n: 14, h: [5, 8], depth: 5 }); line(-46, -39, -16, -40, 2, { n: 14, h: [1.8, 3], depth: 2, bush: true });
  line(18, -34, 50, -30, 2, { n: 12, h: [6, 9], depth: 5 }); line(15, -28, 40, -24, 2, { n: 12, h: [2, 3.8], depth: 3, bush: true });
  line(39, -34, 39, -14, 1, { n: 14, h: [11, 16], depth: 5 }); line(36, -13, 36, 3, 1, { n: 9, h: [4, 7], depth: 4 }); line(43, -14, 43, 16, 2, { n: 9, h: [9, 13], depth: 5 }); line(37, 4, 38, 22, 1, { n: 12, h: [8, 14], depth: 5 }); line(38, 22, 38, 40, 1, { n: 11, h: [6, 9], depth: 5 }); line(33, -24, 33, 28, 3, { n: 12, h: [2, 4], depth: 3, bush: true });
  line(-34, -40, -34, -14, 1, { n: 15, h: [9, 14], depth: 5 }); line(-35, -14, -33, 10, 1, { n: 13, h: [6, 9], depth: 5 }); line(-34, 10, -34, 38, 1, { n: 15, h: [9, 15], depth: 5 }); line(-28, -36, -27, 28, 3, { n: 14, h: [2, 4], depth: 3, bush: true });
  line(-40, 33, -14, 33, 1, { n: 15, h: [7, 11], depth: 5 }); line(-14, 34, 10, 34, 1, { n: 13, h: [4, 6.5], depth: 4, lit: 1.15 }); line(-16, 40, 14, 40, 1, { n: 11, h: [8, 11], depth: 4 }); line(10, 33, 42, 33, 1, { n: 16, h: [6, 10], depth: 5, lit: 1.1 }); line(-32, 28, 38, 28, 3, { n: 14, h: [2, 4], depth: 3, bush: true });
  for (const [ax, az, bx, bz] of [[-3.6, -21.4, -10, -33], [9.8, -21.4, 17, -33]]) for (const k of ax < 0 ? [] : [0, 1]) line(ax + (bx > 0 ? -k : k) * 1.2, az, bx + (bx > 0 ? -k : k) * 3.2, bz, 3, { n: 5, h: [1.4 + k * 0.4, 2.4 + k], depth: 1, bush: true });
  line(-6, -33, -11, -44, 1, { n: 9, h: [1.8, 3.2], depth: 2, bush: true }); line(-10, -35, -18, -45, 1, { n: 9, h: [2, 3.6], depth: 2, bush: true }); // the hill's far side, seen from the deck
  line(-34, 30.5, 42, 30.5, 3, { n: 13, h: [3.5, 6], depth: 1.5, bush: true }); line(41, -30, 41, 32, 2, { n: 14, h: [4, 7], depth: 1.5, bush: true }); // no sea between the trunks
  line(11, -21.6, 22, -33, 3, { n: 6, h: [1.6, 2.8], depth: 1.5, bush: true }); line(-15.6, -19.9, -21, -18.4, 2, { n: 5, h: [1.3, 2], depth: 0.6, bush: true }); // the slope beyond the lip, and the wall's left end
  const E = seeded(151); for (const [ax, az, bx, bz, n, lo, hi] of [[4, 29.5, 13, 31.5, 9, 1.0, 2.2], [26, 31, 36, 28.5, 10, 1.0, 2.4]]) mixedTreeline(scene, at(ax, az, -0.2), at(bx, bz, -0.2), { n, h: [lo, hi], depth: 2.6, bush: true, open: true, lit: 1.15, r: E }); // bushes in two groups on the south lawn
  const wide = { lift: 5.5, bow: [0.04, -0.5] }; vista(scene, { coast: true, turn: 0.33, glint: 0.5, ...wide }); farmland(scene, { x: 12, y: 4.6, z: 12, face: 30, ...wide });

  // flowers
  const sand = new THREE.Color('#f1ddb2'), meadow = new THREE.Color('#5fa03a'), tone = (x, z) => sand.clone().lerp(meadow, meadowAt(x, z));
  const short = (x, z) => 0.42 + 0.58 * sm(Math.hypot(x - 21, z - 18.5), 4, 6); // the lens stands in this corner when the dog turns back to the pool
  const plant = (z0, z1, counts, spot, extra, floor = 0.06, full = 26, middle = false) => plantMeadow(scene, { middle, z0, z1, counts, ground: groundHeight, tone, floor, r: R, extra, rootShade: true, wild: true, own: true, full, where: (kind, z, r) => { const p = spot(kind, z, r), q = p && (kind === 'clump' ? drifts(p[0], p[1] ?? z, r) : beds(kind, p[0], p[1] ?? z, r)); return q && { x: p[0], z: p[1] ?? z, s: q.s * (p[2] || 1), cell: q.cell, hue: q.hue, lit: p[3] }; } });
  const sprouts = scene.children.length; { const top = new Map(tufts.map((q) => [q.x + ' ' + q.z, q.y])); plantMeadow(scene, { z0: -21, z1: 19, counts: { clump: 0 }, ground: (x, z) => top.get(x + ' ' + z) ?? -0.2, tone, floor: -9, r: D, extra: tufts, middle: true, full: 22, wild: true, rootShade: true, where: () => null }); } for (const o of scene.children.slice(sprouts)) o.traverse((q) => q.layers.set(1)); // not in the mirror; small plants in the stones, reeds along the edge
  const cam = (deep, side, kind, s, turn) => ({ kind, s, turn, x: -6 + side, z: 8.4 - deep, cell: [0, 1, 2, 3, 5][(R() * 5) | 0] }); // metres from the start camera
  plant(-20, 16, { clump: 400, daisy: 24, cosmos: 64, hibiscus: 7, sunflower: 7, leafy: 12 }, (kind, z, r) => { const d = 0.35 + r() ** 1.5 * 13; return kind === 'sunflower' && d < 2 ? null : [left(z) - d, z, 1, 0.45 * sm(d, 2, 5)]; }, [
    cam(2.9, -1.25, 'hibiscus', 0.8), cam(3.5, -1.45, 'hibiscus', 0.95), cam(4.3, -1.8, 'hibiscus', 1), cam(5.6, -2.35, 'sunflower', 0.8, 0.4), cam(6.4, -2.8, 'sunflower', 0.95, 0.7), cam(7.6, -3.3, 'sunflower', 0.85, 0.2), cam(3.2, -1.2, 'daisy', 1.2), cam(4.0, -1.55, 'cosmos', 1.1),
    ...Array.from({ length: 40 }, () => { const deep = 2.6 + R() * 4; return cam(deep, -0.36 * deep - R() * 1.3, R() < 0.6 ? 'clump' : R() < 0.5 ? 'daisy' : 'cosmos', 0.6 + R() * 0.4); }),
    ...Array.from({ length: 44 }, (_, i) => { const a = R() * 6.28, q = Math.sqrt(R()) * 0.8; return { kind: ['clump', 'cosmos', 'clump', 'daisy'][i % 4], s: 0.5 + R() * 0.35, x: ISLES[1][0] + Math.cos(a) * q, z: ISLES[1][1] + Math.sin(a) * q, cell: [0, 1, 2, 3, 5, 6][(R() * 6) | 0] }; })], 0.06, 13);
  plant(-14, 27, { clump: 420, leafy: 14, cosmos: 24, daisy: 16 }, (kind, z, r) => { const x = z > 12 ? -14 - r() * 18 : left(z) - 12 - r() * 9; return z > 12 && inland(x, z) < 0.5 ? null : [x, z, 1.25, 0.4]; }, undefined, 0.06, 13); // behind the bank, up to the woods
  plant(-12, -7, { clump: 170, daisy: 14, cosmos: 40, leafy: 2 }, (k, _, r) => { const a = r() * 6.28, q = Math.sqrt(r()) * 1.75; return [ISLES[0][0] + Math.cos(a) * q, ISLES[0][1] + Math.sin(a) * q, 0.9, 0.2]; }, undefined, 0.06, 18);
  plant(-36, -20.4, { clump: 680 }, (kind, z, r) => { const west = r() < 0.72, x = west ? -26 + r() * 23 : 9 + r() * 18; return garden.some(([a, b, s]) => Math.hypot(x - a, (z - b) * 1.2) < s * 1.1) ? null : [x, z, west ? 1 : 1.45, west ? 0.35 : 0]; }, garden.flatMap(([a, b, s], i) => Array.from({ length: 26 }, () => { const w = G() * 6.28, q = s * (1.05 + G() * 0.9); return { kind: 'clump', cell: [2, 3, 1, 5, 2, 1, 3, 2, 5][i], x: a + Math.cos(w) * q * 1.3, z: b + Math.sin(w) * q, s: 0.7 + G() * 0.5 }; })), 0.06, 28);
  plant(-36, -20.9, { clump: 600 }, (kind, z, r) => { const back = -20.35 - z, k = back * 0.7 * r(); if (back < 0.4) return null; return [r() < 0.35 ? GAP[0] - 0.6 - k : GAP[1] + 0.2 + k * 1.5 + r() * 4.5, z, 1.4]; }, undefined, -99, 28); // down the flanks of the opening
  plant(-20, 20, { clump: 480, daisy: 30, cosmos: 30, hibiscus: 3, sunflower: 5, leafy: 8 }, (kind, z, r) => { const d = 0.5 + r() ** 1.3 * 12, x = right(z) + d; return meadowAt(x, z) < 0.6 || taken(x, z) || (x < HOUSE.x + 7 && Math.abs(z - HOUSE.z) < 4.6) ? null : [x, z, short(x, z), 0.35]; }, undefined, 0.06, 15);
  plant(-20.4, -13, { clump: 420, leafy: 10, cosmos: 30, daisy: 30 }, (kind, z, r) => { const x = 9.5 + r() * 12; return inland(x, z) > 0.3 ? [x, z] : null; });
  plant(15, 27, { clump: 1040, daisy: 30, cosmos: 110, hibiscus: 9, sunflower: 4, leafy: 8 }, (kind, z, r) => { const x = -14 + r() * 38, [u, v] = onJump(x, z); return (u > -1.5 && Math.abs(v) < 1.3) || trod(x, z) || taken(x, z) ? null : [x, z, 1.2 * short(x, z), 0.65]; }, 
    [[0.4, 20.4, 'cosmos', 3], [3.2, 19.3, 'clump', 1], [-3.6, 20.2, 'clump', 6], [6.2, 20.6, 'daisy', 2], [-1.6, 18.9, 'daisy', 5], [12.6, 20.4, 'cosmos', 0]].flatMap(([a, b, kind, cell]) => Array.from({ length: 24 }, () => { const w = D() * 6.28, q = Math.sqrt(D()) * 1.25; return { kind, cell, x: a + Math.cos(w) * q * 1.5, z: b + Math.sin(w) * q, s: 0.6 + D() * 0.45 }; })), 0.06, 20); // the south bank: six patches of one flower each where the lawn was bare
  plant(18, 36, { clump: 0, daisy: 0, cosmos: 0 }, () => null, [[20.5, 25.5, 2.4, 'clump', 1], [25.5, 22.2, 2.0, 'clump', 3], [29.5, 26.5, 2.6, 'clump', 0], [15, 27.5, 2.4, 'clump', 5], [22.5, 30.5, 2.6, 'clump', 2], [9, 25.5, 2.2, 'clump', 3], [27, 24, 1.8, 'cosmos', 1], [18.5, 27.5, 1.6, 'daisy', 2]]
    .flatMap(([a, b, q, kind, cell], i) => Array.from({ length: kind === 'clump' ? 46 : 18 }, () => { const w = E() * 6.28, k = Math.sqrt(E()) * q; return { kind, cell: E() < 0.14 ? 6 : cell, x: a + Math.cos(w) * k * 1.5, z: b + Math.sin(w) * k * 0.8, s: 0.75 + E() * 0.5, lit: 0.55, hue: [0.2, 0.7, 0.5, 0.9, 0.3, 0.75, 0, 0][i] }; })).filter(({ x, z }) => !trod(x, z)).concat(BEDS.flatMap(([x, z, q], i) => Array.from({ length: 54 }, (_, k) => { const w = E() * 6.28, e = Math.sqrt(E()), kind = k % 3 ? 'clump' : k % 2 ? 'cosmos' : 'daisy'; return { kind, cell: [1, 3, 5, 0, 2][k % 7 ? i : (i + 2) % 5], x: x + Math.cos(w) * e * q * 0.86, z: z + Math.sin(w) * e * q * 0.72, s: 0.95 - 0.4 * e + E() * 0.25, lit: 0.6, hue: [0.9, 0.7, 0.2, 0.5, 0.3][i] }; }))), 0.06, 22, true); // drifts of one flower each on the lawn beyond, on both sides of the path

  scene.traverse((o) => o.isDirectionalLight && o.shadow.mapSize.set(1024, 1024)); // half of the shadow lies under water
  const toys = floats(scene);
  let dry = true, seen = null; // boats and boathouse arrive one after the other
  return (t, dt, dogs, splash, camera) => { time.value = t; reefTick(camera); { const p = dogs[0].group.position, k = 1.1 / (Math.hypot(p.x - camera.position.x, p.z - camera.position.z) || 1); maps.uCalm.value.set(p.x + (p.x - camera.position.x) * k, p.z + (p.z - camera.position.z) * k); } if (dry) scene.traverse((b) => { if (b.name !== 'props' || b === seen) return; if (seen) dry = false; seen = b; wetStone(b.material);
    const P = b.geometry.attributes.position; if (b.material.map.source.data?.src?.includes('boathouse')) { for (let i = 0; i < P.count; i++) if (P.getX(i) < -3.26 && P.getY(i) < 1.31 && Math.abs(P.getZ(i)) < 1.16) P.setXYZ(i, -3.45, 0.9, 0); P.needsUpdate = true; } }); toys(t, dt, dogs, splash); play(t, dt, dogs, camera); };
}

/** Stone shines where the water has just been: dark, with the sky and small suns in it. */
function wetStone(mat) {
  const base = mat.onBeforeCompile; mat.needsUpdate = true;
  mat.onBeforeCompile = (sh, r) => {
    base(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float wet = smoothstep(0.34, 0.10, wY)*smoothstep(-0.10, 0.0, wY); if (wet > 0.) { vec3 v = normalize(vViewPosition), n = normalize(normal + (diffuseColor.rgb - 0.35)*0.5), E = inverseTransformDirection(reflect(-v, n), viewMatrix);
        diffuseColor.rgb *= 1. - 0.45*wet; totalEmissiveRadiance += wet*(${SKY}*step(0., E.y)*(0.06 + 0.80*pow(1. - max(dot(n, v), 0.), 3.)) + vec3(1.6, 1.5, 1.3)*pow(max(dot(E, SUN_DIR), 0.), 60.)); } }`).replaceAll('SUN_DIR', `vec3(${new THREE.Vector3(...SUN.offset).normalize().toArray().map((q) => q.toFixed(3))})`);
  };
}

/** Things to use: a towel dries the dog that stands on it, the cool box opens to a guest, the rope over the water swings when a dog swims into it; the slide is in footing(), the gate stands where the lane leaves the lawn. */
function beach(scene) {
  const M = new THREE.Matrix4(), T = new THREE.Matrix4(), E = new THREE.Euler(), E1 = new THREE.Vector3(), H = new THREE.Vector3(MAST[0], groundHeight(...MAST) - 0.1, MAST[1]), tip = H.clone().add(new THREE.Vector3(2.94, 3.66, 0)), long = (tip.y - 0.22) / 3.28, c = new THREE.Color(1.5, 1.42, 1.3);
  let lid = null, rope = null, shade = null, open = 0, shown = true; const a = [0.10, 0.04], v = [0, 0], g = groundHeight(COOLER[0], COOLER[1]) - 0.02;
  const hang = () => { M.makeRotationFromEuler(E.set(a[1], 0, a[0])).setPosition(tip).scale(new THREE.Vector3(1, long, 1)); rope(M); };
  const shut = () => { M.makeRotationY(COOLER[2]).setPosition(COOLER[0], g, COOLER[1]).multiply(T.makeRotationX(-1.9 * open).setPosition(0, 0.40, -0.20)); lid(M); };
  placeProps(scene, (add) => {
    TOWELS.forEach(([x, z, turn], i) => add(`towel${i}`, x, groundHeight(x, z) + 0.045, z, { turn: Math.PI / 2 + turn, tilt: -Math.atan((groundHeight(x + 0.8, z) - groundHeight(x - 0.8, z)) / 1.6), roll: 0, big: true, c }));
    add('parasol', PARASOL[0], groundHeight(...PARASOL), PARASOL[1], { turn: 2.4, big: true, c, live: (set) => { shade = set; } }); add('cooler', COOLER[0], g, COOLER[1], { turn: COOLER[2], big: true, c });
    add('mast', H.x, H.y, H.z, { big: true, c }); add('slide', SLIDE.x, SLIDE.y, SLIDE.z, { big: true, c: new THREE.Color(1.22, 1.15, 1.04) }); add('gate', lane(27.5), groundHeight(lane(27.5), 27.5), 27.5, { turn: -0.28, big: true, c });
    add('lid', 0, 0, 0, { big: true, c, live: (set) => { lid = set; shut(); } }); add('rope', 0, 0, 0, { big: true, c, live: (set) => { rope = set; hang(); } });
  }, 'beach');
  return (t, dt, dogs, camera) => {
    const far = Math.hypot(camera.position.x - PARASOL[0], camera.position.z - PARASOL[1]) > 2; if (shade && far !== shown) { shown = far; shade(M.makeRotationY(2.4).scale(E1.setScalar(far ? 1 : 0)).setPosition(PARASOL[0], groundHeight(...PARASOL), PARASOL[1])); } // gone whole while the lens is under it, not cut in half
    for (const d of dogs) { const p = d.group.position; if (d.wet > 0.02 && TOWELS.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 0.9)) d.wetten(-dt * 0.6); }
    if (!rope) return;
    const p = dogs[0].group.position, goal = Math.hypot(p.x - COOLER[0], p.z - COOLER[1]) < 2.2 ? 1 : 0; if (Math.abs(goal - open) > 0.002) { open += (goal - open) * (1 - Math.exp(-dt * 6)); shut(); }
    const L = 3.1 * long, bx = tip.x + Math.sin(a[0]) * L, bz = tip.z - Math.sin(a[1]) * L;
    for (const d of dogs) { const dx = bx - d.group.position.x, dz = bz - d.group.position.z, r = Math.hypot(dx, dz) || 1; if (r < 0.65) { v[0] += dx / r * (0.65 - r) * 24 * dt; v[1] -= dz / r * (0.65 - r) * 24 * dt; } }
    for (const i of [0, 1]) { v[i] += (-9.8 / L * Math.sin(a[i]) - v[i] * 0.25 + 0.08 * Math.sin(t * 1.7 + i * 2)) * dt; a[i] = THREE.MathUtils.clamp(a[i] + v[i] * dt, -0.9, 0.9); } hang();
  };
}

/** Two painted cloths between poles, seen across the pool: JUMP at the jumping stone, WOOF on the beach. */
function banners(scene, time) {
  const cv = Object.assign(document.createElement('canvas'), { width: 1024, height: 512 }), g = cv.getContext('2d'); g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 200px "Arial Black", Impact, sans-serif';
  [['JUMP!', '#18b6c8', '#0b5fae'], ['WOOF', '#ffb02e', '#e8386e']].forEach(([word, a, b], i) => {
    const y = i * 256, f = g.createLinearGradient(0, y + 40, 0, y + 210); f.addColorStop(0, a); f.addColorStop(1, b); g.fillStyle = '#fff6e2'; g.fillRect(0, y, 1024, 256);
    for (let k = 0; k < 16; k++) { g.fillStyle = k % 2 ? '#fff6e2' : '#ef4b4b'; g.fillRect(k * 64, y, 64, 26); g.fillRect(k * 64, y + 230, 64, 26); }
    for (const [w, c] of [[34, '#ffffff'], [20, '#3a1746']]) { g.lineWidth = w; g.strokeStyle = c; g.strokeText(word, 512, y + 134, 880); } g.fillStyle = f; g.fillText(word, 512, y + 134, 880); });
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const cloths = [], poles = [], put = (x, z, face, w, top, i) => { // face = the way the letters look
    const h = w * 0.28, y = Math.max(groundHeight(x, z), 0), c = new THREE.PlaneGeometry(w, h, 40, 6), P = c.attributes.position, U = c.attributes.uv, ax = Math.cos(face), az = -Math.sin(face);
    const rod = (a, b, r, k = r) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(k, r, d.length(), 7); poles.push(g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)); };
    const paint = (g, col) => { const q = new THREE.Color(col), a = new Float32Array(g.attributes.position.count * 3); for (let k = 0; k < a.length; k += 3) a.set([q.r, q.g, q.b], k); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); };
    for (let k = 0; k < P.count; k++) { const q = P.getX(k) / w * 2, v = P.getY(k) / h + 0.5; P.setY(k, P.getY(k) - w * (0.075 * (1 - q * q) - 0.02 * q * q * (v - 0.5)) - (1 - v) * h * 0.05 * Math.cos(q * 9)); U.setY(k, (U.getY(k) + 1 - i) / 2); } cloths.push(c.rotateY(face).translate(x, y + top - h / 2, z));
    for (const e of [-1, 1]) {
      const at = (q, up, out = 0) => new THREE.Vector3(x + ax * q * e + Math.sin(face) * out, up, z + az * q * e + Math.cos(face) * out), b = groundHeight(x + ax * e * w * 0.56, z + az * e * w * 0.56), from = poles.length;
      rod(at(w * 0.565, b - 0.4), at(w * 0.555, y + top + 0.45), 0.13, 0.095); rod(at(w * 0.555, y + top + 0.45), at(w * 0.555, y + top + 0.60), 0.15, 0.06); for (let k = from; k < poles.length; k++) paint(poles[k], '#7d5636');
      const mid = poles.length; for (const v of [0, h]) { rod(at(w * 0.492, y + top - v), at(w * 0.558, y + top + 0.14 - v), 0.022); rod(at(w * 0.556, y + top + 0.06 - v), at(w * 0.556, y + top + 0.22 - v), 0.135); } // tied at the corners, with the rope wound round the pole
      for (const o of [-1, 1]) { const f = [x + ax * e * w * 0.80 + Math.sin(face) * o * 1.1, z + az * e * w * 0.80 + Math.cos(face) * o * 1.1]; rod(new THREE.Vector3(f[0], groundHeight(...f) - 0.05, f[1]), at(w * 0.555, y + top + 0.36), 0.02); } // guy ropes
      for (let k = mid; k < poles.length; k++) paint(poles[k], '#d9c49a'); } };
  put(-19.2, 12.4, 1.95, 3.7, 4.7, 0); /* beside the stone, high enough for the camera to pass below */ put(31, 7.8, -1.97, 5, 4.3, 1);
  const mat = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, emissiveMap: map, emissive: '#3c3c3c' }); // folds hang from the ties and run toward the middle; the wind rolls through them
  mat.onBeforeCompile = (sh) => { sh.uniforms.uTime = time; sh.vertexShader = 'uniform float uTime;\nfloat fold(vec2 q){ float e = min(q.x, 1. - q.x), v = fract(q.y*2.); return 0.075*sin(q.x*31. + (v - 0.5)*3.*sign(q.x - 0.5))*(0.35 + smoothstep(0.30, 0.02, e))*smoothstep(0., 0.05, e) + 0.30*smoothstep(0., 0.30, e)*(sin(uTime*1.9 - q.x*8. + v)*0.5 + 0.35*sin(uTime*3.1 - q.x*15. + v*2.) + 0.5)*(1.15 - 0.5*v); }\n' + sh.vertexShader
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat f0 = fold(uv); objectNormal = normalize(objectNormal - cross(vec3(0., 1., 0.), objectNormal)*(fold(uv + vec2(0.004, 0.)) - f0)/0.018 - vec3(0., 1., 0.)*(fold(uv + vec2(0., 0.01)) - f0)/0.026);')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal*fold(uv);'); };
  const clear = (m) => { const base = m.onBeforeCompile; m.onBeforeCompile = (sh) => { base(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nif (length(vViewPosition) < 3.9 + 0.6*fract(52.98*fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))))) discard; // melts away at the lens'); }; return m; };
  const cloth = new THREE.Mesh(mergeGeometries(cloths), clear(mat)); cloth.name = 'banner'; const wood = new THREE.Mesh(mergeGeometries(poles), clear(new THREE.MeshLambertMaterial({ vertexColors: true })));
  for (const m of [cloth, wood]) { m.castShadow = m.receiveShadow = true; scene.add(m); }
}

/** Two swim rings and a beach ball. A dog that bumps one sends it gliding; the shore and the lip send it back. */
function floats(scene) {
  const paintUp = (g, f) => { const P = g.attributes.position, c = new Float32Array(P.count * 3), col = new THREE.Color(); for (let i = 0; i < P.count; i++) { col.set(f(Math.atan2(P.getZ(i), P.getX(i)))); c.set([col.r, col.g, col.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
  const tube = (a, b) => paintUp(new THREE.TorusGeometry(0.42, 0.17, 12, 48).rotateX(Math.PI / 2), (q) => (Math.floor((q / 6.2832 + 0.5) * 8) % 2 ? a : b));
  const mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: '#8899aa', emissive: '#223040' });
  const list = [[tube('#ff4f5e', '#fff8ec'), -2.6, -3.4, 0.6, 0.06], [tube('#ffc21a', '#fff8ec'), 5.5, -4, 0.6, 0.06], [paintUp(new THREE.SphereGeometry(0.34, 24, 16), (q) => ['#ff5a5f', '#fff8ec', '#2fa8e0', '#fff8ec', '#ffd23f', '#fff8ec'][Math.floor((q / 6.2832 + 0.5) * 5.999)]), -8.2, -7.5, 0.36, 0.2]]
    .map(([g, x, z, r, y], i) => { const m = new THREE.Mesh(g, mat); m.castShadow = true; m.position.set(x, y, z); m.name = 'float'; scene.add(m); return { m, r, y, vx: 0, vz: 0, spin: 0, ball: i === 2 }; });
  return (t, dt, dogs, splash) => list.forEach((o, i) => {
    const p = o.m.position;
    for (const d of dogs) {
      const q = d.group.position, dx = p.x - q.x, dz = p.z - q.z, r = Math.hypot(dx, dz), reach = o.r + 0.45; if (r > reach || r < 1e-3) continue;
      const nx = dx / r, nz = dz / r, v = o.vx * nx + o.vz * nz; p.x += nx * (reach - r); p.z += nz * (reach - r);
      if (v < 1.2) { const k = 1.9 - v; o.vx += nx * k; o.vz += nz * k; o.spin += (nx * 0.7 - nz) * 1.6; splash(p.x - nx * o.r, p.z - nz * o.r); }
    }
    const nx = p.x + o.vx * dt, nz = p.z + o.vz * dt;
    if (groundHeight(nx, nz) > -0.45 || nz < -18.4) { // the slope turns it back toward deep water
      const e = 0.3, gx = groundHeight(p.x + e, p.z) - groundHeight(p.x - e, p.z), gz = groundHeight(p.x, p.z + e) - groundHeight(p.x, p.z - e) - (nz < -18.4 ? 1 : 0), g = Math.hypot(gx, gz) || 1, out = (o.vx * gx + o.vz * gz) / g;
      o.vx -= gx / g * (Math.max(out, 0) * 1.6 + dt); o.vz -= gz / g * (Math.max(out, 0) * 1.6 + dt); p.x -= gx / g * dt * 0.4; p.z -= gz / g * dt * 0.4;
    } else { p.x = nx; p.z = nz; }
    const slow = Math.exp(-dt * 0.7); o.vx = o.vx * slow + Math.sin(t * 0.23 + i * 2) * 0.02 * dt; o.vz = o.vz * slow + Math.cos(t * 0.19 + i) * 0.02 * dt; o.spin *= slow;
    p.y = o.y + Math.sin(t * 1.5 + i * 2) * 0.025; o.m.rotation.y += o.spin * dt;
    if (o.ball) { o.m.rotation.x += o.vz * dt / o.r; o.m.rotation.z = 0.5; } else { o.m.rotation.x = Math.sin(t * 1.2 + i) * 0.05; o.m.rotation.z = Math.cos(t * 1.4 + i) * 0.05; }
  });
}
const TALL = []; // trees with a crown: x, z, height
const SOLID = [[...PARASOL, 0.35], [COOLER[0], COOLER[1], 0.6], [...MAST, 0.6]]; // x, z, reach
/** True under a low crown or in the house, where leaves or boards would fill the lens. */
export const crowded = (x, z, k = 0.52) => TALL.some(([a, b, h]) => Math.hypot(x - a, z - b) < h * k) || (x > HOUSE.x - 1.5 && x < HOUSE.x + 6.9 && Math.abs(z - HOUSE.z) < 3.9);
export const LOW = BOATS.map(([x, z, q]) => [x, z, q, 2.4, 0.9, Math.max(groundHeight(x, z), -0.12) + 1.1]).concat([[...PARASOL, 0, 1.6, 1.6, groundHeight(...PARASOL) + 2.4]]); // what the lens looks past
export const canGo = (x, z) => !crowded(x, z) && !SOLID.some(([a, b, r]) => Math.hypot(x - a, z - b) < r) && !inHouse(x, z) && !BOATS.some(([a, b, q]) => { const u = (x - a) * Math.cos(q) - (z - b) * Math.sin(q), v = (x - a) * Math.sin(q) + (z - b) * Math.cos(q); return (u / 2.9) ** 2 + (v / 1.85) ** 2 < 1; }) && x > -20 && x < 31 && z < 25.5 && z > (x < GAP[1] + 1 ? -15.6 : -18) && groundHeight(x, z) < 3.2;
