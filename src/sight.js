// The player always sees the dog (summer look): whatever stands between the lens and the dog melts, and the lens keeps out of the hills.
import * as THREE from 'three';
import { WET } from './textures.js';

const dog = { value: new THREE.Vector4(0, 0, 0, 0) }, seen = { value: new THREE.Vector3(0, 0, -1) }, lens = { value: new THREE.Vector2(1, 1) }; // the dog's chest in the world, w = 1 once a level steers by it; the same from the lens; half the picture's width and height at 1 m
export const sightUniforms = (sh) => { sh.uniforms.uDog = dog; sh.uniforms.uDogV = seen; sh.uniforms.uLens = lens; sh.uniforms.uHemY = WET; };
const CROWN = /* glsl */`
  float crown(vec3 e, float root){ float z = -e.z, D = -uDogV.z; if (z > D + 2.4) return 0.; vec2 n = e.xy/(z*uLens); // a tree over that line opens the middle of the picture, as far as just behind the dog; its leaves stay as a frame
    return uDog.w*step(uDog.y, cameraPosition.y)*max(smoothstep(7., 5.5, root)*smoothstep(1.05, 0.70, abs(n.x))*smoothstep(1.05, 0.55, n.y)*smoothstep(D + 2.4, D + 0.8, z), smoothstep(2.4, 1.2, z)); }`;
export const SIGHT_VERT = /* glsl */`uniform vec4 uDog; uniform vec3 uDogV; uniform vec2 uLens; varying vec3 vSee; varying float vRoot_;
  float lane(vec2 p){ vec2 a = cameraPosition.xz, d = uDog.xz - a; return distance(p, a + d*clamp(dot(p - a, d)/max(dot(d, d), 0.01), 0., 0.88)); } // metres from the line between lens and dog, seen from above
  ${CROWN}
  float stoop(vec3 p, float tall){ vec2 a = cameraPosition.xz, d = uDog.xz - a; float k = clamp(dot(p.xz - a, d)/max(dot(d, d), 0.01), 0., 1.); // a plant right in that line stands only as high as the line passes over it
    return mix(1., clamp((mix(cameraPosition.y, uDog.y - 0.24, k) - p.y - 0.08)/tall, 0.15, 1.), uDog.w*smoothstep(0.95, 0.50, distance(p.xz, a + d*k))*smoothstep(1., 0.9, k)); }`;
export const SIGHT_FRAG = /* glsl */`uniform vec4 uDog; uniform vec3 uDogV; uniform vec2 uLens; uniform float uHemY; varying vec3 vSee; varying float vRoot_;
  float grain_(){ return fract(52.98*fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) + 0.004; }
  float cell_(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f*(3. - 2.*f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1,311.7))) + vec4(0., 127.1, 311.7, 438.8))*43758.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
  float leafy(vec2 p){ return 0.03 + 0.92*(0.65*cell_(p) + 0.35*cell_(p*2.7)); } // a painted tree opens leaf by leaf
  float tube(){ float k = vSee.z/min(uDogV.z, -0.5); if (k > 1.06) return 0.; float e = distance(vSee.xy, uDogV.xy*k); if (e > 0.26 + 0.44*k) return 0.; float y = cameraPosition.y + dot(vSee, viewMatrix[1].xyz) - uDog.y; return uDog.w*step(uDog.y, cameraPosition.y)*smoothstep(1.06, 1.0, k)*smoothstep(0.26 + 0.44*k, 0.14 + 0.36*k, e)*smoothstep(-0.34, -0.20, y); } // round the line from lens to dog; the ground under the paws stays
  ${CROWN}
  float stem(){ return uDog.w*step(uDog.y, cameraPosition.y)*max(smoothstep(1.4, 0.9, vRoot_), smoothstep(1.8, 0.9, -vSee.z)); } // a trunk goes whole or stays whole: no sawn ends
  float hem(){ if (cameraPosition.y + dot(vSee, viewMatrix[1].xyz) - uHemY > 1.2) return 0.; vec3 w = cameraPosition + (vec4(vSee, 0.)*viewMatrix).xyz; return smoothstep(0.75, 0.05, w.y - uHemY + 0.22*sin(w.x*3.1 + w.z*1.7) + 0.18*sin(w.z*6.3 - w.x*4.9)); } // low leaves end in a loose fringe over the water, not in a straight cut`;

/** Lets every solid thing of a level (rocks, posts, walls) melt on the line from lens to dog. Call it every frame: it looks again when something was added, so models that arrive late are caught too. The ground itself stays whole: the lens passes over it (clearWay). */
let had = 0, turn = 0;
export function openSight(scene, dogs) {
  if (scene.children.length === had && ++turn % 90) return; had = scene.children.length;
  const skip = new Set(dogs.map((d) => d.group)), visit = (o) => {
    if (skip.has(o)) return; if (o.name !== 'ground') for (const m of [o.material].flat()) if (m?.isMaterial && !m.transparent && !m.userData.sees && (m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshToonMaterial || m.isMeshPhongMaterial)) {
      const inner = m.onBeforeCompile, key = m.customProgramCacheKey(); m.userData.sees = true; m.needsUpdate = true; m.customProgramCacheKey = () => key + 'sight';
      m.onBeforeCompile = (sh, r) => { inner.call(m, sh, r); sightUniforms(sh);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSee; varying float vRoot_;').replace('#include <clipping_planes_vertex>', '#include <clipping_planes_vertex>\nvSee = mvPosition.xyz; vRoot_ = 0.;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${SIGHT_FRAG}`).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (tube() > grain_()) discard;'); };
    }
    o.children.forEach(visit); };
  visit(scene);
}

let reach = 1, lift = 0;
/** Keeps want (where the chase camera would like to be) and look out of a hillside behind the dog: over it where a small lift is enough, else nearer to the dog, a little at a time; and the dog stays in the picture. base = the dog's feet or the water, back = metres behind it; posts = [x, z, radius] of trunks as thick as a room. */
export function clearWay(want, look, camera, p, base, heading, back, groundH, dt, posts = []) {
  const sn = Math.sin(heading), cs = Math.cos(heading), rise = want.y - base, need = (r) => { let up = 0; for (let k = 0.1; k <= 1.01; k += 0.15) up = Math.max(up, (groundH(p.x - sn * back * r * k, p.z - cs * back * r * k) + 0.25 + 0.35 * k - base - 0.4 - (rise - 0.4) * k) / k); return up; }; // metres the line from dog to lens must rise to pass over the ground
  const shut = (r) => posts.some(([x, z, wide]) => { const u = x - p.x, v = z - p.z, k = -(u * sn + v * cs); return k > 0 && k < back * r + wide && Math.abs(u * cs - v * sn) < wide; }); // a trunk too thick to melt stands between dog and lens, or round the lens
  let free = 1; while (free > 0.35 && shut(free)) free -= 0.05; while (free > 0.45 && need(free) > 1.6) free -= 0.1;
  const e = 1 - Math.exp(-dt * 4); reach += (free - reach) * e; lift += (Math.min(need(free), 3) - lift) * e;
  want.set(p.x - sn * back * reach, base + rise + lift, p.z - cs * back * reach);
  keepIn(look, camera, p);
}

/** Turns the lens down where it would lose the dog under the lower edge of the picture. */
export function keepIn(look, camera, p) {
  const c = camera.position, d = Math.max(Math.hypot(c.x - p.x, c.z - p.z), 0.8), low = (p.y + 0.3 - c.y) / d + 0.66 / camera.projectionMatrix.elements[5]; // the slope at which the dog stands low in the picture
  look.y = Math.min(look.y, c.y + low * Math.hypot(look.x - c.x, look.z - c.z));
}

/** Tells the leaves and the solids where lens and dog are; last thing before the picture is drawn. */
export function updateSight(camera, p) { dog.value.set(p.x, p.y + 0.42, p.z, 1); camera.updateMatrixWorld(); seen.value.copy(dog.value).applyMatrix4(camera.matrixWorldInverse); lens.value.set(1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5]); }
