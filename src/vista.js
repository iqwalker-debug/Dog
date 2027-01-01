// The far world: three painted rings traced in Blender (tools/blender/vista.py), far land, middle hills, near oaks. Each ring follows
// the camera, but less the nearer it is, so the rings slide against each other as you walk and no edge ever comes into view.
// Two pictures: vista.webp, a valley with a lake; coast.webp, the same land cut by a sea that is drawn live behind it.
import * as THREE from 'three';
import { SKY_GLSL, skyUniforms } from './scenery.js';
import { storedNoise } from './levels/anime.js';

const S = THREE.MathUtils.smoothstep, SEG = 72;
const across = [0]; // azimuth -> place in the picture: 20 pixels to the degree ahead, 5 behind (warp() in vista.py)
for (let i = 0; i < 720; i++) across.push(across[i] + 5 + 15 * (1 - S(Math.abs(i / 2 - 179.75), 62, 105)));
// lowest and highest angle, first and last pixel row of each ring (vista.py); u = place across the picture at -180 + 5i degrees
const VALLEY = { file: 'vista', H: 1024, rows: [[-13.5, 5, 0, 372], [-17, 4.5, 372, 716], [-38, 1, 716, 1012]], u: (i) => across[i * 10] / across[720] };
const COAST = { file: 'coast', H: 1536, rows: [[-22, 5, 0, 594], [-32, 3.5, 594, 1094], [-42, -3, 1094, 1524]], u: (i) => { const d = i * 5 - 180; return (d < -100 ? (d + 180) / 80 * 548 : d <= 50 ? 548 + (d + 100) * 20 : 3548 + (d - 50) / 130 * 548) / 4096; } };

const BOW = ([k, q0]) => `if (gl_Position.w > 0.) { float q = gl_Position.x/gl_Position.w + ${q0.toFixed(3)}; gl_Position.y -= ${k.toFixed(3)}*min(1., projectionMatrix[1][1]/projectionMatrix[0][0]/1.78)*min(q*q, 3.)*gl_Position.w; }`; // less in an upright frame, which is narrow: the same slight curve in both. The horizon curves down to both sides of the frame, as through a wide lens
/** The open sea: no picture, so it stays sharp at any size. glint = azimuth of the sun's path on it. */
function sea(radius, glint, bow) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: { ...skyUniforms, uGlint: { value: glint } },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); ${BOW(bow)} }`,
    fragmentShader: `varying vec3 vP; uniform float uGlint; ${SKY_GLSL}
      float sn(vec2 p){ return 0.; }
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
      vec2 cellOf(vec2 g, out vec2 f){ vec2 i = floor(g); f = g - i - .5; return i; }
      void main(){
        float r = length(vP.xz), T = max(-vP.y/r, 0.), az = atan(vP.x, -vP.z), off = az - uGlint; vec2 p = vP.xz/r/max(T, .004); // p = metres on the water / height of the eye
        float swell = sn(p*1.3 + uSkyT*.01), wind = sn(vec2(az*9., log(T + .01)*7.) + 9.), near = smoothstep(.0, .22, T);
        vec3 c = mix(vec3(.020,.235,.66), vec3(.006,.110,.42), smoothstep(.0, .10, T)); c = mix(c, vec3(.004,.085,.27), smoothstep(.10, .34, T));
        c *= .74 + .52*swell; c = mix(c, vec3(.05,.42,.72), .35*smoothstep(.55, .85, wind)*(1. - near*.6)); // currents and gusts
        vec2 w = vec2(az*70., T*260./(1. + T*3.)); float chop = sn(w + 4.*swell + uSkyT*vec2(.3, .5))*.6 + sn(w*vec2(2.7, 2.3) - uSkyT*.4)*.4; c *= mix(1., .72 + .56*chop, smoothstep(.004, .05, T)); // short dark and light strokes
        c = mix(c, vec3(.50,.82,1.), min(.95*exp(-T*260.) + .24*exp(-T*42.), .95)); // a bright line of haze where it meets the sky
        float way = exp(-off*off*(70. + 160.*T))*smoothstep(.004, .020, T)*(.22*smoothstep(.30, .10, T) + .78*smoothstep(.13, .05, T))*(.75 + .5*wind), scatter = .003 + .006*wind; way = min(way*1.25, 1.); vec2 f, i; float s = 0.;
        float k, tw; if (way > .01) { i = cellOf(vec2(az*170., (T + .3*T*T)*430.), f); k = h2(i); tw = .5 + .5*sin(uSkyT*(1.5 + 3.*k) + k*60.);
          s += step(1. - .62*way*smoothstep(.35, .8, chop), h2(i + 7.))*tw*smoothstep(.5, .1, length(f*vec2(1., 1.6))); }
        i = cellOf(vec2(az*110. + 3., (T + .2*T*T)*230.), f); k = h2(i + 31.); tw = .5 + .5*sin(uSkyT*(1. + 2.*k) + k*50.);
        s += 1.3*step(1. - .30*way - scatter*.3, h2(i + 17.))*tw*smoothstep(.34, .06, length((f + .3*(k - .5))*vec2(1., 2.)));
        i = cellOf(vec2(az*15. + .5, T*30.), f); k = h2(i + 3.); f += .5*(vec2(k, h2(i + 5.)) - .5); f = abs(f)*vec2(1., .5); tw = max(sin(uSkyT*.7 + k*40.), 0.);
        s += step(.80 - .45*way, k)*tw*(1. + 1.5*way)*max(exp(-length(f)*90.)*2., .012/(f.x*f.y*900. + .012)*smoothstep(.12, .0, max(f.x, f.y))); // now and then a star
        c = mix(c, vec3(1.,.99,.94), clamp(s, 0., 1.)); if (way > .01) { vec2 q = vec2(az*150., T*1000./(1. + 6.*T)); float rip = sn(vec2(q.x*.8 + q.y*.6, q.y*.8 - q.x*.6) + vec2(3., 5.)*chop + uSkyT*vec2(.3, .6)); /* aslant and bent by the chop: the noise has square cells, and its peaks showed as blocks */ c += vec3(.62,.80,.74)*way*(.22 + 2.2*rip*rip*rip); } // one broad patch of sun
        gl_FragColor = vec4(sceneSky(c), 1.); }` });
  storedNoise(mat, 'sn');
  return new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, Math.tan(0.75) * radius, 96, 1, true).translate(0, -Math.tan(0.75) * radius / 2, 0), mat);
}

/** Water at the foot of a rock (vertex attribute aD: metres to the rock, alpha): green over the shelf, then deep blue like the far sea, with surf that runs up and draws back. */
export function surfMat() {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { ...skyUniforms },
    vertexShader: 'attribute vec2 aD; varying vec2 vD, vP; void main(){ vD = aD; vP = position.xz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
    fragmentShader: `varying vec2 vD, vP; ${SKY_GLSL}
      float sn(vec2 p){ return 0.; }
      void main(){
        float t = uSkyT, n = sn(vP*.45 + t*vec2(.05, .08)), f = sn(vP*1.9 - t*vec2(.12, .2)), d = vD.x + (n - .5)*2.4 + (f - .5)*.9;
        vec3 c = mix(vec3(.02,.33,.46), vec3(.006,.13,.38), smoothstep(.0, 6., d)); c = mix(c, vec3(.004,.085,.27), smoothstep(5., 15., d)); c *= .70 + .40*n + .34*f;
        if (d < 13.) { float g = sn(vP*6.5 + n*4. + t*.15);
        float run = .5 + .5*sin(t*.55 + n*7. + vP.x*.12), wash = smoothstep(.5 + 1.1*run, .0, d + (g - .5)*1.6 + (f - .4)*1.2); // the surf on the rock
        float lace = smoothstep(.20, .02, abs(sn(vP*1.3 + n*2. + vec2(0., t*.12)) - .5) + .06*g)*smoothstep(7., 1.5, d); // old foam drawn into threads
        float w = fract((d - t*.5)/6.5 + .25*n), crest = smoothstep(.16, .02, abs(w - .5) + .22*(g - .3))*smoothstep(13., 6., d)*smoothstep(1.5, 4., d)*smoothstep(.42, .60, sn(vP*.21 + 7.)); // low breakers coming in
        c = mix(c, vec3(.80,.92,.97)*(.82 + .25*g), clamp(wash + .55*lace + .8*crest, 0., 1.)); }
        gl_FragColor = vec4(sceneSky(c), vD.y); }` });
  storedNoise(mat, 'sn'); return mat;
}

/**
 * far = metres to each ring as the parallax feels it; turn = radians to swing the view to the right; lift = degrees to raise it, for a view past a low edge;
 * coast = the sea picture; glint = where the sun's path lies on that sea, radians from straight ahead (-z); bow = how far the horizon sinks at the frame's side, and how far left its top lies (parts of half a frame); air = 0..1, how much cooler and hazier the greens grow toward the horizon;
 * near = degrees to raise the near land toward the horizon, for a view over a low edge: the far land is pressed together, the horizon stays. Three draw calls, four with the sea.
 */
export function vista(scene, { far = [9000, 1400, 420], turn = 0, radius = 250, lift = 0, coast = false, glint = 0.2, bow = [0.012, 0], air = 0, near = 0 } = {}) {
  const pic = coast ? COAST : VALLEY, c = new THREE.Vector3();
  const map = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}bake/${pic.file}.webp`, () => rings.forEach((m) => { m.visible = true; }), undefined, () => console.warn(pic.file + '.webp'));
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, color: new THREE.Color().setScalar(near ? 0.98 : 0.8) }); // 0.8 = 1 / exposure: shown as painted; land that hangs near stands in full sun
  if (coast) mat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n${BOW(bow)}`); if (air) sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    { float away = smoothstep(0.25, 0.95, vMapUv.y), leaf = smoothstep(0.01, 0.12, diffuseColor.g - diffuseColor.b)*smoothstep(-0.02, 0.03, diffuseColor.g - diffuseColor.r); // the upper rows of the picture lie furthest off
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(0.72,0.88,1.5) + vec3(0.,0.008,0.03), leaf*(0.45 + 0.4*away)*${air.toFixed(2)}); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17,0.38,0.70), 0.26*away*${air.toFixed(2)}); }`); };
  const hang = (m, r, follow, order) => { // round the camera, behind everything solid
    m.frustumCulled = false; m.renderOrder = order; m.name = 'vista'; m.userData.treatAsOpaque = true; // as in props.js horizon
    m.onBeforeRender = (_, __, cam) => { c.setFromMatrixPosition(cam.matrixWorld); m.position.set(c.x * follow, c.y + Math.tan(THREE.MathUtils.degToRad(lift)) * r, c.z * follow); m.updateMatrixWorld(); };
    scene.add(m); return m;
  };
  if (coast) hang(sea(radius + 6, glint, bow), radius + 6, 1, -10);
  const rings = pic.rows.map(([lo, hi, top, bottom], k) => {
    const P = [], U = [], I = [], r = radius - k * 6;
    const J = near ? 24 : 3, up = (e) => e + near * S(-e, 0, 2.2 * near); // rows of points; where a height in the picture is hung
    for (let i = 0; i <= SEG; i++) for (let j = 0; j <= J; j++) {
      const a = (i / SEG * 2 - 1) * Math.PI, e = THREE.MathUtils.degToRad(up(lo + (hi - lo) * j / J));
      P.push(Math.sin(a) * r, Math.tan(e) * r, -Math.cos(a) * r); U.push(pic.u(i), 1 - (bottom - 2 + (top + 4 - bottom) * j / J) / pic.H);
      if (i && j) { const q = i * (J + 1) + j, p = q - J - 1; I.push(p - 1, q - 1, q, p - 1, q, p); }
    }
    const g = new THREE.BufferGeometry().setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    const m = hang(new THREE.Mesh(g, mat), r, 1 - r / far[k], k - 9); m.rotation.y = -turn; m.visible = false; return m;
  });
}

/**
 * Land that goes on where the ground of a level ends: fields, a lane, a village, a low coast (tools/blender/farmland.py), on an arc 125 m round (x, z), seen from the height y. face = the heading of its middle, degrees (0 = +z, 90 = +x);
 * it reaches 105 to each side: clockwise it ends in a shore, the other way it melts into the hills. lift and bow as in vista(), so that both horizons agree. One draw call.
 */
export function farmland(scene, { x, y, z, face, lift = 0, bow = [0.012, 0] }) {
  const map = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}bake/farmland.webp`, () => { m.visible = true; }, undefined, () => console.warn('farmland.webp')); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const N = 60, P = [], U = [], I = [], rad = THREE.MathUtils.degToRad;
  for (let i = 0; i <= N; i++) for (let j = 0; j < 4; j++) { // from 16 degrees down to 8.5 up
    const a = rad(face + 105 - 210 * i / N); const s = j ? j / 3 : -0.35; P.push(x + Math.sin(a) * 125, y + Math.tan(rad(-16 + 24.5 * s + lift)) * 125, z + Math.cos(a) * 125); U.push(i / N, s); // the lowest field runs on below the picture
    if (i && j) { const q = i * 4 + j; I.push(q - 5, q - 1, q, q - 5, q, q - 4); }
  }
  const g = new THREE.BufferGeometry().setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, color: new THREE.Color().setScalar(0.8) }); // 0.8 = 1 / exposure: shown as painted
  mat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n${BOW(bow)}`); sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    float end_ = vMapUv.x, far_ = max(0.70 - vMapUv.y, 0.04), shore_ = end_ - 0.045 - 0.10*vMapUv.y - 1.1*max(vMapUv.y - 0.60, 0.) + far_*(0.030*sin(4./far_ + 1.) + 0.016*sin(9.7/far_) + 0.007*sin(23./far_)) + 0.0012*sin(vMapUv.x*1100.); // a coast that runs away from you: its bays crowd toward the horizon, its last hills sink into the sea
    diffuseColor.rgb = mix(vec3(0.80,0.90,0.95), mix(mix(vec3(0.62,0.50,0.36), vec3(0.20,0.24,0.14), smoothstep(0.001, 0.004, shore_)), diffuseColor.rgb, smoothstep(0.003, 0.006, shore_)), smoothstep(0.0006, 0.0012, shore_)); diffuseColor.a *= smoothstep(0., 0.0008, shore_)*smoothstep(0.97, 0.89, end_ + 0.012*sin(vMapUv.y*17.) + 0.006*sin(vMapUv.y*43.));`); };
  const m = new THREE.Mesh(g, mat); m.name = 'vista'; m.userData.treatAsOpaque = true; m.renderOrder = -6; m.visible = false; scene.add(m);
}
