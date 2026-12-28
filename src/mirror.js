// Summer look water: a true planar reflection over clear turquoise shallows and a cobalt channel, with slow wobble and ripple rings.
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

const RINGS = 8, UNSEEN = 1; // objects on layer UNSEEN are drawn by the main camera only

const FRAG = /* glsl */`
  uniform float uTime; uniform sampler2D uDepth, tMirror; uniform vec4 uArea, uRings[${RINGS}]; uniform vec3 uToSun, uDogs[4]; uniform vec2 uWake[4]; uniform mat4 uMirrorM; varying vec3 vW;
  float w_h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  vec3 w_d(vec2 p){ // noise value and its slope in one go
    vec2 i=floor(p), f=fract(p), u=f*f*(3.-2.*f), du=6.*f*(1.-f);
    float a=w_h(i), b=w_h(i+vec2(1,0)), c=w_h(i+vec2(0,1)), k=a-b-c+w_h(i+vec2(1,1));
    return vec3(a+(b-a)*u.x+(c-a)*u.y+k*u.x*u.y, du*(vec2(b-a,c-a)+k*u.yx)); }
  vec2 w_oct(vec2 p, mat2 m, vec2 v, float a){ return w_d(m*p + v*uTime).yz*m*a; }
  vec3 w_mirror(vec3 V, float reach, vec2 sway){ // the picture where the mirrored ray is after reach metres; beyond its edge, the color of far bank and sky
    vec3 hit = vW + vec3(-V.x, V.y, -V.z)*reach; vec4 q = uMirrorM*vec4(hit.x, -hit.z, V.y*reach, 1.); vec2 uv = q.xy/q.w + sway, over = abs(uv - 0.5);
    return mix(texture2D(tMirror, clamp(uv, 0.002, 0.998)).rgb, vec3(0.16,0.36,0.42), q.w > 0. ? smoothstep(0.5, 0.55, max(over.x, over.y)) : 1.); }
  void main(){
    vec2 p = vW.xz; vec3 toCam = cameraPosition - vW, V = normalize(toCam); float dist = length(toCam);
    // surface slope: a slow swell and a finer shiver, both nearly still
    vec2 s = w_oct(p, mat2(0.30,0.12,-0.08,0.62), vec2(0.05,0.16), 0.0075) + w_oct(p, mat2(0.9,-0.5,0.3,1.9), vec2(-0.10,0.30), 0.0028) + w_oct(p, mat2(2.6,1.2,-0.8,6.1), vec2(0.25,-0.55), 0.0011*smoothstep(16., 5., dist));
    s /= 1. + dist*0.05;
    float crest = 0.;
    for (int i = 0; i < ${RINGS}; i++) { // expanding rings: xy = centre, z = birth, w = strength
      float age = uTime - uRings[i].z; if (age > 5. || uRings[i].w <= 0.) continue;
      vec2 q = p - uRings[i].xy; float r = length(q), x = r - 0.05 - age*0.45, wd = 0.26 + age*0.11; if (abs(x) > wd*2.5) continue;
      float wave = sin(x*(34. - age*2.5))*exp(-x*x/(wd*wd))*smoothstep(0., 0.25, age)*exp(-age*0.55)*smoothstep(5., 4., age)*uRings[i].w*smoothstep(34., 10., dist);
      s += q/max(r, 1e-3)*wave*0.13; crest += pow(max(wave, 0.), 2.); }
    vec3 N = normalize(vec3(-s.x, 1., -s.y));
    vec2 bed = texture2D(uDepth, (p-uArea.xy)/uArea.zw).rg; float n1 = w_d(p*0.6).x, n4 = 0.5; if (bed.g < 0.8) n4 = w_d(p*3.7).x;
    float shore = bed.g - 0.5 - 0.02 - 0.10*n1 - 0.03*n4 + 0.010*sin(uTime*0.8 + p.y*0.7 + n1*6.), wade = smoothstep(0., 0.10, shore); // metres of water at a ragged edge that laps in and out
    float dep = bed.r, reef = dep + (n1 - 0.5)*0.6*smoothstep(0.15, 0.5, dep);
    // mirror: a tilted facet moves the picture along the view, much less across it
    vec2 vd = -V.xz/length(V.xz), rel, sway = vec2(dot(s, vec2(-vd.y, vd.x))*0.6, dot(s, vd)*1.3); float near = 0., sum = 0., reach = 0.;
    // the picture may be a frame old: look it up where the mirrored ray lands (the far bank, blending into a dog in its way), so it does not swim as the camera moves
    for (int i = 0; i < 4; i++) { rel = uDogs[i].xz - p; float along = dot(rel, vd), t = max(along, 0.);
      float w = smoothstep(1.3, 0.5, abs(rel.x*vd.y - rel.y*vd.x))*smoothstep(1.5, 0.9, t*V.y/length(V.xz))*smoothstep(-1.1, -0.3, along); near = max(near, w); sum += w; reach += w*t; }
    vec3 refl = w_mirror(V, 30., sway); if (near > 0.) refl = mix(refl, w_mirror(V, reach/sum, sway), near);
    float c = max(dot(V, N), 0.), fres = max(0.03 + 0.93*pow(1. - c, 3.6), 0.94*smoothstep(0.38, 0.10, c)), nearDog = 1.; // clear underfoot, a full mirror from about 12 m out
    vec3 body = mix(mix(vec3(0.07,0.70,0.66), vec3(0.0,0.34,0.58), smoothstep(0.18, 0.55, reef)), vec3(0.004,0.07,0.33), smoothstep(0.5, 1.0, reef));
    float thick = mix(0.20, 0.93, smoothstep(0.04, 0.90, reef));
    for (int i = 0; i < 4; i++) nearDog *= smoothstep(0.35, 1.35, distance(p, uDogs[i].xz));
    thick *= wade; fres *= mix(0.25, 1., wade); thick *= mix(0.35, 1., nearDog); fres *= mix(0.6, 1., smoothstep(0., 0.3, nearDog)); // clear over a wading dog's legs
    float foam = 0.;
    for (int i = 0; i < 4; i++) { // a moving dog trails foam: two arms opening behind the shoulders and a churned middle
      float sp = length(uWake[i]); if (sp < 0.15) continue;
      vec2 fw = uWake[i]/sp, rel = p - uDogs[i].xz + s*5.; float back = 0.35 - dot(rel, fw), side = abs(rel.x*fw.y - rel.y*fw.x);
      float arm = smoothstep(0.10 + back*0.05, 0., abs(side - 0.22 - back*0.30)), churn = smoothstep(0.30 + back*0.08, 0., side)*0.8*smoothstep(0.5, 1.2, back);
      foam = max(foam, max(arm, churn)*step(0., back)*exp(-back*0.55)*smoothstep(0.2, 1.8, sp)); }
    float n9 = w_d(p*9. + uTime*0.4).x; foam *= smoothstep(0.30, 0.62, n9*0.6 + w_d(p*23. - uTime*0.3).x*0.4 + foam*0.25);
    foam = max(foam, 0.85*smoothstep(0., 0.008, shore)*smoothstep(0.034 + 0.02*n9, 0.010, shore)*smoothstep(0.25, 0.55, n9*0.6 + n4*0.5)); foam = max(foam, 0.35*smoothstep(0.014, 0., abs(shore - 0.075 - 0.03*n4))*smoothstep(0.45, 0.65, n9)); // a soft line at the edge and a broken one behind it
    // lay mirror over water over bed: alpha is what hides the bed
    float a = 1. - (1. - thick)*(1. - fres);
    vec3 col = (refl*fres + body*thick*(1. - fres))/a;
    float light = crest*1.5, sunny = dot(reflect(-V, N), normalize(uToSun));
    if (sunny > 0.975) { // the mirrored sun: a small group of crisp glints on the finest ripples, never a disc
      vec2 g = w_d(p*vec2(15.,26.) + uTime*vec2(0.9,-0.7)).yz*0.032 + w_d(p*vec2(41.,58.) - uTime*vec2(0.8,1.1)).yz*0.016;
      light += 1.3*smoothstep(0.9990, 0.9997, dot(reflect(-V, normalize(N + vec3(g.x, 0., g.y))), normalize(uToSun))); }
    col += vec3(0.92,0.98,1.)*light; a = max(a, min(light, 1.));
    col = mix(col, vec3(0.90,0.97,1.), foam*0.9); a = max(a, foam*0.9);
    gl_FragColor = vec4(col, a*smoothstep(0., 0.015, shore));
  }`;

/** Water plane plus its mirror. Call render() each frame before the main pass. */
export function mirrorWater(scene, { w, d, cx, cz, y, ground, uniforms, follow }) {
  const mirror = new Reflector(new THREE.PlaneGeometry(1, 1), { textureWidth: 960, textureHeight: 540, clipBias: 0.001, multisample: 0 });
  mirror.rotation.x = -Math.PI / 2; mirror.position.y = y; mirror.updateMatrixWorld(); // never added to the scene: rendered by hand
  const rings = Array.from({ length: RINGS }, () => new THREE.Vector4());
  Object.assign(uniforms, { tMirror: { value: mirror.getRenderTarget().texture }, uMirrorM: mirror.material.uniforms.textureMatrix, uRings: { value: rings } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, fragmentShader: FRAG,
    vertexShader: 'varying vec3 vW; void main(){ vec4 q = modelMatrix*vec4(position, 1.); vW = q.xyz; gl_Position = projectionMatrix*viewMatrix*q; }',
  }));
  m.position.set(cx, y, cz); m.renderOrder = 2; m.layers.set(UNSEEN); scene.add(m);

  let next = 0, openT = 1, odd = false;
  const now = () => uniforms.uTime.value;
  const ring = (x, z, k = 1) => {
    if (ground(x, z) > y - 0.05 || rings.some((r) => r.w && now() - r.z < 0.7 && Math.hypot(r.x - x, r.y - z) < 1.5)) return;
    rings[next++ % RINGS].set(x, z, now(), k);
  };
  // the mirror draws only what reads in it: sky, tree lines, wall, skyline and the dogs' bare bodies (no fur shells, single trees, ground or small scatter)
  const M = new THREE.Matrix4(), checked = new WeakSet();
  const sift = (o) => {
    if (checked.has(o) || !o.isMesh || o.count === 0) return; checked.add(o);
    const g = o.geometry; g.boundingSphere || g.computeBoundingSphere();
    let keep;
    if (o.isInstancedMesh) {
      const n = Math.min(o.count, 60); let size = 0;
      for (let i = 0; i < n; i++) { o.getMatrixAt(Math.floor(i * o.count / n), M); size += M.getMaxScaleOnAxis() / n; }
      keep = size * g.boundingSphere.radius > 1;
    } else keep = !o.userData.fur && (o.parent.children.some((c) => c.userData.fur) || (o.parent === scene && g.boundingSphere.radius > 3 && (g.index || g.attributes.position).count < 2e4));
    if (!keep) o.layers.set(UNSEEN);
  };
  const size = new THREE.Vector2(), look = new THREE.Vector3();
  function render(renderer, camera, dt) {
    scene.userData.mirror ??= () => mirror.onBeforeRender(renderer, scene, camera); // for measure.js
    if ((openT -= dt) < 0) { // now and then a fish or a falling seed rings the open water ahead
      openT = 1.2 + Math.random() * 2; camera.getWorldDirection(look); const r = 5 + Math.random() * 14, a = Math.atan2(look.x, look.z) + (Math.random() - 0.5) * 0.9;
      ring(camera.position.x + Math.sin(a) * r, camera.position.z + Math.cos(a) * r, 0.9);
    }
    for (const q of uniforms.uDogs.value) if (q.x < 1e3 && now() % 2.4 < 0.1) ring(q.x, q.z, 0.8); // standing dogs too
    camera.layers.enable(UNSEEN);
    renderer.shadowMap.autoUpdate = false; // shadows and mirror take turns, so no frame pays for both
    if ((odd = !odd) === false) { renderer.shadowMap.needsUpdate = true; return; } // every second frame: the picture keeps the matrix it was drawn with, so it stays put on the water
    scene.traverse(sift); camera.updateMatrixWorld();
    renderer.getDrawingBufferSize(size);
    const k = THREE.MathUtils.clamp(Math.max(size.x, size.y) / 2, 640, 1024) / Math.max(size.x, size.y); mirror.getRenderTarget().setSize(Math.round(size.x * k), Math.round(size.y * k));
    mirror.onBeforeRender(renderer, scene, camera);
  }
  return { mesh: m, uniforms, follow, ring, render };
}
